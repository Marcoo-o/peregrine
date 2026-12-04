import type { LucideIcon } from 'lucide-react'
import { Check } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

/**
 * The pieces the pages of the settings are made of, as the prototype draws them (docs/design/prototypes/desktop.html): a page with a title and a line that says what it is
 * for, labels over groups, cards of lines, a switch, a choice between a few values, buttons and a box for something to know. Every page is made of these and of nothing else,
 * so that they look like one.
 */

interface PageProps {
  title: string
  /** What the page is for, in a line or two. */
  lead?: string
  /** A button at the right of the title (add an account, a new rule). */
  action?: ReactNode
  children: ReactNode
}

export function Page({ title, lead, action, children }: PageProps): JSX.Element {
  return (
    <div className="sx-page">
      <div className="sx-head">
        <h1>{title}</h1>
        {action && <div className="sx-head-action">{action}</div>}
      </div>
      {lead && <p className="sx-lead">{lead}</p>}
      {children}
    </div>
  )
}

/** The small capital letters over a group. */
export function Label({ children }: { children: ReactNode }): JSX.Element {
  return <h2 className="sx-label">{children}</h2>
}

export function Card({ children, className }: { children: ReactNode; className?: string }): JSX.Element {
  return <div className={className ? `sx-card ${className}` : 'sx-card'}>{children}</div>
}

interface LineProps {
  title: ReactNode
  hint?: ReactNode
  /** What stands at the right: a switch, a value, a button. */
  children?: ReactNode
  /** A line that can be picked (a list of values): picked is the one that is on. */
  onPick?: () => void
  on?: boolean
}

export function Line({ title, hint, children, onPick, on }: LineProps): JSX.Element {
  const body = (
    <>
      <span className="sx-tx">
        <b>{title}</b>
        {hint && <small>{hint}</small>}
      </span>
      {children}
    </>
  )
  if (onPick) {
    return (
      <button type="button" role="radio" aria-checked={Boolean(on)} className={on ? 'sx-line sx-pick on' : 'sx-line sx-pick'} onClick={onPick}>
        {body}
        <span className="sx-tick">{on && <Check size={17} strokeWidth={2.5} />}</span>
      </button>
    )
  }
  return <div className="sx-line">{body}</div>
}

interface ToggleProps {
  title: ReactNode
  hint?: ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

/** A line with a switch at the right. The whole line can be pressed. */
export function Toggle({ title, hint, checked, onChange, disabled }: ToggleProps): JSX.Element {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} className="sx-line sx-toggle" onClick={() => onChange(!checked)}>
      <span className="sx-tx">
        <b>{title}</b>
        {hint && <small>{hint}</small>}
      </span>
      <span className={checked ? 'sx-switch on' : 'sx-switch'} aria-hidden="true" />
    </button>
  )
}

interface ChoiceProps<T extends string> {
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (value: T) => void
  /** As wide as its words and not as wide as the page. */
  fit?: boolean
  label?: string
}

/** A choice between a few values, side by side. */
export function Choice<T extends string>({ value, options, onChange, fit, label }: ChoiceProps<T>): JSX.Element {
  return (
    <div className={fit ? 'sx-seg fit' : 'sx-seg'} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          className={option.value === value ? 'on' : undefined}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  kind?: 'primary' | 'danger' | 'ghost'
  icon?: LucideIcon
  children?: ReactNode
}

export function Button({ kind, icon: Icon, children, className, ...rest }: ButtonProps): JSX.Element {
  const classes = ['sx-btn', kind ? `sx-btn-${kind}` : '', className ?? ''].filter(Boolean).join(' ')
  return (
    <button type="button" className={classes} {...rest}>
      {Icon && <Icon size={16} strokeWidth={1.9} />}
      {children}
    </button>
  )
}

/** The box for something to know, with a symbol in front of it. */
export function Note({ icon: Icon, children }: { icon?: LucideIcon; children: ReactNode }): JSX.Element {
  return (
    <div className="sx-note">
      {Icon && <Icon size={16} strokeWidth={1.9} />}
      <span>{children}</span>
    </div>
  )
}

export function Badge({ kind, children }: { kind?: 'ok' | 'warn'; children: ReactNode }): JSX.Element {
  return <span className={kind ? `sx-badge ${kind}` : 'sx-badge'}>{children}</span>
}

/** A small word on a field of colour (a condition of a rule, an action). */
export function Pill({ plain, children }: { plain?: boolean; children: ReactNode }): JSX.Element {
  return <span className={plain ? 'sx-pill plain' : 'sx-pill'}>{children}</span>
}

/** The rows of a form: a label on the left, the field on the right. */
export function Field({ label, children }: { label: string; children: ReactNode }): JSX.Element {
  return (
    <label className="sx-field">
      <span>{label}</span>
      {children}
    </label>
  )
}

/** A box over the page with its title, for editing one thing (a rule, a contact): closed by its button, by the veil around it and by Escape. */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }): JSX.Element {
  return (
    <div
      className="sx-veil"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
    >
      <div className="sx-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {children}
        {footer && <div className="sx-sheet-foot">{footer}</div>}
      </div>
    </div>
  )
}
