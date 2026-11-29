import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CustomSnooze } from './CustomSnooze'
import { snoozeOptions } from './snoozeText'
import { useStyles } from './useStyles'
import { t } from '../i18n'

/**
 * The moments a message can be put aside until, from the bottom of the screen: each preset with the time it comes to,
 * as the desktop offers them, a moment of one's own for what they do not come to, and a line that says where the setting
 * is kept. A tap on one does it and takes the sheet away.
 */
export function SnoozeSheet(props: {
  visible: boolean
  onChoose: (until: number) => void
  onClose: () => void
  /** What the sheet is for, when it is not for putting a message aside. */
  title?: string
  note?: string
}) {
  const styles = useStyles()
  const { top, bottom } = useSafeAreaInsets()
  const [custom, setCustom] = useState(false)
  const close = () => {
    setCustom(false)
    props.onClose()
  }
  const choose = (until: number) => {
    close()
    props.onChoose(until)
  }
  // Read when the sheet is opened and not when the screen is drawn: "this evening" is a different moment at nine.
  const options = props.visible ? snoozeOptions(new Date()) : []
  return (
    <Modal transparent visible={props.visible} animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        {/* The sheet stops under the status bar when the keyboard leaves it little room, and what does not fit scrolls. */}
        <Pressable style={[styles.sheetBackdrop, { paddingTop: top + 16 }]} onPress={close}>
          {/* A tap inside the sheet is not a tap beside it. */}
          <Pressable style={[styles.sheet, { paddingBottom: 24 + bottom, flexShrink: 1 }]} onPress={() => undefined}>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text accessibilityRole="header" style={[styles.dialogTitle, styles.sheetMargin, { paddingTop: 12, paddingBottom: 8 }]}>
                {props.title ?? t('Später erinnern')}
              </Text>
              {options.map((option) => (
                <Pressable
                  key={option.preset}
                  accessibilityRole="button"
                  accessibilityLabel={`${option.label}, ${option.when}`}
                  style={styles.tagSheetRow}
                  onPress={() => choose(option.until)}
                >
                  <Text style={styles.sheetText}>{option.label}</Text>
                  <View style={styles.fill} />
                  <Text style={styles.itemMeta}>{option.when}</Text>
                </Pressable>
              ))}
              {custom ? (
                <View style={styles.sheetMargin}>
                  <CustomSnooze onChoose={choose} />
                </View>
              ) : (
                <Pressable accessibilityRole="button" style={styles.tagSheetRow} onPress={() => setCustom(true)}>
                  <Text style={styles.sheetText}>{t('Eigener Zeitpunkt …')}</Text>
                </Pressable>
              )}
              <Text style={[styles.hint, styles.sheetMargin, { marginTop: 8 }]}>
                {props.note ?? t('Gilt nur hier: auf anderen Geräten bleibt die Nachricht im Posteingang.')}
              </Text>
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  )
}
