import { useMemo, useState } from 'react'
import { ScrollView, Text, TextInput } from 'react-native'
import { Button, Chip } from './controls'
import { momentText } from './snoozeText'
import { CUSTOM_REASONS, customMoment, defaultMoment, parseDay, snoozeDays } from './snoozeCustom'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'
import { t } from '../i18n'

/**
 * A moment of one's own to put a message aside until: today, tomorrow or a day of one's own that is typed, and a time of day, for what the presets
 * do not come to. What is chosen is said in words as it is typed, and the button is there when it is a moment ahead.
 * Read when it is opened, so that "today" is the day it is opened.
 */
export function CustomSnooze(props: { onChoose: (until: number) => void }) {
  const styles = useStyles()
  const { colors } = useTheme()
  const opened = useMemo(() => new Date(), [])
  // Today and tomorrow are one tap; every other day is the third, "a day of my own", which asks for the date.
  const days = useMemo(() => snoozeDays(opened, 2), [opened])
  const first = useMemo(() => defaultMoment(opened), [opened])
  const [dayIndex, setDayIndex] = useState(first.dayIndex)
  const [time, setTime] = useState(first.time)
  const [dayText, setDayText] = useState('')
  const ownDay = dayIndex === days.length
  // Judged against the clock of now and not of when the sheet was opened: a minute may have passed since.
  const day = ownDay ? parseDay(dayText, opened) : days[dayIndex].start
  const moment = day ? customMoment(day, time, new Date()) : ({ ok: false, reason: 'day' } as const)
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {days.map((day, index) => (
          <Chip key={day.start.getTime()} label={day.label} active={index === dayIndex} onPress={() => setDayIndex(index)} />
        ))}
        <Chip label={t('Eigener Tag')} active={ownDay} onPress={() => setDayIndex(days.length)} />
      </ScrollView>
      {ownDay ? (
        <TextInput
          accessibilityLabel={t('Datum')}
          autoFocus
          style={styles.input}
          placeholder={t('Datum, zum Beispiel 24.12.')}
          placeholderTextColor={colors.muted}
          value={dayText}
          onChangeText={setDayText}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
      ) : null}
      <TextInput
        accessibilityLabel={t('Uhrzeit')}
        style={styles.input}
        placeholder={t('Uhrzeit, zum Beispiel 8:30')}
        placeholderTextColor={colors.muted}
        value={time}
        onChangeText={setTime}
        keyboardType="numbers-and-punctuation"
        maxLength={5}
      />
      <Text style={styles.hint}>{moment.ok ? t('Zurück am {n}', { n: momentText(moment.until) }) : t(CUSTOM_REASONS[moment.reason])}</Text>
      <Button label={t('Erinnern')} disabled={!moment.ok} onPress={() => moment.ok && props.onChoose(moment.until)} />
    </>
  )
}
