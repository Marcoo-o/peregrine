import type { SqlDb } from '@waxy/core/sqlDb'

/** Where a bar of actions is: under a list, under an open message, or under a list while messages are chosen in it. */
export type BarContext = 'list' | 'message' | 'selection'

export const BAR_CONTEXTS: readonly BarContext[] = ['list', 'message', 'selection']

/** What a place of the bar can do. */
export type BarAction =
  | 'search'
  | 'refresh'
  | 'filter'
  | 'view'
  | 'compose'
  | 'settings'
  | 'reply'
  | 'replyAll'
  | 'forward'
  | 'archive'
  | 'star'
  | 'delete'
  | 'read'
  | 'unread'
  | 'tag'
  | 'snooze'
  | 'junk'

/** Which actions each bar can have, in the order they are offered. */
export const BAR_ACTIONS: Record<BarContext, readonly BarAction[]> = {
  list: ['compose', 'search', 'refresh', 'filter', 'view', 'settings'],
  message: ['reply', 'replyAll', 'forward', 'archive', 'star', 'delete'],
  selection: ['read', 'unread', 'star', 'tag', 'snooze', 'archive', 'junk', 'delete']
}

/** How many places a bar has besides the one that opens the rest: more would be smaller than a thumb. */
export const MAX_SLOTS = 4

export type BarConfig = Record<BarContext, BarAction[]>

export const DEFAULT_BAR: BarConfig = {
  list: ['search', 'refresh', 'compose', 'filter'],
  message: ['reply', 'archive', 'star', 'delete'],
  selection: ['archive', 'delete', 'read', 'tag']
}

/** The bar as stored: each of the three keeps the actions of its own that it is given, each once, the first four, and takes the default where it is given nothing sensible. */
export function sanitizeBar(stored: unknown): BarConfig {
  const given = typeof stored === 'object' && stored !== null ? (stored as Record<string, unknown>) : {}
  const result = {} as BarConfig
  for (const context of BAR_CONTEXTS) {
    const list = given[context]
    if (!Array.isArray(list)) {
      result[context] = [...DEFAULT_BAR[context]]
      continue
    }
    const allowed = BAR_ACTIONS[context] as readonly unknown[]
    result[context] = [...new Set(list.filter((action): action is BarAction => allowed.includes(action)))].slice(0, MAX_SLOTS)
  }
  return result
}

/** A place moved by `by` places (-1 to the left, 1 to the right), or where it is when there is no room that way. */
export function moveSlot(slots: readonly BarAction[], index: number, by: number): BarAction[] {
  const target = index + by
  if (index < 0 || index >= slots.length || target < 0 || target >= slots.length) return [...slots]
  const next = [...slots]
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved)
  return next
}

/** The bar without the place at `index`. */
export function removeSlot(slots: readonly BarAction[], index: number): BarAction[] {
  return slots.filter((_, at) => at !== index)
}

/** The bar with an action at its end, unless it is there already, is not one of that bar's, or the bar is full. */
export function addSlot(slots: readonly BarAction[], action: BarAction, context: BarContext): BarAction[] {
  if (slots.includes(action) || slots.length >= MAX_SLOTS || !BAR_ACTIONS[context].includes(action)) return [...slots]
  return [...slots, action]
}

/** What a bar can still be given: the actions of its context that it has not got. */
export function freeActions(slots: readonly BarAction[], context: BarContext): BarAction[] {
  return BAR_ACTIONS[context].filter((action) => !slots.includes(action))
}

const NAME = 'actionBar'

export async function loadBar(db: SqlDb): Promise<BarConfig> {
  const row = await db.get<{ value: string }>('SELECT value FROM settings WHERE name = ?', NAME)
  if (!row) return sanitizeBar(null)
  try {
    return sanitizeBar(JSON.parse(row.value))
  } catch {
    return sanitizeBar(null)
  }
}

export async function saveBar(db: SqlDb, config: BarConfig): Promise<BarConfig> {
  const next = sanitizeBar(config)
  await db.run(
    `INSERT INTO settings (name, value) VALUES (?, ?)
     ON CONFLICT (name) DO UPDATE SET value = excluded.value`,
    NAME,
    JSON.stringify(next)
  )
  return next
}

type Listener = () => void
let current: BarConfig = sanitizeBar(null)
const listeners = new Set<Listener>()

/** The bar in force, outside React for the same reason as the look. A new object for each change, so that what reads it can tell. */
export const barConfig = {
  get current(): BarConfig {
    return current
  },
  set(next: BarConfig): void {
    if (
      BAR_CONTEXTS.every((context) => next[context].length === current[context].length && next[context].every((action, at) => action === current[context][at]))
    )
      return
    current = next
    listeners.forEach((listener) => listener())
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
}
