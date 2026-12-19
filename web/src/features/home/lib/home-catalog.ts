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
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

import { getPricing } from '@/features/pricing/api'
import type {
  PricingData,
  PricingModel,
  PricingVendor,
} from '@/features/pricing/types'

export type CatalogAdapter = () => Promise<PricingData>

export interface CatalogModelPill {
  id: string
  modelName: string
  vendorName: string
  iconKey: string
  meta: string
  tag: string
}

export interface HomeCatalogView {
  isLive: boolean
  modelCount: number
  vendorCount: number
  defaultGroupRatio: number
  models: PricingModel[]
  vendors: PricingVendor[]
  vendorMap: Map<number, PricingVendor>
  floatingModels: CatalogModelPill[]
  convergingModels: CatalogModelPill[]
  marqueeRowOne: CatalogModelPill[]
  marqueeRowTwo: CatalogModelPill[]
  featuredPricingModels: PricingModel[]
}

const FALLBACK_VENDORS: PricingVendor[] = [
  { id: 1, name: 'OpenAI', icon: 'OpenAI' },
  { id: 2, name: 'Anthropic', icon: 'Claude.Color' },
  { id: 3, name: 'Google', icon: 'Gemini.Color' },
  { id: 4, name: '阿里巴巴', icon: 'Qwen.Color' },
  { id: 5, name: 'DeepSeek', icon: 'DeepSeek.Color' },
  { id: 6, name: '字节跳动', icon: 'Doubao.Color' },
  { id: 7, name: 'Moonshot', icon: 'Moonshot' },
  { id: 8, name: '智谱', icon: 'Zhipu.Color' },
  { id: 9, name: 'MiniMax', icon: 'Minimax.Color' },
]

const FALLBACK_MODELS: PricingModel[] = [
  {
    id: 1,
    model_name: 'claude-sonnet-5-5',
    vendor_id: 2,
    quota_type: 0,
    model_ratio: 1.5,
    model_price: 0,
    completion_ratio: 3,
    enable_groups: ['default'],
    supported_endpoint_types: ['anthropic', 'openai'],
    tags: '对话,代码',
  },
  {
    id: 2,
    model_name: 'gpt-6.2-sol',
    vendor_id: 1,
    quota_type: 0,
    model_ratio: 1,
    model_price: 0,
    completion_ratio: 4,
    enable_groups: ['default'],
    supported_endpoint_types: ['openai'],
    tags: '对话,旗舰',
  },
  {
    id: 3,
    model_name: 'gemini-4-neon',
    vendor_id: 3,
    quota_type: 0,
    model_ratio: 0.25,
    model_price: 0,
    completion_ratio: 3,
    enable_groups: ['default'],
    supported_endpoint_types: ['gemini', 'openai'],
    tags: '对话,旗舰',
  },
  {
    id: 4,
    model_name: 'deepseek-v4-pro',
    vendor_id: 5,
    quota_type: 0,
    model_ratio: 1,
    model_price: 0,
    completion_ratio: 3,
    enable_groups: ['default'],
    supported_endpoint_types: ['openai', 'anthropic'],
    tags: '对话,推理',
  },
  {
    id: 5,
    model_name: 'qwen4-max',
    vendor_id: 4,
    quota_type: 0,
    model_ratio: 0.8,
    model_price: 0,
    completion_ratio: 3,
    enable_groups: ['default'],
    supported_endpoint_types: ['openai'],
    tags: '对话,旗舰',
  },
  {
    id: 6,
    model_name: 'kimi-k3.1-pro',
    vendor_id: 7,
    quota_type: 0,
    model_ratio: 0.6,
    model_price: 0,
    completion_ratio: 3,
    enable_groups: ['default'],
    supported_endpoint_types: ['openai'],
    tags: '对话,长上下文',
  },
  {
    id: 7,
    model_name: 'doubao-seed-2-1-pro-260915',
    vendor_id: 6,
    quota_type: 0,
    model_ratio: 0.8,
    model_price: 0,
    completion_ratio: 3,
    enable_groups: ['default'],
    supported_endpoint_types: ['openai'],
    tags: '对话,旗舰',
  },
  {
    id: 8,
    model_name: 'glm-5.3-prime',
    vendor_id: 8,
    quota_type: 0,
    model_ratio: 0.5,
    model_price: 0,
    completion_ratio: 3,
    enable_groups: ['default'],
    supported_endpoint_types: ['openai'],
    tags: '对话,旗舰',
  },
  {
    id: 9,
    model_name: 'doubao-seedream-5-5-261028',
    vendor_id: 6,
    quota_type: 1,
    model_ratio: 0,
    model_price: 0.04,
    completion_ratio: 0,
    enable_groups: ['default'],
    supported_endpoint_types: ['openai'],
    tags: '图像生成,旗舰',
  },
  {
    id: 10,
    model_name: 'doubao-seedance-2-5-260628',
    vendor_id: 6,
    quota_type: 1,
    model_ratio: 0,
    model_price: 0.35,
    completion_ratio: 0,
    enable_groups: ['default'],
    supported_endpoint_types: ['openai'],
    tags: '视频生成,旗舰',
  },
  {
    id: 11,
    model_name: 'gemini-nano-banana-3',
    vendor_id: 3,
    quota_type: 1,
    model_ratio: 0,
    model_price: 0.06,
    completion_ratio: 0,
    enable_groups: ['default'],
    supported_endpoint_types: ['gemini', 'openai'],
    tags: '图像生成,旗舰',
  },
  {
    id: 12,
    model_name: 'MiniMax/speech-2.8-hd',
    vendor_id: 9,
    quota_type: 1,
    model_ratio: 0,
    model_price: 0.03,
    completion_ratio: 0,
    enable_groups: ['default'],
    supported_endpoint_types: ['openai'],
    tags: '语音合成',
  },
]

