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
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from 'react'
import { RotateCw } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

import { CopyButton } from '@/components/copy-button'
import { cn } from '@/lib/utils'

type AccentTone = 'emerald' | 'amber' | 'blue' | 'violet'

interface ApiDemoConfig {
  id: string
  label: string
  method: 'POST' | 'GET'
  endpoint: string
  headers: string[]
  request: string[]
  response: string[]
  responseHighlights: string[]
  responseMessage: string
  tokens: number
  latency: number
  accent: AccentTone
}

const ACCENT_CLASSES: Record<
  AccentTone,
  {
    activeText: string
    badge: string
  }
> = {
  emerald: {
    activeText: 'text-emerald-600 dark:text-emerald-400',
    badge:
      'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-400',
  },
  amber: {
    activeText: 'text-amber-600 dark:text-amber-400',
    badge:
      'bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-400',
  },
  blue: {
    activeText: 'text-primary',
    badge: 'bg-brand-soft text-primary border border-brand-border',
  },
  violet: {
    activeText: 'text-violet-600 dark:text-violet-400',
    badge:
      'bg-violet-500/10 text-violet-600 dark:bg-violet-400/10 dark:text-violet-400',
  },
}

const API_DEMOS: ApiDemoConfig[] = [
  {
    id: 'gpt-chat',
    label: 'Chat',
    method: 'POST',
    endpoint: '/v1/chat/completions',
    headers: ['"Authorization: Bearer sk-••••"'],
    request: [
      '"model": "your-model",',
      '"messages": [',
      '  { "role": "user", "content": "..." }',
      ']',
    ],
    response: [
      '{',
      '  "choices": [{ "message": { "content": <text> } }],',
      '  "usage": { "total_tokens": <tokens> }',
      '}',
    ],
    responseHighlights: ['<text>', '<tokens>'],
    responseMessage: 'Chat request routed.',
    tokens: 27,
    latency: 142,
    accent: 'emerald',
  },
  {
    id: 'responses',
    label: 'Responses',
    method: 'POST',
    endpoint: '/v1/responses',
    headers: ['"Authorization: Bearer sk-••••"'],
    request: ['"model": "your-model",', '"input": "..."'],
    response: [
      '{',
      '  "output": [{ "type": "output_text", "text": <text> }],',
      '  "usage": { "total_tokens": <tokens> }',
      '}',
    ],
    responseHighlights: ['<text>', '<tokens>'],
    responseMessage: 'Response workflow ready.',
    tokens: 31,
    latency: 168,
    accent: 'amber',
  },
  {
    id: 'claude',
    label: 'Claude',
    method: 'POST',
    endpoint: '/v1/messages',
    headers: ['"x-api-key: sk-••••"', '"anthropic-version: 2023-06-01"'],
    request: [
      '"model": "your-model",',
      '"max_tokens": 1024,',
      '"messages": [',
      '  { "role": "user", "content": "..." }',
      ']',
    ],
    response: [
      '{',
      '  "content": [{ "type": "text", "text": <text> }],',
      '  "usage": { "input_tokens": <in>, "output_tokens": <out> }',
      '}',
    ],
    responseHighlights: ['<text>', '<in>', '<out>'],
    responseMessage: 'Claude message routed.',
    tokens: 29,
    latency: 156,
    accent: 'blue',
  },
  {
    id: 'gemini',
    label: 'Gemini',
    method: 'POST',
    endpoint: '/v1beta/models/{model}:generateContent',
    headers: ['"x-goog-api-key: sk-••••"'],
    request: [
      '"contents": [',
      '  { "role": "user",',
      '    "parts": [{ "text": "..." }] }',
      ']',
    ],
    response: [
      '{',
      '  "candidates": [{ "content": { "parts": [{ "text": <text> }] } }],',
      '  "usageMetadata": { "totalTokenCount": <tokens> }',
      '}',
    ],
    responseHighlights: ['<text>', '<tokens>'],
    responseMessage: 'Gemini request served.',
    tokens: 25,
    latency: 93,
    accent: 'violet',
  },
]

