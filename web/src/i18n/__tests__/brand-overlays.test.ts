/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'

import {
  SUPPORTED_LOCALE_CODES,
  createLazyLocaleBackend,
  loadBrandLocaleOverlay,
  loadLocaleTranslation,
  mergeLocaleOverlay,
  resolveSupportedLocale,
} from '../brand-overlays'

describe('brand-overlays lazy i18n seam', () => {
  it('resolves browser BCP-47 tags onto supported locale codes and falls back to en', () => {
    expect(resolveSupportedLocale('zh-CN')).toBe('zhCN')
    expect(resolveSupportedLocale('zh-Hans')).toBe('zhCN')
    expect(resolveSupportedLocale('zh')).toBe('zhCN')
    expect(resolveSupportedLocale('zh-TW')).toBe('zhTW')
    expect(resolveSupportedLocale('zh-HK')).toBe('zhTW')
    expect(resolveSupportedLocale('zh-Hant')).toBe('zhTW')
    expect(resolveSupportedLocale('fr-FR')).toBe('fr')
    expect(resolveSupportedLocale('ja-JP')).toBe('ja')
    expect(resolveSupportedLocale('en-US')).toBe('en')
    expect(resolveSupportedLocale('de-DE')).toBe('en')
    expect(resolveSupportedLocale('')).toBe('en')
    expect(resolveSupportedLocale(undefined)).toBe('en')
  })

  it('lazily merges every brand overlay key into every supported locale with full upstream key parity', async () => {
    const enMerged = await loadLocaleTranslation('en')
    const enKeys = Object.keys(enMerged)

    for (const locale of SUPPORTED_LOCALE_CODES) {
      const [merged, overlay] = await Promise.all([
        loadLocaleTranslation(locale),
        loadBrandLocaleOverlay(locale),
      ])
      expect(Object.keys(overlay).length).toBeGreaterThan(50)
      for (const [key, value] of Object.entries(overlay)) {
        expect(merged[key]).toBe(value)
      }
      // Upstream key remains intact
      expect(merged['Model Square']).toBeTruthy()
      // Key parity with en prevents missing keys when fallbackLng is false
      for (const key of enKeys) {
        expect(merged[key], `Missing key '${key}' in locale '${locale}'`).toBeDefined()
      }
    }
  })

  it('loads only the requested locale on init and fetches additional locales on changeLanguage', async () => {
    const instance = createInstance()
    await instance.use(createLazyLocaleBackend()).init({
      lng: 'zhCN',
      fallbackLng: false,
      supportedLngs: [...SUPPORTED_LOCALE_CODES],
      load: 'currentOnly',
      ns: ['translation'],
      defaultNS: 'translation',
      nsSeparator: false,
    })

    expect(instance.hasResourceBundle('zhCN', 'translation')).toBe(true)
    expect(instance.hasResourceBundle('ja', 'translation')).toBe(false)
    expect(instance.hasResourceBundle('ru', 'translation')).toBe(false)

    const zhOverlay = await loadBrandLocaleOverlay('zhCN')
    expect(instance.t('Gateway Architecture')).toBe(
      zhOverlay['Gateway Architecture']
    )

    await instance.changeLanguage('ja')
    expect(instance.hasResourceBundle('ja', 'translation')).toBe(true)
    const jaOverlay = await loadBrandLocaleOverlay('ja')
    expect(instance.t('Gateway Architecture')).toBe(
      jaOverlay['Gateway Architecture']
    )
  })

  it('keeps base bundle immutable when applying an overlay', () => {
    const base = { translation: { Keep: 'base', Override: 'old' } }
    const out = mergeLocaleOverlay(base, { Override: 'new', Added: 'yes' })
    expect(out.translation).toEqual({
      Keep: 'base',
      Override: 'new',
      Added: 'yes',
    })
    expect(base.translation.Override).toBe('old')
  })
})