const FLAGSHIP_SLOTS: ReadonlyArray<{
  id: string
  preferred: readonly string[]
  matchPrefix: string
  meta: string
  fallbackIcon: string
  fallbackVendor: string
}> = [
  {
    id: 'deepseek',
    preferred: ['deepseek-v4-pro', 'deepseek-reasoner'],
    matchPrefix: 'deepseek',
    meta: 'SSE · reasoning',
    fallbackIcon: 'DeepSeek.Color',
    fallbackVendor: 'DeepSeek',
  },
  {
    id: 'claude',
    preferred: ['claude-sonnet-5-5', 'claude-opus-5-5'],
    matchPrefix: 'claude',
    meta: '/v1/messages',
    fallbackIcon: 'Claude.Color',
    fallbackVendor: 'Anthropic',
  },
  {
    id: 'gpt',
    preferred: ['gpt-6.2-sol', 'gpt-6.2-astra'],
    matchPrefix: 'gpt-',
    meta: '/v1/responses',
    fallbackIcon: 'OpenAI',
    fallbackVendor: 'OpenAI',
  },
  {
    id: 'gemini',
    preferred: ['gemini-4-neon', 'gemini-4-carbon'],
    matchPrefix: 'gemini',
    meta: 'multimodal',
    fallbackIcon: 'Gemini.Color',
    fallbackVendor: 'Google',
  },
  {
    id: 'qwen',
    preferred: ['qwen4-max', 'qwen3.8-max'],
    matchPrefix: 'qwen',
    meta: 'chat · tool',
    fallbackIcon: 'Qwen.Color',
    fallbackVendor: '阿里巴巴',
  },
  {
    id: 'kimi',
    preferred: ['kimi-k3.1-pro'],
    matchPrefix: 'kimi',
    meta: 'long-context',
    fallbackIcon: 'Moonshot',
    fallbackVendor: 'Moonshot',
  },
]

const FEATURED_PRICING_PREFERENCES: readonly (readonly string[])[] = [
  ['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-'],
  ['gpt-6.2-sol', 'gpt-6.2-astra', 'gpt-'],
  ['gemini-4-neon', 'gemini-4-carbon', 'gemini-'],
  ['deepseek-v4-pro', 'deepseek-v4.1-flash', 'deepseek-'],
  ['qwen4-max', 'qwen3.8-max', 'qwen'],
]

const FEATURED_ROW_COUNT = 5

export function inferCatalogIconKey(
  model: Pick<PricingModel, 'model_name' | 'vendor_id' | 'vendor_name' | 'icon'>,
  vendorMap: Map<number, PricingVendor>
): string {
  if (model.icon) return model.icon
  const vendor = model.vendor_id ? vendorMap.get(model.vendor_id) : undefined
  if (vendor?.icon) return vendor.icon
  const lower = `${model.vendor_name ?? ''} ${model.model_name}`.toLowerCase()
  if (lower.includes('claude') || lower.includes('anthropic')) return 'Claude.Color'
  if (lower.includes('gemini') || lower.includes('google')) return 'Gemini.Color'
  if (lower.includes('deepseek')) return 'DeepSeek.Color'
  if (lower.includes('qwen') || lower.includes('wan') || lower.includes('z-image') || lower.includes('阿里')) {
    return 'Qwen.Color'
  }
  if (lower.includes('doubao') || lower.includes('字节')) return 'Doubao.Color'
  if (lower.includes('kimi') || lower.includes('moonshot')) return 'Moonshot'
  if (lower.includes('glm') || lower.includes('智谱')) return 'Zhipu.Color'
  if (lower.includes('minimax')) return 'Minimax.Color'
  if (lower.includes('gpt') || lower.includes('openai')) return 'OpenAI'
  return 'OpenAI'
}

