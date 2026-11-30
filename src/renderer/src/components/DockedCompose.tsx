import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Maximize2, Minimize2, Minus, X } from 'lucide-react'
import type { AccountSummary, ComposeSeed } from '@waxy/core/types'
import ComposeEditor from '@renderer/components/ComposeEditor'

/** Where the writing window stands and how big it is, in pixels of the window of the application. */
interface Rect {
  left: number
  top: number
  width: number
  height: number
}

const STORAGE_KEY = 'waxy.composeRect'
const MIN_WIDTH = 420
const MIN_HEIGHT = 340
/** How much of the window must stay inside the screen when it is moved: the head, so that it can be taken back. */
const KEEP_VISIBLE = 80
const MARGIN = 24

/** The first place: at the right, on the floor of the window, as the prototype draws it. */
function defaultRect(): Rect {
  const width = Math.min(560, window.innerWidth - 2 * MARGIN)
  const height = Math.min(640, Math.round(window.innerHeight * 0.76))
  return { left: window.innerWidth - width - MARGIN, top: window.innerHeight - height, width, height }
}

function loadRect(): Rect {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Rect
      if ([parsed.left, parsed.top, parsed.width, parsed.height].every((value) => Number.isFinite(value))) {
        return fit(parsed)
      }
    }
  } catch {
    // A stored value that cannot be read is the same as none.
  }
  return defaultRect()
}

/** Keeps a rectangle inside the window: not smaller than the minimum, not larger than the window, and with its head within reach. */
function fit(rect: Rect): Rect {
  const width = Math.min(Math.max(rect.width, MIN_WIDTH), window.innerWidth)
  const height = Math.min(Math.max(rect.height, MIN_HEIGHT), window.innerHeight)
  return {
    width,
    height,
    left: Math.min(Math.max(rect.left, KEEP_VISIBLE - width), window.innerWidth - KEEP_VISIBLE),
    top: Math.min(Math.max(rect.top, 0), window.innerHeight - 44)
  }
}

type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
const EDGES: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

interface DockedComposeProps {
  seed: ComposeSeed
  accounts: AccountSummary[]
  /** Only one is shown in full; the others are a head on the floor of the window. */
  minimized: boolean
  /** The position in the row of heads on the floor, from the right, while it is minimized. */
  slot: number
  onMinimize: (minimized: boolean) => void
  onClose: () => void
}

/**
 * The writing window, in the application and not in a window of its own: a panel at the right that can be moved by its head, drawn larger or smaller by its edges
 * and put down to its head. What is written stays where it is while it is minimized, so that a reply can be looked up in the mailbox on the way.
 */
