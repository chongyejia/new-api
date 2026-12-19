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
import { useCallback, useEffect, useRef, type PointerEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, BookOpen } from 'lucide-react'
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Button } from '@/components/ui/button'
import { useStatus } from '@/hooks/use-status'
import { getLobeIcon } from '@/lib/lobe-icon'
import { cn } from '@/lib/utils'

import {
  canSelfRegister,
  resolveDocsLink,
  splitInternalHref,
  useHomeCatalog,
} from '../../lib/home-catalog'
import { HeroParticleCanvas } from '../hero-particle-canvas'

interface HeroProps {
  className?: string
  isAuthenticated?: boolean
}

interface CounterProps {
  end: number
  suffix?: string
  duration?: number
}

function HeroMetricCounter(props: CounterProps) {
  const { end, suffix = '', duration = 1200 } = props
  const ref = useRef<HTMLSpanElement>(null)
  const prevEndRef = useRef(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) {
      prevEndRef.current = end
      el.textContent = `${end.toLocaleString()}${suffix}`
      return
    }

    const from = prevEndRef.current
    const start = performance.now()
    let rafId = 0
    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const value = Math.round(from + (end - from) * eased)
      el.textContent = `${value.toLocaleString()}${suffix}`
      if (progress < 1) {
        rafId = requestAnimationFrame(step)
      } else {
        prevEndRef.current = end
      }
    }
    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [duration, end, suffix])

  return (
    <span ref={ref} className='tabular-nums'>
      {end.toLocaleString()}
      {suffix}
    </span>
  )
}

interface FloatingSlotLayout {
  id: string
  positionClass: string
  depth: 'near' | 'mid' | 'far'
  floatClass: string
}

const FLOATING_LAYOUTS: readonly FloatingSlotLayout[] = [
  {
    id: 'deepseek',
    positionClass: 'top-[28%] left-[4%] hidden lg:flex',
    depth: 'near',
    floatClass: 'cyj-float-a',
  },
  {
    id: 'claude',
    positionClass: 'top-[26%] right-[4%] hidden lg:flex',
    depth: 'near',
    floatClass: 'cyj-float-b',
  },
  {
    id: 'gpt',
    positionClass: 'top-[14%] left-[21%] hidden xl:flex',
    depth: 'mid',
    floatClass: 'cyj-float-c',
  },
  {
    id: 'gemini',
    positionClass: 'top-[15%] right-[20%] hidden xl:flex',
    depth: 'mid',
    floatClass: 'cyj-float-a',
  },
  {
    id: 'qwen',
    positionClass: 'bottom-[24%] left-[10%] hidden xl:flex',
    depth: 'far',
    floatClass: 'cyj-float-b',
  },
  {
    id: 'kimi',
    positionClass: 'bottom-[23%] right-[10%] hidden xl:flex',
    depth: 'far',
    floatClass: 'cyj-float-c',
  },
]

function resolveGatewayBaseUrl(serverAddress?: string): string {
  const raw =
    serverAddress?.trim() ||
    (typeof window !== 'undefined' ? window.location.origin : '')
  if (!raw) return '/v1'
  return `${raw.replace(/\/+$/, '')}/v1`
}

