import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Trash2 } from 'lucide-react'
import { useSettingsStore } from '@renderer/state/settingsStore'
import { toastError } from '@renderer/state/toastStore'
import { formatBytes } from '@renderer/util/format'
import { Button, Card, Label, Line, Page, Toggle } from './SettingsUi'
import PgpSettings from './PgpSettings'
import ProfileSection from './ProfileSection'

function SecurityPage(): JSX.Element {
  const { t, i18n } = useTranslation()
  const { settings, update } = useSettingsStore()
  const [cacheBytes, setCacheBytes] = useState<number | null>(null)
  const [clearing, setClearing] = useState(false)

  useEffect(() => {
    void window.waxy.attachments.cacheInfo().then(({ sizeBytes }) => setCacheBytes(sizeBytes))
  }, [])

  async function clearCache(): Promise<void> {
    setClearing(true)
    try {
      await window.waxy.attachments.clearCache()
      setCacheBytes((await window.waxy.attachments.cacheInfo()).sizeBytes)
    } catch (err) {
      toastError(err, t('settings.clearCacheFailed'))
    } finally {
      setClearing(false)
    }
  }

  return (
    <Page title={t('sx.pages.security')} lead={t('sx.leads.security')}>
      <Card>
        <Toggle
          title={t('sx.security.links')}
          hint={t('sx.security.linksHint')}
          checked={settings.warnSuspiciousLinks}
          onChange={(warnSuspiciousLinks) => void update({ warnSuspiciousLinks })}
        />
        <Toggle
          title={t('settings.confirmAllLinks')}
          hint={t('settings.confirmAllLinksHint')}
          checked={settings.confirmAllLinks}
          onChange={(confirmAllLinks) => void update({ confirmAllLinks })}
        />
        <Toggle
          title={t('sx.security.attachments')}
          hint={t('sx.security.attachmentsHint')}
          checked={settings.warnRiskyAttachments}
          onChange={(warnRiskyAttachments) => void update({ warnRiskyAttachments })}
        />
        {/* The setting is the opposite way round: it blocks, and the line asks whether to load. */}
        <Toggle
          title={t('sx.security.images')}
          hint={t('sx.security.imagesHint')}
          checked={!settings.blockRemoteImages}
          onChange={(load) => void update({ blockRemoteImages: !load })}
        />
      </Card>

      <Label>{t('sx.labels.cache')}</Label>
      <Card>
        <Line
          title={cacheBytes == null ? '…' : cacheBytes === 0 ? t('settings.cacheEmpty') : formatBytes(cacheBytes, i18n.language)}
          hint={t('settings.attachmentCacheHint')}
        >
          <Button icon={Trash2} onClick={() => void clearCache()} disabled={clearing || !cacheBytes}>
            {t('settings.clearCache')}
          </Button>
        </Line>
      </Card>

      <Label>{t('sx.labels.profile')}</Label>
      <div className="sx-legacy">
        <ProfileSection />
      </div>

      <Label>{t('sx.labels.keys')}</Label>
      <div className="sx-legacy">
        <PgpSettings />
      </div>
    </Page>
  )
}

export default SecurityPage