const CYCLE_INTERVAL = 5200
const TRANSITION_MS = 180
const STREAM_STEP_MS = 28

function buildCopyableCurl(demo: ApiDemoConfig): string {
  const headerLines = demo.headers.map((h) => `  -H ${h} \\`)
  const bodyLines = demo.request.map((line) => `    ${line}`)
  return [
    `curl -X ${demo.method} "${demo.endpoint}" \\`,
    ...headerLines,
    "  -d '{",
    ...bodyLines,
    "  }'",
  ].join('\n')
}

interface HeroTerminalDemoProps {
  className?: string
}

export function HeroTerminalDemo(props: HeroTerminalDemoProps) {
  const prefersReducedMotion = useReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const [transitioning, setTransitioning] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [replaySeed, setReplaySeed] = useState(0)
  const [streamChars, setStreamChars] = useState(
    API_DEMOS[0].responseMessage.length
  )

  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined)
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  const demo = API_DEMOS[activeIndex]
  const accent = ACCENT_CLASSES[demo.accent]
  const fullMessage = demo.responseMessage
  const isStreaming = !prefersReducedMotion && streamChars < fullMessage.length

  // Animate streaming text output whenever active demo or replaySeed changes
  useEffect(() => {
    if (prefersReducedMotion) {
      setStreamChars(fullMessage.length)
      return
    }
    if (transitioning) return

    setStreamChars(0)
    const timer = setInterval(() => {
      setStreamChars((prev) => {
        if (prev >= fullMessage.length) {
          clearInterval(timer)
          return prev
        }
        return prev + 1
      })
    }, STREAM_STEP_MS)

    return () => clearInterval(timer)
  }, [activeIndex, fullMessage.length, prefersReducedMotion, replaySeed, transitioning])

  // Auto-cycle tabs unless user is hovering or prefers reduced motion
  useEffect(() => {
    if (prefersReducedMotion || hovered) return

    intervalRef.current = setInterval(() => {
      setTransitioning(true)
      timeoutRef.current = setTimeout(() => {
        setActiveIndex((prev) => (prev + 1) % API_DEMOS.length)
        setTransitioning(false)
      }, TRANSITION_MS)
    }, CYCLE_INTERVAL)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [hovered, prefersReducedMotion])

  const handleSelect = useCallback(
    (index: number) => {
      if (index === activeIndex) {
        setReplaySeed((seed) => seed + 1)
        return
      }
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
      setTransitioning(true)
      timeoutRef.current = setTimeout(() => {
        setActiveIndex(index)
        setTransitioning(false)
      }, TRANSITION_MS)
    },
    [activeIndex]
  )

  const handleReplay = useCallback(() => {
    setReplaySeed((seed) => seed + 1)
  }, [])

  const progressRatio =
    fullMessage.length > 0
      ? Math.min(streamChars / fullMessage.length, 1)
      : 1
  const displayedTokens = Math.max(1, Math.round(demo.tokens * progressRatio))
  const displayedLatency = Math.max(
    18,
    Math.round(demo.latency * (0.35 + 0.65 * progressRatio))
  )
  const displayedText = fullMessage.slice(0, streamChars)
  const curlSnippet = buildCopyableCurl(demo)

  return (
    <div
      className={cn('mx-auto w-full max-w-2xl', props.className)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className={cn(
          'border-border bg-card overflow-hidden rounded-2xl border backdrop-blur-sm transition-shadow duration-300',
          'shadow-[0_22px_54px_-28px_rgba(20,22,26,0.16)]',
          'hover:border-brand/40 dark:bg-panel dark:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65),inset_0_1px_0_rgb(255_255_255_/_0.04)]'
        )}
      >
        {/* Tab strip with sliding golden indicator */}
        <div className='border-border/80 flex items-center gap-1 border-b px-3 sm:gap-1.5 sm:px-4'>
          <div
            className='mr-2 hidden items-center gap-1.5 sm:flex'
            aria-hidden='true'
          >
            <span className='bg-foreground/15 size-2.5 rounded-full' />
            <span className='bg-foreground/15 size-2.5 rounded-full' />
            <span className='bg-brand size-2.5 rounded-full shadow-[0_0_8px_rgb(255_191_0_/_0.55)]' />
          </div>
          {API_DEMOS.map((item, index) => {
            const isActive = index === activeIndex
            return (
              <button
                key={item.id}
                type='button'
                onClick={() => handleSelect(index)}
                className={cn(
                  'relative -mb-px flex items-center gap-1.5 px-2.5 py-2.5 font-mono text-[11px] font-medium tracking-wide transition-colors sm:px-3 sm:text-xs',
                  isActive
                    ? 'text-primary font-semibold'
                    : 'text-muted-foreground/75 hover:text-foreground'
                )}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId='hero-terminal-tab'
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className='bg-brand absolute inset-x-1 bottom-0 h-[2px] rounded-full shadow-[0_0_10px_rgb(255_191_0_/_0.65)]'
                  />
                )}
              </button>
            )
          })}
          <div className='ml-auto flex shrink-0 items-center gap-1.5 pr-1'>
            <button
              type='button'
              onClick={handleReplay}
              aria-label='Replay response stream'
              title='Replay stream'
              className='text-muted-foreground hover:text-primary hover:bg-brand-soft/60 inline-flex size-6 items-center justify-center rounded-md transition-colors'
            >
              <RotateCw
                className={cn('size-3', isStreaming && 'terminal-demo-spin')}
                aria-hidden='true'
              />
            </button>
            <span
              className={cn(
                'inline-block size-1.5 shrink-0 rounded-full',
                isStreaming
                  ? 'bg-brand terminal-demo-pulse shadow-[0_0_8px_rgb(255_191_0_/_0.7)]'
                  : 'bg-success shadow-[0_0_8px_rgb(34_211_170_/_0.5)]'
              )}
            />
            <span className='text-muted-foreground hidden font-mono text-[10px] tracking-wider whitespace-nowrap uppercase sm:inline'>
              {isStreaming ? 'stream' : '200 ok'}
            </span>
          </div>
        </div>

        {/* Endpoint row with copy action */}
        <div
          className={cn(
            'flex items-center justify-between gap-2.5 border-b px-5 py-2.5',
            'border-border/40 dark:border-white/[0.04]'
          )}
        >
          <div className='flex min-w-0 items-center gap-2.5'>
            <span
              className={cn(
                'shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider',
                accent.badge
              )}
            >
              {demo.method}
            </span>
            <code
              className={cn(
                'text-foreground/75 truncate font-mono text-[12.5px] transition-opacity duration-200',
                transitioning ? 'opacity-0' : 'opacity-100'
              )}
            >
              {demo.endpoint}
            </code>
          </div>
          <CopyButton
            value={curlSnippet}
            size='icon'
            variant='ghost'
            className='text-muted-foreground hover:text-primary size-7 shrink-0 rounded-md'
            iconClassName='size-3.5'
          />
        </div>

        {/* Body — fixed rows so neither block shifts when switching demos */}
        <div className='grid h-[400px] grid-rows-[235px_minmax(0,1fr)] font-mono text-[12.5px] leading-[1.55]'>
          {/* Request */}
          <RequestBlock demo={demo} transitioning={transitioning} />

          {/* Response */}
          <ResponseBlock
            demo={demo}
            transitioning={transitioning}
            displayedText={displayedText}
            displayedTokens={displayedTokens}
            isStreaming={isStreaming}
          />
        </div>

        {/* Footer metrics */}
        <div
          className={cn(
            'flex items-center justify-between border-t px-5 py-2.5',
            'border-border/40 bg-muted/30 dark:border-white/[0.05] dark:bg-white/[0.02]'
          )}
        >
          <div className='text-muted-foreground flex items-center gap-3 text-[10px] tabular-nums'>
            <span className='flex items-center gap-1'>
              <span className='text-foreground/80 font-mono'>
                {displayedLatency}
              </span>
              <span className='tracking-wider uppercase'>ms</span>
            </span>
            <span className='bg-foreground/15 size-1 rounded-full' />
            <span className='flex items-center gap-1'>
              <span className='text-foreground/80 font-mono'>
                {displayedTokens}
              </span>
              <span className='tracking-wider uppercase'>tokens</span>
            </span>
            <span className='bg-foreground/15 size-1 rounded-full' />
            <span className='flex items-center gap-1'>
              <span className='tracking-wider uppercase'>cost</span>
              <span className='text-primary font-mono font-medium'>
                ${(displayedTokens * 0.00003).toFixed(5)}
              </span>
            </span>
          </div>
          <span className='text-muted-foreground/70 font-mono text-[10px] tracking-wider uppercase'>
            stream · sse
          </span>
        </div>
      </div>
    </div>
  )
}

