import { Fragment, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowDown, ArrowUp, Download, Eye, Pencil, Play, Plus, Trash2, X } from 'lucide-react'
import type {
  FilterAction,
  FilterActionType,
  FilterCondition,
  FilterConditionField,
  FilterMatchMode,
  FilterOperator,
  FilterRule,
  FolderNode
} from '@waxy/core/types'
import { useAccountsStore } from '@renderer/state/accountsStore'
import { toastError, toastInfo } from '@renderer/state/toastStore'
import { Button, Card, Choice, Label, Note, Page, Pill, Sheet } from './SettingsUi'

const CONDITION_FIELDS: FilterConditionField[] = ['from', 'to', 'cc', 'subject', 'body', 'sizeBytes', 'hasAttachment']
const ACTION_TYPES: FilterActionType[] = ['move', 'markRead', 'markUnread', 'flag', 'delete', 'stop']

const TEXT_OPERATORS: FilterOperator[] = ['contains', 'notContains', 'equals', 'startsWith', 'endsWith', 'regex']
const NUMBER_OPERATORS: FilterOperator[] = ['greaterThan', 'lessThan', 'equals']
const BOOLEAN_OPERATORS: FilterOperator[] = ['isTrue', 'isFalse']

/** Which operators make sense depends on the type of the field, not on the field itself. */
function operatorsFor(field: FilterConditionField): FilterOperator[] {
  if (field === 'sizeBytes') return NUMBER_OPERATORS
  if (field === 'hasAttachment') return BOOLEAN_OPERATORS
  return TEXT_OPERATORS
}

interface Draft {
  ruleId?: string
  name: string
  matchMode: FilterMatchMode
  conditions: FilterCondition[]
  actions: FilterAction[]
}

function emptyDraft(): Draft {
  return { name: '', matchMode: 'all', conditions: [{ field: 'from', operator: 'contains', value: '' }], actions: [{ type: 'move', targetFolderId: null }] }
}