export function inferModalityTag(model: Pick<PricingModel, 'model_name' | 'tags'>): string {
  const tags = (model.tags ?? '').toLowerCase()
  const name = model.model_name.toLowerCase()
  if (tags.includes('视频') || name.includes('seedance') || name.includes('omni-1.2') || name.includes('video')) {
    return 'VIDEO'
  }
  if (tags.includes('图像') || name.includes('image') || name.includes('seedream') || name.includes('banana')) {
    return 'IMG'
  }
  if (tags.includes('语音') || name.includes('tts') || name.includes('speech')) {
    return 'AUDIO'
  }
  if (tags.includes('推理') || name.includes('reasoner') || name.includes('opus') || name.includes('astra')) {
    return 'REASON'
  }
  if (tags.includes('视觉') || tags.includes('ocr') || name.includes('-vl-')) {
    return 'VISION'
  }
  if (tags.includes('长上下文') || name.includes('kimi')) {
    return 'LONG'
  }
  if (tags.includes('代码') || name.includes('sonnet')) {
    return 'CODE'
  }
  return 'CHAT'
}

function pickModelForSlot(
  models: PricingModel[],
  preferred: readonly string[],
  matchPrefix: string
): PricingModel | undefined {
  for (const exact of preferred) {
    const found = models.find((m) => m.model_name === exact)
    if (found) return found
  }
  return models.find((m) => m.model_name.toLowerCase().includes(matchPrefix))
}

function selectFeaturedPricingModels(models: PricingModel[]): PricingModel[] {
  const tokenModels = models.filter(
    (m) =>
      m.quota_type === 0 &&
      typeof m.model_ratio === 'number' &&
      m.model_ratio > 0
  )
  const candidates = tokenModels.length > 0 ? tokenModels : models
  const picked: PricingModel[] = []
  const seen = new Set<string>()

  for (const group of FEATURED_PRICING_PREFERENCES) {
    let matched: PricingModel | undefined
    for (const pattern of group) {
      matched = candidates.find(
        (m) =>
          !seen.has(m.model_name) &&
          (m.model_name === pattern || m.model_name.toLowerCase().includes(pattern))
      )
      if (matched) break
    }
    if (matched) {
      picked.push(matched)
      seen.add(matched.model_name)
    }
    if (picked.length >= FEATURED_ROW_COUNT) break
  }

  for (const model of candidates) {
    if (picked.length >= FEATURED_ROW_COUNT) break
    if (!seen.has(model.model_name)) {
      picked.push(model)
      seen.add(model.model_name)
    }
  }

  return picked
}

function buildMarqueeRows(
  models: PricingModel[],
  vendorMap: Map<number, PricingVendor>
): { rowOne: CatalogModelPill[]; rowTwo: CatalogModelPill[] } {
  // Prioritize diverse models across all vendors and modalities (text/image/video/audio)
  const byVendor = new Map<string, PricingModel[]>()
  for (const model of models) {
    const vname =
      (model.vendor_id ? vendorMap.get(model.vendor_id)?.name : undefined) ||
      model.vendor_name ||
      'AIXHub'
    const bucket = byVendor.get(vname) ?? []
    bucket.push(model)
    byVendor.set(vname, bucket)
  }

  const ordered: PricingModel[] = []
  const buckets = [...byVendor.values()]
  let round = 0
  while (ordered.length < 20) {
    let addedInRound = false
    for (const bucket of buckets) {
      if (round < bucket.length) {
        ordered.push(bucket[round])
        addedInRound = true
        if (ordered.length >= 20) break
      }
    }
    if (!addedInRound) break
    round += 1
  }

  const pills: CatalogModelPill[] = ordered.map((model) => {
    const vendorName =
      (model.vendor_id ? vendorMap.get(model.vendor_id)?.name : undefined) ||
      model.vendor_name ||
      'AIXHub'
    return {
      id: model.model_name,
      modelName: model.model_name,
      vendorName,
      iconKey: inferCatalogIconKey(model, vendorMap),
      meta: model.supported_endpoint_types?.[0] || 'openai',
      tag: inferModalityTag(model),
    }
  })

  const rowOne: CatalogModelPill[] = []
  const rowTwo: CatalogModelPill[] = []
  pills.forEach((pill, index) => {
    if (index % 2 === 0) {
      rowOne.push(pill)
    } else {
      rowTwo.push(pill)
    }
  })

  return {
    rowOne: rowOne.length > 0 ? rowOne : pills,
    rowTwo: rowTwo.length > 0 ? rowTwo : pills,
  }
}

