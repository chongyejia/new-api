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
import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'

import {
  SUPPORTED_LOCALE_CODES,
  createLazyLocaleBackend,
  resolveSupportedLocale,
} from './brand-overlays'

export const i18nReady = i18n
  .use(createLazyLocaleBackend())
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: false,
    supportedLngs: [...SUPPORTED_LOCALE_CODES],
    load: 'currentOnly',
    ns: ['translation'],
    defaultNS: 'translation',
    nsSeparator: false, // Allow literal colons in keys (e.g., URLs, labels)
    debug: import.meta.env.DEV,
    interpolation: {
      escapeValue: false, // not needed for react as it escapes by default
    },
    react: {
      useSuspense: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      // Map browser BCP-47 tags onto our 7 supported locale codes (`zhCN`,
      // `zhTW`, `en`, `fr`, `ru`, `ja`, `vi`), falling back to `en` so only
      // the active locale chunk is fetched on first paint.
      convertDetectedLanguage: resolveSupportedLocale,
    },
  })

export default i18n
