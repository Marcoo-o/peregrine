import { useTranslation } from 'react-i18next'
import type { DateFormat, Density, ThemeMode } from '@waxy/core/types'
import { STYLES, STYLE_PALETTES } from '@waxy/core/colourWorlds'
import { useSettingsStore } from '@renderer/state/settingsStore'
import { formatListDate } from '@renderer/util/format'
import { supportedLanguages } from '../../i18n'
import { Card, Choice, Label, Line, Page } from './SettingsUi'

const THEMES: ThemeMode[] = ['system', 'light', 'dark']
const DENSITIES: Array<[Density, string]> = [
  ['comfortable', 'loose'],
  ['cozy', 'normal'],
  ['compact', 'tight']
]
const DATE_FORMATS: DateFormat[] = ['relative', 'short', 'long', 'iso']

/** Three sizes, as the prototype offers them; what is stored can be any of the older, finer ones, and the nearest is the one that shows as chosen. */
const FONT_SIZES: Array<[number, string]> = [
  [0.9, 'small'],
  [1, 'normal'],
  [1.15, 'large']
]

/** Each language named in itself, so it can be found by somebody who reads no other. */
const LANGUAGE_NAMES: Record<string, string> = { en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français', pt: 'Português' }

function nearest(scale: number): number {
  return FONT_SIZES.reduce((best, [value]) => (Math.abs(value - scale) < Math.abs(best - scale) ? value : best), FONT_SIZES[0][0])
}

function AppearancePage(): JSX.Element {
  const { t, i18n } = useTranslation()
  const { settings, update } = useSettingsStore()
  const now = new Date().toISOString()

  return (
    <Page title={t('sx.pages.appearance')} lead={t('sx.leads.appearance')}>
      <Label>{t('sx.labels.theme')}</Label>
      <Choice
        fit
        label={t('sx.labels.theme')}
        value={settings.theme}
        options={THEMES.map((theme) => ({ value: theme, label: t(`sx.theme.${theme}`) }))}
        onChange={(theme) => void update({ theme })}
      />

      <Label>{t('sx.labels.style')}</Label>
      <div className="world-grid" role="radiogroup" aria-label={t('sx.labels.style')}>
        {STYLES.map((style) => (
          <button
            key={style}
            type="button"
            role="radio"
            aria-checked={settings.style === style}
            className={settings.style === style ? 'world-tile active' : 'world-tile'}
            onClick={() => void update({ style })}
          >
            <span className="world-swatch" style={{ background: STYLE_PALETTES[style].light.hero.stops[1] }} />
            {t(`settings.styleOption.${style}`)}
          </button>
        ))}
      </div>

      <Label>{t('sx.labels.date')}</Label>
      <Card>
        <div role="radiogroup" aria-label={t('sx.labels.date')}>
          {DATE_FORMATS.map((format) => (
            <Line
              key={format}
              title={t(`settings.dateFormatOption.${format}`)}
              on={settings.dateFormat === format}
              onPick={() => void update({ dateFormat: format })}
            >
              <span className="sx-val">{formatListDate(now, i18n.language, format)}</span>
            </Line>
          ))}
        </div>
      </Card>

      <Label>{t('sx.labels.density')}</Label>
      <Choice
        fit
        label={t('sx.labels.density')}
        value={settings.density}
        options={DENSITIES.map(([density, name]) => ({ value: density, label: t(`sx.density.${name}`) }))}
        onChange={(density) => void update({ density })}
      />

      <Label>{t('sx.labels.font')}</Label>
      <Choice
        fit
        label={t('sx.labels.font')}
        value={String(nearest(settings.fontScale))}
        options={FONT_SIZES.map(([scale, name]) => ({ value: String(scale), label: t(`sx.font.${name}`) }))}
        onChange={(scale) => void update({ fontScale: Number(scale) })}
      />

      <Label>{t('sx.labels.language')}</Label>
      <Choice
        fit
        label={t('sx.labels.language')}
        value={settings.language}
        options={[
          { value: 'system', label: t('settings.languageSystem') },
          ...supportedLanguages.map((code) => ({ value: code, label: LANGUAGE_NAMES[code] ?? code }))
        ]}
        onChange={(language) => void update({ language })}
      />
    </Page>
  )
}

export default AppearancePage