function DockedCompose({ seed, accounts, minimized, slot, onMinimize, onClose }: DockedComposeProps): JSX.Element {
  const { t } = useTranslation()
  const [rect, setRect] = useState<Rect>(loadRect)
  const [accountId, setAccountId] = useState(seed.accountId || accounts[0]?.id || '')
  const [maximized, setMaximized] = useState(false)
  const [title, setTitle] = useState(seed.subject || '')
  const rectRef = useRef(rect)
  rectRef.current = rect

  // A window that gets smaller must not leave the panel outside of it.
  useEffect(() => {
    const onResize = (): void => setRect((current) => fit(current))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  function remember(next: Rect): void {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  /**
   * Dragging: by the head (`edge` is null), or by one of the edges.
   */
  function startDrag(event: ReactPointerEvent<HTMLElement>, edge: Edge | null): void {
    if (maximized || event.button !== 0) return
    event.preventDefault()
    const startX = event.clientX
    const startY = event.clientY
    const start = rectRef.current

    // The pointer is captured by the document and not by the handle: the handle moves with the panel while it is drawn, and a capture on something that moves is
    // lost. Captured, the movement goes on over the iframe of the reading pane as well.
    const root = document.documentElement
    root.setPointerCapture(event.pointerId)
    const cursor = edge === null ? 'move' : getComputedStyle(event.currentTarget).cursor
    root.style.cursor = cursor
    document.body.style.userSelect = 'none'

    const onMove = (move: PointerEvent): void => {
      // The button was let go where no event of that came: the window was left, or the release went to something else.
      if (move.buttons === 0) {
        onUp()
        return
      }
      const dx = move.clientX - startX
      const dy = move.clientY - startY
      let { left, top, width, height } = start
      if (edge === null) {
        left += dx
        top += dy
      } else {
        if (edge.includes('e')) width = Math.max(MIN_WIDTH, start.width + dx)
        if (edge.includes('s')) height = Math.max(MIN_HEIGHT, start.height + dy)
        if (edge.includes('w')) {
          width = Math.max(MIN_WIDTH, start.width - dx)
          left = start.left + start.width - width
        }
        if (edge.includes('n')) {
          height = Math.max(MIN_HEIGHT, start.height - dy)
          top = start.top + start.height - height
        }
      }
      setRect(fit({ left, top, width, height }))
    }
    function onUp(): void {
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerup', onUp)
      root.removeEventListener('pointercancel', onUp)
      window.removeEventListener('blur', onUp)
      if (root.hasPointerCapture(event.pointerId)) root.releasePointerCapture(event.pointerId)
      root.style.cursor = ''
      document.body.style.userSelect = ''
      remember(rectRef.current)
    }
    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerup', onUp)
    root.addEventListener('pointercancel', onUp)
    window.addEventListener('blur', onUp)
  }

  const heading = title.trim() || t('mailbox.newMessage')
  const style = minimized
    ? { right: MARGIN + slot * 236, bottom: 0, width: 224 }
    : maximized
      ? { left: MARGIN, top: 60, right: MARGIN, bottom: MARGIN }
      : { left: rect.left, top: rect.top, width: rect.width, height: rect.height }

  return (
    <section
      className={`docked-compose${minimized ? ' minimized' : ''}${maximized ? ' maximized' : ''}`}
      style={style}
      role="dialog"
      aria-label={heading}
    >
      {!minimized && !maximized && EDGES.map((edge) => (
        <span key={edge} className={`dock-edge dock-edge-${edge}`} onPointerDown={(event) => startDrag(event, edge)} />
      ))}
      <header
        className="dock-head"
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest('button')) return
          if (minimized) return
          startDrag(event, null)
        }}
        onClick={() => minimized && onMinimize(false)}
        onDoubleClick={() => !minimized && setMaximized((value) => !value)}
      >
        <b>{heading}</b>
        <button className="chipbtn small" onClick={() => onMinimize(!minimized)} aria-label={minimized ? t('compose.restore') : t('compose.minimize')} title={minimized ? t('compose.restore') : t('compose.minimize')}>
          <Minus size={16} strokeWidth={2} />
        </button>
        {!minimized && (
          <button className="chipbtn small" onClick={() => setMaximized((value) => !value)} aria-label={maximized ? t('compose.smaller') : t('compose.larger')} title={maximized ? t('compose.smaller') : t('compose.larger')}>
            {maximized ? <Minimize2 size={15} strokeWidth={2} /> : <Maximize2 size={15} strokeWidth={2} />}
          </button>
        )}
        <button className="chipbtn small" onClick={onClose} aria-label={t('compose.cancel')} title={t('compose.cancel')}>
          <X size={16} strokeWidth={2} />
        </button>
      </header>
      {/* Kept in place while minimized: what is written is not lost by putting the window down. */}
      <div className="dock-body" hidden={minimized}>
        <ComposeEditor
          accountId={accountId}
          accounts={accounts}
          initialValues={seed}
          onSent={onClose}
          onCancel={onClose}
          onAccountChange={setAccountId}
          onSubjectChange={setTitle}
        />
      </div>
    </section>
  )
}

export default DockedCompose
