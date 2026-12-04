import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BookUser, ClipboardPaste, Download, Globe, KeyRound, Plus, Trash2, Upload } from 'lucide-react'
import type { Contact, ContactKeyInfo } from '@waxy/core/types'
import { askForText } from '@renderer/state/promptStore'
import { toastError } from '@renderer/state/toastStore'
import { errorText } from '@renderer/util/errorText'
import { Badge, Button, Card, Label, Note, Page, Sheet } from './SettingsUi'

/** The address book: a card of contacts with the state of their keys, and the ways in and out. */
function ContactsPage(): JSX.Element {
  const { t } = useTranslation()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [keyFingerprints, setKeyFingerprints] = useState<Record<string, string>>({})
  /** Where each key came from. A fingerprint alone says nothing about what it is worth. */
  const [keyInfos, setKeyInfos] = useState<Record<string, ContactKeyInfo>>({})
  /** How many keys each contact holds; more than one means older ones are kept. */
  const [ringSizes, setRingSizes] = useState<Record<string, number>>({})
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [busyContactId, setBusyContactId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function reload(): Promise<void> {
    const [contactList, fingerprints, keys] = await Promise.all([
      window.waxy.contacts.list(),
      window.waxy.pgp.contactKeyFingerprints(),
      window.waxy.pgp.listContactKeys()
    ])
    setContacts(contactList)
    setKeyFingerprints(fingerprints)
    setKeyInfos(Object.fromEntries(keys.map((key) => [key.contactId, key])))
    // Only asked for where there is a key at all. A contact without one has no ring.
    const rings = await Promise.all(
      keys.map(async (key) => {
        const ring = await window.waxy.pgp.contactKeyRing({ contactId: key.contactId })
        return [key.contactId, ring.length] as const
      })
    )
    setRingSizes(Object.fromEntries(rings))
  }

  useEffect(() => {
    void reload()
  }, [])

  async function add(): Promise<void> {
    if (!email.trim()) return
    await window.waxy.contacts.create(name.trim(), email.trim())
    setName('')
    setEmail('')
    setAdding(false)
    await reload()
  }

  async function remove(contactId: string): Promise<void> {
    await window.waxy.contacts.delete(contactId)
    await reload()
  }

  async function pasteKey(contactId: string): Promise<void> {
    const armored = await askForText({ title: t('settings.pastePgpKey'), multiline: true, placeholder: '-----BEGIN PGP PUBLIC KEY BLOCK-----' })
    if (!armored) return
    try {
      await window.waxy.pgp.setContactPublicKey({ contactId, publicKeyArmored: armored })
      await reload()
    } catch (err) {
      toastError(err, t('settings.pastePgpKey'))
    }
  }

  async function discoverKey(contact: Contact): Promise<void> {
    setBusyContactId(contact.id)
    setNotice(null)
    try {
      // The same lookup the reading pane uses, so a key gets the same recorded origin no matter where it was fetched from.
      const result = await window.waxy.pgp.discoverForAddress({ email: contact.email, name: contact.name })
      setNotice(result.found && result.key ? t('settings.pgpKeyFound', { source: t(`pgpKey.sourceShort.${result.key.source}`) }) : t('settings.pgpKeyNotFound'))
      if (result.found) await reload()
    } catch (err) {
      setNotice(errorText(err))
    } finally {
      setBusyContactId(null)
    }
  }

  async function removeKey(contactId: string): Promise<void> {
    await window.waxy.pgp.deleteContactKey(contactId)
    await reload()
  }

  async function importVCard(): Promise<void> {
    try {
      const result = await window.waxy.contacts.importVCard()
      // Null means the file dialog was dismissed, which is not worth a message.
      if (!result) return
      setNotice(t('settings.vcardImported', result))
      await reload()
    } catch (err) {
      toastError(err, t('settings.importVCard'))
    }
  }

  async function importThunderbird(): Promise<void> {
    try {
      const result = await window.waxy.contacts.importThunderbird()
      setNotice(result ? t('settings.vcardImported', result) : t('settings.thunderbirdNoProfile'))
      if (result) await reload()
    } catch (err) {
      toastError(err, t('settings.importThunderbirdContacts'))
    }
  }

  async function exportVCard(): Promise<void> {
    try {
      const result = await window.waxy.contacts.exportVCard()
      if (!result) return
      setNotice(t('settings.vcardExported', { count: result.count, path: result.savedPath }))
    } catch (err) {
      toastError(err, t('settings.exportVCard'))
    }
  }

  return (
    <Page
      title={t('sx.pages.addresses')}
      lead={t('sx.leads.addresses')}
      action={
        <Button kind="primary" icon={Plus} onClick={() => setAdding(true)}>
          {t('sx.contacts.new')}
        </Button>
      }
    >
      {/* Above the list rather than below it: an address book that has filled itself in over a year is hundreds of rows long, and a button under all of them is a button nobody finds. */}
      <div className="sx-actions sx-actions-start">
        <Button icon={Upload} onClick={() => void importVCard()}>
          {t('settings.importVCard')}
        </Button>
        <Button icon={Download} onClick={() => void exportVCard()} disabled={contacts.length === 0}>
          {t('settings.exportVCard')}
        </Button>
        <Button icon={BookUser} onClick={() => void importThunderbird()}>
          {t('settings.importThunderbirdContacts')}
        </Button>
      </div>
      <Note>{t('settings.vcardHint')}</Note>
      {notice && <Note icon={KeyRound}>{notice}</Note>}

      <Label>{t('sx.contacts.count', { count: contacts.length })}</Label>
      {contacts.length === 0 ? (
        <Note>{t('sx.contacts.none')}</Note>
      ) : (
        <Card>
          {contacts.map((contact) => {
            const fingerprint = keyFingerprints[contact.id]
            const info = keyInfos[contact.id]
            const shown = contact.name || contact.email
            return (
              <div className="sx-contact" key={contact.id}>
                <span className="sx-avatar" aria-hidden="true">
                  {Array.from(shown.trim())[0]?.toUpperCase() ?? '?'}
                </span>
                <div className="sx-contact-text">
                  <span>
                    <b>{shown}</b>
                    {fingerprint && (
                      <Badge kind="ok">
                        <KeyRound size={11} strokeWidth={2.2} /> {t('sx.contacts.key')}
                      </Badge>
                    )}
                  </span>
                  <small>{fingerprint ? `${contact.email} · ${fingerprint.slice(-16)}` : contact.email}</small>
                  {info && (
                    <small>
                      {t(`pgpKey.source.${info.source}`)}
                      {info.updatedAt ? ` · ${info.updatedAt}` : ''}
                    </small>
                  )}
                  {/* Retired keys are not clutter: a signature can only be checked against the key that made it, so an older one keeps old mail verifiable. */}
                  {(ringSizes[contact.id] ?? 0) > 1 && (
                    <small title={t('settings.pgpContactRingHint')}>{t('settings.pgpContactRing', { count: ringSizes[contact.id] - 1 })}</small>
                  )}
                </div>
                <div className="sx-rule-ops">
                  {fingerprint ? (
                    <button
                      type="button"
                      className="sx-icon-btn"
                      onClick={() => void removeKey(contact.id)}
                      aria-label={t('settings.pgpRemoveContactKey')}
                      title={t('settings.pgpRemoveContactKey')}
                    >
                      <KeyRound size={16} strokeWidth={1.75} />
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="sx-icon-btn"
                        onClick={() => void discoverKey(contact)}
                        disabled={busyContactId === contact.id}
                        aria-label={t('settings.pgpLookupKey')}
                        title={t('settings.pgpLookupKey')}
                      >
                        <Globe size={16} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        className="sx-icon-btn"
                        onClick={() => void pasteKey(contact.id)}
                        aria-label={t('settings.pastePgpKey')}
                        title={t('settings.pastePgpKey')}
                      >
                        <ClipboardPaste size={16} strokeWidth={1.75} />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="sx-icon-btn"
                    onClick={() => void remove(contact.id)}
                    aria-label={t('settings.deleteContact')}
                    title={t('settings.deleteContact')}
                  >
                    <Trash2 size={16} strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            )
          })}
        </Card>
      )}

      {adding && (
        <Sheet
          title={t('sx.contacts.new')}
          onClose={() => setAdding(false)}
          footer={
            <>
              <Button kind="ghost" onClick={() => setAdding(false)}>
                {t('compose.cancel')}
              </Button>
              <Button kind="primary" disabled={!email.trim()} onClick={() => void add()}>
                {t('settings.addContact')}
              </Button>
            </>
          }
        >
          <div className="sx-form">
            <label htmlFor="sx-contact-name">{t('settings.contactName')}</label>
            <input id="sx-contact-name" className="sx-in" autoFocus value={name} onChange={(event) => setName(event.target.value)} />
            <label htmlFor="sx-contact-email">{t('settings.contactEmail')}</label>
            <input
              id="sx-contact-email"
              className="sx-in"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void add()
              }}
            />
          </div>
        </Sheet>
      )}
    </Page>
  )
}

export default ContactsPage
