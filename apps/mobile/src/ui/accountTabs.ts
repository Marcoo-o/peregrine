import type { Folder } from '../folders'
import { roleOf, type FolderRole } from '../unified'

/** The kinds of folder that get a tab, in the order the tabs have. */
export const TAB_ROLES: readonly FolderRole[] = ['inbox', 'drafts', 'sent', 'archive', 'junk', 'trash']

/**
 * The tabs of the folders of one account: one for each kind of folder the account has (the first of them, where it has two), in a fixed order, so that a tab is
 * always in the same place. A folder of the user's own has no tab; the sidebar is the way to it.
 */
export function accountTabs<F extends Pick<Folder, 'specialUse' | 'imapPath'>>(folders: readonly F[]): Array<{ role: FolderRole; folder: F }> {
  return TAB_ROLES.flatMap((role) => {
    const folder = folders.find((candidate) => roleOf(candidate) === role)
    return folder ? [{ role, folder }] : []
  })
}
