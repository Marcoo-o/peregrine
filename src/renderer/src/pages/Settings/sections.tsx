import { Activity, Bell, Briefcase, Download, Filter, Info, Keyboard, Lock, Mail, Palette, Users, type LucideIcon } from 'lucide-react'
import AboutSection from './AboutSection'
import AccountsPage from './AccountsPage'
import BackupPage from './BackupPage'
import AppearancePage from './AppearancePage'
import ContactsPage from './ContactsPage'
import DiagnosticsSection from './DiagnosticsSection'
import RulesPage from './RulesPage'
import ListsPage from './ListsPage'
import NotificationsPage from './NotificationsPage'
import SecurityPage from './SecurityPage'
import ShortcutsSection from './ShortcutsSection'

export interface SettingsSectionContext {
  onAddAccount: () => void
}

/**
 * The pages of the settings, as the prototype has them: eight, and below them what the prototype leaves out (the shortcuts, the diagnostics, the page about the application).
 *
 * The ids are the ones the older pages had where there is one (`accounts`, `shortcuts`, `filters`, `appearance`), because other places open the settings on a page by its id.
 */
export interface SettingsSection {
  id: string
  /** The key of the text in the list of pages. */
  labelKey: string
  icon: LucideIcon
  render: (context: SettingsSectionContext) => JSX.Element
}

export const SETTINGS_SECTIONS: SettingsSection[] = [
  { id: 'appearance', labelKey: 'sx.pages.appearance', icon: Palette, render: () => <AppearancePage /> },
  { id: 'lists', labelKey: 'sx.pages.lists', icon: Mail, render: () => <ListsPage /> },
  { id: 'addresses', labelKey: 'sx.pages.addresses', icon: Users, render: () => <ContactsPage /> },
  {
    id: 'security',
    labelKey: 'sx.pages.security',
    icon: Lock,
    render: () => <SecurityPage />
  },
  { id: 'notifications', labelKey: 'sx.pages.notifications', icon: Bell, render: () => <NotificationsPage /> },
  { id: 'accounts', labelKey: 'sx.pages.accounts', icon: Briefcase, render: ({ onAddAccount }) => <AccountsPage onAddAccount={onAddAccount} /> },
  { id: 'filters', labelKey: 'sx.pages.filters', icon: Filter, render: () => <RulesPage /> },
  { id: 'backup', labelKey: 'sx.pages.backup', icon: Download, render: () => <BackupPage /> }
]

/** What is not among the eight. */
export const SETTINGS_MORE: SettingsSection[] = [
  { id: 'shortcuts', labelKey: 'settings.sections.shortcuts', icon: Keyboard, render: () => <ShortcutsSection /> },
  { id: 'diagnostics', labelKey: 'settings.sections.diagnostics', icon: Activity, render: () => <DiagnosticsSection /> },
  { id: 'about', labelKey: 'settings.sections.about', icon: Info, render: () => <AboutSection /> }
]
