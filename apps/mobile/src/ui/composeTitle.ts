import { t } from '../i18n'

/** What the head of the writing screen says it is: an answer, a message passed on, or a new one, which is told by what the subject begins with. */
export function composeTitle(subject: string): string {
  if (/^\s*((re|aw)\s*:\s*)/i.test(subject)) return t('Antworten')
  if (/^\s*((fwd?|wg)\s*:\s*)/i.test(subject)) return t('Weiterleiten')
  return t('Neue Nachricht')
}
