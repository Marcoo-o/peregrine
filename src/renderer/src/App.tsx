import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { WaxyApi } from '@shared/preloadApi'
import { useAccountsStore } from './state/accountsStore'
import { useConnectionStore } from './state/connectionStore'
import { useMailboxStore } from './state/mailboxStore'
import { useSettingsStore } from './state/settingsStore'
import AccountSetupWizard from './pages/AccountSetupWizard/AccountSetupWizard'
import Mailbox from './pages/Mailbox/Mailbox'
import Settings from './pages/Settings/Settings'
import ToastHost from './components/ToastHost'
import UnlockScreen from './pages/Unlock/UnlockScreen'
import ExternalLinkGuard from './components/ExternalLinkGuard'
import PromptDialog from './components/PromptDialog'
import IdleLock from './components/IdleLock'

declare global {
  interface Window {
    waxy: WaxyApi
  }
}

type View = 'mailbox' | 'settings'

function App(): JSX.Element {
  const { t } = useTranslation()
  const { accounts, loading, load } = useAccountsStore()
  const [showWizard, setShowWizard] = useState(false)
  const [view, setView] = useState<View>('mailbox')
  const [settingsSection, setSettingsSection] = useState<string | undefined>(undefined)
  const isUnlockWindow = window.location.hash === '#unlock'
  const [profileEncrypted, setProfileEncrypted] = useState(false)

  useEffect(() => {
    if (isUnlockWindow) return
    void load()
    // The mailbox store is created before the stored settings arrive, so the persisted sort
    // order has to be handed over once they do.
    void useSettingsStore
      .getState()
      .load()
      .then(() => {
        const { sortField, sortDirection } = useSettingsStore.getState().settings
        useMailboxStore.setState({ sort: { field: sortField, direction: sortDirection } })
      })
  }, [])

  useEffect(() => {
    if (isUnlockWindow) return
    return useConnectionStore.getState().subscribe()
  }, [])

  useEffect(() => {
    if (isUnlockWindow) return
    void window.waxy.profiles.current().then((p) => setProfileEncrypted(p?.encrypted ?? false))
  }, [])

  // The unlock window runs before any database exists, so it must not touch anything that
  // would reach for one.
  if (isUnlockWindow) return <UnlockScreen />

  if (loading) {
    return <p className="app-loading">{t('app.loading')}</p>
  }

  if (accounts.length === 0 || showWizard) {
    return (
      <AccountSetupWizard
        onCreated={() => {
          setShowWizard(false)
          setView('mailbox')
          void load()
        }}
        onCancel={() => setShowWizard(false)}
      />
    )
  }

  if (view === 'settings') {
    return (
      <div className="app-shell">
        <Settings initialSection={settingsSection} onBack={() => setView('mailbox')} onAddAccount={() => setShowWizard(true)} />
        <ToastHost />
        <PromptDialog />
      </div>
    )
  }

  return (
    <div className="app-shell">
      <Mailbox
        onOpenSettings={(section) => {
          setSettingsSection(section)
          setView('settings')
        }}
      />
      <ToastHost />
      <ExternalLinkGuard />
      <PromptDialog />
      <IdleLock enabled={profileEncrypted} />
    </div>
  )
}

export default App
