import { useMemo, useState } from 'react'
import { Linking, ScrollView, Text, View } from 'react-native'
import type { LinkAnalysis } from '@waxy/core/linkSafety'
import type { MessageState } from '../app/screens'
import type { AttachmentInfo } from '../attachments'
import { FLAGGED } from '../flags'
import { assessPage, linksInText, type PageFacts } from '../reading/assessment'
import { hintsFor } from '../reading/hints'
import { tagCoverage, type Tag } from '../tags'
import { parseAddress } from '@waxy/smtp/headers'
import { roleOf } from '../unified'
import { decideLink } from '../reading/linkGuard'
import type { UnsubscribeMode } from '@waxy/core/unsubscribe'
import { unsubscribeOffer } from '../reading/unsubscribeAdvice'
import type { SheetAction } from './ActionSheet'
import { UnsubscribeSheet } from './UnsubscribeSheet'
import { AttachmentList } from './AttachmentList'
import { Spinner } from './controls'
import { Title } from './Header'
import { folderLabel } from './folderLabel'
import { HeadButton, ScreenHead } from './ScreenHead'
import { Icon } from './Icon'
import { LinkConfirm } from './LinkConfirm'
import { MailView } from './MailView'
import { MessageActions } from './MessageActions'
import { Notices } from './Notice'
import { SenderBlock } from './SenderBlock'
import { SnoozeSheet } from './SnoozeSheet'
import { TagChips } from './TagChips'
import { TagSheet } from './TagSheet'
import { useTags } from './tags'
import { useSafety } from './safety'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'
import { language, t } from '../i18n'

/** When a message was written, for the line under who it is from. */
function writtenAt(dateMs: number | null | undefined): string {
  if (!dateMs) return ''
  return new Date(dateMs).toLocaleString(language.locale, { dateStyle: 'medium', timeStyle: 'short' })
}

