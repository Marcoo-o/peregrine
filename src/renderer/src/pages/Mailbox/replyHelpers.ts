import type { EmailAddress, Identity, MessageDetail } from '@waxy/core/types'
import type { ComposeInitialValues } from '@renderer/components/ComposeEditor'

function quote(message: MessageDetail): string {
  const body = message.textBody ?? ''
  const quoted = body
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n')
  const from = message.from.map((a) => a.name || a.address).join(', ')
  return `\n\nOn ${message.date}, ${from} wrote:\n${quoted}`
}

function references(message: MessageDetail): string {
  const existing = message.referencesHeader ?? ''
  const id = message.messageIdHeader ?? ''
  return [existing, id].filter(Boolean).join(' ')
}

function joinAddresses(addresses: EmailAddress[]): string {
  return addresses.map((a) => a.address).join(', ')
}

/**
 * Where an answer goes: the address the message asks for (Reply-To), and the sender where it asks for none.
 *
 * Newsletters, mailing lists and ticket systems send from an address that nobody reads and say in Reply-To where answers belong; an answer to the sender is lost there
 * or, worse, goes to everybody on a list that only wanted to be written to by its own address. The phone has always answered this way (`draft.ts`).
 */
export function replyTarget(message: MessageDetail): EmailAddress[] {
  return message.replyTo.length > 0 ? message.replyTo : message.from
}

/**
 * The sender address of an answer: the identity that the message was written to, so that an answer comes from the address it was sent to and not from whichever one
 * the account starts with. Looked for among the recipients (To first, then Cc); nothing when none of the addresses is one of the identities.
 */
export function identityFor(message: MessageDetail, identities: Identity[]): Identity | undefined {
  const own = new Map(identities.map((identity) => [identity.emailAddress.toLowerCase(), identity]))
  for (const recipient of [...message.to, ...message.cc]) {
    const found = own.get(recipient.address.toLowerCase())
    if (found) return found
  }
  return undefined
}

/** Drops the replying identity (every address of the account) from a recipient list so a reply-all never mails oneself. */
function withoutSelf(addresses: EmailAddress[], ownAddress: string | string[] | undefined): EmailAddress[] {
  const own = new Set(
    (Array.isArray(ownAddress) ? ownAddress : [ownAddress]).filter((value): value is string => Boolean(value)).map((value) => value.toLowerCase())
  )
  const seen = new Set<string>()
  return addresses.filter((address) => {
    const key = address.address.toLowerCase()
    if (!key || own.has(key) || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function buildReply(message: MessageDetail, identities: Identity[] = []): ComposeInitialValues {
  const identity = identityFor(message, identities)
  return {
    ...(identity ? { identityId: identity.id } : {}),
    to: joinAddresses(replyTarget(message)),
    subject: message.subject.toLowerCase().startsWith('re:') ? message.subject : `Re: ${message.subject}`,
    textBody: quote(message),
    inReplyTo: message.messageIdHeader ?? undefined,
    references: references(message)
  }
}

export function buildReplyAll(message: MessageDetail, ownAddress: string | string[] | undefined, identities: Identity[] = []): ComposeInitialValues {
  const reply = buildReply(message, identities)
  // Every address of the account is one's own, not only the one the account starts with.
  const own = [...(Array.isArray(ownAddress) ? ownAddress : [ownAddress]), ...identities.map((identity) => identity.emailAddress)].filter(
    (value): value is string => Boolean(value)
  )
  return {
    ...reply,
    to: joinAddresses(withoutSelf([...replyTarget(message), ...message.to], own)),
    cc: joinAddresses(withoutSelf(message.cc, own))
  }
}

export function buildForward(message: MessageDetail, identities: Identity[] = []): ComposeInitialValues {
  const identity = identityFor(message, identities)
  return {
    ...(identity ? { identityId: identity.id } : {}),
    to: '',
    subject: message.subject.toLowerCase().startsWith('fwd:') ? message.subject : `Fwd: ${message.subject}`,
    textBody: quote(message)
  }
}
