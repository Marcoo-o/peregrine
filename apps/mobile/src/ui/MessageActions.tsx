import type { SheetAction } from './ActionSheet'
import { ActionBar } from './ActionBar'
import { t } from '../i18n'

/**
 * What can be done to the open message, as the bar at the bottom has it, within reach of the thumb. Which of it is on the bar is the user's to choose; what is done less
 * often, such as moving, marking as unread or as spam, is in the menu behind "More", with what is not on the bar.
 */
export function MessageActions(props: {
  /** Whether the message has arrived: nothing can be answered before it has. */
  ready: boolean
  /** A message that is a draft is written on and not answered. */
  draft: boolean
  onEdit: () => void
  flagged: boolean
  onReply: () => void
  onReplyAll: () => void
  onForward: () => void
  onArchive: () => void
  onToggleFlag: () => void
  onDelete: () => void
  /** The entries of the menu behind "More". */
  extra: SheetAction[]
}) {
  if (props.draft) {
    return (
      <ActionBar
        context="message"
        fixed={['reply', 'delete']}
        handlers={{ reply: props.onEdit, delete: props.onDelete }}
        labels={{ reply: t('Weiterschreiben') }}
        disabled={{ reply: !props.ready }}
        extra={props.extra}
      />
    )
  }
  return (
    <ActionBar
      context="message"
      handlers={{
        reply: props.onReply,
        replyAll: props.onReplyAll,
        forward: props.onForward,
        archive: props.onArchive,
        star: props.onToggleFlag,
        delete: props.onDelete
      }}
      on={{ star: props.flagged }}
      labels={{ star: props.flagged ? t('Markierung entfernen') : t('Markieren') }}
      disabled={{ reply: !props.ready, replyAll: !props.ready, forward: !props.ready }}
      extra={props.extra}
    />
  )
}
