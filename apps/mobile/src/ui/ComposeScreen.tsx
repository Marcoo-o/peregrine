import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BackHandler, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { ComposeState } from '../app/screens'
import { formatSize } from '../attachmentText'
import { withContact, type Contact } from '../contacts'
import { hasRecipient, isChanged, recipientAddresses, type Draft } from '../draft'
import type { ScannedKey } from '../pgp/pgpService'
import { renderHtml, type Selection } from '../richText'
import { withIdentity } from '../signature'
import { ActionSheet } from './ActionSheet'
import { autosaveText } from './autosaveText'
import { composeTitle } from './composeTitle'
import type { Files } from '../files'
import { IconButton, Spinner, SwitchRow } from './controls'
import { ConfirmDialog } from './ConfirmDialog'
import { FormatBar } from './FormatBar'
import { Icon } from './Icon'
import { MailView } from './MailView'
import { RecipientKeys } from './RecipientKeys'
import { ScreenHead } from './ScreenHead'
import { SnoozeSheet } from './SnoozeSheet'
import { SuggestionList } from './SuggestionList'
import { useAutosave } from './useAutosave'
import { useComposeForm } from './useComposeForm'
import { useStyles } from './useStyles'
import { useSuggestions } from './useSuggestions'
import { useTheme } from './useTheme'
import { t } from '../i18n'

type Field = 'to' | 'cc' | 'bcc'

/** A line of the form: its name, and what is written in it, without a frame; the lines are told apart by a thin line between them. */
function Line(props: { label: string; children: ReactNode; right?: ReactNode }) {
  const styles = useStyles()
  return (
    <View style={styles.rowLine}>
      <Text style={styles.rowLabel}>{props.label}</Text>
      <View style={styles.fill}>{props.children}</View>
      {props.right}
    </View>
  )
}