export function MessageScreen(props: {
  state: MessageState
  onBack: () => void
  /** To the message that is next to this one in the folder, the newer and the older; none for what has none or was not opened from the folder. */
  onNewer?: () => void
  onOlder?: () => void
  onEdit: () => void
  onSetTag: (keyword: string, on: boolean) => void
  onSnooze: (until: number) => void
  onUnsnooze: () => void
  onCreateTag: (name: string, color: string) => Promise<Tag | undefined>
  onReply: () => void
  /** Asks the list to take the address off with one request. */
  onUnsubscribeOneClick: (target: { url: string; host: string }) => void
  /** Opens a message that asks the list to, to be read and sent by the user. */
  onUnsubscribeMail: (mail: { to: string; subject: string; body: string }) => void
  onReplyAll: () => void
  onForward: () => void
  onToggleSeen: () => void
  onToggleFlag: () => void
  onMove: () => void
  onArchive: () => void
  onJunk: () => void
  onSource: () => void
  onPrint: () => void
  /** Keeps the sender as a contact. */
  onAddContact: () => void
  /** Puts the message on the list for today. */
  onAddTask: () => void
  /** Looks for the public key of the sender, on the keyserver and in the directory of the sender's domain. */
  onFindKey: (address: string) => void
  onSaveSource: () => void
  onDelete: () => void
  onSave: (attachment: AttachmentInfo) => void
  onOpenAttachment: (attachment: AttachmentInfo) => void
  onTakeKey: (attachment: AttachmentInfo) => void
}) {
  const styles = useStyles()
  const { colors } = useTheme()
  const { account, summary, message, attachments, assessment, notice, error } = props.state
  const known = props.state.knownDomains ?? []
  const safety = useSafety()
  const senderAddress = message ? parseAddress(message.from).address : ''
  const flagged = summary.flags.includes(FLAGGED)

  const [showImages, setShowImages] = useState(false)
  const [facts, setFacts] = useState<PageFacts | null>(null)
  const [pendingLink, setPendingLink] = useState<LinkAnalysis | null>(null)
  const [tagging, setTagging] = useState(false)
  const [snoozing, setSnoozing] = useState(false)
  const [unsubscribing, setUnsubscribing] = useState(false)
  const tags = useTags()

  // A message with a page reports its own links; one without has the addresses that are in its text.
  const page = useMemo(
    () => assessPage(facts ?? { links: message?.html ? [] : linksInText(message?.text ?? ''), images: [] }, known),
    [facts, message, known]
  )
  const remoteImages = facts?.images.filter((image) => /^https?:/i.test(image.src)).length ?? 0
  const hints = hintsFor({ assessment, page, remoteImages, showingImages: showImages, pgp: props.state.protection })

  // What the message itself offers for leaving its list, and what to make of that given what is known about it.
  const unsubscribe = useMemo(() => unsubscribeOffer(message, assessment, senderAddress), [message, assessment, senderAddress])

  const goUnsubscribe = (mode: UnsubscribeMode) => {
    setUnsubscribing(false)
    const options = unsubscribe?.options
    if (!options) return
    if (mode === 'one-click' && options.oneClick) props.onUnsubscribeOneClick(options.oneClick)
    else if (mode === 'mail' && options.mail) props.onUnsubscribeMail(options.mail)
    else if (mode === 'page' && options.page) Linking.openURL(options.page.url).catch(() => undefined)
  }

  const followLink = (url: string) => {
    const decision = decideLink(url, facts?.links ?? [], known, { warnSuspicious: safety.warnSuspiciousLinks, confirmAll: safety.confirmAllLinks })
    if (decision.action === 'open') Linking.openURL(decision.url).catch(() => undefined)
    else if (decision.action === 'confirm') setPendingLink(decision.analysis)
  }

  // What is done less often, which the bar's "More" offers beside what is not on the bar.
  const menuActions: SheetAction[] = [
    { label: t('Als ungelesen markieren'), onPress: props.onToggleSeen },
    { label: t('Tags …'), onPress: () => setTagging(true) },
    summary.snoozedUntil !== null && summary.snoozedUntil > Date.now()
      ? { label: t('Jetzt zurückholen'), onPress: props.onUnsnooze }
      : { label: t('Später erinnern …'), onPress: () => setSnoozing(true) },
    { label: t('Verschieben …'), onPress: props.onMove },
    { label: t('Als Spam markieren'), onPress: props.onJunk },
    ...(unsubscribe ? [{ label: t('Vom Newsletter abmelden …'), onPress: () => setUnsubscribing(true) }] : []),
    ...(message ? [{ label: t('Drucken oder als PDF speichern'), onPress: props.onPrint }] : []),
    ...(message ? [{ label: t('Zu Kontakten hinzufügen'), onPress: props.onAddContact }] : []),
    { label: t('Auf die Liste für heute'), onPress: props.onAddTask },
    ...(senderAddress ? [{ label: t('Schlüssel des Absenders suchen'), onPress: () => props.onFindKey(senderAddress) }] : []),
    ...(props.state.raw
      ? [
          { label: t('Quelltext anzeigen'), onPress: props.onSource },
          { label: t('Als .eml speichern'), onPress: props.onSaveSource }
        ]
      : [])
  ]

  return (
    <View style={styles.fill}>
      <ScreenHead
        title={folderLabel(props.state.folder)}
        subtitle={props.state.neighbours ? t('{n} von {total}', { n: props.state.neighbours.position, total: props.state.neighbours.total }) : account.displayName}
        leave={{ icon: 'back', label: t('Zurück'), onPress: props.onBack }}
      >
        {props.state.neighbours ? (
          <>
            <HeadButton icon="chevronUp" label={t('Neuere Nachricht')} disabled={!props.onNewer} onPress={() => props.onNewer?.()} />
            <HeadButton icon="chevronDown" label={t('Ältere Nachricht')} disabled={!props.onOlder} onPress={() => props.onOlder?.()} />
          </>
        ) : null}
      </ScreenHead>
      <ScrollView style={styles.fill} contentContainerStyle={[styles.form, styles.bleedPad, { paddingTop: 12, paddingBottom: 120 }]}>
        <Title text={message?.subject || summary.subject || t('(ohne Betreff)')} />
        <SenderBlock
          from={message?.from || summary.sender}
          to={message?.to ?? ''}
          cc={message?.cc ?? ''}
        />
        <Text style={styles.itemMeta}>{writtenAt(summary.dateMs)}</Text>
        <View style={styles.pillRow}>
          <View style={styles.tag}>
            <Text style={styles.tagText}>{t('an {account}', { account: account.displayName })}</Text>
          </View>
          {(attachments ?? []).length > 0 ? (
            <View style={[styles.tag, styles.markRow]}>
              <Icon name="attachment" size={13} color={colors.accent} />
              <Text style={styles.tagText}>{t('Anhang')}</Text>
            </View>
          ) : null}
        </View>
        <TagChips flags={summary.flags} all />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {!message && !error ? <Spinner /> : null}

        <Notices hints={hints} onAction={() => setShowImages(true)} />
        <AttachmentList attachments={attachments ?? []} onSave={props.onSave} onOpen={props.onOpenAttachment} onTakeKey={props.onTakeKey} />
        {notice ? <Text style={styles.hint}>{notice}</Text> : null}

        {message?.html ? (
          <MailView
            html={message.html}
            inlineImages={message.inlineImages}
            allowRemoteImages={showImages}
            onFacts={setFacts}
            onLink={followLink}
          />
        ) : (
          <Text selectable style={styles.body}>
            {message?.text ?? ''}
          </Text>
        )}
      </ScrollView>

      <MessageActions
        ready={Boolean(message)}
        draft={roleOf(props.state.folder) === 'drafts'}
        onEdit={props.onEdit}
        flagged={flagged}
        onReply={props.onReply}
        onReplyAll={props.onReplyAll}
        onForward={props.onForward}
        onArchive={props.onArchive}
        onToggleFlag={props.onToggleFlag}
        onDelete={props.onDelete}
        extra={menuActions}
      />

      <UnsubscribeSheet
        advice={unsubscribing && unsubscribe ? unsubscribe.advice : null}
        senderDomain={unsubscribe?.senderDomain ?? ''}
        onCancel={() => setUnsubscribing(false)}
        onGo={goUnsubscribe}
        onJunk={() => {
          setUnsubscribing(false)
          props.onJunk()
        }}
      />
      <SnoozeSheet visible={snoozing} onChoose={props.onSnooze} onClose={() => setSnoozing(false)} />
      <TagSheet
        visible={tagging}
        tags={tags}
        coverage={(keyword) => tagCoverage([summary.flags], keyword)}
        onSet={props.onSetTag}
        onCreate={props.onCreateTag}
        onClose={() => setTagging(false)}
      />
      <LinkConfirm
        analysis={pendingLink}
        onCancel={() => setPendingLink(null)}
        onOpen={(url) => {
          setPendingLink(null)
          Linking.openURL(url).catch(() => undefined)
        }}
      />
    </View>
  )
}
