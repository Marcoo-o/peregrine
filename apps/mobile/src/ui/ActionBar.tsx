import { useState, useSyncExternalStore, type ReactElement } from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  addSlot,
  BAR_ACTIONS,
  BAR_CONTEXTS,
  barConfig,
  freeActions,
  MAX_SLOTS,
  moveSlot,
  removeSlot,
  type BarAction,
  type BarConfig,
  type BarContext
} from '../actionBar'
import { ActionSheet, type SheetAction } from './ActionSheet'
import { BAR_INFO, useBarControl } from './barActions'
import { Chip } from './controls'
import { Icon } from './Icon'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'
import { msg, t } from '../i18n'

type Handlers = Partial<Record<BarAction, () => void>>

/** The bar as it is now, which changes while the application runs when the user changes it. */
export function useBarConfig(): BarConfig {
  return useSyncExternalStore(barConfig.subscribe, () => barConfig.current)
}

const CONTEXT_NAMES: Record<BarContext, string> = { list: msg('Liste'), message: msg('Nachricht'), selection: msg('Auswahl') }

/**
 * The actions of a bar that are not on it, as the entries of a menu, so that nothing the user took off the bar is lost: it is under "More", with a word for each
 * rather than a picture. Only what the screen can do now is offered.
 */
export function restActions(context: BarContext, config: BarConfig, handlers: Handlers, labels: Partial<Record<BarAction, string>> = {}): SheetAction[] {
  return BAR_ACTIONS[context]
    .filter((action) => !config[context].includes(action) && handlers[action])
    .map((action) => ({ label: labels[action] ?? t(BAR_INFO[action].label), danger: action === 'delete', onPress: handlers[action] as () => void }))
}

/** The way to change the bars, which a menu of "More" offers: it comes up from the bottom, over whatever is shown. */
export function useBarCustomizer(): { open: () => void; element: ReactElement } {
  const [visible, setVisible] = useState(false)
  return { open: () => setVisible(true), element: <BarCustomizer visible={visible} onClose={() => setVisible(false)} /> }
}

/**
 * The bar of actions at the bottom, in reach of the thumb: up to four places, each a picture over a short word, the main one filled, and "More", which has what is not on the bar.
 * Which actions it has, and in which order, is the user's to change.
 */
export function ActionBar(props: {
  context: BarContext
  handlers: Handlers
  /** Which are shown as switched on: the star of a message that has one. */
  on?: Partial<Record<BarAction, boolean>>
  disabled?: Partial<Record<BarAction, boolean>>
  /** Words that differ from the usual for the moment: "Remove the mark" for the star of a message that is marked. */
  labels?: Partial<Record<BarAction, string>>
  /** What "More" opens instead of its own menu, which is where a screen has a menu already. */
  onMore?: () => void
  /** What a screen adds to the menu of "More". */
  extra?: SheetAction[]
  /** The places of the bar where it is not the user's to choose them: what a draft can do. */
  fixed?: BarAction[]
}) {
  const styles = useStyles()
  const { colors } = useTheme()
  const config = useBarConfig()
  const customizer = useBarCustomizer()
  const [menu, setMenu] = useState(false)
  const shownConfig: BarConfig = props.fixed ? { ...config, [props.context]: props.fixed } : config
  const slots = shownConfig[props.context].filter((action) => props.handlers[action]).slice(0, MAX_SLOTS)
  const rest: SheetAction[] = [
    ...restActions(props.context, shownConfig, props.handlers, props.labels),
    ...(props.extra ?? []),
    { label: t('Leiste anpassen …'), onPress: customizer.open }
  ]
  return (
    <>
      <View accessibilityRole="toolbar" accessibilityLabel={t('Aktionen')} style={styles.actionBarFloat}>
        {slots.map((action) => {
          const info = BAR_INFO[action]
          const label = props.labels?.[action] ?? t(info.label)
          const on = props.on?.[action] === true
          const disabled = props.disabled?.[action] === true
          return (
            <Pressable
              key={action}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ disabled, selected: on }}
              disabled={disabled}
              style={[styles.slot, disabled && styles.buttonDisabled]}
              onPress={props.handlers[action]}
            >
              <View style={[styles.slotIcon, info.primary && styles.slotIconPrimary, on && !info.primary && styles.slotIconOn]}>
                <Icon
                  name={info.icon}
                  size={22}
                  color={info.primary ? colors.onAccent : on ? colors.accent : colors.text}
                  fill={on && action === 'star' ? colors.accent : undefined}
                />
              </View>
              <Text style={styles.slotText} numberOfLines={1}>
                {t(info.short)}
              </Text>
            </Pressable>
          )
        })}
        <Pressable accessibilityRole="button" accessibilityLabel={t('Weitere Aktionen')} style={styles.slot} onPress={props.onMore ?? (() => setMenu(true))}>
          <View style={styles.slotIcon}>
            <Icon name="more" size={22} color={colors.text} />
          </View>
          <Text style={styles.slotText} numberOfLines={1}>
            {t('Mehr')}
          </Text>
        </Pressable>
      </View>
      <ActionSheet visible={menu} actions={rest} onClose={() => setMenu(false)} />
      {customizer.element}
    </>
  )
}