export function ComposeScreen(props: {
  state: ComposeState
  files: Files
  /** The people to suggest for an address that is being typed. */
  suggest: (typed: string) => Promise<Contact[]>
  onSend: (draft: Draft, sendAt?: number) => void
  onSaveDraft: (draft: Draft) => void
  /** Keeps the message as a draft without leaving, which is done once writing has paused. */
  onAutosave: (draft: Draft) => void
  onCancel: (draft: Draft) => void
  /** Throws the message away, with the draft that was kept of it. */
  onDiscard: (draft: Draft) => void
  /** Which of these addresses have no public key, and the look for one and the keeping of what is found: for encrypting to them. */
  withoutKey: (addresses: string[]) => Promise<string[]>
  lookupKey: (address: string) => Promise<{ keys: ScannedKey[] } | { error: string }>
  adoptKey: (address: string, key: ScannedKey) => Promise<void>
}) {
  const styles = useStyles()
  const { colors, hero } = useTheme()
  const { bottom } = useSafeAreaInsets()
  const { account, busy, error, identities } = props.state
  const form = useComposeForm(props.state.draft, props.files)
  const { draft } = form
  const [discarding, setDiscarding] = useState(false)
  const [choosingMoment, setChoosingMoment] = useState(false)
  const [choosingSender, setChoosingSender] = useState(false)
  const [protecting, setProtecting] = useState(false)
  const [typing, setTyping] = useState<Field | null>(null)
  // Copy and blind copy are out of the way until they are wanted, and stay in view once there is something in them.
  const [moreFields, setMoreFields] = useState(false)
  // Where the cursor is in the text, for the buttons of the formatting; `forced` is set for the moment after a button changed the text and moved it.
  const [cursor, setCursor] = useState<Selection>({ start: 0, end: 0 })
  const [forced, setForced] = useState<Selection | undefined>(undefined)
  const [previewing, setPreviewing] = useState(false)
  // The identity the message is from: the one it names, or the default of the account when it names none.
  const sender = identities.find((identity) => identity.id === draft.identityId) ?? identities[0]
  const forTo = useSuggestions(props.suggest, draft.to, typing === 'to')
  const forCc = useSuggestions(props.suggest, draft.cc, typing === 'cc')
  const forBcc = useSuggestions(props.suggest, draft.bcc, typing === 'bcc')
  const showMore = moreFields || draft.cc !== '' || draft.bcc !== ''
  const cannotSend = busy || !hasRecipient(draft)
  const protectedOn = draft.encrypt === true || draft.sign === true

  useAutosave(props.state, draft, props.onAutosave)

  // Leaving with something written that has not been kept asks first, whether it is the button or the back key of the
  // phone. What has been kept, by hand or by itself, stays where it is kept, and nothing needs asking.
  const leave = () => (isChanged(props.state.savedDraft ?? props.state.draft, draft) ? setDiscarding(true) : props.onCancel(draft))
  const leaving = useRef(leave)
  leaving.current = leave
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      leaving.current()
      return true
    })
    return () => subscription.remove()
  }, [])

  const field = (name: Field, placeholder: string, suggestions: Contact[]) => (
    <>
      <TextInput
        accessibilityLabel={placeholder}
        style={styles.rowInput}
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        value={draft[name]}
        onChangeText={(value) => form.update({ [name]: value })}
        onFocus={() => setTyping(name)}
        onBlur={() => setTyping((now) => (now === name ? null : now))}
      />
      <SuggestionList contacts={suggestions} onChoose={(contact) => form.update({ [name]: withContact(draft[name], contact) })} />
    </>
  )

  return (
    <View style={styles.fill}>
      <ScreenHead title={composeTitle(draft.subject)} subtitle={sender?.emailAddress || account.emailAddress || account.displayName} leave={{ icon: 'close', label: t('Schließen'), onPress: leave }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: cannotSend }}
          disabled={cannotSend}
          // Not ready to send, it is a chip of the head and not a fainter button: a faded one cannot be read, and the reason it is not ready is not on it.
          style={[styles.sendPill, cannotSend && { backgroundColor: hero.chip }]}
          onPress={() => form.mayGo() && props.onSend(draft)}
        >
          <Icon name="sent" size={20} color={cannotSend ? hero.text : colors.onAccent} />
          <Text style={[styles.sendPillText, cannotSend && { color: hero.text }]}>{form.confirming ? t('Trotzdem senden') : t('Senden')}</Text>
        </Pressable>
      </ScreenHead>
      <ConfirmDialog
        visible={discarding}
        title={t('Nachricht noch nicht gesendet')}
        text={t('Die Nachricht kann als Entwurf behalten und später weitergeschrieben werden. Wird sie verworfen, geht sie verloren.')}
        answers={[
          { label: t('Weiter schreiben'), onPress: () => setDiscarding(false) },
          {
            label: t('Als Entwurf speichern'),
            variant: 'secondary',
            onPress: () => {
              setDiscarding(false)
              props.onSaveDraft(draft)
            }
          },
          {
            label: t('Verwerfen'),
            variant: 'danger',
            onPress: () => {
              setDiscarding(false)
              props.onDiscard(draft)
            }
          }
        ]}
      />
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 16 }}>
          {error || form.notice || form.confirming ? (
            <View style={styles.bleedPad}>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              {form.notice ? <Text style={styles.error}>{form.notice}</Text> : null}
              {form.confirming ? (
                <Text style={styles.error}>{t('Du schreibst von einem Anhang, aber es ist keiner angehängt. Tippe noch einmal, wenn die Nachricht so raus soll.')}</Text>
              ) : null}
            </View>
          ) : null}
          <Pressable accessibilityRole={identities.length > 1 ? 'button' : 'text'} disabled={identities.length < 2} onPress={() => setChoosingSender(true)}>
            <Line
              label={t('Von')}
              right={identities.length > 1 ? <Icon name="chevronDown" size={18} color={colors.muted} /> : undefined}
            >
              <Text style={styles.rowText} numberOfLines={1}>
                {sender?.emailAddress || account.emailAddress || account.displayName}
              </Text>
            </Line>
          </Pressable>
          <Line
            label={t('An')}
            right={
              showMore ? undefined : (
                <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setMoreFields(true)} style={styles.rowMore}>
                  <Text style={styles.rowMoreText}>{t('Kopie, Bcc')}</Text>
                </Pressable>
              )
            }
          >
            {field('to', t('An'), forTo)}
          </Line>
          {showMore ? (
            <>
              <Line label={t('Kopie')}>{field('cc', t('Kopie'), forCc)}</Line>
              <Line label={t('Bcc')}>{field('bcc', t('Bcc (verdeckt)'), forBcc)}</Line>
            </>
          ) : null}
          <Line label={t('Betreff')}>
            <TextInput accessibilityLabel={t('Betreff')} style={styles.rowInput} placeholderTextColor={colors.muted} value={draft.subject} onChangeText={(subject) => form.update({ subject })} />
          </Line>
          {draft.formatted ? (
            <FormatBar
              body={draft.body}
              selection={cursor}
              previewing={previewing}
              onPreview={setPreviewing}
              onEdit={(edit) => {
                form.update({ body: edit.text })
                setForced(edit.selection)
                setCursor(edit.selection)
              }}
            />
          ) : null}
          {draft.formatted && previewing ? (
            <View style={styles.bleedPad}>
              <MailView html={renderHtml(draft.body)} inlineImages={{}} allowRemoteImages={false} onFacts={() => undefined} onLink={() => undefined} />
            </View>
          ) : (
            <TextInput
              accessibilityLabel={t('Nachricht')}
              style={styles.composeBody}
              placeholder={t('Nachricht')}
              placeholderTextColor={colors.muted}
              multiline
              scrollEnabled={false}
              textAlignVertical="top"
              value={draft.body}
              selection={forced}
              onSelectionChange={(event) => {
                setCursor(event.nativeEvent.selection)
                setForced(undefined)
              }}
              onChangeText={(body) => form.update({ body })}
            />
          )}
          {draft.attachments.map((attached) => (
            <View key={attached.path} style={styles.attachRow}>
              <View style={styles.attachTile}>
                <Icon name="attachment" size={20} color={colors.accent} />
              </View>
              <View style={styles.fill}>
                <Text style={styles.attachName} numberOfLines={1}>
                  {attached.filename}
                </Text>
                <Text style={styles.attachMeta}>{formatSize(attached.size)}</Text>
              </View>
              <IconButton name="close" label={t('Entfernen')} onPress={() => form.detach(attached.path)} />
            </View>
          ))}
          {busy ? <Spinner /> : null}
        </ScrollView>
        <View style={[styles.toolbar, { paddingBottom: 6 }]}>
          <IconButton name="attachment" label={t('Datei anhängen')} onPress={form.pick} />
          <IconButton
            name="format"
            label={t('Formatierung')}
            color={draft.formatted ? colors.accent : undefined}
            onPress={() => {
              form.update({ formatted: !draft.formatted })
              if (draft.formatted) setPreviewing(false)
            }}
          />
          <IconButton name="lock" label={t('Schutz')} color={protectedOn ? colors.accent : undefined} onPress={() => setProtecting(true)} />
          <IconButton name="snoozed" label={t('Später senden')} disabled={cannotSend} onPress={() => form.mayGo() && setChoosingMoment(true)} />
          <Text style={styles.toolbarNote} numberOfLines={1}>
            {props.state.autosave ? autosaveText(props.state.autosave) : ''}
          </Text>
        </View>
      </KeyboardAvoidingView>
      <ActionSheet
        visible={choosingSender}
        actions={identities.map((identity) => ({
          label: identity.displayName === '' || identity.displayName === identity.emailAddress ? identity.emailAddress : `${identity.displayName} <${identity.emailAddress}>`,
          onPress: () => form.update(withIdentity(draft, sender, identity))
        }))}
        onClose={() => setChoosingSender(false)}
      />
      <Modal transparent visible={protecting} animationType="fade" onRequestClose={() => setProtecting(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setProtecting(false)}>
          <Pressable style={[styles.sheet, { paddingBottom: 24 + bottom, maxHeight: '90%' }]} onPress={() => undefined}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.protectSheet}>
              <Text accessibilityRole="header" style={styles.dialogTitle}>
                {t('Schutz')}
              </Text>
              <SwitchRow
                label={t('Verschlüsseln')}
                hint={t('Nur die Empfänger können den Inhalt lesen. Für jeden braucht es einen Schlüssel.')}
                value={draft.encrypt === true}
                onChange={(encrypt) => form.update({ encrypt })}
              />
              <SwitchRow
                label={t('Signieren')}
                hint={draft.encrypt ? t('Beim Verschlüsseln immer dabei.') : t('Die Empfänger können prüfen, dass die Nachricht von dir kommt.')}
                value={draft.encrypt === true || draft.sign === true}
                disabled={draft.encrypt === true}
                onChange={(sign) => form.update({ sign })}
              />
              {draft.encrypt ? <RecipientKeys addresses={recipientAddresses(draft)} withoutKey={props.withoutKey} lookupKey={props.lookupKey} adoptKey={props.adoptKey} /> : null}
              {draft.encrypt || draft.sign ? (
                <Text style={styles.hint}>{t('Geschützt wird der Inhalt mit den Anhängen. Absender, Empfänger und Betreff bleiben lesbar, weil der Mailserver sie braucht.')}</Text>
              ) : null}
            </ScrollView>
            <Pressable accessibilityRole="button" style={[styles.button, { marginHorizontal: 16 }]} onPress={() => setProtecting(false)}>
              <Text style={styles.buttonText}>{t('Fertig')}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
      <SnoozeSheet
        visible={choosingMoment}
        title={t('Später senden')}
        note={t('Die Nachricht wartet bis dahin in der Warteschlange dieses Telefons. Das Telefon muss dann eine Verbindung haben, und die App geöffnet oder im Hintergrund erlaubt sein.')}
        onChoose={(at) => props.onSend(draft, at)}
        onClose={() => setChoosingMoment(false)}
      />
    </View>
  )
}