function RequestBlock(props: { demo: ApiDemoConfig; transitioning: boolean }) {
  const { demo, transitioning } = props

  return (
    <div className='relative px-5 py-4'>
      <SectionLabel>Request</SectionLabel>
      <div
        className={cn(
          'mt-2 transition-opacity duration-200',
          transitioning ? 'opacity-0' : 'opacity-100'
        )}
      >
        <CodeLine>
          <Command>curl</Command> <Flag>-X</Flag> <Flag>POST</Flag>{' '}
          <StringText>&quot;{demo.endpoint}&quot;</StringText>{' '}
          <Muted>{'\\'}</Muted>
        </CodeLine>
        {demo.headers.map((header) => (
          <CodeLine key={header} indent={2}>
            <Flag>-H</Flag> <StringText>{header}</StringText>{' '}
            <Muted>{'\\'}</Muted>
          </CodeLine>
        ))}
        <CodeLine indent={2}>
          <Flag>-d</Flag> <StringText>&apos;{'{'}</StringText>
        </CodeLine>
        {demo.request.map((line) => (
          <CodeLine key={`${demo.id}-req-${line}`} indent={4}>
            {renderJsonLine(line)}
          </CodeLine>
        ))}
        <CodeLine indent={2}>
          <StringText>{'}'}&apos;</StringText>
        </CodeLine>
      </div>
    </div>
  )
}

