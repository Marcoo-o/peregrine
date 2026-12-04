import { useTranslation } from 'react-i18next'
import type { ReaderPosition } from '@waxy/core/types'
import { useSettingsStore } from '@renderer/state/settingsStore'
import { Button, Card, Choice, Label, Page, Toggle } from './SettingsUi'
import TagsBlock from './TagsBlock'

const READER_POSITIONS: ReaderPosition[] = ['right', 'bottom', 'hidden']
const DEFAULT_PANES = { sidebarWidth: 248, readerPaneHeight: 420, readerPaneWidth: 620, listPaneWidth: 408 }

/** -1 means "never mark as read by itself". */
const MARK_READ: Array<[number, string]> = [
  [0, 'immediate'],
  [2000, 'delayed'],
  [-1, 'never']
]

/** Seconds a sent message waits before it leaves; 0 sends at once. */
const UNDO_SECONDS = [0, 5, 10, 20, 30]

function ListsPage(): JSX.Element {
  const { t } = useTranslation()
  const { settings, update } = useSettingsStore()

  return (
    <Page title={t('sx.pages.lists')} lead={t('sx.leads.lists')}>
      <Card>
        <Toggle
          title={t('sx.lists.threads')}
          hint={t('sx.lists.threadsHint')}
          checked={settings.threadView}
          onChange={(threadView) => void update({ threadView })}
        />
        <Toggle title={t('sx.lists.preview')} checked={settings.showPreviewText} onChange={(showPreviewText) => void update({ showPreviewText })} />
        <Toggle
          title={t('sx.lists.group')}
          hint={t('sx.lists.groupHint')}
          checked={settings.groupByTime}
          onChange={(groupByTime) => void update({ groupByTime })}
        />
        <Toggle
          title={t('sx.lists.unified')}
          hint={t('sx.lists.unifiedHint')}
          checked={settings.unifiedFolders}
          onChange={(unifiedFolders) => void update({ unifiedFolders })}
        />
      </Card>

      <Label>{t('sx.labels.reader')}</Label>
      <Choice
        fit
        label={t('sx.labels.reader')}
        value={settings.readerPosition}
        options={READER_POSITIONS.map((position) => ({ value: position, label: t(`settings.readerPositionOption.${position}`) }))}
        onChange={(readerPosition) => void update({ readerPosition })}
      />
      <Button kind="ghost" onClick={() => void update(DEFAULT_PANES)}>
        {t('settings.resetPanes')}
      </Button>

      <Label>{t('sx.labels.mark')}</Label>
      <Choice
        fit
        label={t('sx.labels.mark')}
        value={String(settings.markReadDelayMs)}
        options={MARK_READ.map(([value, name]) => ({ value: String(value), label: t(`settings.markReadOption.${name}`) }))}
        onChange={(value) => void update({ markReadDelayMs: Number(value) })}
      />

      <Label>{t('sx.labels.undo')}</Label>
      <Choice
        fit
        label={t('sx.labels.undo')}
        value={String(settings.undoSendSeconds)}
        options={UNDO_SECONDS.map((seconds) => ({ value: String(seconds), label: seconds === 0 ? t('sx.off') : t('sx.seconds', { count: seconds }) }))}
        onChange={(value) => void update({ undoSendSeconds: Number(value) })}
      />

      <Label>{t('sx.labels.tags')}</Label>
      <TagsBlock />
    </Page>
  )
}

export default ListsPage
