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
import { useRef, type ReactNode } from 'react'
import {
  Bedrock,
  Claude,
  Cohere,
  DeepSeek,
  Doubao,
  Flux,
  Gemini,
  Grok,
  Kimi,
  Meta,
  Midjourney,
  Minimax,
  Mistral,
  OpenAI,
  Perplexity,
  Qwen,
  Suno,
  VertexAI,
  Volcengine,
  Zhipu,
} from '@lobehub/icons'
import { Link } from '@tanstack/react-router'
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'

interface StatsProps {
  className?: string
}

interface MarqueeProvider {
  id: string
  name: string
  vendor: string
  tag: string
  icon: ReactNode
}

const MARQUEE_ROW_ONE: MarqueeProvider[] = [
  {
    id: 'openai',
    name: 'GPT-4.1',
    vendor: 'OpenAI',
    tag: 'CHAT',
    icon: <OpenAI size={15} />,
  },
  {
    id: 'claude',
    name: 'Claude Sonnet 4.5',
    vendor: 'Anthropic',
    tag: 'CODE',
    icon: <Claude.Color size={15} />,
  },
  {
    id: 'gemini',
    name: 'Gemini 2.5 Pro',
    vendor: 'Google',
    tag: 'MULTI',
    icon: <Gemini.Color size={15} />,
  },
  {
    id: 'deepseek',
    name: 'DeepSeek V3.2',
    vendor: 'DeepSeek',
    tag: 'REASON',
    icon: <DeepSeek.Color size={15} />,
  },
  {
    id: 'qwen',
    name: 'Qwen 3 Max',
    vendor: 'Alibaba',
    tag: 'CHAT',
    icon: <Qwen.Color size={15} />,
  },
  {
    id: 'doubao',
    name: 'Doubao Seed',
    vendor: 'ByteDance',
    tag: 'MULTI',
    icon: <Doubao.Color size={15} />,
  },
  {
    id: 'kimi',
    name: 'Kimi K2',
    vendor: 'Moonshot',
    tag: 'LONG',
    icon: <Kimi.Color size={15} />,
  },
  {
    id: 'zhipu',
    name: 'GLM-4.7',
    vendor: 'Zhipu',
    tag: 'CHAT',
    icon: <Zhipu.Color size={15} />,
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    vendor: 'MiniMax',
    tag: 'AUDIO',
    icon: <Minimax.Color size={15} />,
  },
  {
    id: 'grok',
    name: 'Grok 3',
    vendor: 'xAI',
    tag: 'CHAT',
    icon: <Grok size={15} />,
  },
]

const MARQUEE_ROW_TWO: MarqueeProvider[] = [
  {
    id: 'meta',
    name: 'Llama 4',
    vendor: 'Meta',
    tag: 'OPEN',
    icon: <Meta.Color size={15} />,
  },
  {
    id: 'mistral',
    name: 'Mistral Large',
    vendor: 'Mistral',
    tag: 'CHAT',
    icon: <Mistral.Color size={15} />,
  },
  {
    id: 'cohere',
    name: 'Command R+',
    vendor: 'Cohere',
    tag: 'EMBED',
    icon: <Cohere.Color size={15} />,
  },
  {
    id: 'perplexity',
    name: 'Sonar Pro',
    vendor: 'Perplexity',
    tag: 'SEARCH',
    icon: <Perplexity.Color size={15} />,
  },
  {
    id: 'midjourney',
    name: 'Midjourney',
    vendor: 'MJ',
    tag: 'IMG',
    icon: <Midjourney size={15} />,
  },
  {
    id: 'flux',
    name: 'FLUX Pro',
    vendor: 'BFL',
    tag: 'IMG',
    icon: <Flux size={15} />,
  },
  {
    id: 'suno',
    name: 'Suno',
    vendor: 'Suno',
    tag: 'MUSIC',
    icon: <Suno size={15} />,
  },
  {
    id: 'vertex',
    name: 'Vertex AI',
    vendor: 'GCP',
    tag: 'CLOUD',
    icon: <VertexAI.Color size={15} />,
  },
  {
    id: 'bedrock',
    name: 'Bedrock',
    vendor: 'AWS',
    tag: 'CLOUD',
    icon: <Bedrock.Color size={15} />,
  },
  {
    id: 'volcengine',
    name: 'Volcengine',
    vendor: 'Ark',
    tag: 'CLOUD',
    icon: <Volcengine.Color size={15} />,
  },
]

function MarqueeRow(props: { items: MarqueeProvider[]; reverse?: boolean }) {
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
                {provider.icon}
              </span>
              <span className='font-semibold whitespace-nowrap'>
                {provider.name}
              </span>
              <span className='text-muted-foreground/75 text-[11px] whitespace-nowrap'>
                {provider.vendor}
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
          <MarqueeRow items={MARQUEE_ROW_ONE} />
        </motion.div>
        <motion.div style={prefersReducedMotion ? undefined : { x: rowTwoX }}>
          <MarqueeRow items={MARQUEE_ROW_TWO} reverse />
        </motion.div>
      </div>
    </div>
  )
}
