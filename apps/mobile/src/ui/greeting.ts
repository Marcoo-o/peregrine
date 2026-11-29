import { SEEN } from '../flags'
import { t, tn } from '../i18n'

/** What the head of the inbox says, by the hour of the day. */
export function greetingFor(hour: number): string {
  if (hour < 11) return t('Guten Morgen')
  if (hour < 18) return t('Guten Tag')
  return t('Guten Abend')
}

/** How many messages are not read, in words, and that there is nothing new when there are none. */
export function unreadText(count: number): string {
  return count > 0 ? tn(count, '{count} ungelesene Nachricht', '{count} ungelesene Nachrichten') : t('Nichts Neues.')
}

/** How many of some messages are not read. */
export function unreadIn(messages: ReadonlyArray<{ flags: readonly string[] }>): number {
  return messages.filter((message) => !message.flags.includes(SEEN)).length
}
