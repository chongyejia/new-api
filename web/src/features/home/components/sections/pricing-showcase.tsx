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
import { Link } from '@tanstack/react-router'
import { ArrowRight, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'
import { getPricing } from '@/features/pricing/api'
import {
  calculateTokenPrice,
  stripTrailingZeros,
} from '@/features/pricing/lib/price'
import type { PricingModel, PricingVendor } from '@/features/pricing/types'
import { useSystemConfig } from '@/hooks/use-system-config'
import { formatBillingCurrencyFromUSD } from '@/lib/currency'
import { getLobeIcon } from '@/lib/lobe-icon'

const FEATURED_MODEL_PREFIXES = [
  'claude-',
  'gpt-',
  'gemini-',
  'deepseek-',
  'qwen',
] as const

const FEATURED_ROW_COUNT = 5

function selectFeaturedModels(models: PricingModel[]): PricingModel[] {
  const tokenModels = models.filter(
    (m) =>
      m.quota_type === 0 &&
      typeof m.model_ratio === 'number' &&
      m.model_ratio > 0
  )
  const candidates = tokenModels.length > 0 ? tokenModels : models

  const picked: PricingModel[] = []
  const pickedNames = new Set<string>()

  for (const prefix of FEATURED_MODEL_PREFIXES) {
    const match = candidates.find(
      (m) =>
        !pickedNames.has(m.model_name) &&
        m.model_name.toLowerCase().includes(prefix)
    )
    if (match) {
      picked.push(match)
      pickedNames.add(match.model_name)
    }
    if (picked.length >= FEATURED_ROW_COUNT) break
  }

  for (const model of candidates) {
    if (picked.length >= FEATURED_ROW_COUNT) break
    if (!pickedNames.has(model.model_name)) {
      picked.push(model)
      pickedNames.add(model.model_name)
    }
  }

  return picked
}

function formatPricePerMillion(usdPrice: number): string {
  if (!Number.isFinite(usdPrice) || usdPrice < 0) return '-'
  return stripTrailingZeros(formatBillingCurrencyFromUSD(usdPrice))
}

function resolveModelIcon(
  model: PricingModel,
  vendorMap: Map<number, PricingVendor>
) {
  const vendor = model.vendor_id ? vendorMap.get(model.vendor_id) : undefined
  if (vendor?.icon) {
    const rendered = getLobeIcon(vendor.icon, 18)
    if (rendered) return rendered
  }
  const lower = `${model.vendor_name ?? ''} ${model.model_name}`.toLowerCase()
  if (lower.includes('claude') || lower.includes('anthropic')) {
    return getLobeIcon('Claude.Color', 18)
  }
  if (lower.includes('gemini') || lower.includes('google')) {
    return getLobeIcon('Gemini.Color', 18)
  }
  if (lower.includes('deepseek')) {
    return getLobeIcon('DeepSeek.Color', 18)
  }
  if (lower.includes('qwen') || lower.includes('alibaba')) {
    return getLobeIcon('Qwen.Color', 18)
  }
  if (lower.includes('gpt') || lower.includes('openai')) {
    return getLobeIcon('OpenAI', 18)
  }
  return <Sparkles className='text-primary size-4' aria-hidden='true' />
}

export function PricingShowcase() {
  const { t } = useTranslation()
  const { systemName } = useSystemConfig()

  const { data } = useQuery({
    queryKey: ['home-pricing-preview'],
    queryFn: getPricing,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  const { featured, totalCount, groupRatio, vendorMap } = useMemo(() => {
    const list = Array.isArray(data?.data) ? data.data : []
    const vMap = new Map<number, PricingVendor>()
    if (Array.isArray(data?.vendors)) {
      for (const vendor of data.vendors) {
        vMap.set(vendor.id, vendor)
      }
    }
    const ratio = data?.group_ratio?.default ?? 1
    return {
      featured: selectFeaturedModels(list),
      totalCount: list.length,
      groupRatio: ratio,
      vendorMap: vMap,
    }
  }, [data])

  if (featured.length === 0) {
    return null
  }

  const brandColumnTitle = (systemName || 'GATEWAY').toUpperCase()

  return (
    <section className='border-border/70 relative z-10 border-b px-6 py-24 md:py-28'>
      <div className='mx-auto max-w-5xl'>
        <AnimateInView className='mb-12 text-center'>
          <p className='text-primary mb-3 font-mono text-xs font-semibold tracking-[0.16em] uppercase'>
            {t('Pricing')}
          </p>
          <h2 className='text-3xl leading-[1.15] font-bold tracking-tight sm:text-4xl'>
            {t('Transparent pricing, synced in real time')}
          </h2>
          <p className='text-muted-foreground mx-auto mt-3.5 max-w-xl text-sm leading-relaxed sm:text-[15px]'>
            {t(
              'Per-million-token billing with clear group ratios and zero hidden markup.'
            )}
          </p>
        </AnimateInView>

        <AnimateInView
          animation='scale-in'
          className='cyj-surface-card overflow-hidden rounded-2xl'
        >
          {/* Table header */}
          <div className='border-border/75 bg-panel/60 text-muted-foreground hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.1fr)_auto] items-center gap-4 border-b px-6 py-3.5 font-mono text-[11px] font-semibold tracking-wider uppercase sm:grid'>
            <span>{t('Model')}</span>
            <span>{t('Endpoints')}</span>
            <span className='text-right'>{brandColumnTitle} / 1M</span>
            <span className='w-20 text-right'>{t('Mode')}</span>
          </div>

          {/* Real live model rows */}
          <div className='divide-border/65 divide-y'>
            {featured.map((model) => {
              const inputPrice = calculateTokenPrice(model, 'input', groupRatio)
              const outputPrice = calculateTokenPrice(
                model,
                'output',
                groupRatio
              )
              const vendor = model.vendor_id
                ? vendorMap.get(model.vendor_id)
                : undefined
              const vendorName = vendor?.name || model.vendor_name || ''
              const endpointList = model.supported_endpoint_types ?? []
              const endpoints = endpointList.slice(0, 3) // allow-hardcoded-limit: 首页定价行最多展示 3 个协议徽标防止换行溢出

              return (
                <Link
                  key={model.model_name}
                  to='/pricing'
                  className='group hover:bg-brand-soft/30 grid grid-cols-1 items-center gap-3 px-5 py-4 transition-colors sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.1fr)_auto] sm:gap-4 sm:px-6'
                >
                  {/* Model identity */}
                  <div className='flex min-w-0 items-center gap-3'>
                    <div className='border-border/75 bg-panel flex size-9 shrink-0 items-center justify-center rounded-xl border'>
                      {resolveModelIcon(model, vendorMap)}
                    </div>
                    <div className='min-w-0'>
                      <div className='flex items-center gap-2'>
                        <span className='group-hover:text-primary truncate font-mono text-sm font-semibold transition-colors'>
                          {model.model_name}
                        </span>
                      </div>
                      {vendorName && (
                        <span className='text-muted-foreground block truncate text-xs'>
                          {vendorName}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Supported endpoints */}
                  <div className='flex flex-wrap items-center gap-1.5'>
                    {endpoints.length > 0 ? (
                      endpoints.map((ep) => (
                        <span
                          key={ep}
                          className='border-border/80 bg-panel/80 text-muted-foreground rounded-md border px-2 py-0.5 font-mono text-[10.5px]'
                        >
                          {ep}
                        </span>
                      ))
                    ) : (
                      <span className='border-border/80 bg-panel/80 text-muted-foreground rounded-md border px-2 py-0.5 font-mono text-[10.5px]'>
                        openai
                      </span>
                    )}
                  </div>

                  {/* Real input/output price */}
                  <div className='flex flex-row items-center justify-between gap-2 font-mono text-xs tabular-nums sm:flex-col sm:items-end sm:gap-0.5'>
                    <span className='text-muted-foreground'>
                      input{' '}
                      <strong className='text-primary font-semibold'>
                        {formatPricePerMillion(inputPrice)}
                      </strong>
                    </span>
                    <span className='text-muted-foreground'>
                      output{' '}
                      <strong className='text-foreground font-semibold'>
                        {formatPricePerMillion(outputPrice)}
                      </strong>
                    </span>
                  </div>

                  {/* Billing mode badge */}
                  <div className='hidden w-20 justify-end sm:flex'>
                    <span className='border-brand-border bg-brand-soft/65 text-primary rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold'>
                      {model.quota_type === 0 ? 'Token' : 'Fixed'}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Footer link bar */}
          <div className='border-border/75 bg-panel/45 flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3.5 text-xs sm:px-6'>
            <span className='text-muted-foreground font-mono text-[11px]'>
              {t('{{count}} live models available · real-time billing sync', {
                count: totalCount,
              })}
            </span>
            <Link
              to='/pricing'
              className='text-primary hover:text-primary/80 inline-flex items-center gap-1.5 font-medium transition-colors'
            >
              <span>{t('View all model pricing')}</span>
              <ArrowRight className='size-3.5' aria-hidden='true' />
            </Link>
          </div>
        </AnimateInView>
      </div>
    </section>
  )
}
