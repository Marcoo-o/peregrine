import { useTranslation } from 'react-i18next'
import { Info } from 'lucide-react'
import { Card, Label, Line, Note, Page } from './SettingsUi'

/**
 * The backup page. The desktop has no backup file yet (the format is shared in `@waxy/core/backupFormat` and the phone writes it), and a page that offered a button
 * for it would promise what nothing does. So it says so, and names what can be saved today.
 */
function BackupPage(): JSX.Element {
  const { t } = useTranslation()
  return (
    <Page title={t('sx.pages.backup')} lead={t('sx.leads.backup')}>
      <Note icon={Info}>{t('sx.backup.soon')}</Note>
      <Label>{t('sx.backup.today')}</Label>
      <Card>
        <Line title={t('sx.backup.contacts')} />
        <Line title={t('sx.backup.keys')} />
      </Card>
    </Page>
  )
}

export default BackupPage
