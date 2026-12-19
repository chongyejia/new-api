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
import type { BackendModule, ReadCallback } from 'i18next'

import { convertDetectedLanguage } from './languages'

export type LocaleResourceBundle = {
  readonly translation: Readonly<Record<string, string>>
}

export const SUPPORTED_LOCALE_CODES = [
  'en',
  'zhCN',
  'fr',
  'ru',
  'ja',
  'vi',
  'zhTW',
] as const

export type SupportedLocaleCode = (typeof SUPPORTED_LOCALE_CODES)[number]

const SUPPORTED_LOCALE_SET = new Set<string>(SUPPORTED_LOCALE_CODES)

export function isSupportedLocale(value: string): value is SupportedLocaleCode {
  return SUPPORTED_LOCALE_SET.has(value)
}

/**
 * Normalize any browser-detected or user-supplied locale code onto one of our
 * seven supported i18n codes, falling back to `en` for unsupported languages.
 */
export function resolveSupportedLocale(value?: string | null): SupportedLocaleCode {
  if (!value) return 'en'
  const mapped = convertDetectedLanguage(value.trim())
  if (isSupportedLocale(mapped)) return mapped
  const primary = mapped.split(/[-_]/)[0]?.toLowerCase() ?? ''
  if (isSupportedLocale(primary)) return primary
  return 'en'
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

// Each upstream locale catalog and its small CYJ brand overlay share the same
// webpackChunkName so Rspack emits one self-contained async chunk per language.
const UPSTREAM_LOCALE_LOADERS: Readonly<
  Record<SupportedLocaleCode, () => Promise<{ default: LocaleResourceBundle }>>
> = {
  en: () => import(/* webpackChunkName: "locale-en" */ './locales/en.json'),
  zhCN: () => import(/* webpackChunkName: "locale-zhCN" */ './locales/zh.json'),
  fr: () => import(/* webpackChunkName: "locale-fr" */ './locales/fr.json'),
  ru: () => import(/* webpackChunkName: "locale-ru" */ './locales/ru.json'),
  ja: () => import(/* webpackChunkName: "locale-ja" */ './locales/ja.json'),
  vi: () => import(/* webpackChunkName: "locale-vi" */ './locales/vi.json'),
  zhTW: () =>
    import(/* webpackChunkName: "locale-zhTW" */ './locales/zh-TW.json'),
}

const BRAND_OVERLAY_LOADERS: Readonly<
  Record<
    SupportedLocaleCode,
    () => Promise<{ default: Readonly<Record<string, string>> }>
  >
> = {
  en: () =>
    import(/* webpackChunkName: "locale-en" */ './brand-locales/en.json'),
  zhCN: () =>
    import(/* webpackChunkName: "locale-zhCN" */ './brand-locales/zh.json'),
  fr: () =>
    import(/* webpackChunkName: "locale-fr" */ './brand-locales/fr.json'),
  ru: () =>
    import(/* webpackChunkName: "locale-ru" */ './brand-locales/ru.json'),
  ja: () =>
    import(/* webpackChunkName: "locale-ja" */ './brand-locales/ja.json'),
  vi: () =>
    import(/* webpackChunkName: "locale-vi" */ './brand-locales/vi.json'),
  zhTW: () =>
    import(/* webpackChunkName: "locale-zhTW" */ './brand-locales/zh-TW.json'),
}

const loadedTranslationCache = new Map<
  SupportedLocaleCode,
  Promise<Record<string, string>>
>()

export async function loadBrandLocaleOverlay(
  locale: SupportedLocaleCode
): Promise<Readonly<Record<string, string>>> {
  const mod = await BRAND_OVERLAY_LOADERS[locale]()
  return mod.default
}

export function loadLocaleTranslation(
  rawLocale: string
): Promise<Record<string, string>> {
  const locale = resolveSupportedLocale(rawLocale)
  const cached = loadedTranslationCache.get(locale)
  if (cached) return cached

  const pending = Promise.all([
    UPSTREAM_LOCALE_LOADERS[locale](),
    BRAND_OVERLAY_LOADERS[locale](),
  ]).then(
    ([baseMod, overlayMod]) =>
      mergeLocaleOverlay(baseMod.default, overlayMod.default).translation
  )

  loadedTranslationCache.set(locale, pending)
  return pending.catch((error: unknown) => {
    loadedTranslationCache.delete(locale)
    throw error
  })
}

async function readLocaleWithCallback(
  language: string,
  callback: ReadCallback
): Promise<void> {
  try {
    const translations = await loadLocaleTranslation(language)
    callback(null, translations)
  } catch (error: unknown) {
    callback(error instanceof Error ? error : new Error(String(error)), null)
  }
}

export function createLazyLocaleBackend(): BackendModule {
  return {
    type: 'backend',
    init() {
      // No external backend options required.
    },
    read(language: string, _namespace: string, callback: ReadCallback) {
      void readLocaleWithCallback(language, callback)
    },
  }
}
