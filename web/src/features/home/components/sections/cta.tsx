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
import { useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'
import { Button } from '@/components/ui/button'
import { useStatus } from '@/hooks/use-status'

import { canSelfRegister } from '../../lib/home-catalog'

interface CTAProps {
  className?: string
  isAuthenticated?: boolean
}

export function CTA(props: CTAProps) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const allowSelfRegister = canSelfRegister(status)
  const sectionRef = useRef<HTMLElement>(null)
  const prefersReducedMotion = useReducedMotion()

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end end'],
  })
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24 })
  const glowScale = useTransform(smooth, [0, 1], [0.82, 1.12])
  const glowOpacity = useTransform(smooth, [0, 1], [0.35, 1])

  if (props.isAuthenticated) {
    return null
  }

  return (
    <section
      ref={sectionRef}
      className='border-border/70 relative z-10 overflow-hidden border-t px-6 py-28 md:py-36'
    >
      {/* Scroll-linked golden horizon aura */}
      <motion.div
        aria-hidden='true'
        style={
          prefersReducedMotion
            ? undefined
            : { scale: glowScale, opacity: glowOpacity }
        }
        className='pointer-events-none absolute inset-0 -z-10'
      >
        <div
          className='size-full'
          style={{
            background:
              'radial-gradient(ellipse 56% 52% at 50% 96%, rgb(255 191 0 / 0.2) 0%, transparent 72%)',
          }}
        />
      </motion.div>

      <AnimateInView
        className='mx-auto max-w-2xl text-center'
        animation='scale-in'
      >
        <h2 className='text-3xl leading-[1.12] font-bold tracking-tight sm:text-5xl'>
          {t('Start routing every AI model')}
          <br />
          <span className='cyj-hero-sheen bg-clip-text text-transparent'>
            {t('with one API key')}
          </span>
        </h2>
        <p className='text-muted-foreground mx-auto mt-5 max-w-lg text-sm leading-relaxed md:text-base'>
          {allowSelfRegister
            ? t(
                'Create an account in seconds, generate your scoped API key, and connect your production apps immediately.'
              )
            : t(
                'Sign in with your team account, create a scoped API key, and connect your services or AI tools in minutes.'
              )}
        </p>
        <div className='mt-9 flex flex-wrap items-center justify-center gap-3'>
          <Button
            className='cyj-cta-glow group h-12 rounded-[14px] px-7 text-sm font-semibold'
            render={<Link to={allowSelfRegister ? '/sign-up' : '/sign-in'} />}
          >
            {allowSelfRegister ? t('Get API Key') : t('Sign in to Console')}
            <ArrowRight className='ml-1 size-4 transition-transform duration-200 group-hover:translate-x-0.5' />
          </Button>
          <Button
            variant='outline'
            className='border-border bg-card/75 hover:border-brand/55 h-12 rounded-[14px] px-6 text-sm font-medium'
            render={<Link to='/pricing' />}
          >
            {t('Explore Models')}
          </Button>
        </div>
      </AnimateInView>
    </section>
  )
}
