import { useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { insertLink, toggleLines, toggleWrap, type Edit, type Selection } from '../richText'
import { t } from '../i18n'
import { Icon, type IconName } from './Icon'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'

/**
 * The buttons for writing with formatting: each types the markers of `richText.ts` round the selection or before the lines it touches. A link asks for its
 * address first. What they change is handed back as the new text and the new selection, so that the cursor stays where the user was.
 *
 * They are one row of pictures that scrolls sideways, with the look at the finished text at its end; the name of each is what a screen reader says.
 */
export function FormatBar(props: {
  body: string
  selection: Selection
  previewing: boolean
  onEdit: (edit: Edit) => void
  onPreview: (on: boolean) => void
}) {
  const styles = useStyles()
  const { colors } = useTheme()
  const [linking, setLinking] = useState(false)
  const [address, setAddress] = useState('https://')
  const { body, selection } = props
  const wrap = (marker: string) => props.onEdit(toggleWrap(body, selection, marker))
  const lines = (prefix: '- ' | '> ' | '# ' | '1. ') => props.onEdit(toggleLines(body, selection, prefix))
  const valid = /^(https?:\/\/|mailto:)\S+/i.test(address.trim())

  const button = (icon: IconName, label: string, onPress: () => void, options: { active?: boolean; disabled?: boolean } = {}) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: options.active === true, disabled: options.disabled === true }}
      disabled={options.disabled}
      hitSlop={4}
      style={[styles.formatButton, options.active && styles.formatButtonActive, options.disabled && styles.buttonDisabled]}
      onPress={onPress}
    >
      <Icon name={icon} size={20} color={options.active ? colors.accent : colors.text} />
    </Pressable>
  )

  const off = props.previewing
  return (
    <View style={styles.formatStrip}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.formatRow}>
        {button('bold', t('Fett'), () => wrap('**'), { disabled: off })}
        {button('italic', t('Kursiv'), () => wrap('_'), { disabled: off })}
        {button('link', t('Link'), () => setLinking((now) => !now), { active: linking, disabled: off })}
        <View style={styles.formatGap} />
        {button('heading', t('Überschrift'), () => lines('# '), { disabled: off })}
        {button('list', t('Liste'), () => lines('- '), { disabled: off })}
        {button('listOrdered', t('Nummeriert'), () => lines('1. '), { disabled: off })}
        {button('quote', t('Zitat'), () => lines('> '), { disabled: off })}
        <View style={styles.formatGap} />
        {button('eye', t('Vorschau'), () => props.onPreview(!props.previewing), { active: props.previewing })}
      </ScrollView>
      {linking && !props.previewing ? (
        <View style={styles.linkRow}>
          <TextInput
            accessibilityLabel={t('Adresse des Links')}
            placeholder={t('Adresse des Links')}
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={styles.linkInput}
            value={address}
            onChangeText={setAddress}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !valid }}
            disabled={!valid}
            style={[styles.linkAdd, !valid && styles.buttonDisabled]}
            onPress={() => {
              props.onEdit(insertLink(body, selection, address.trim()))
              setLinking(false)
              setAddress('https://')
            }}
          >
            <Text style={styles.linkAddText}>{t('Link einfügen')}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  )
}
