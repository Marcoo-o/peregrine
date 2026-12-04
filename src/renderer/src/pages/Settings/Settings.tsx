import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import Seal from '@renderer/components/Seal'
import { SETTINGS_MORE, SETTINGS_SECTIONS, type SettingsSection } from './sections'

interface SettingsProps {
  /** The page to open on; the first one when it is not given. */
  initialSection?: string
  onBack: () => void
  onAddAccount: () => void
}

const ALL = [...SETTINGS_SECTIONS, ...SETTINGS_MORE]

function Settings({ initialSection, onBack, onAddAccount }: SettingsProps): JSX.Element {
  const { t } = useTranslation()
  const [activeId, setActiveId] = useState(ALL.some((section) => section.id === initialSection) ? (initialSection as string) : ALL[0].id)
  const active = ALL.find((section) => section.id === activeId) ?? ALL[0]

  const item = (section: SettingsSection): JSX.Element => {
    const Icon = section.icon
    return (
      <button
        key={section.id}
        className={section.id === active.id ? 'sx-nav-item on' : 'sx-nav-item'}
        aria-current={section.id === active.id ? 'page' : undefined}
        onClick={() => setActiveId(section.id)}
      >
        <Icon size={18} strokeWidth={1.75} />
        {t(section.labelKey)}
      </button>
    )
  }

  return (
    <div className="sx-shell">
      {/* The same strip as in the mailbox: the window has no title bar of its own, and the buttons of Windows are at the right. */}
      <header className="sx-topbar">
        <div className="brand">
          <Seal />
          <span>Waxy</span>
        </div>
      </header>

      <nav className="sx-nav" aria-label={t('sx.nav')}>
        <button className="sx-back" onClick={onBack}>
          <ArrowLeft size={16} strokeWidth={2} />
          {t('sx.back')}
        </button>
        <div className="sx-nav-label">{t('sx.nav')}</div>
        {SETTINGS_SECTIONS.map(item)}
        <div className="sx-nav-label">{t('sx.more')}</div>
        {SETTINGS_MORE.map(item)}
      </nav>

      <div className="sx-scroll">{active.render({ onAddAccount })}</div>
    </div>
  )
}

export default Settings
