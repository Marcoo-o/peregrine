import { createContext, useContext } from 'react'
import type { BarAction, BarConfig } from '../actionBar'
import { msg } from '../i18n'
import type { IconName } from './Icon'

/** What each place of the bar looks like: its picture, its words for a screen reader and for a menu, a short word under the picture, and whether it is the main thing. */
export const BAR_INFO: Record<BarAction, { icon: IconName; label: string; short: string; primary?: boolean }> = {
  search: { icon: 'search', label: msg('Suchen'), short: msg('Suchen') },
  refresh: { icon: 'refresh', label: msg('Aktualisieren'), short: msg('Laden') },
  filter: { icon: 'filter', label: msg('Filtern und sortieren'), short: msg('Filter') },
  view: { icon: 'sliders', label: msg('Ansicht ändern'), short: msg('Ansicht') },
  compose: { icon: 'compose', label: msg('Neue Nachricht'), short: msg('Schreiben'), primary: true },
  settings: { icon: 'settings', label: msg('Einstellungen'), short: msg('Optionen') },
  reply: { icon: 'reply', label: msg('Antworten'), short: msg('Antworten'), primary: true },
  replyAll: { icon: 'replyAll', label: msg('Allen antworten'), short: msg('Allen') },
  forward: { icon: 'forward', label: msg('Weiterleiten'), short: msg('Weiter') },
  archive: { icon: 'archive', label: msg('Archivieren'), short: msg('Archiv') },
  star: { icon: 'star', label: msg('Markieren'), short: msg('Markieren') },
  delete: { icon: 'trash', label: msg('Löschen'), short: msg('Löschen') },
  read: { icon: 'read', label: msg('Als gelesen markieren'), short: msg('Gelesen') },
  unread: { icon: 'unread', label: msg('Als ungelesen markieren'), short: msg('Ungelesen') },
  tag: { icon: 'tag', label: msg('Tags vergeben'), short: msg('Tags') },
  snooze: { icon: 'snoozed', label: msg('Später erinnern'), short: msg('Später') },
  junk: { icon: 'junk', label: msg('Als Spam markieren'), short: msg('Spam') }
}

/** What the screens can ask of whatever keeps the bar, which is the application: to keep a bar the user changed. */
export interface BarControl {
  save: (config: BarConfig) => void
}

export const BarControlContext = createContext<BarControl>({ save: () => undefined })

export const useBarControl = (): BarControl => useContext(BarControlContext)
