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
import { useCallback, useRef, useState, type ReactNode } from 'react'
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { useTranslation } from 'react-i18next'

import { useSystemConfig } from '@/hooks/use-system-config'
import { getLobeIcon } from '@/lib/lobe-icon'
import { cn } from '@/lib/utils'

import { useHomeCatalog } from '../../lib/home-catalog'

type StageIndex = 0 | 1 | 2

interface CoreStageConfig {
  index: StageIndex
  num: string
  tagKey: string
  headlineKey: string
  descKey: string
  telemetry: string
  scrollAnchor: number
}

const CORE_STAGES: CoreStageConfig[] = [
  {
    index: 0,
    num: '01',
    tagKey: 'Aggregate',
    headlineKey: 'Aggregate, do not switch',
    descKey:
      'Converge {{vendors}} providers and {{models}} live models into one standard endpoint and single API key.',
    telemetry: 'OpenAI · Anthropic · Gemini -> /v1/*',
    scrollAnchor: 0.14,
  },
  {
    index: 1,
    num: '02',
    tagKey: 'Route',
    headlineKey: 'Route by weight and latency',
    descKey:
      'Dispatch every request across multi-region channel pools with model affinity, smart load balancing, and group quotas.',
    telemetry: 'weighted pool · affinity · sub-ms dispatch',
    scrollAnchor: 0.52,
  },
  {
    index: 2,
    num: '03',
    tagKey: 'Failover',
    headlineKey: 'Recover without downtime',
    descKey:
      'Detect upstream 429 or 5xx faults in milliseconds and automatically switch traffic to healthy backup channels.',
    telemetry: '429/5xx -> auto-retry · circuit breaker',
    scrollAnchor: 0.88,
  },
]

interface ConvergingChipLayout {
  id: string
  baseClass: string
  startX: number
  startY: number
  endX: number
  endY: number
}

interface ConvergingModelChip extends ConvergingChipLayout {
  label: string
  icon: ReactNode
}

const CONVERGING_LAYOUTS: readonly ConvergingChipLayout[] = [
  {
    id: 'gpt',
    baseClass: 'top-[12%] left-[8%]',
    startX: -48,
    startY: -26,
    endX: 16,
    endY: 12,
  },
  {
    id: 'qwen',
    baseClass: 'top-[4%] left-[26%]',
    startX: -20,
    startY: -44,
    endX: 8,
    endY: 14,
  },
  {
    id: 'claude',
    baseClass: 'top-[22%] right-[6%]',
    startX: 52,
    startY: -18,
    endX: -14,
    endY: 10,
  },
  {
    id: 'deepseek',
    baseClass: 'bottom-[24%] left-[7%]',
    startX: -46,
    startY: 24,
    endX: 16,
    endY: -12,
  },
  {
    id: 'gemini',
    baseClass: 'bottom-[18%] right-[9%]',
    startX: 46,
    startY: 28,
    endX: -16,
    endY: -12,
  },
  {
    id: 'kimi',
    baseClass: 'top-[6%] right-[25%]',
    startX: 22,
    startY: -40,
    endX: -8,
    endY: 14,
  },
]

function ConvergingChipItem(props: {
  chip: ConvergingModelChip
  progress: ReturnType<typeof useSpring>
  activeStage: StageIndex
  reducedMotion: boolean
}) {
  const x = useTransform(
    props.progress,
    [0, 0.55, 1],
    [props.chip.startX, props.chip.endX, props.chip.endX * 0.4]
  )
  const y = useTransform(
    props.progress,
    [0, 0.55, 1],
    [props.chip.startY, props.chip.endY, props.chip.endY * 0.4]
  )
  const scale = useTransform(props.progress, [0, 0.5, 1], [0.92, 1.03, 0.98])
  const opacity = useTransform(props.progress, [0, 0.25, 0.85, 1], [0.55, 0.96, 1, 0.85])

  const isHighlighted =
    props.activeStage === 0 ||
    (props.activeStage === 1 &&
      (props.chip.id === 'claude' || props.chip.id === 'deepseek')) ||
    (props.activeStage === 2 &&
      (props.chip.id === 'gpt' || props.chip.id === 'gemini'))

  return (
    <motion.div
      style={
        props.reducedMotion ? undefined : { x, y, scale, opacity }
      }
      className={cn(
        'pointer-events-none absolute hidden items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs backdrop-blur-md transition-colors duration-300 lg:flex',
        props.chip.baseClass,
        isHighlighted
          ? 'border-brand/60 bg-card/90 text-foreground shadow-[0_8px_24px_-10px_rgb(255_191_0_/_0.35)]'
          : 'border-border/75 bg-panel/70 text-muted-foreground'
      )}
    >
      <span className='flex size-4 shrink-0 items-center justify-center'>
        {props.chip.icon}
      </span>
      <span className='whitespace-nowrap'>{props.chip.label}</span>
    </motion.div>
  )
}

