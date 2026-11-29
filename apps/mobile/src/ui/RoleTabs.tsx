import { UNIFIED_ROLES, type UnifiedRole } from '../unified'
import { roleIconName } from './folderIcon'
import { roleLabel } from './folderLabel'
import { IconTabs } from './IconTabs'

const TABS = UNIFIED_ROLES.map((role) => ({ key: role, icon: roleIconName(role), label: roleLabel(role) }))

/** The tabs of the lists of all accounts: a kind of folder each. */
export function RoleTabs(props: { current: UnifiedRole; unread: number; onChoose: (role: UnifiedRole) => void }) {
  return <IconTabs tabs={TABS} current={props.current} unread={props.unread} onChoose={(key) => props.onChoose(key as UnifiedRole)} />
}
