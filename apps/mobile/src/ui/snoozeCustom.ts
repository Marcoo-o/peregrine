import { language, msg, t } from '../i18n'
/** A day that can be chosen for a moment of one's own, from today on. */
export interface SnoozeDay {
  /** The start of the day. */
  start: Date
  label: string
}

/** How many days ahead can be chosen: two weeks, which is as far as a thing put aside is still a thing put aside. */
export const SNOOZE_DAYS = 14

/**
 * What is offered first: the next full hour today, and the morning of tomorrow when that is not today any more. The day is
 * given as how many days from today, which is the place of it among the days that can be chosen.
 */
export function defaultMoment(now: Date): { dayIndex: number; time: string } {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1)
  if (next.getDate() !== now.getDate()) return { dayIndex: 1, time: '08:00' }
  return { dayIndex: 0, time: `${String(next.getHours()).padStart(2, '0')}:00` }
}

const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate())

/** The days that can be chosen, today first, with how each is called: today and tomorrow by name, the rest by the day. */
export function snoozeDays(now: Date, count: number = SNOOZE_DAYS): SnoozeDay[] {
  const today = startOfDay(now)
  return Array.from({ length: count }, (_, offset) => {
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset)
    const label =
      offset === 0 ? t('Heute') : offset === 1 ? t('Morgen') : start.toLocaleDateString(language.locale, { weekday: 'short', day: 'numeric', month: 'numeric' })
    return { start, label }
  })
}

/**
 * Reads a time of day as it is typed: `8`, `8:30`, `08:30`, `8.30` and `0830` all come to a time, and what has no hour
 * or minute in it, or has too many, does not. Returns the minutes since midnight, or undefined for what is no time.
 */
export function parseTime(text: string): number | undefined {
  const typed = text.trim()
  const match = /^(\d{1,2})(?:[:.](\d{2}))?$/.exec(typed) ?? /^(\d{2})(\d{2})$/.exec(typed)
  if (!match) return undefined
  const hours = Number(match[1])
  const minutes = match[2] === undefined ? 0 : Number(match[2])
  if (hours > 23 || minutes > 59) return undefined
  return hours * 60 + minutes
}

/**
 * Reads a day as it is typed, the day first: `24.12.`, `24.12`, `24/12`, `24.12.27`, `24.12.2027` and `2027-12-24`. Without a year it is the next such day,
 * which is this year's unless that has passed. What is no day of the calendar (the 31st of June) does not come to a day. Returns the start of it.
 */
export function parseDay(text: string, now: Date): Date | undefined {
  const typed = text.trim()
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(typed)
  const dotted = /^(\d{1,2})[./](\d{1,2})(?:[./](\d{2}|\d{4})?)?$/.exec(typed)
  if (!iso && !dotted) return undefined
  const day = Number(iso ? iso[3] : dotted![1])
  const month = Number(iso ? iso[2] : dotted![2])
  const written = iso ? iso[1] : dotted![3]
  const today = startOfDay(now)
  let year = written === undefined ? today.getFullYear() : written.length === 2 ? 2000 + Number(written) : Number(written)
  let found = new Date(year, month - 1, day)
  if (written === undefined && found < today) {
    year += 1
    found = new Date(year, month - 1, day)
  }
  const real = found.getFullYear() === year && found.getMonth() === month - 1 && found.getDate() === day
  return real ? found : undefined
}

/** The moment of a time of day, in minutes since midnight, on a day, in epoch milliseconds. */
export function momentOn(day: Date, minutes: number): number {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(minutes / 60), minutes % 60).getTime()
}

/**
 * The moment that was chosen, or why there is none: a time that is no time, or a moment that is not ahead of now, which
 * would bring the message back before it had gone.
 */
export function customMoment(
  day: Date,
  timeText: string,
  now: Date
): { ok: true; until: number } | { ok: false; reason: 'time' | 'past' } {
  const minutes = parseTime(timeText)
  if (minutes === undefined) return { ok: false, reason: 'time' }
  const until = momentOn(day, minutes)
  return until > now.getTime() ? { ok: true, until } : { ok: false, reason: 'past' }
}

/** What is said under the time when there is no moment, in the words of the sheet. */
export const CUSTOM_REASONS: Record<'day' | 'time' | 'past', string> = {
  day: msg('Das Datum versteht das Handy so nicht. Zum Beispiel 24.12. oder 2026-12-24.'),
  time: msg('Die Uhrzeit versteht das Handy so nicht. Zum Beispiel 8:30 oder 14.15.'),
  past: msg('Dieser Zeitpunkt ist schon vorbei.')
}