export function Hero(props: HeroProps) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const allowSelfRegister = canSelfRegister(status)
  const catalog = useHomeCatalog()
  const prefersReducedMotion = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)

  const docsLink = resolveDocsLink(status?.docs_link as string | undefined)
  const apiBaseUrl = resolveGatewayBaseUrl(
    status?.server_address as string | undefined
  )

  // Scroll-linked multi-layer parallax transforms
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.4,
  })

  const ringY = useTransform(smoothScroll, [0, 1], [0, -110])
  const ringRotate = useTransform(smoothScroll, [0, 1], [0, 28])
  const innerRingY = useTransform(smoothScroll, [0, 1], [0, -64])
  const heroContentY = useTransform(smoothScroll, [0, 1], [0, -44])
  const heroContentOpacity = useTransform(smoothScroll, [0, 0.85], [1, 0.3])

  const nearScrollY = useTransform(smoothScroll, [0, 1], [0, -135])
  const midScrollY = useTransform(smoothScroll, [0, 1], [0, -80])
  const farScrollY = useTransform(smoothScroll, [0, 1], [0, -36])

  // Subtle pointer depth parallax across foreground / mid / far floating cards
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const smoothPointerX = useSpring(pointerX, { stiffness: 90, damping: 20 })
  const smoothPointerY = useSpring(pointerY, { stiffness: 90, damping: 20 })

  const nearPointerX = useTransform(smoothPointerX, [-1, 1], [-18, 18])
  const nearPointerY = useTransform(smoothPointerY, [-1, 1], [-14, 14])
  const midPointerX = useTransform(smoothPointerX, [-1, 1], [-10, 10])
  const midPointerY = useTransform(smoothPointerY, [-1, 1], [-8, 8])
  const farPointerX = useTransform(smoothPointerX, [-1, 1], [-5, 5])
  const farPointerY = useTransform(smoothPointerY, [-1, 1], [-4, 4])

  const handleHeroPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (prefersReducedMotion) return
      const rect = event.currentTarget.getBoundingClientRect()
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1
      pointerX.set(nx)
      pointerY.set(ny)
    },
    [pointerX, pointerY, prefersReducedMotion]
  )

  const handleHeroPointerLeave = useCallback(() => {
    pointerX.set(0)
    pointerY.set(0)
  }, [pointerX, pointerY])

  const floatingModels = FLOATING_LAYOUTS.map((layout) => {
    const live = catalog.floatingModels.find((m) => m.id === layout.id)
    return {
      ...layout,
      model: live?.modelName ?? layout.id,
      meta: live?.meta ?? 'openai',
      icon: getLobeIcon(live?.iconKey ?? 'OpenAI', layout.depth === 'near' ? 16 : 15),
    }
  })

  const stats = [
    { end: catalog.vendorCount, suffix: '', label: t('curated model vendors') },
    { end: catalog.modelCount, suffix: '', label: t('live curated models') },
    { end: 4, suffix: '', label: t('unified protocol endpoints') },
    { end: 10, suffix: '+', label: t('scheduling controls') },
  ]

  const renderDocsButton = () => {
    if (docsLink.external) {
      return (
        <Button
          variant='ghost'
          className='text-muted-foreground hover:text-primary inline-flex h-11 items-center gap-1.5 rounded-[13px] px-4 text-sm font-medium'
          render={
            <a href={docsLink.href} target='_blank' rel='noopener noreferrer' />
          }
        >
          <BookOpen className='size-4' />
          <span>{t('Docs')}</span>
        </Button>
      )
    }
    const target = splitInternalHref(docsLink.href)
    return (
      <Button
        variant='ghost'
        className='text-muted-foreground hover:text-primary inline-flex h-11 items-center gap-1.5 rounded-[13px] px-4 text-sm font-medium'
        onClick={() => {
          if (target.hash) {
            document
              .getElementById(target.hash)
              ?.scrollIntoView({ behavior: 'smooth' })
          }
        }}
        render={<Link to={target.to} hash={target.hash} />}
      >
        <BookOpen className='size-4' />
        <span>{t('Docs')}</span>
      </Button>
    )
  }

  return (
    <section
      ref={sectionRef}
      onPointerMove={handleHeroPointerMove}
      onPointerLeave={handleHeroPointerLeave}
      className={cn(
        'relative z-10 flex min-h-[min(860px,100svh)] flex-col justify-between overflow-hidden px-6 pt-28 pb-0 md:pt-32',
        props.className
      )}
    >
      {/* Layer 0: Neural particle constellation canvas */}
      <HeroParticleCanvas />

      {/* Chongyejia Gold × LoopToken ambient aurora */}
      <div
        aria-hidden='true'
        className='cyj-aurora-hero pointer-events-none absolute inset-0 -z-10'
      />

      {/* Hairline technical grid */}
      <div
        aria-hidden='true'
        className='absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_62%_56%_at_50%_40%,black_18%,transparent_100%)] bg-[size:4rem_4rem] opacity-30 dark:opacity-20'
      />

      {/* Layer 1: Scroll-parallax giant luminous orbital horizon rings */}
      <motion.div
        aria-hidden='true'
        style={
          prefersReducedMotion ? undefined : { y: ringY, rotate: ringRotate }
        }
        className='cyj-orbital-ring pointer-events-none absolute top-[46%] left-1/2 -z-10 size-[880px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 dark:opacity-75'
      />
      <motion.div
        aria-hidden='true'
        style={prefersReducedMotion ? undefined : { y: innerRingY }}
        className='pointer-events-none absolute top-[46%] left-1/2 -z-10 size-[600px] -translate-x-1/2 -translate-y-1/2 opacity-50 dark:opacity-70'
      >
        <div className='cyj-orbit-spin-reverse border-brand/25 relative size-full rounded-full border border-dashed'>
          <span className='bg-brand absolute -top-1 left-1/2 size-2.5 -translate-x-1/2 rounded-full shadow-[0_0_14px_rgb(255_191_0_/_0.95)]' />
          <span className='bg-chart-2 absolute -bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full shadow-[0_0_10px_rgb(255_154_20_/_0.85)]' />
        </div>
      </motion.div>

      {/* Layer 2: Multi-depth scroll + pointer parallax floating model pills */}
      {floatingModels.map((chip) => {
        let scrollYLayer = nearScrollY
        let pointerXLayer = nearPointerX
        let pointerYLayer = nearPointerY
        let depthClass = 'border-border/80 bg-card/85 opacity-95 shadow-sm'

        if (chip.depth === 'mid') {
          scrollYLayer = midScrollY
          pointerXLayer = midPointerX
          pointerYLayer = midPointerY
          depthClass = 'border-border/70 bg-card/75 opacity-80'
        } else if (chip.depth === 'far') {
          scrollYLayer = farScrollY
          pointerXLayer = farPointerX
          pointerYLayer = farPointerY
          depthClass = 'border-border/60 bg-card/60 opacity-65 blur-[0.4px]'
        }

        return (
          <motion.div
            key={chip.id}
            aria-hidden='true'
            style={
              prefersReducedMotion
                ? undefined
                : { y: scrollYLayer, x: pointerXLayer }
            }
            className={cn(
              'pointer-events-none absolute z-0',
              chip.positionClass
            )}
          >
            <motion.div
              style={prefersReducedMotion ? undefined : { y: pointerYLayer }}
              className={cn(
                'flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs backdrop-blur-md',
                depthClass,
                chip.floatClass
              )}
            >
              <span className='flex size-4 shrink-0 items-center justify-center'>
                {chip.icon}
              </span>
              <span className='text-foreground/90 font-medium'>
                {chip.model}
              </span>
              <span className='text-muted-foreground/75 text-[11px]'>
                · {chip.meta}
              </span>
            </motion.div>
          </motion.div>
        )
      })}

      {/* Layer 3: Centered high-impact commercial gateway hero core */}
      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : { y: heroContentY, opacity: heroContentOpacity }
        }
        className='relative z-10 mx-auto my-auto flex max-w-4xl flex-col items-center py-12 text-center md:py-16'
      >
        {/* Live gateway status badge */}
        <div
          className='landing-animate-fade-up border-brand-border bg-brand-soft/85 text-primary mb-7 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium opacity-0 backdrop-blur-md'
          style={{ animationDelay: '0ms' }}
        >
          <span className='relative flex size-2'>
            <span className='bg-success absolute inline-flex h-full w-full animate-ping rounded-full opacity-75' />
            <span className='bg-success relative inline-flex size-2 rounded-full' />
          </span>
          <span>
            {t('All systems operational · Unified multi-protocol gateway')}
          </span>
        </div>

        {/* Display headline */}
        <h1
          className='landing-animate-fade-up text-[clamp(2.45rem,6vw,4.6rem)] leading-[1.08] font-bold tracking-tight text-balance'
          style={{ animationDelay: '60ms' }}
        >
          <span>{t('Every Frontier Model,')}</span>{' '}
          <span className='cyj-hero-sheen bg-clip-text text-transparent'>
            {t('One Unified Key')}
          </span>
        </h1>

        <p
          className='landing-animate-fade-up text-muted-foreground mt-6 max-w-2xl text-base leading-relaxed opacity-0 md:text-lg'
          style={{ animationDelay: '120ms' }}
        >
          {t(
            'Connect flagship chat, coding, reasoning, image, and audio models through one reliable API gateway with transparent billing and instant failover.'
          )}
        </p>

        {/* Flagship CTA group */}
        <div
          className='landing-animate-fade-up mt-9 flex flex-wrap items-center justify-center gap-3 opacity-0'
          style={{ animationDelay: '180ms' }}
        >
          {props.isAuthenticated ? (
            <>
              <Button
                className='cyj-cta-glow group h-12 rounded-[14px] px-7 text-sm font-semibold'
                render={<Link to='/dashboard' />}
              >
                {t('Go to Dashboard')}
                <ArrowRight className='ml-1.5 size-4 transition-transform duration-200 group-hover:translate-x-0.5' />
              </Button>
              <Button
                variant='outline'
                className='border-border bg-card/75 hover:border-brand/55 h-12 rounded-[14px] px-6 text-sm font-medium backdrop-blur-md'
                render={<Link to='/pricing' />}
              >
                {t('Explore Models')}
              </Button>
              {renderDocsButton()}
            </>
          ) : (
            <>
              <Button
                className='cyj-cta-glow group h-12 rounded-[14px] px-7 text-sm font-semibold'
                render={<Link to={allowSelfRegister ? '/sign-up' : '/sign-in'} />}
              >
                {allowSelfRegister ? t('Get API Key') : t('Sign in to Console')}
                <ArrowRight className='ml-1.5 size-4 transition-transform duration-200 group-hover:translate-x-0.5' />
              </Button>
              <Button
                variant='outline'
                className='border-border bg-card/75 hover:border-brand/55 h-12 rounded-[14px] px-6 text-sm font-medium backdrop-blur-md'
                render={<Link to='/pricing' />}
              >
                {t('Explore Models')}
                <ArrowRight className='ml-1 size-3.5 opacity-70' />
              </Button>
              {renderDocsButton()}
            </>
          )}
        </div>

        {/* Centered LoopToken-style copyable base_url pill */}
        <div
          className='landing-animate-fade-up border-border/85 bg-panel/90 mt-6 inline-flex max-w-full items-center gap-2 rounded-xl border py-1.5 pr-1.5 pl-4 font-mono text-xs opacity-0 shadow-xs backdrop-blur-md'
          style={{ animationDelay: '230ms' }}
        >
          <span className='text-muted-foreground shrink-0'>base_url =</span>
          <code className='text-primary truncate'>
            &quot;{apiBaseUrl}&quot;
          </code>
          <CopyButton
            value={apiBaseUrl}
            size='icon'
            variant='ghost'
            className='text-muted-foreground hover:text-primary size-7 rounded-md'
            iconClassName='size-3.5'
          />
        </div>
      </motion.div>

      {/* Layer 4: Integrated bottom commercial KPI strip (LoopToken-style anchor) */}
      <div className='border-border/75 bg-panel/55 relative z-10 -mx-6 border-t backdrop-blur-md'>
        <div className='mx-auto max-w-6xl px-6'>
          <div className='divide-border/70 grid grid-cols-2 md:grid-cols-4 md:divide-x'>
            {stats.map((s) => (
              <div
                key={s.label}
                className='flex flex-col items-start px-3 py-6 sm:px-6 md:py-7'
              >
                <span className='font-mono text-2xl font-bold tracking-tight tabular-nums sm:text-3xl md:text-4xl'>
                  <HeroMetricCounter end={s.end} suffix='' />
                  {s.suffix && <span className='text-primary'>{s.suffix}</span>}
                </span>
                <span className='text-muted-foreground mt-1.5 text-xs leading-relaxed sm:text-[13px]'>
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
