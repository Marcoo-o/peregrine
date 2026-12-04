import { useTranslation } from 'react-i18next'
import { parseMutedAccounts, serializeMutedAccounts } from '@waxy/core/notificationPolicy'
import { useAccountsStore } from '@renderer/state/accountsStore'
import { useSettingsStore } from '@renderer/state/settingsStore'
import { Card, Choice, Label, Line, Page, Toggle } from './SettingsUi'

/** What switching quiet hours on means before anything is adjusted. */
const DEFAULT_QUIET = { from: '22:00', to: '07:00' }

/** Minutes between the rounds that look at every folder; 0 switches them off. */
const FETCH_MINUTES = [0, 5, 10, 30, 60]

function NotificationsPage(): JSX.Element {
  const { t } = useTranslation()
  const { settings, update } = useSettingsStore()
  const { accounts } = useAccountsStore()

  const muted = parseMutedAccounts(settings.notificationMutedAccounts)
  const quietOn = settings.notificationQuietFrom !== '' && settings.notificationQuietTo !== ''
  const off = !settings.notificationsEnabled

  const setMuted = (accountId: string, silent: boolean): void => {
    const next = silent ? [...muted, accountId] : muted.filter((id) => id !== accountId)
    void update({ notificationMutedAccounts: serializeMutedAccounts(next) })
  }

  return (
    <Page title={t('sx.pages.notifications')} lead={t('sx.leads.notifications')}>
      <Card>
        <Toggle
          title={t('settings.notifications')}
          checked={settings.notificationsEnabled}
          onChange={(notificationsEnabled) => void update({ notificationsEnabled })}
        />
        <Toggle
          title={t('notifications.preview')}
          hint={t('notifications.previewHint')}
          checked={settings.notificationPreview}
          disabled={off}
          onChange={(notificationPreview) => void update({ notificationPreview })}
        />
        <Toggle
          title={t('notifications.quiet')}
          hint={t('notifications.quietHint')}
          checked={quietOn}
          disabled={off}
          // Switching on writes the usual night window and not an empty pair: a range that is not set would silence nothing and look broken.
          onChange={(on) =>
            void update(
              on ? { notificationQuietFrom: DEFAULT_QUIET.from, notificationQuietTo: DEFAULT_QUIET.to } : { notificationQuietFrom: '', notificationQuietTo: '' }
            )
          }
        />
        {quietOn && (
          <Line title={t('notifications.quietFrom')}>
            <input
              type="time"
              className="sx-time"
              disabled={off}
              value={settings.notificationQuietFrom}
              onChange={(event) => void update({ notificationQuietFrom: event.target.value })}
            />
            <span className="sx-val">{t('notifications.quietTo')}</span>
            <input
              type="time"
              className="sx-time"
              disabled={off}
              value={settings.notificationQuietTo}
              onChange={(event) => void update({ notificationQuietTo: event.target.value })}
            />
          </Line>
        )}
      </Card>

      {accounts.length > 1 && (
        <>
          <Label>{t('notifications.perAccount')}</Label>
          <Card>
            {accounts.map((account) => (
              <Toggle
                key={account.id}
                title={account.displayName || account.emailAddress}
                hint={account.emailAddress}
                checked={!muted.includes(account.id)}
                disabled={off}
                onChange={(on) => setMuted(account.id, !on)}
              />
            ))}
          </Card>
        </>
      )}

      <Label>{t('sx.labels.fetch')}</Label>
      <Choice
        fit
        label={t('sx.labels.fetch')}
        value={String(settings.syncIntervalMinutes)}
        options={FETCH_MINUTES.map((minutes) => ({
          value: String(minutes),
          label: minutes === 0 ? t('sx.off') : minutes === 60 ? t('sx.hour') : t('sx.minutes', { count: minutes })
        }))}
        onChange={(value) => void update({ syncIntervalMinutes: Number(value) })}
      />
      <p className="sx-lead">{t('settings.syncIntervalHint')}</p>
    </Page>
  )
}

export default NotificationsPage
