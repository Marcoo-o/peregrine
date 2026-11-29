import { createContext, useContext, useSyncExternalStore } from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DENSITIES, FONT_SCALES, fontScale, type FontScale, type Look } from '../appearance'
import { t } from '../i18n'
import { Chip, SwitchRow } from './controls'
import { useStyles } from './useStyles'
import { useLook } from './useTheme'

/** What the sheet can ask of the application: to keep a change and have it in force, which is done without leaving the list. */
export interface ViewControl {
  setLook: (change: Partial<Look>) => void
  setFontScale: (scale: FontScale) => void
  setShowPreview: (on: boolean) => void
}

export const ViewControlContext = createContext<ViewControl>({ setLook: () => undefined, setFontScale: () => undefined, setShowPreview: () => undefined })

/**
 * How a list looks, one tap from the list: whether it is grouped by time, whether the first of the text is under the subjects, how close the lines are and how large
 * the text is. They are the settings of the settings screen, kept in the same place, and in force at once so that the list behind the sheet shows what they do.
 */
export function ViewSheet(props: { visible: boolean; showPreview: boolean; onClose: () => void }) {
  const styles = useStyles()
  const { bottom } = useSafeAreaInsets()
  const look = useLook()
  const control = useContext(ViewControlContext)
  const scale = useSyncExternalStore(fontScale.subscribe, () => fontScale.scale)
  return (
    <Modal transparent visible={props.visible} animationType="fade" onRequestClose={props.onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={props.onClose}>
        <Pressable style={[styles.sheet, { paddingBottom: 24 + bottom, maxHeight: '90%' }]} onPress={() => undefined}>
          <ScrollView contentContainerStyle={styles.protectSheet}>
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              {t('Ansicht')}
            </Text>
            <SwitchRow
              label={t('Nach Zeit gruppieren')}
              hint={t('Heute, Gestern, Diese Woche, Dieser Monat')}
              value={look.groupByTime}
              onChange={(groupByTime) => control.setLook({ groupByTime })}
            />
            <SwitchRow label={t('Text unter dem Betreff zeigen')} value={props.showPreview} onChange={control.setShowPreview} />
            <Text style={styles.fieldLabel}>{t('Abstand in den Listen')}</Text>
            <View style={styles.actions}>
              {DENSITIES.map((choice) => (
                <Chip key={choice.density} label={t(choice.label)} active={look.density === choice.density} onPress={() => control.setLook({ density: choice.density })} />
              ))}
            </View>
            <Text style={styles.fieldLabel}>{t('Schriftgröße')}</Text>
            <View style={styles.actions}>
              {FONT_SCALES.map((choice) => (
                <Chip key={choice.scale} label={t(choice.label)} active={scale === choice.scale} onPress={() => control.setFontScale(choice.scale)} />
              ))}
            </View>
          </ScrollView>
          <Pressable accessibilityRole="button" style={[styles.button, { marginHorizontal: 16 }]} onPress={props.onClose}>
            <Text style={styles.buttonText}>{t('Fertig')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  )
}
