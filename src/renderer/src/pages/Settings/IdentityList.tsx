import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, X } from 'lucide-react'
import type { Identity } from '@waxy/core/types'
import { toastError, toastInfo } from '@renderer/state/toastStore'
import { Button } from './SettingsUi'

/**
 * The sender addresses of one account, as lines under its card.
 *
 * All of them send over the same server; what changes is the From line. Providers accept that for addresses that belong to the mailbox, which is what an alias is, and refuse
 * it for anything else, so nothing here checks: the server decides.
 */
function IdentityList({ accountId }: { accountId: string }): JSX.Element {
  const { t } = useTranslation()
  const [identities, setIdentities] = useState<Identity[]>([])
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [signature, setSignature] = useState('')

  async function reload(): Promise<void> {
    setIdentities(await window.waxy.identities.list(accountId))
  }

  useEffect(() => {
    void reload()
  }, [accountId])

  async function add(): Promise<void> {
    if (!email.includes('@')) return
    try {
      await window.waxy.identities.create({ accountId, displayName: name.trim(), emailAddress: email.trim(), signature })
      setName('')
      setEmail('')
      setSignature('')
      setAdding(false)
      await reload()
    } catch (err) {
      toastError(err, t('settings.identityAddFailed'))
    }
  }

  async function remove(identity: Identity): Promise<void> {
    if (!window.confirm(t('settings.confirmRemoveIdentity', { address: identity.emailAddress }))) return
    const { removed } = await window.waxy.identities.delete(identity.id)
    // The last identity of an account is kept: without one the account could not send at all.
    if (!removed) toastInfo(t('settings.identityLastKept'))
    await reload()
  }

  return (
    <div className="sx-ids">
      <h3>{t('sx.accounts.senders')}</h3>
      <p>{t('sx.accounts.sendersHint')}</p>

      {identities.map((identity) => {
        const firstLine = identity.signature
          .split('\n')
          .find((line) => line.trim() !== '')
          ?.trim()
        return (
          <div className="sx-id" key={identity.id}>
            <div className="sx-id-text">
              <span>
                <b>{identity.displayName ? `${identity.displayName} <${identity.emailAddress}>` : identity.emailAddress}</b>
                {identity.isDefault && <span className="sx-badge sx-id-default">{t('sx.accounts.default')}</span>}
              </span>
              <small>{firstLine ? t('sx.accounts.signature', { text: firstLine }) : t('sx.accounts.noSignature')}</small>
            </div>
            {!identity.isDefault && (
              <Button
                kind="ghost"
                onClick={async () => {
                  await window.waxy.identities.setDefault(identity.id)
                  await reload()
                }}
              >
                {t('sx.accounts.makeDefault')}
              </Button>
            )}
            <button
              type="button"
              className="sx-icon-btn"
              aria-label={t('settings.identityRemove')}
              title={t('settings.identityRemove')}
              onClick={() => void remove(identity)}
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        )
      })}

      {adding ? (
        <div className="sx-id-form">
          <input autoFocus placeholder={t('settings.identityName')} value={name} onChange={(event) => setName(event.target.value)} />
          <input type="email" placeholder={t('settings.identityEmail')} value={email} onChange={(event) => setEmail(event.target.value)} />
          <textarea rows={3} placeholder={t('settings.identitySignature')} value={signature} onChange={(event) => setSignature(event.target.value)} />
          <div className="sx-actions">
            <Button onClick={() => setAdding(false)}>{t('compose.cancel')}</Button>
            <Button kind="primary" disabled={!email.includes('@')} onClick={() => void add()}>
              {t('settings.identityAdd')}
            </Button>
          </div>
        </div>
      ) : (
        <button type="button" className="sx-id-add" onClick={() => setAdding(true)}>
          <Plus size={16} strokeWidth={1.9} />
          {t('sx.accounts.addSender')}
        </button>
      )}
    </div>
  )
}

export default IdentityList
