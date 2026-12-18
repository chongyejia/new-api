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
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'

import { getLobeIcon } from '@/lib/lobe-icon'

import { useHomeCatalog, type CatalogModelPill } from '../../lib/home-catalog'

interface StatsProps {
  className?: string
}

function MarqueeRow(props: { items: CatalogModelPill[]; reverse?: boolean }) {
  return (
    <div className='cyj-marquee fade-x overflow-hidden py-1.5'>
      <div
        className={
          props.reverse
            ? 'cyj-marquee-track cyj-marquee-track-reverse gap-3 pr-3'
            : 'cyj-marquee-track gap-3 pr-3'
        }
      >
        {(['first', 'second'] as const).map((pass) =>
          props.items.map((provider) => (
            <Link
              key={`${pass}-${provider.id}`}
              to='/pricing'
              className='group border-border/80 bg-card/80 text-foreground/90 hover:border-brand/55 hover:bg-brand-soft/45 hover:text-foreground inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium backdrop-blur-xs transition-all duration-200'
            >
              <span className='flex size-4 shrink-0 items-center justify-center'>
                {getLobeIcon(provider.iconKey, 15)}
              </span>
              <span className='font-mono font-semibold whitespace-nowrap'>
                {provider.modelName}
              </span>
              <span className='text-muted-foreground/75 text-[11px] whitespace-nowrap'>
                {provider.vendorName}
              </span>
              <span className='border-border/70 bg-panel/80 text-primary rounded-full border px-1.5 py-0.2 font-mono text-[9.5px] font-semibold tracking-wider uppercase'>
                {provider.tag}
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}

export function Stats(_props: StatsProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()
  const catalog = useHomeCatalog()

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  })
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24 })
  const rowOneX = useTransform(smooth, [0, 1], [28, -28])
  const rowTwoX = useTransform(smooth, [0, 1], [-28, 28])

  return (
    <div
      ref={containerRef}
      className='border-border/70 bg-background/90 relative z-10 overflow-hidden border-y py-5'
    >
      <div className='space-y-2'>
        <motion.div style={prefersReducedMotion ? undefined : { x: rowOneX }}>
          <MarqueeRow items={catalog.marqueeRowOne} />
        </motion.div>
        <motion.div style={prefersReducedMotion ? undefined : { x: rowTwoX }}>
          <MarqueeRow items={catalog.marqueeRowTwo} reverse />
        </motion.div>
      </div>
    </div>
  )
}