export function CoreArchitecture() {
  const { t } = useTranslation()
  const { logo, systemName } = useSystemConfig()
  const catalog = useHomeCatalog()
  const prefersReducedMotion = Boolean(useReducedMotion())
  const containerRef = useRef<HTMLDivElement>(null)

  const [activeStage, setActiveStage] = useState<StageIndex>(0)
  const [percent, setPercent] = useState(0)

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  })
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 24,
    mass: 0.45,
  })

  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    const clamped = Math.max(0, Math.min(1, latest))
    const nextPercent = Math.round(clamped * 100)
    setPercent(nextPercent)

    if (clamped < 0.36) {
      setActiveStage(0)
    } else if (clamped < 0.72) {
      setActiveStage(1)
    } else {
      setActiveStage(2)
    }
  })

  const arcPathLength = useTransform(smoothProgress, [0, 1], [0.08, 1])
  const outerSpin = useTransform(smoothProgress, [0, 1], [0, 130])
  const innerSpin = useTransform(smoothProgress, [0, 1], [0, -195])
  const coreScale = useTransform(smoothProgress, [0, 0.5, 1], [0.94, 1.04, 1])
  const haloOpacity = useTransform(smoothProgress, [0, 0.5, 1], [0.35, 0.85, 0.65])

  const handleSelectStage = useCallback(
    (stage: CoreStageConfig) => {
      setActiveStage(stage.index)
      const container = containerRef.current
      if (!container || prefersReducedMotion || window.innerWidth < 768) {
        setPercent(Math.round(stage.scrollAnchor * 100))
        return
      }
      const rect = container.getBoundingClientRect()
      const maxScroll = Math.max(container.offsetHeight - window.innerHeight, 1)
      const targetY = window.scrollY + rect.top + maxScroll * stage.scrollAnchor
      window.scrollTo({ top: targetY, behavior: 'smooth' })
    },
    [prefersReducedMotion]
  )

  const convergingChips: ConvergingModelChip[] = CONVERGING_LAYOUTS.map(
    (layout) => {
      const live = catalog.convergingModels.find((m) => m.id === layout.id)
      return {
        ...layout,
        label: live?.modelName ?? layout.id,
        icon: getLobeIcon(live?.iconKey ?? 'OpenAI', 14),
      }
    }
  )

  const currentStage = CORE_STAGES[activeStage]
  const coreLabel = `${(systemName || 'GATEWAY').toUpperCase()} CORE`

  return (
    <section
      ref={containerRef}
      className='border-border/70 relative z-10 border-b md:h-[240vh]'
    >
      <div className='mx-auto flex max-w-6xl flex-col items-center justify-center px-6 py-20 md:sticky md:top-14 md:h-[calc(100svh-3.5rem)] md:py-10'>
        {/* Interactive sticky viewport canvas with converging model chips */}
        <div className='relative flex w-full flex-col items-center justify-center'>
          {convergingChips.map((chip) => (
            <ConvergingChipItem
              key={chip.id}
              chip={chip}
              progress={smoothProgress}
              activeStage={activeStage}
              reducedMotion={prefersReducedMotion}
            />
          ))}

          {/* Central Orbital Core Dial (LoopToken CORE aesthetic in Chongyejia Gold) */}
          <motion.div
            style={prefersReducedMotion ? undefined : { scale: coreScale }}
            className='relative flex size-[270px] items-center justify-center sm:size-[310px]'
          >
            {/* Dynamic golden aura */}
            <motion.div
              aria-hidden='true'
              style={
                prefersReducedMotion ? undefined : { opacity: haloOpacity }
              }
              className='pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle,rgb(255_191_0_/_0.26)_0%,rgb(255_154_20_/_0.07)_54%,transparent_72%)] blur-2xl'
            />

            <svg
              viewBox='0 0 320 320'
              className='size-full overflow-visible'
              aria-hidden='true'
            >
              <defs>
                <linearGradient
                  id='cyjCoreScrollGrad'
                  x1='24'
                  y1='24'
                  x2='296'
                  y2='296'
                  gradientUnits='userSpaceOnUse'
                >
                  <stop offset='0%' stopColor='#FFE885' />
                  <stop offset='50%' stopColor='#FFBF00' />
                  <stop offset='100%' stopColor='#FF9500' />
                </linearGradient>
              </defs>

              {/* Outer hairline track */}
              <circle
                cx='160'
                cy='160'
                r='142'
                fill='none'
                stroke='currentColor'
                className='text-border'
                strokeWidth='1.25'
              />

              {/* Scroll-scrubbed glowing golden arc */}
              <motion.circle
                cx='160'
                cy='160'
                r='142'
                fill='none'
                stroke='url(#cyjCoreScrollGrad)'
                strokeWidth='3'
                strokeLinecap='round'
                style={{
                  pathLength: prefersReducedMotion
                    ? (activeStage + 1) / 3
                    : arcPathLength,
                  transformOrigin: '160px 160px',
                  transform: 'rotate(-90deg)',
                }}
              />

              {/* Outer rotating telemetry ring */}
              <motion.g
                style={{
                  transformOrigin: '160px 160px',
                  rotate: prefersReducedMotion ? 0 : outerSpin,
                }}
              >
                <circle
                  cx='160'
                  cy='160'
                  r='116'
                  fill='none'
                  stroke='#FFBF00'
                  strokeOpacity='0.22'
                  strokeWidth='1'
                  strokeDasharray='3 9'
                />
                <circle cx='160' cy='44' r='4' fill='#FFBF00' />
                <circle cx='276' cy='160' r='2.5' fill='#FFE47A' />
              </motion.g>

              {/* Inner counter-rotating ring */}
              <motion.g
                style={{
                  transformOrigin: '160px 160px',
                  rotate: prefersReducedMotion ? 0 : innerSpin,
                }}
              >
                <circle
                  cx='160'
                  cy='160'
                  r='86'
                  fill='none'
                  stroke='#FF9A14'
                  strokeOpacity='0.28'
                  strokeWidth='1.25'
                  strokeDasharray='6 10'
                />
                <circle cx='160' cy='246' r='3.5' fill='#FF9A14' />
              </motion.g>
            </svg>

            {/* Center brand emblem + live scrub telemetry */}
            <div className='border-brand-border/80 bg-card/90 dark:bg-panel/90 absolute flex size-[138px] flex-col items-center justify-center rounded-full border shadow-[0_0_48px_-12px_rgb(255_191_0_/_0.42)] backdrop-blur-md'>
              <img
                src={logo}
                alt={systemName}
                className='size-11 rounded-xl object-contain'
              />
              <span className='text-foreground/85 mt-2 max-w-[114px] truncate font-mono text-[10px] font-semibold tracking-[0.16em]'>
                {coreLabel}
              </span>
              <span className='text-primary mt-0.5 font-mono text-xs font-bold tabular-nums'>
                {percent}%
              </span>
            </div>
          </motion.div>

          {/* Dynamic centered stage caption (LoopToken style) */}
          <div className='mt-8 flex min-h-[126px] max-w-xl flex-col items-center text-center'>
            <motion.div
              key={currentStage.num}
              initial={
                prefersReducedMotion ? false : { opacity: 0.3, y: 10 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className='flex flex-col items-center'
            >
              <p className='text-primary font-mono text-xs font-semibold tracking-[0.18em] uppercase'>
                {currentStage.num} · {t(currentStage.tagKey)}
              </p>
              <h2 className='mt-2.5 text-3xl leading-[1.15] font-bold tracking-tight sm:text-4xl'>
                {t(currentStage.headlineKey)}
              </h2>
              <p className='text-muted-foreground mt-3 text-sm leading-relaxed sm:text-[15px]'>
                {t(currentStage.descKey, {
                  vendors: catalog.vendorCount,
                  models: catalog.modelCount,
                })}
              </p>
            </motion.div>
          </div>

          {/* Clickable 3-stage progress stepper pills */}
          <div
            className='mt-7 flex flex-wrap items-center justify-center gap-2'
            role='tablist'
            aria-label={t('Gateway Architecture')}
          >
            {CORE_STAGES.map((stage) => {
              const isSelected = stage.index === activeStage
              return (
                <button
                  key={stage.num}
                  type='button'
                  role='tab'
                  aria-selected={isSelected}
                  onClick={() => handleSelectStage(stage)}
                  className={cn(
                    'relative inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-xs transition-all duration-200',
                    isSelected
                      ? 'border-brand bg-brand-soft/80 text-primary font-semibold shadow-[0_6px_20px_-8px_rgb(255_191_0_/_0.45)]'
                      : 'border-border/80 bg-card/70 text-muted-foreground hover:border-brand/45 hover:text-foreground'
                  )}
                >
                  <span className='tabular-nums'>{stage.num}</span>
                  <span>{t(stage.tagKey)}</span>
                </button>
              )
            })}
          </div>

          {/* Live protocol telemetry strip */}
          <div className='border-border/70 bg-panel/70 text-muted-foreground mt-4 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 font-mono text-[11px]'>
            <span className='bg-brand size-1.5 rounded-full shadow-[0_0_8px_rgb(255_191_0_/_0.8)]' />
            <span>{currentStage.telemetry}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