/** The rules of one account, as the prototype draws them: a card of rules with their conditions and actions as small words on fields of colour, and a box to edit one. */
function RulesOfAccount({ accountId, newRequest }: { accountId: string; newRequest: number }): JSX.Element {
  const { t } = useTranslation()
  const [rules, setRules] = useState<FilterRule[]>([])
  const [folders, setFolders] = useState<FolderNode[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [busy, setBusy] = useState(false)
  /** Rules Thunderbird had that could not be taken over, with the reason. */
  const [skipped, setSkipped] = useState<{ name: string; reason: string }[]>([])

  async function reload(): Promise<void> {
    const [ruleList, folderList] = await Promise.all([window.waxy.filterRules.list(accountId), window.waxy.folders.list(accountId)])
    setRules(ruleList)
    setFolders(folderList)
  }

  useEffect(() => {
    void reload()
    setDraft(null)
    setSkipped([])
  }, [accountId])

  // The button of the head asks for a new rule by counting up.
  useEffect(() => {
    if (newRequest > 0) setDraft(emptyDraft())
  }, [newRequest])

  async function importFromThunderbird(): Promise<void> {
    setBusy(true)
    try {
      const result = await window.waxy.filterRules.importThunderbird(accountId)
      if (!result) {
        toastInfo(t('settings.thunderbirdNoProfile'))
        return
      }
      setSkipped(result.skipped)
      toastInfo(t('settings.rulesImported', { count: result.imported }))
      await reload()
    } catch (err) {
      toastError(err, t('settings.importThunderbirdRules'))
    } finally {
      setBusy(false)
    }
  }

  const folderName = (folderId: string | null | undefined): string => folders.find((folder) => folder.id === folderId)?.displayName ?? ''

  async function run<T>(action: () => Promise<T>, errorKey: string): Promise<void> {
    setBusy(true)
    try {
      await action()
      await reload()
    } catch (err) {
      toastError(err, t(errorKey))
    } finally {
      setBusy(false)
    }
  }

  async function save(): Promise<void> {
    if (!draft || !draft.name.trim()) return
    const payload = {
      accountId,
      name: draft.name.trim(),
      matchMode: draft.matchMode,
      conditions: draft.conditions.filter((condition) => condition.value.trim() !== '' || condition.operator === 'isTrue' || condition.operator === 'isFalse'),
      actions: draft.actions
    }
    if (payload.conditions.length === 0) return
    await run(async () => {
      if (draft.ruleId) await window.waxy.filterRules.update({ ...payload, ruleId: draft.ruleId })
      else await window.waxy.filterRules.create(payload)
    }, 'settings.ruleSaveFailed')
    setDraft(null)
  }

  async function move(index: number, delta: number): Promise<void> {
    const next = [...rules]
    const target = index + delta
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    await run(() => window.waxy.filterRules.reorder({ accountId, ruleIds: next.map((rule) => rule.id) }), 'settings.ruleSaveFailed')
  }

  async function applyToInbox(rule: FilterRule): Promise<void> {
    const inbox = folders.find((folder) => folder.specialUse === 'inbox') ?? folders[0]
    if (!inbox) return
    await run(async () => {
      const { matched } = await window.waxy.filterRules.applyToFolder({ accountId, folderId: inbox.id, ruleId: rule.id })
      toastInfo(t('settings.ruleApplied', { count: matched, folder: inbox.displayName }))
    }, 'settings.ruleApplyFailed')
  }

  function updateCondition(index: number, patch: Partial<FilterCondition>): void {
    setDraft((current) =>
      current ? { ...current, conditions: current.conditions.map((condition, i) => (i === index ? { ...condition, ...patch } : condition)) } : current
    )
  }

  function updateAction(index: number, patch: Partial<FilterAction>): void {
    setDraft((current) => (current ? { ...current, actions: current.actions.map((action, i) => (i === index ? { ...action, ...patch } : action)) } : current))
  }

  const conditionText = (condition: FilterCondition): string =>
    `${t(`settings.field.${condition.field}`)} ${t(`settings.operator.${condition.operator}`)}${condition.value ? ` „${condition.value}“` : ''}`
  const actionText = (action: FilterAction): string =>
    `${t(`settings.action.${action.type}`)}${action.type === 'move' && action.targetFolderId ? ` „${folderName(action.targetFolderId)}“` : ''}`

  return (
    <>
      <Label>{t('sx.rules.count', { count: rules.length })}</Label>
      {rules.length === 0 ? (
        <Note>{t('sx.rules.none')}</Note>
      ) : (
        <Card>
          {rules.map((rule, index) => (
            <div key={rule.id} className={rule.enabled ? 'sx-rule' : 'sx-rule off'}>
              <button
                type="button"
                role="switch"
                aria-checked={rule.enabled}
                aria-label={t('settings.ruleEnabled')}
                className={rule.enabled ? 'sx-switch on' : 'sx-switch'}
                onClick={() => void run(() => window.waxy.filterRules.setEnabled({ ruleId: rule.id, enabled: !rule.enabled }), 'settings.ruleSaveFailed')}
              />
              <div className="sx-rule-text">
                <b>{rule.name}</b>
                <div className="sx-rule-line">
                  <span>{t('sx.rules.when')}</span>
                  {rule.conditions.map((condition, i) => (
                    <Fragment key={i}>
                      {i > 0 && <span>{rule.matchMode === 'all' ? t('sx.rules.and') : t('sx.rules.or')}</span>}
                      <Pill plain>{conditionText(condition)}</Pill>
                    </Fragment>
                  ))}
                </div>
                <div className="sx-rule-line">
                  <span>{t('sx.rules.then')}</span>
                  {rule.actions.map((action, i) => (
                    <Pill key={i}>{actionText(action)}</Pill>
                  ))}
                </div>
              </div>
              <div className="sx-rule-ops">
                <button
                  type="button"
                  className="sx-icon-btn"
                  onClick={() => void move(index, -1)}
                  disabled={index === 0}
                  aria-label={t('sx.rules.up')}
                  title={t('sx.rules.up')}
                >
                  <ArrowUp size={16} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="sx-icon-btn"
                  onClick={() => void move(index, 1)}
                  disabled={index === rules.length - 1}
                  aria-label={t('sx.rules.down')}
                  title={t('sx.rules.down')}
                >
                  <ArrowDown size={16} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="sx-icon-btn"
                  onClick={() => void applyToInbox(rule)}
                  aria-label={t('sx.rules.apply')}
                  title={t('sx.rules.apply')}
                >
                  <Play size={16} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="sx-icon-btn"
                  onClick={() =>
                    setDraft({
                      ruleId: rule.id,
                      name: rule.name,
                      matchMode: rule.matchMode,
                      conditions: rule.conditions.length > 0 ? rule.conditions : emptyDraft().conditions,
                      actions: rule.actions.length > 0 ? rule.actions : emptyDraft().actions
                    })
                  }
                  aria-label={t('sx.rules.edit')}
                  title={t('sx.rules.edit')}
                >
                  <Pencil size={16} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="sx-icon-btn"
                  onClick={() => void run(() => window.waxy.filterRules.delete(rule.id), 'settings.ruleSaveFailed')}
                  aria-label={t('settings.deleteRule')}
                  title={t('settings.deleteRule')}
                >
                  <Trash2 size={16} strokeWidth={1.75} />
                </button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* Named one by one rather than counted: a rule that was left out is one the user has to write again, and they cannot do that without knowing which. */}
      {skipped.length > 0 && (
        <Note>
          {skipped.map((rule) => (
            <span key={rule.name} className="sx-block">
              {t('settings.ruleSkipped', rule)}
            </span>
          ))}
        </Note>
      )}

      <div className="sx-actions">
        <Button kind="ghost" icon={Download} onClick={() => void importFromThunderbird()} disabled={busy}>
          {t('settings.importThunderbirdRules')}
        </Button>
      </div>

      {draft && (
        <Sheet
          title={draft.ruleId ? t('sx.rules.edit') : t('sx.rules.new')}
          onClose={() => setDraft(null)}
          footer={
            <>
              <Button kind="ghost" onClick={() => setDraft(null)}>
                {t('compose.cancel')}
              </Button>
              <Button kind="primary" onClick={() => void save()} disabled={busy || !draft.name.trim()}>
                {t('settings.save')}
              </Button>
            </>
          }
        >
          <div className="sx-form">
            <label htmlFor="sx-rule-name">{t('sx.rules.name')}</label>
            <input
              id="sx-rule-name"
              className="sx-in"
              autoFocus
              placeholder={t('sx.rules.namePlaceholder')}
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            />
          </div>

          <h3 className="sx-sheet-part">{t('sx.rules.when')}</h3>
          <Choice
            fit
            label={t('sx.rules.when')}
            value={draft.matchMode}
            options={[
              { value: 'all', label: t('settings.matchModeAll') },
              { value: 'any', label: t('settings.matchModeAny') }
            ]}
            onChange={(matchMode) => setDraft({ ...draft, matchMode })}
          />
          {draft.conditions.map((condition, index) => (
            <div className="sx-crow" key={index}>
              <select
                className="sx-in"
                value={condition.field}
                onChange={(event) => {
                  const field = event.target.value as FilterConditionField
                  updateCondition(index, { field, operator: operatorsFor(field)[0] })
                }}
              >
                {CONDITION_FIELDS.map((field) => (
                  <option key={field} value={field}>
                    {t(`settings.field.${field}`)}
                  </option>
                ))}
              </select>
              <select
                className="sx-in"
                value={condition.operator}
                onChange={(event) => updateCondition(index, { operator: event.target.value as FilterOperator })}
              >
                {operatorsFor(condition.field).map((operator) => (
                  <option key={operator} value={operator}>
                    {t(`settings.operator.${operator}`)}
                  </option>
                ))}
              </select>
              {condition.field !== 'hasAttachment' ? (
                <input
                  className="sx-in"
                  value={condition.value}
                  placeholder={condition.field === 'sizeBytes' ? t('settings.sizeInBytes') : t('settings.value')}
                  onChange={(event) => updateCondition(index, { value: event.target.value })}
                />
              ) : (
                <span />
              )}
              <button
                type="button"
                className="sx-icon-btn"
                aria-label={t('settings.removeCondition')}
                disabled={draft.conditions.length === 1}
                onClick={() => setDraft({ ...draft, conditions: draft.conditions.filter((_, i) => i !== index) })}
              >
                <X size={16} strokeWidth={1.9} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="sx-add"
            onClick={() => setDraft({ ...draft, conditions: [...draft.conditions, { field: 'from', operator: 'contains', value: '' }] })}
          >
            <Plus size={16} strokeWidth={1.9} />
            {t('settings.addCondition')}
          </button>

          <h3 className="sx-sheet-part">{t('sx.rules.then')}</h3>
          {draft.actions.map((action, index) => (
            <div className="sx-crow act" key={`action-${index}`}>
              <select className="sx-in" value={action.type} onChange={(event) => updateAction(index, { type: event.target.value as FilterActionType })}>
                {ACTION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`settings.action.${type}`)}
                  </option>
                ))}
              </select>
              {action.type === 'move' ? (
                <select className="sx-in" value={action.targetFolderId ?? ''} onChange={(event) => updateAction(index, { targetFolderId: event.target.value })}>
                  <option value="">{t('settings.chooseFolder')}</option>
                  {folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.displayName}
                    </option>
                  ))}
                </select>
              ) : (
                <span />
              )}
              <button
                type="button"
                className="sx-icon-btn"
                aria-label={t('settings.removeAction')}
                disabled={draft.actions.length === 1}
                onClick={() => setDraft({ ...draft, actions: draft.actions.filter((_, i) => i !== index) })}
              >
                <X size={16} strokeWidth={1.9} />
              </button>
            </div>
          ))}
          <button type="button" className="sx-add" onClick={() => setDraft({ ...draft, actions: [...draft.actions, { type: 'markRead' }] })}>
            <Plus size={16} strokeWidth={1.9} />
            {t('settings.addAction')}
          </button>

          <Note icon={Eye}>{t('sx.rules.note')}</Note>
        </Sheet>
      )}
    </>
  )
}

function RulesPage(): JSX.Element {
  const { t } = useTranslation()
  const { accounts, selectedAccountId } = useAccountsStore()
  const [accountId, setAccountId] = useState(selectedAccountId ?? accounts[0]?.id ?? '')
  const [newRequest, setNewRequest] = useState(0)
  const account = accounts.find((candidate) => candidate.id === accountId) ?? accounts[0]

  return (
    <Page
      title={t('sx.pages.filters')}
      lead={t('sx.leads.rules')}
      action={
        account && (
          <Button kind="primary" icon={Plus} onClick={() => setNewRequest((count) => count + 1)}>
            {t('sx.rules.new')}
          </Button>
        )
      }
    >
      {!account ? (
        <Note>{t('settings.noAccounts')}</Note>
      ) : (
        <>
          {accounts.length > 1 && (
            <Choice
              fit
              label={t('settings.forAccount')}
              value={account.id}
              options={accounts.map((candidate) => ({ value: candidate.id, label: candidate.displayName || candidate.emailAddress }))}
              onChange={setAccountId}
            />
          )}
          <RulesOfAccount accountId={account.id} newRequest={newRequest} />
        </>
      )}
    </Page>
  )
}

export default RulesPage
