import type { Folder } from '../folders'
import { folderIconName } from './folderIcon'
import { folderLabel } from './folderLabel'
import { accountTabs } from './accountTabs'
import { IconTabs } from './IconTabs'

/** The tabs of the folders of one account: a kind of folder each, the one that is open underlined. */
export function FolderTabs(props: { folders: Folder[]; current: Folder; unread: number; onChoose: (folder: Folder) => void }) {
  const tabs = accountTabs(props.folders)
  return (
    <IconTabs
      tabs={tabs.map(({ folder }) => ({ key: folder.id, icon: folderIconName(folder), label: folderLabel(folder) }))}
      current={props.current.id}
      unread={props.unread}
      onChoose={(id) => {
        const chosen = tabs.find(({ folder }) => folder.id === id)
        if (chosen) props.onChoose(chosen.folder)
      }}
    />
  )
}
