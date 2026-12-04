import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Trash2 } from 'lucide-react'
import { TAG_COLORS } from '@waxy/core/tags'
import { useTagsStore } from '@renderer/state/tagsStore'
import { toastError } from '@renderer/state/toastStore'
import { Button, Card, Line } from './SettingsUi'

/**
 * The tags: a line for each, with its colour and name, and a line to make a new one.
 *
 * The keyword a tag is stored under is shown but cannot be changed: every message that carries the tag has it on the server, and changing it would leave all of them behind.
 */
function TagsBlock(): JSX.Element {
  const { t } = useTranslation()
  const { tags, load } = useTagsStore()
  const [name, setName] = useState('')
  const [color, setColor] = useState<string>(TAG_COLORS[0])

  useEffect(() => {
    void load()
  }, [load])

  async function create(): Promise<void> {
    if (name.trim() === '') return
    try {
      await window.waxy.tags.create({ name: name.trim(), color })
      setName('')
      await load()
    } catch (err) {
      toastError(err, t('settings.tagCreateFailed'))
    }
  }

  return (
    <>
      <Card>
        {tags.map((tag) => (
          <Line
            key={tag.id}
            title={
              <span className="sx-tag-name">
                <input
                  type="color"
                  className="sx-color"
                  aria-label={t('settings.tagName')}
                  value={tag.color}
                  onChange={async (event) => {
                    await window.waxy.tags.update({ tagId: tag.id, name: tag.name, color: event.target.value })
                    await load()
                  }}
                />
                <input
                  className="sx-inline-input"
                  aria-label={t('settings.tagName')}
                  defaultValue={tag.name}
                  key={`${tag.id}-${tag.name}`}
                  // A rename takes effect when the field is left: every keystroke would otherwise be a change that the server sees.
                  onBlur={async (event) => {
                    const next = event.target.value.trim()
                    if (next === '' || next === tag.name) return
                    await window.waxy.tags.update({ tagId: tag.id, name: next, color: tag.color })
                    await load()
                  }}
                />
              </span>
            }
          >
            <code className="sx-keyword" title={t('settings.tagKeywordHint')}>
              {tag.keyword}
            </code>
            <button
              type="button"
              className="sx-icon-btn"
              aria-label={t('settings.tagDelete')}
              title={t('settings.tagDelete')}
              onClick={async () => {
                if (!window.confirm(t('settings.confirmDeleteTag', { name: tag.name }))) return
                await window.waxy.tags.delete(tag.id)
                await load()
              }}
            >
              <Trash2 size={16} strokeWidth={1.75} />
            </button>
          </Line>
        ))}
        <Line
          title={
            <span className="sx-tag-name">
              <input type="color" className="sx-color" aria-label={t('settings.tagName')} value={color} onChange={(event) => setColor(event.target.value)} />
              <input
                className="sx-inline-input"
                placeholder={t('sx.tags.namePlaceholder')}
                aria-label={t('sx.tags.namePlaceholder')}
                value={name}
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && void create()}
              />
            </span>
          }
        />
      </Card>
      <div className="sx-actions">
        <Button icon={Plus} onClick={() => void create()} disabled={name.trim() === ''}>
          {t('sx.tags.new')}
        </Button>
      </div>
    </>
  )
}

export default TagsBlock
