import { Pressable, Text, View } from 'react-native'
import { FLAGGED, SEEN } from '../flags'
import type { StoredMessage } from '../messages'
import { senderName } from '../senderName'
import { Avatar } from './Avatar'
import { TagChips } from './TagChips'
import { Icon } from './Icon'
import { shortDate } from './shortDate'
import { SIZE } from './theme'
import { useStyles } from './useStyles'
import { useLook, useTheme } from './useTheme'
import { t } from '../i18n'
import { useOpenMessage } from './openMessage'

/**
 * One message in a list: the picture of who it is from, who and when, the subject, both bold while it is unread, a dot for what is not read, a mark for a star
 * and for attachments. A line about where it is on its way to is added when a move of it waits in the queue. The account it is in is said in front of the date
 * where the list holds the mail of several. Touching the picture chooses the message, which is what a long press does too, for those who cannot hold.
 */
export function MessageRow(props: {
  message: StoredMessage
  /** Who it is from. */
  sender: string
  /** Whether the first of its text is shown under the subject. */
  showPreview?: boolean
  /** The account it is in, said in front of the date when the list holds the mail of several. */
  account?: string
  /** How many messages the conversation this is the newest of has, when it has more than one, and whether any of them is not read. */
  count?: number
  conversationUnread?: boolean
  /** The colour of that account. Kept so that the lists need not change; the account is said in words and is not marked by a stripe. */
  accountColor?: string
  /** What is said about a move that waits for a connection, or nothing. */
  pendingNote?: string
  /** Whether the list is one that messages are being chosen in, and whether this one is. */
  choosing?: boolean
  chosen?: boolean
  /** The folder it is in, to tell whether it is the message that is open beside the list. */
  folderId?: string
  /** Whether the row is in a list that is the full width of the screen, and so keeps its own space at the sides. */
  bleed?: boolean
  onPress: () => void
  /** What a long press does, which is to choose this message and begin choosing. */
  onLongPress?: () => void
}) {
  const styles = useStyles()
  const { colors } = useTheme()
  const { dateFormat } = useLook()
  const { message } = props
  const unread = !message.flags.includes(SEEN) || props.conversationUnread === true
  const starred = message.flags.includes(FLAGGED)
  const open = useOpenMessage()
  const isOpen = open !== null && props.folderId === open.folderId && message.uid === open.uid
  const name = senderName(props.sender)
  const when = message.dateMs ? shortDate(message.dateMs, new Date(), dateFormat) : ''
  const meta = [props.account, when].filter(Boolean).join(', ')
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: props.chosen || isOpen }}
      style={[styles.mailRow, props.bleed && styles.mailRowBleed, (props.chosen || isOpen) && styles.messageRowChosen]}
      onPress={props.onPress}
      onLongPress={props.onLongPress}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={t('Auswählen: {name}', { name })}
        accessibilityState={{ checked: props.chosen === true }}
        disabled={!props.onLongPress}
        hitSlop={4}
        style={styles.avatarPress}
        onPress={props.onLongPress}
      >
        {props.chosen ? (
          <View style={{ width: 40, height: 40, borderRadius: SIZE.avatar, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={22} color={colors.onAccent} />
          </View>
        ) : (
          <Avatar sender={props.sender} />
        )}
      </Pressable>
      <View style={styles.fill}>
        <View style={styles.messageHead}>
          <Text style={[styles.sender, unread && styles.unread]} numberOfLines={1}>
            {name}
          </Text>
          {props.count && props.count > 1 ? <Text style={styles.threadCount}>{props.count}</Text> : null}
          <View style={styles.mailMeta}>
            {starred ? <Icon name="star" size={13} color={colors.warning} fill={colors.warning} /> : null}
            {meta ? <Text style={unread ? styles.dateUnread : styles.date}>{meta}</Text> : null}
          </View>
        </View>
        <View style={styles.markRow}>
          {message.hasAttachment ? <Icon name="attachment" size={14} color={colors.muted} /> : null}
          <Text style={[styles.subject, styles.fill, unread && styles.unread]} numberOfLines={1}>
            {message.subject || t('(ohne Betreff)')}
          </Text>
        </View>
        <TagChips flags={message.flags} />
        {props.showPreview !== false && message.preview ? (
          <Text style={styles.preview} numberOfLines={1}>
            {message.preview}
          </Text>
        ) : null}
        {props.pendingNote ? <Text style={styles.pending}>{props.pendingNote}</Text> : null}
      </View>
      {unread ? <View accessibilityLabel={t('Ungelesen')} style={styles.unreadDot} /> : null}
    </Pressable>
  )
}
