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
export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

const HTML_TAG_RE =
  /<!doctype\s+html|<\/?(?:html|head|body|style|script|main|section|article|header|footer|nav|aside|div|span|p|a|h[1-6]|ul|ol|li|table|thead|tbody|tr|th|td|img|iframe|form|button|input|blockquote|pre|code|br|hr|figure|figcaption|details|summary|svg)(?=[\s/>])/i

export function isLikelyHtml(value: string): boolean {
  const withoutCode = value
    .replaceAll(/```[\s\S]*?```/g, '')
    .replaceAll(/`[^`\n]+`/g, '')
  return HTML_TAG_RE.test(withoutCode)
}
