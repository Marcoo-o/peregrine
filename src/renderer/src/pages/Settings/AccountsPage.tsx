import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Download, Pencil, Plus, Trash2 } from 'lucide-react'
import type { AccountSummary, ConnectionState, SecureMode } from '@waxy/core/types'
import { useAccountsStore } from '@renderer/state/accountsStore'
import { useConnectionStore } from '@renderer/state/connectionStore'
import AccountEditor from './AccountEditor'
import IdentityList from './IdentityList'
import { Badge, Button, Card, Page } from './SettingsUi'
import ThunderbirdImport from './ThunderbirdImport'

interface AccountsPageProps {
  onAddAccount: () => void
}

const SECURITY_NAMES: Record<SecureMode, string> = { tls: 'TLS', starttls: 'STARTTLS', none: '–' }

/** What the badge says of a connection: only a connection that stands is a green one. */
function badgeOf(state: ConnectionState | undefined): { kind: 'ok' | 'warn'; key: string } {
  if (state === 'connected') return { kind: 'ok', key: 'connected' }
  return { kind: 'warn', key: state ?? 'connecting' }
}

function AccountsPage({ onAddAccount }: AccountsPageProps): JSX.Element {
  const { t } = useTranslation()
  const { accounts, load } = useAccountsStore()
  const states = useConnectionStore((s) => s.states)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [infoId, setInfoId] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  const editing = accounts.find((account) => account.id === editingId)

  async function remove(account: AccountSummary): Promise<void> {
    if (!window.confirm(t('settings.confirmRemoveAccount'))) return
    await window.waxy.accounts.remove(account.id)
    void load()
  }

  if (editing) {
    return (
      <Page
        title={editing.displayName || editing.emailAddress}
        lead={editing.emailAddress}
        action={
          <Button icon={ArrowLeft} onClick={() => setEditingId(null)}>
            {t('sx.pages.accounts')}
          </Button>
        }
      >
        <div className="sx-legacy">
          <AccountEditor
            account={editing}
            onDone={() => {
              setEditingId(null)
              void load()
            }}
          />
        </div>
      </Page>
    )
  }

  return (
    <Page
      title={t('sx.pages.accounts')}
      lead={t('sx.accounts.lead')}
      action={
        <Button kind="primary" icon={Plus} onClick={onAddAccount}>
          {t('sx.accounts.add')}
        </Button>
      }
    >
      {accounts.map((account) => {
        const badge = badgeOf(states[account.id])
        const name = account.displayName || account.emailAddress
        return (
          <Card key={account.id} className="sx-acc">
            <div className="sx-acc-head">
              <span className="sx-tile" style={{ background: account.color }}>
                {Array.from(name.trim())[0]?.toUpperCase() ?? '?'}
              </span>
              <div className="sx-acc-name">
                <span>
                  <b>{name}</b>
                  <Badge kind={badge.kind}>{t(`settings.connectionState.${badge.key}`)}</Badge>
                  <button
                    type="button"
                    className="sx-info"
                    aria-expanded={infoId === account.id}
                    aria-label={t('sx.accounts.info')}
                    title={t('sx.accounts.info')}
                    onClick={() => setInfoId(infoId === account.id ? null : account.id)}
                  >
                    i
                  </button>
                </span>
                <small>{account.emailAddress}</small>
              </div>
              <div className="sx-acc-ops">
                <Button icon={Pencil} onClick={() => setEditingId(account.id)}>
                  {t('sx.accounts.edit')}
                </Button>
                <Button kind="danger" icon={Trash2} onClick={() => void remove(account)}>
                  {t('sx.accounts.remove')}
                </Button>
              </div>
              {infoId === account.id && (
                <div className="sx-srvbox">
                  <b>{t('sx.accounts.incoming')}</b>
                  <dl>
                    <dt>{t('sx.accounts.user')}</dt>
                    <dd>{account.imapUsername}</dd>
                    <dt>Server</dt>
                    <dd>
                      {account.imapHost}:{account.imapPort}
                    </dd>
                    <dt>{t('sx.accounts.encryption')}</dt>
                    <dd>{SECURITY_NAMES[account.imapSecure]}</dd>
                  </dl>
                  <b className="sx-srvbox-second">{t('sx.accounts.outgoing')}</b>
                  <dl>
                    <dt>{t('sx.accounts.user')}</dt>
                    <dd>{account.smtpUsername}</dd>
                    <dt>Server</dt>
                    <dd>
                      {account.smtpHost}:{account.smtpPort}
                    </dd>
                    <dt>{t('sx.accounts.encryption')}</dt>
                    <dd>{SECURITY_NAMES[account.smtpSecure]}</dd>
                  </dl>
                </div>
              )}
            </div>
            <IdentityList accountId={account.id} />
          </Card>
        )
      })}

      <div className="sx-actions">
        <Button kind="ghost" icon={Download} onClick={() => setImporting(true)}>
          {t('settings.importFromThunderbird')}
        </Button>
      </div>

      {importing && (
        <ThunderbirdImport
          existingAddresses={accounts.map((account) => account.emailAddress)}
          onClose={() => setImporting(false)}
          onImported={() => void load()}
        />
      )}
    </Page>
  )
}

export default AccountsPage