function ResponseBlock(props: {
  demo: ApiDemoConfig
  transitioning: boolean
  displayedText: string
  displayedTokens: number
  isStreaming: boolean
}) {
  const { demo, transitioning, displayedText, displayedTokens, isStreaming } =
    props

  return (
    <div
      className={cn(
        'relative border-t px-5 py-4',
        'border-border/40 bg-muted/20 dark:border-white/[0.05] dark:bg-white/[0.015]'
      )}
    >
      <SectionLabel>Response</SectionLabel>
      <div
        className={cn(
          'mt-2 transition-opacity duration-200',
          transitioning ? 'opacity-0' : 'opacity-100'
        )}
      >
        {demo.response.map((line) => (
          <CodeLine key={`${demo.id}-res-${line}`}>
            {renderResponseLine(
              line,
              demo,
              displayedText,
              displayedTokens,
              isStreaming
            )}
          </CodeLine>
        ))}
      </div>
    </div>
  )
}

function SectionLabel(props: { children: ReactNode }) {
  return (
    <span className='text-muted-foreground/70 font-sans text-[10px] font-semibold tracking-[0.18em] uppercase'>
      {props.children}
    </span>
  )
}

const STRING_RE = /"[^"]*"/g
const PLACEHOLDER_RE = /<[a-z]+>/gi

function renderJsonLine(line: string): ReactNode {
  if (!line.trim()) return <Muted> </Muted>
  return tokenize(line)
}

