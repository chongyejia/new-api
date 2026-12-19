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
import {
  useCallback,
  useMemo,
  useRef,
  type PointerEvent,
  type ReactNode,
} from 'react'
import {
  ByteDance,
  Claude,
  DeepSeek,
  Gemini,
  OpenAI,
  Qwen,
} from '@lobehub/icons'
import {
  Code,
  DollarSign,
  GitBranch,
  Layers,
  Shield,
} from 'lucide-react'
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'
import { getLobeIcon } from '@/lib/lobe-icon'

import { useHomeCatalog } from '../../lib/home-catalog'
import { HeroTerminalDemo } from '../hero-terminal-demo'

interface FeaturesProps {
  className?: string
}

const FALLBACK_PROVIDER_CHIPS: { name: string; icon: ReactNode }[] = [
  { name: 'OpenAI', icon: <OpenAI size={14} /> },
  { name: 'Anthropic', icon: <Claude.Color size={14} /> },
  { name: 'Google', icon: <Gemini.Color size={14} /> },
  { name: 'DeepSeek', icon: <DeepSeek.Color size={14} /> },
  { name: 'Qwen', icon: <Qwen.Color size={14} /> },
  { name: 'ByteDance', icon: <ByteDance.Color size={14} /> },
]

const COMPATIBLE_CLIENTS = [
  'Cursor',
  'Claude Code',
  'Cherry Studio',
  'LangChain',
  'OpenAI SDK',
  'Vercel AI SDK',
] as const

