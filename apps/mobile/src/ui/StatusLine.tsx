import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { failedText, scheduledText, waitingText } from '../app/queueStatus'
import type { QueueStatus } from '../app/store'
import { useStyles } from './useStyles'
import { t } from '../i18n'

/** Whether there is a connection, and what waits for one. A failure is said, with its reason. */
export function StatusLine(props: {
  online: boolean
  waiting: QueueStatus | null
  onDiscard: () => void
  onScheduled: () => void
  /** Whether the screen below is full width and reaches up under the status bar of the system, so that this line has to make room for it, and for the margin of the page. */
  bleed?: boolean
}) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const summary = props.waiting?.summary
  // A list says in the strip what it is showing, which is why it does not say it again in a block of its own.
  const lines = [props.online ? null : props.bleed ? t('Keine Verbindung. Gezeigt wird, was schon geladen ist.') : t('Keine Verbindung'), summary ? waitingText(summary) : null].filter(Boolean)
  const failed = summary ? failedText(summary) : null
  const planned = summary ? scheduledText(summary) : null
  if (lines.length === 0 && !failed && !planned) return null
  return (
    <View style={[styles.status, props.bleed && { marginHorizontal: 16, marginTop: insets.top + 8 }]}>
      {lines.map((line) => (
        <Text key={line} style={styles.statusText}>
          {line}
        </Text>
      ))}
      {planned ? (
        <Pressable accessibilityRole="button" onPress={props.onScheduled}>
          <Text style={styles.statusText}>{t('{planned}. Ansehen', { planned })}</Text>
        </Pressable>
      ) : null}
      {props.waiting?.problem ? <Text style={styles.statusProblem}>{props.waiting.problem}</Text> : null}
      {failed ? (
        <Pressable onPress={props.onDiscard}>
          <Text style={styles.statusProblem}>{t('{failed} Verwerfen', { failed })}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}
