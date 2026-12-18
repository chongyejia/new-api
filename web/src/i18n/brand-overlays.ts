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
import brandEn from './brand-locales/en.json'
import brandFr from './brand-locales/fr.json'
import brandJa from './brand-locales/ja.json'
import brandRu from './brand-locales/ru.json'
import brandVi from './brand-locales/vi.json'
import brandZhTW from './brand-locales/zh-TW.json'
import brandZhCN from './brand-locales/zh.json'

export type LocaleResourceBundle = {
  readonly translation: Readonly<Record<string, string>>
}

export type SupportedLocaleCode =
  | 'en'
  | 'zhCN'
  | 'fr'
  | 'ru'
  | 'ja'
  | 'vi'
  | 'zhTW'

export const brandLocaleOverlays: Readonly<
  Record<SupportedLocaleCode, Readonly<Record<string, string>>>
> = {
  en: brandEn,
  zhCN: brandZhCN,
  fr: brandFr,
  ru: brandRu,
  ja: brandJa,
  vi: brandVi,
  zhTW: brandZhTW,
}

export function mergeLocaleOverlay(
  base: LocaleResourceBundle,
  overlay: Readonly<Record<string, string>>
): { translation: Record<string, string> } {
  return {
    translation: {
      ...base.translation,
      ...overlay,
    },
  }
}

export function withBrandOverlays(
  baseResources: Readonly<Record<SupportedLocaleCode, LocaleResourceBundle>>
): Record<SupportedLocaleCode, { translation: Record<string, string> }> {
  return {
    en: mergeLocaleOverlay(baseResources.en, brandLocaleOverlays.en),
    zhCN: mergeLocaleOverlay(baseResources.zhCN, brandLocaleOverlays.zhCN),
    fr: mergeLocaleOverlay(baseResources.fr, brandLocaleOverlays.fr),
    ru: mergeLocaleOverlay(baseResources.ru, brandLocaleOverlays.ru),
    ja: mergeLocaleOverlay(baseResources.ja, brandLocaleOverlays.ja),
    vi: mergeLocaleOverlay(baseResources.vi, brandLocaleOverlays.vi),
    zhTW: mergeLocaleOverlay(baseResources.zhTW, brandLocaleOverlays.zhTW),
  }
}