export function buildHomeCatalog(
  payload?: PricingData | null
): HomeCatalogView {
  const liveModels =
    payload?.success && Array.isArray(payload.data) && payload.data.length > 0
      ? payload.data
      : null
  const hasLive = liveModels !== null
  const models = liveModels ?? FALLBACK_MODELS
  const vendors =
    hasLive && Array.isArray(payload?.vendors) && payload.vendors.length > 0
      ? payload.vendors
      : FALLBACK_VENDORS

  const vendorMap = new Map<number, PricingVendor>()
  for (const vendor of vendors) {
    vendorMap.set(vendor.id, vendor)
  }

  const slotPills: CatalogModelPill[] = FLAGSHIP_SLOTS.map((slot) => {
    const matched = pickModelForSlot(models, slot.preferred, slot.matchPrefix)
    const modelName = matched?.model_name ?? slot.preferred[0]
    const vendorName =
      (matched?.vendor_id ? vendorMap.get(matched.vendor_id)?.name : undefined) ||
      matched?.vendor_name ||
      slot.fallbackVendor
    const iconKey = matched
      ? inferCatalogIconKey(matched, vendorMap)
      : slot.fallbackIcon
    return {
      id: slot.id,
      modelName,
      vendorName,
      iconKey,
      meta: slot.meta,
      tag: matched ? inferModalityTag(matched) : 'CHAT',
    }
  })

  const { rowOne, rowTwo } = buildMarqueeRows(models, vendorMap)

  return {
    isLive: hasLive,
    modelCount: models.length,
    vendorCount: vendors.length,
    defaultGroupRatio: payload?.group_ratio?.default ?? 1,
    models,
    vendors,
    vendorMap,
    floatingModels: slotPills,
    convergingModels: slotPills,
    marqueeRowOne: rowOne,
    marqueeRowTwo: rowTwo,
    featuredPricingModels: selectFeaturedPricingModels(models),
  }
}

export function canSelfRegister(
  status?: {
    self_use_mode_enabled?: boolean
    register_enabled?: boolean
  } | null
): boolean {
  if (!status) return false
  return !status.self_use_mode_enabled && status.register_enabled !== false
}

export const DEFAULT_INTERNAL_DOCS_HREF = '/#quickstart'

const UPSTREAM_DEFAULT_DOCS_HOST = 'docs.newapi.pro'

export interface ResolvedDocsLink {
  href: string
  external: boolean
}

export function resolveDocsLink(rawDocsLink?: string | null): ResolvedDocsLink {
  const trimmed = rawDocsLink?.trim()
  if (!trimmed) {
    return { href: DEFAULT_INTERNAL_DOCS_HREF, external: false }
  }
  try {
    const parsed = new URL(trimmed)
    if (
      parsed.hostname === UPSTREAM_DEFAULT_DOCS_HOST ||
      parsed.hostname.endsWith(`.${UPSTREAM_DEFAULT_DOCS_HOST}`)
    ) {
      return { href: DEFAULT_INTERNAL_DOCS_HREF, external: false }
    }
    return { href: trimmed, external: true }
  } catch {
    return { href: trimmed, external: false }
  }
}

export function splitInternalHref(href: string): { to: string; hash?: string } {
  const hashIndex = href.indexOf('#')
  if (hashIndex === -1) return { to: href }
  const to = href.slice(0, hashIndex) || '/'
  const hash = href.slice(hashIndex + 1)
  return hash ? { to, hash } : { to }
}

export const HOME_CATALOG_QUERY_KEY = ['home-catalog'] as const

export function useHomeCatalog(adapter: CatalogAdapter = getPricing): HomeCatalogView {
  const { data } = useQuery({
    queryKey: HOME_CATALOG_QUERY_KEY,
    queryFn: adapter,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })

  return useMemo(() => buildHomeCatalog(data), [data])
}
