import { describe, expect, it } from 'vitest'
import type { Identity, MessageDetail } from '@waxy/core/types'
import { buildForward, buildReply, buildReplyAll, identityFor, replyTarget } from './replyHelpers'

function message(overrides: Partial<MessageDetail> = {}): MessageDetail {
  return {
    id: 'm1',
    accountId: 'a1',
    folderId: 'f1',
    uid: 7,
    subject: 'Angebot',
    from: [{ name: 'Andreas', address: 'andreas@example.org' }],
    to: [{ name: 'John', address: 'john@example.org' }],
    cc: [],
    bcc: [],
    replyTo: [],
    authResults: { spf: 'unknown', dkim: 'unknown', dmarc: 'unknown' },
    spam: null,
    date: '2026-08-05T14:20:00.000Z',
    messageIdHeader: '<abc@example.org>',
    inReplyTo: null,
    referencesHeader: null,
    textBody: 'Hallo',
    htmlBody: null,
    attachments: [],
    pgpStatus: 'none',
    pendingMoveTo: null,
    ...overrides
  }
}

describe('buildReply', () => {
  it('addresses the sender and threads the reply', () => {
    const reply = buildReply(message())
    expect(reply.to).toBe('andreas@example.org')
    expect(reply.inReplyTo).toBe('<abc@example.org>')
    expect(reply.references).toBe('<abc@example.org>')
  })

  it('does not stack Re: prefixes', () => {
    expect(buildReply(message({ subject: 'Re: Angebot' })).subject).toBe('Re: Angebot')
    expect(buildReply(message({ subject: 'Angebot' })).subject).toBe('Re: Angebot')
  })

  it('appends the existing references chain', () => {
    const reply = buildReply(message({ referencesHeader: '<root@example.org>' }))
    expect(reply.references).toBe('<root@example.org> <abc@example.org>')
  })

  it('quotes the original body', () => {
    expect(buildReply(message({ textBody: 'Zeile1\nZeile2' })).textBody).toContain('> Zeile1')
  })
})

describe('buildReplyAll', () => {
  it('keeps the other recipients but never the replying identity', () => {
    const reply = buildReplyAll(
      message({
        to: [
          { name: 'John', address: 'john@example.org' },
          { name: 'Team', address: 'team@example.org' }
        ],
        cc: [{ name: 'Chef', address: 'chef@example.org' }]
      }),
      'john@example.org'
    )
    expect(reply.to).toBe('andreas@example.org, team@example.org')
    expect(reply.cc).toBe('chef@example.org')
  })

  it('matches the own address case-insensitively and removes duplicates', () => {
    const reply = buildReplyAll(
      message({
        from: [{ name: '', address: 'Andreas@Example.org' }],
        to: [
          { name: '', address: 'JOHN@example.org' },
          { name: '', address: 'andreas@example.org' }
        ]
      }),
      'john@example.org'
    )
    expect(reply.to).toBe('Andreas@Example.org')
  })

  it('keeps every recipient when the account address is unknown', () => {
    const reply = buildReplyAll(message(), undefined)
    expect(reply.to).toBe('andreas@example.org, john@example.org')
  })
})

describe('buildForward', () => {
  it('starts without a recipient and prefixes the subject once', () => {
    expect(buildForward(message()).to).toBe('')
    expect(buildForward(message()).subject).toBe('Fwd: Angebot')
    expect(buildForward(message({ subject: 'Fwd: Angebot' })).subject).toBe('Fwd: Angebot')
  })
})

const identity = (id: string, emailAddress: string): Identity => ({
  id,
  accountId: 'a1',
  displayName: id,
  emailAddress,
  signature: '',
  isDefault: false,
  sortOrder: 0
})

describe('where an answer goes', () => {
  it('is the Reply-To address where the message names one, and the sender where it names none', () => {
    expect(replyTarget(message()).map((a) => a.address)).toEqual(['andreas@example.org'])
    expect(replyTarget(message({ replyTo: [{ name: '', address: 'list@example.org' }] })).map((a) => a.address)).toEqual(['list@example.org'])
  })

  it('is the Reply-To address in a reply, and not the sender', () => {
    const reply = buildReply(message({ from: [{ name: 'News', address: 'noreply@news.example' }], replyTo: [{ name: '', address: 'editor@news.example' }] }))
    expect(reply.to).toBe('editor@news.example')
  })

  it('is the Reply-To address and the other recipients in a reply to all, the Reply-To address once', () => {
    const reply = buildReplyAll(
      message({
        from: [{ name: 'List', address: 'list-bounces@example.org' }],
        replyTo: [{ name: '', address: 'list@example.org' }],
        to: [
          { name: '', address: 'john@example.org' },
          { name: '', address: 'list@example.org' }
        ]
      }),
      'john@example.org'
    )
    expect(reply.to).toBe('list@example.org')
  })
})

describe('the address an answer comes from', () => {
  const identities = [identity('main', 'john@example.org'), identity('alias', 'sales@example.org')]

  it('is the identity the message was written to', () => {
    const received = message({ to: [{ name: '', address: 'Sales@Example.org' }] })
    expect(identityFor(received, identities)?.id).toBe('alias')
    expect(buildReply(received, identities).identityId).toBe('alias')
    expect(buildForward(received, identities).identityId).toBe('alias')
  })

  it('is found among the copies where it is not among the recipients', () => {
    expect(identityFor(message({ to: [{ name: '', address: 'someone@else.org' }], cc: [{ name: '', address: 'sales@example.org' }] }), identities)?.id).toBe(
      'alias'
    )
  })

  it('is left to the account where the message was written to none of them (a list, a blind copy)', () => {
    const received = message({ to: [{ name: '', address: 'list@example.org' }] })
    expect(identityFor(received, identities)).toBeUndefined()
    expect(buildReply(received, identities)).not.toHaveProperty('identityId')
  })

  it('counts every address of the account as its own in a reply to all', () => {
    const reply = buildReplyAll(
      message({
        to: [
          { name: '', address: 'john@example.org' },
          { name: '', address: 'sales@example.org' },
          { name: '', address: 'anna@example.org' }
        ]
      }),
      'john@example.org',
      identities
    )
    expect(reply.to).toBe('andreas@example.org, anna@example.org')
  })
})
