import { Pressable, Text, View } from 'react-native'
import type { AttachmentInfo } from '../attachments'
import { formatSize, riskText } from '../attachmentText'
import { looksLikeKeyFile } from '../pgp/keyText'
import { kindOf } from './attachmentKind'
import { IconButton } from './controls'
import { Icon } from './Icon'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'
import { t } from '../i18n'

/**
 * The attachments of an open message, as rows in one box, however many there are: a tile, the name on one line, the size and the kind under it, and the way to keep the
 * file. A tap on the row opens it. What the name of a file gives away is said under it, and a file that looks like a key can be taken as one.
 */
export function AttachmentList(props: {
  attachments: AttachmentInfo[]
  onSave: (attachment: AttachmentInfo) => void
  onOpen: (attachment: AttachmentInfo) => void
  /** Takes the keys that a file holds, for the files that look like one. */
  onTakeKey?: (attachment: AttachmentInfo) => void
}) {
  const styles = useStyles()
  const { colors } = useTheme()
  if (props.attachments.length === 0) return null
  return (
    <View style={styles.attachments}>
      <Text style={styles.section}>{`${t('Anhänge')}, ${props.attachments.length}`}</Text>
      <View style={styles.attachBox}>
        {props.attachments.map((attachment, index) => {
          const key = props.onTakeKey !== undefined && looksLikeKeyFile(attachment)
          return (
            <View key={attachment.id} style={[styles.attachBoxItem, index === props.attachments.length - 1 && { borderBottomWidth: 0 }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('Öffnen')}: ${attachment.filename}`}
                style={styles.attachBoxRow}
                onPress={() => props.onOpen(attachment)}
              >
                <View style={styles.attachTile}>
                  <Icon name="attachment" size={20} color={colors.accent} />
                </View>
                <View style={styles.fill}>
                  <Text style={styles.attachName} numberOfLines={1}>
                    {attachment.filename}
                  </Text>
                  <Text style={styles.attachMeta} numberOfLines={1}>
                    {`${formatSize(attachment.size)}, ${kindOf(attachment.filename, attachment.contentType)}`}
                  </Text>
                </View>
              </Pressable>
              {key ? <IconButton name="key" label={t('Schlüssel übernehmen')} color={colors.accent} onPress={() => props.onTakeKey?.(attachment)} /> : null}
              <IconButton name="download" label={t('Speichern')} onPress={() => props.onSave(attachment)} />
              {attachment.findings.length > 0 ? (
                <View style={styles.attachFindings}>
                  {/* One warning is enough: they come with the most serious first, and a second one about the same file only makes the row long. */}
                  {attachment.findings.slice(0, 1).map((finding) => (
                    <View key={finding.risk} style={styles.findingLine}>
                      <Icon name="alert" size={14} color={colors.danger} />
                      <Text style={styles.findingText}>{riskText(finding)}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          )
        })}
      </View>
    </View>
  )
}