/** Where the bars are changed: one place at a time, moved to the left or right, taken away, or given back, with what is there to give. */
function BarCustomizer(props: { visible: boolean; onClose: () => void }) {
  const styles = useStyles()
  const { colors } = useTheme()
  const { bottom } = useSafeAreaInsets()
  const config = useBarConfig()
  const { save } = useBarControl()
  const [context, setContext] = useState<BarContext>('list')
  const slots = config[context]
  const change = (next: BarAction[]) => save({ ...config, [context]: next })
  return (
    <Modal transparent visible={props.visible} animationType="fade" onRequestClose={props.onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={props.onClose}>
        <Pressable style={[styles.sheet, { paddingBottom: 24 + bottom, maxHeight: '90%' }]} onPress={() => undefined}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              {t('Aktionsleiste anpassen')}
            </Text>
            <Text style={styles.hint}>
              {t('Die Leiste hat vier Plätze und „Mehr“. Was nicht auf der Leiste steht, ist unter „Mehr“, nichts geht verloren.')}
            </Text>
            <View style={styles.actions}>
              {BAR_CONTEXTS.map((name) => (
                <Chip key={name} label={t(CONTEXT_NAMES[name])} active={name === context} onPress={() => setContext(name)} />
              ))}
            </View>
            {slots.map((action, index) => (
              <View key={action} style={styles.tagSheetRow}>
                <Icon name={BAR_INFO[action].icon} size={20} color={colors.accent} />
                <Text style={[styles.sheetText, styles.fill]}>{t(BAR_INFO[action].label)}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('{name} nach links', { name: t(BAR_INFO[action].label) })}
                  disabled={index === 0}
                  style={[styles.iconButton, index === 0 && styles.buttonDisabled]}
                  onPress={() => change(moveSlot(slots, index, -1))}
                >
                  <Icon name="back" size={20} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('{name} nach rechts', { name: t(BAR_INFO[action].label) })}
                  disabled={index === slots.length - 1}
                  style={[styles.iconButton, index === slots.length - 1 && styles.buttonDisabled]}
                  onPress={() => change(moveSlot(slots, index, 1))}
                >
                  <Icon name="next" size={20} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('{name} von der Leiste nehmen', { name: t(BAR_INFO[action].label) })}
                  style={styles.iconButton}
                  onPress={() => change(removeSlot(slots, index))}
                >
                  <Icon name="close" size={20} />
                </Pressable>
              </View>
            ))}
            <Text style={styles.section}>{slots.length >= MAX_SLOTS ? t('Hinzufügen (die Leiste ist voll)') : t('Hinzufügen')}</Text>
            <View style={styles.actions}>
              {freeActions(slots, context).map((action) => (
                <Chip
                  key={action}
                  label={t(BAR_INFO[action].short)}
                  icon={BAR_INFO[action].icon}
                  active={false}
                  disabled={slots.length >= MAX_SLOTS}
                  onPress={() => change(addSlot(slots, action, context))}
                />
              ))}
            </View>
          </ScrollView>
          <Pressable accessibilityRole="button" style={styles.button} onPress={props.onClose}>
            <Text style={styles.buttonText}>{t('Fertig')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  )
}
