import { afterEach, describe, expect, it } from 'vitest'
import { addSlot, BAR_ACTIONS, barConfig, DEFAULT_BAR, freeActions, loadBar, MAX_SLOTS, moveSlot, removeSlot, sanitizeBar, saveBar } from './actionBar'
import { migratedDatabase } from './testing/testDb'

afterEach(() => barConfig.set(sanitizeBar(null)))

describe('the bar of actions', () => {
  it('has a default for each place, within the room there is, of actions that belong there', () => {
    for (const context of ['list', 'message', 'selection'] as const) {
      expect(DEFAULT_BAR[context].length).toBeLessThanOrEqual(MAX_SLOTS)
      for (const action of DEFAULT_BAR[context]) expect(BAR_ACTIONS[context]).toContain(action)
    }
  })

  it('takes what is stored for each place, and the default for each that is not a list', () => {
    expect(sanitizeBar({ list: ['compose'], message: 'reply' })).toEqual({ list: ['compose'], message: DEFAULT_BAR.message, selection: DEFAULT_BAR.selection })
    expect(sanitizeBar(null)).toEqual(DEFAULT_BAR)
    expect(sanitizeBar('nonsense')).toEqual(DEFAULT_BAR)
  })

  it('drops what is not an action of that place, what is there twice, and what is more than the room', () => {
    const result = sanitizeBar({ list: ['reply', 'compose', 'compose', 'nonsense', 'search', 'refresh', 'settings', 'compose'] })
    expect(result.list).toEqual(['compose', 'search', 'refresh', 'settings'])
    expect(sanitizeBar({ list: ['filter'] }).list).toEqual(['filter'])
    expect(sanitizeBar({ message: [] }).message).toEqual([])
  })

  it('moves a place one way or the other, and leaves it where there is no room', () => {
    expect(moveSlot(['a', 'b', 'c'] as never, 0, 1)).toEqual(['b', 'a', 'c'])
    expect(moveSlot(['a', 'b', 'c'] as never, 2, -1)).toEqual(['a', 'c', 'b'])
    expect(moveSlot(['a', 'b', 'c'] as never, 0, -1)).toEqual(['a', 'b', 'c'])
    expect(moveSlot(['a', 'b', 'c'] as never, 2, 1)).toEqual(['a', 'b', 'c'])
    expect(moveSlot(['a', 'b', 'c'] as never, 9, 1)).toEqual(['a', 'b', 'c'])
  })

  it('takes a place away, and gives one only that is the bar’s own, is not there yet, and has room', () => {
    expect(removeSlot(['reply', 'archive'], 0)).toEqual(['archive'])
    expect(addSlot(['reply'], 'forward', 'message')).toEqual(['reply', 'forward'])
    expect(addSlot(['reply'], 'reply', 'message')).toEqual(['reply'])
    expect(addSlot(['reply'], 'compose', 'message')).toEqual(['reply'])
    expect(addSlot(['reply', 'archive', 'star', 'delete'], 'forward', 'message')).toEqual(['reply', 'archive', 'star', 'delete'])
  })

  it('knows what a bar can still be given', () => {
    expect(freeActions(['reply', 'archive', 'star', 'delete'], 'message')).toEqual(['replyAll', 'forward'])
    expect(freeActions([], 'list')).toEqual(BAR_ACTIONS.list)
  })

  it('is kept, and comes back as it was, and as the default for what is not JSON', async () => {
    const { db } = await migratedDatabase()
    expect(await loadBar(db)).toEqual(DEFAULT_BAR)
    await saveBar(db, { ...DEFAULT_BAR, message: ['forward', 'reply'] })
    expect((await loadBar(db)).message).toEqual(['forward', 'reply'])
    await db.run("UPDATE settings SET value = 'not json' WHERE name = 'actionBar'")
    expect(await loadBar(db)).toEqual(DEFAULT_BAR)
  })

  it('tells those who watch when it changes, and not when it does not', () => {
    let told = 0
    const stop = barConfig.subscribe(() => told++)
    barConfig.set({ ...DEFAULT_BAR, message: ['reply'] })
    barConfig.set({ ...DEFAULT_BAR, message: ['reply'] })
    barConfig.set(DEFAULT_BAR)
    stop()
    expect(told).toBe(2)
  })
})