function renderResponseLine(
  line: string,
  demo: ApiDemoConfig,
  displayedText: string,
  displayedTokens: number,
  isStreaming: boolean
): ReactNode {
  if (!line.trim()) return <Muted> </Muted>

  const segments: ReactNode[] = []
  let cursor = 0
  const matches = [...line.matchAll(PLACEHOLDER_RE)]

  if (matches.length === 0) return tokenize(line)

  matches.forEach((match) => {
    const start = match.index ?? 0
    if (start > cursor) {
      segments.push(
        <span key={`pre-${start}`}>{tokenize(line.slice(cursor, start))}</span>
      )
    }
    const placeholder = match[0]
    if (placeholder === '<text>') {
      segments.push(
        <Accent key={`ph-${start}`} accent={demo.accent}>
          &quot;{displayedText}
          {isStreaming && (
            <span
              aria-hidden='true'
              className='bg-brand terminal-demo-blink ml-0.5 inline-block h-[13px] w-[6px] translate-y-[2px] rounded-[1px]'
            />
          )}
          &quot;
        </Accent>
      )
    } else if (placeholder === '<tokens>') {
      segments.push(
        <NumberText key={`ph-${start}`}>{displayedTokens}</NumberText>
      )
    } else if (placeholder === '<in>') {
      segments.push(
        <NumberText key={`ph-${start}`}>
          {Math.floor(displayedTokens * 0.4)}
        </NumberText>
      )
    } else if (placeholder === '<out>') {
      segments.push(
        <NumberText key={`ph-${start}`}>
          {Math.ceil(displayedTokens * 0.6)}
        </NumberText>
      )
    } else {
      segments.push(<Muted key={`ph-${start}`}>{placeholder}</Muted>)
    }
    cursor = start + placeholder.length
  })

  if (cursor < line.length) {
    segments.push(<span key='tail'>{tokenize(line.slice(cursor))}</span>)
  }

  return segments
}

function tokenize(input: string): ReactNode {
  const segments: ReactNode[] = []
  let cursor = 0
  const matches = [...input.matchAll(STRING_RE)]

  matches.forEach((match) => {
    const start = match.index ?? 0
    if (start > cursor) {
      segments.push(
        <Muted key={`m-${start}`}>{input.slice(cursor, start)}</Muted>
      )
    }
    const text = match[0]
    const after = input.slice(start + text.length).trimStart()
    const isKey = after.startsWith(':')
    if (isKey) {
      segments.push(<Key key={`k-${start}`}>{text}</Key>)
    } else {
      segments.push(<StringText key={`s-${start}`}>{text}</StringText>)
    }
    cursor = start + text.length
  })

  if (cursor < input.length) {
    segments.push(<Muted key='tail'>{input.slice(cursor)}</Muted>)
  }

  return segments
}

function CodeLine(props: { children: ReactNode; indent?: number }) {
  return (
    <div className='break-words whitespace-pre-wrap'>
      {props.indent ? (
        <span
          aria-hidden
          className='inline-block'
          style={{ width: `${props.indent}ch` }}
        />
      ) : null}
      {props.children}
    </div>
  )
}

function Command(props: { children: ReactNode }) {
  return (
    <span className='font-medium text-emerald-600 dark:text-emerald-400'>
      {props.children}
    </span>
  )
}

function Flag(props: { children: ReactNode }) {
  return <span className='text-primary'>{props.children}</span>
}

function Key(props: { children: ReactNode }) {
  return (
    <span className='text-sky-700 dark:text-sky-300'>{props.children}</span>
  )
}

function StringText(props: { children: ReactNode }) {
  return (
    <span className='text-amber-700 dark:text-amber-300'>{props.children}</span>
  )
}

function NumberText(props: { children: ReactNode }) {
  return (
    <span className='font-medium text-violet-600 dark:text-violet-300'>
      {props.children}
    </span>
  )
}

function Muted(props: { children: ReactNode }) {
  return <span className='text-foreground/55'>{props.children}</span>
}

function Accent(props: { children: ReactNode; accent: AccentTone }) {
  const tone = ACCENT_CLASSES[props.accent]
  return (
    <span className={cn('font-medium', tone.activeText)}>{props.children}</span>
  )
}
