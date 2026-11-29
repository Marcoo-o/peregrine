import { describe, expect, it } from 'vitest'
import { accountTabs, TAB_ROLES } from './accountTabs'

const folder = (imapPath: string, specialUse: string | null = null) => ({ imapPath, specialUse })

describe('the tabs of the folders of an account', () => {
  it('has one for each kind of folder the account has, in a fixed order whatever the order of the folders is', () => {
    const tabs = accountTabs([folder('Trash', '\\Trash'), folder('Sent', '\\Sent'), folder('INBOX'), folder('Spam', '\\Junk'), folder('Drafts', '\\Drafts')])
    expect(tabs.map((tab) => tab.role)).toEqual(['inbox', 'drafts', 'sent', 'junk', 'trash'])
  })

  it('takes the first of two folders of one kind, and leaves the folders of the user’s own without a tab', () => {
    const first = folder('Archive', '\\Archive')
    const tabs = accountTabs([folder('Projects'), first, folder('Archive 2', '\\Archive')])
    expect(tabs).toHaveLength(1)
    expect(tabs[0].folder).toBe(first)
  })

  it('has none for an account without folders, and never more than there are kinds', () => {
    expect(accountTabs([])).toEqual([])
    expect(TAB_ROLES).toHaveLength(6)
  })
})