export function Features(_props: FeaturesProps) {
  const { t } = useTranslation()
  const catalog = useHomeCatalog()
  const terminalSectionRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()

  const providerChips = useMemo(() => {
    if (!catalog.isLive || catalog.vendors.length === 0) {
      return FALLBACK_PROVIDER_CHIPS
    }
    const vendorCounts = new Map<number, number>()
    for (const model of catalog.models) {
      if (model.vendor_id != null) {
        vendorCounts.set(
          model.vendor_id,
          (vendorCounts.get(model.vendor_id) ?? 0) + 1
        )
      }
    }
    const ranked = [...catalog.vendors]
      .filter((vendor) => (vendorCounts.get(vendor.id) ?? 0) > 0)
      .sort(
        (a, b) =>
          (vendorCounts.get(b.id) ?? 0) - (vendorCounts.get(a.id) ?? 0)
      )
      .slice(0, 6) // allow-hardcoded-limit: 首页能力卡片固定展示前 6 家在用厂商以匹配 3x2 网格布局
    if (ranked.length === 0) return FALLBACK_PROVIDER_CHIPS
    return ranked.map((vendor) => ({
      name: vendor.name,
      icon: vendor.icon ? getLobeIcon(vendor.icon, 14) : null,
    }))
  }, [catalog.isLive, catalog.models, catalog.vendors])

  const { scrollYProgress } = useScroll({
    target: terminalSectionRef,
    offset: ['start end', 'end start'],
  })
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
  })
  const terminalY = useTransform(smoothScroll, [0, 1], [28, -28])

  const handleSpotlightMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const target = event.currentTarget
      const rect = target.getBoundingClientRect()
      target.style.setProperty(
        '--spotlight-x',
        `${Math.round(event.clientX - rect.left)}px`
      )
      target.style.setProperty(
        '--spotlight-y',
        `${Math.round(event.clientY - rect.top)}px`
      )
    },
    []
  )

  const features = [
    {
      id: 'routing',
      title: t('Intelligent Routing & Failover'),
      desc: t(
        'Weighted multi-channel pools with health probing and automatic retry keep availability higher than any single upstream provider.'
      ),
      spec: '429/5xx -> reroute < 1s · sliding-window health',
      icon: <GitBranch className='size-4' />,
      visual: (
        <div className='mt-5 space-y-2.5'>
          {[t('Load Balancing'), t('Rate Limiting'), t('Cost Tracking')].map(
            (step, i) => (
              <div key={step} className='flex items-center gap-2.5'>
                <div
                  className={
                    i === 0
                      ? 'border-brand-border bg-brand-soft text-primary flex size-6 items-center justify-center rounded-md border font-mono text-[11px] font-semibold'
                      : 'border-border bg-panel text-muted-foreground flex size-6 items-center justify-center rounded-md border font-mono text-[11px] font-semibold'
                  }
                >
                  0{i + 1}
                </div>
                <div className='bg-border/70 h-px flex-1' />
                <span className='text-muted-foreground text-xs font-medium'>
                  {step}
                </span>
              </div>
            )
          )}
        </div>
      ),
    },
    {
      id: 'billing',
      title: t('Transparent Metering & Ledger'),
      desc: t(
        'Real-time per-token usage accounting settled against actual upstream usage, with auditable logs and group quota isolation.'
      ),
      spec: 'real-time ledger · group ratio · auditable usage',
      icon: <DollarSign className='size-4' />,
      visual: (
        <div className='mt-5 grid grid-cols-3 gap-2'>
          {providerChips.map((item) => (
            <div
              key={item.name}
              className='border-border/80 bg-panel/70 text-muted-foreground hover:border-brand/55 hover:bg-brand-soft/60 hover:text-foreground flex items-center justify-center gap-1.5 rounded-[10px] border px-2.5 py-2 font-mono text-xs transition-colors duration-200'
            >
              {item.icon && (
                <span className='flex size-3.5 shrink-0 items-center justify-center'>
                  {item.icon}
                </span>
              )}
              <span className='truncate'>{item.name}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 'protocols',
      title: t('Native Multi-Protocol Compatibility'),
      desc: t(
        'Native OpenAI, Anthropic Messages, Responses, and Gemini endpoints let existing SDKs and AI coding tools connect with zero refactor.'
      ),
      spec: '/v1/chat/completions · /v1/messages · /v1/responses',
      icon: <Layers className='size-4' />,
      visual: (
        <div className='mt-5 flex flex-wrap items-center gap-3'>
          <div className='flex -space-x-2'>
            {['API', 'SDK', 'CLI', 'SSE'].map((n) => (
              <div
                key={n}
                className='border-background bg-panel text-foreground ring-border flex size-8 items-center justify-center rounded-full border-2 font-mono text-[10px] font-semibold ring-1'
              >
                {n}
              </div>
            ))}
          </div>
          <div className='text-muted-foreground flex items-center gap-1.5 text-xs font-medium'>
            <Code className='text-primary size-3.5' />
            {t('Multi-protocol Compatible')}
          </div>
        </div>
      ),
    },
    {
      id: 'security',
      title: t('Enterprise Key & Access Governance'),
      desc: t(
        'Scope every API token to exact models, channel groups, spend caps, expiration dates, and IP allowlists with full audit logs.'
      ),
      spec: 'RBAC · model allowlist · IP allowlist · audit trail',
      icon: <Shield className='size-4' />,
      visual: (
        <div className='mt-5 flex items-center gap-3'>
          <div className='border-brand-border bg-brand-soft flex size-12 shrink-0 items-center justify-center rounded-xl border'>
            <Shield className='text-primary size-5' strokeWidth={1.75} />
          </div>
          <div className='flex flex-wrap gap-1.5'>
            {['Bearer Token', 'Model Allowlist', 'IP Allowlist'].map((badge) => (
              <span
                key={badge}
                className='border-border/80 bg-panel/70 text-muted-foreground rounded-full border px-2.5 py-1 font-mono text-[11px]'
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      ),
    },
  ]

  return (
    <section className='relative z-10 px-6 py-24 md:py-28'>
      <div className='mx-auto max-w-6xl space-y-24'>
        {/* Part 1: Live multi-protocol interactive terminal with scroll parallax */}
        <div
          ref={terminalSectionRef}
          className='grid items-center gap-10 lg:grid-cols-12 lg:gap-12'
        >
          <AnimateInView className='lg:col-span-5'>
            <p className='text-primary mb-3 font-mono text-xs font-semibold tracking-[0.16em] uppercase'>
              {t('Live Protocol Playground')}
            </p>
            <h2 className='text-3xl leading-[1.15] font-bold tracking-tight sm:text-4xl'>
              {t('One gateway, every major AI protocol')}
            </h2>
            <p className='text-muted-foreground mt-4 text-sm leading-relaxed sm:text-[15px]'>
              {t(
                'Switch between OpenAI Chat, Responses, Anthropic Messages, and Gemini native endpoints seamlessly without rewriting your client stack.'
              )}
            </p>

            <div className='mt-6'>
              <p className='text-muted-foreground/80 mb-2.5 font-mono text-[11px] font-medium tracking-[0.12em] uppercase'>
                {t('Works seamlessly with')}
              </p>
              <div className='flex flex-wrap gap-2'>
                {COMPATIBLE_CLIENTS.map((client) => (
                  <span
                    key={client}
                    className='border-border/80 bg-card/75 text-foreground/85 rounded-full border px-3 py-1 font-mono text-xs'
                  >
                    {client}
                  </span>
                ))}
              </div>
            </div>
          </AnimateInView>

          <motion.div
            style={prefersReducedMotion ? undefined : { y: terminalY }}
            className='lg:col-span-7'
          >
            <HeroTerminalDemo />
          </motion.div>
        </div>

        {/* Part 2: Built for Production 2x2 Spotlight Grid (LoopToken style) */}
        <div>
          <AnimateInView className='mb-12 max-w-xl'>
            <p className='text-primary mb-3 font-mono text-xs font-semibold tracking-[0.16em] uppercase'>
              {t('Platform Capabilities')}
            </p>
            <h2 className='text-3xl leading-[1.15] font-bold tracking-tight sm:text-4xl'>
              {t('Built for production workloads')}
            </h2>
          </AnimateInView>

          <div className='grid gap-4 md:grid-cols-2'>
            {features.map((f, i) => (
              <AnimateInView
                key={f.id}
                delay={i * 70}
                animation='fade-up'
                className='h-full'
              >
                <div
                  onPointerMove={handleSpotlightMove}
                  className='cyj-surface-card cyj-spotlight flex h-full flex-col justify-between rounded-2xl p-7 md:p-8'
                >
                  <div>
                    <div className='border-brand-border bg-brand-soft text-primary mb-5 flex size-10 items-center justify-center rounded-[11px] border'>
                      {f.icon}
                    </div>
                    <h3 className='text-lg font-semibold tracking-tight'>
                      {f.title}
                    </h3>
                    <p className='text-muted-foreground mt-2 text-sm leading-relaxed'>
                      {f.desc}
                    </p>
                    {f.visual}
                  </div>

                  <p className='border-border/60 text-muted-foreground/85 mt-6 border-t pt-4 font-mono text-xs'>
                    {f.spec}
                  </p>
                </div>
              </AnimateInView>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
