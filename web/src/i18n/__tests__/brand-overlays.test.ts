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
import { describe, expect, it } from 'vitest'

import {
  brandLocaleOverlays,
  mergeLocaleOverlay,
  type SupportedLocaleCode,
} from '../brand-overlays'
import { resources } from '../config'

const ALL_LOCALES: SupportedLocaleCode[] = [
  'en',
  'zhCN',
  'fr',
  'ru',
  'ja',
  'vi',
  'zhTW',
]

describe('brand-overlays i18n seam', () => {
  it('merges every brand overlay key into every supported locale without dropping upstream keys', () => {
    for (const locale of ALL_LOCALES) {
      const merged = resources[locale].translation
      const overlay = brandLocaleOverlays[locale]
      expect(Object.keys(overlay).length).toBeGreaterThan(50)
      for (const [key, value] of Object.entries(overlay)) {
        expect(merged[key]).toBe(value)
      }
      // Upstream key remains intact
      expect(merged['Model Square']).toBeTruthy()
    }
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
