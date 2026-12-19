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
import { useState } from 'react'
import { Check } from 'lucide-react'
import { motion } from 'motion/react'
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'
import { CopyButton } from '@/components/copy-button'
import { useStatus } from '@/hooks/use-status'
import { cn } from '@/lib/utils'

import { useHomeCatalog } from '../../lib/home-catalog'

type SdkTabId = 'curl' | 'python' | 'node'
type StepIndex = 0 | 1 | 2

interface QuickStartLine {
  id: string
  text: string
  step?: StepIndex
}

function resolveBaseUrl(serverAddress?: string): string {
  const raw =
    serverAddress?.trim() ||
    (typeof window !== 'undefined' ? window.location.origin : '')
  if (!raw) return 'https://your-gateway/v1'
  return `${raw.replace(/\/+$/, '')}/v1`
}

function buildQuickStartLines(
  tab: SdkTabId,
  baseUrl: string,
  modelName: string
): QuickStartLine[] {
  if (tab === 'python') {
    return [
      { id: 'py-1', text: 'from openai import OpenAI' },
      { id: 'py-2', text: '' },
      { id: 'py-3', text: 'client = OpenAI(' },
      { id: 'py-4', text: `    base_url="${baseUrl}",`, step: 1 },
      { id: 'py-5', text: '    api_key="sk-...",', step: 0 },
      { id: 'py-6', text: ')' },
      { id: 'py-7', text: '' },
      { id: 'py-8', text: 'resp = client.chat.completions.create(', step: 1 },
      { id: 'py-9', text: `    model="${modelName}",`, step: 2 },
      {
        id: 'py-10',
        text: '    messages=[{"role": "user", "content": "Hello"}],',
      },
      { id: 'py-11', text: ')' },
      {
        id: 'py-12',
        text: 'print(resp.usage, resp.choices[0].message.content)',
        step: 2,
      },
    ]
  }

  if (tab === 'node') {
    return [
      { id: 'js-1', text: "import OpenAI from 'openai'" },
      { id: 'js-2', text: '' },
      { id: 'js-3', text: 'const client = new OpenAI({' },
      { id: 'js-4', text: `  baseURL: '${baseUrl}',`, step: 1 },
      { id: 'js-5', text: '  apiKey: process.env.OPENAI_API_KEY,', step: 0 },
      { id: 'js-6', text: '})' },
      { id: 'js-7', text: '' },
      {
        id: 'js-8',
        text: 'const resp = await client.chat.completions.create({',
        step: 1,
      },
      { id: 'js-9', text: `  model: '${modelName}',`, step: 2 },
      {
        id: 'js-10',
        text: "  messages: [{ role: 'user', content: 'Hello' }],",
      },
      { id: 'js-11', text: '})' },
      {
        id: 'js-12',
        text: 'console.log(resp.usage, resp.choices[0]?.message?.content)',
        step: 2,
      },
    ]
  }

  return [
    { id: 'sh-1', text: `curl ${baseUrl}/chat/completions \\`, step: 1 },
    { id: 'sh-2', text: '  -H "Authorization: Bearer $API_KEY" \\', step: 0 },
    { id: 'sh-3', text: '  -H "Content-Type: application/json" \\' },
    { id: 'sh-4', text: "  -d '{" },
    { id: 'sh-5', text: `    "model": "${modelName}",`, step: 2 },
    { id: 'sh-6', text: '    "stream": true,', step: 2 },
    {
      id: 'sh-7',
      text: '    "messages": [{"role": "user", "content": "Hello"}]',
    },
    { id: 'sh-8', text: "  }'" },
  ]
}

const SDK_TABS: { id: SdkTabId; label: string }[] = [
  { id: 'curl', label: 'curl' },
  { id: 'python', label: 'Python' },
  { id: 'node', label: 'Node.js' },
]

function renderHighlightedCodeLine(text: string) {
  if (!text) return ' '
  const trimmed = text.trimStart()
  if (trimmed.startsWith('from ') || trimmed.startsWith('import ')) {
    return <span className='text-sky-700 dark:text-sky-300'>{text}</span>
  }
  if (trimmed.startsWith('curl ')) {
    const rest = text.slice(text.indexOf('curl') + 4)
    return (
      <>
        <span className='font-semibold text-emerald-600 dark:text-emerald-400'>
          curl
        </span>
        <span className='text-amber-700 dark:text-amber-300'>{rest}</span>
      </>
    )
  }
  if (trimmed.startsWith('-H ') || trimmed.startsWith('-d ')) {
    const indent = text.slice(0, text.length - trimmed.length)
    const flag = trimmed.startsWith('-H ') ? '-H' : '-d'
    const rest = trimmed.slice(flag.length)
    return (
      <>
        {indent}
        <span className='text-primary font-medium'>{flag}</span>
        <span className='text-amber-700 dark:text-amber-300'>{rest}</span>
      </>
    )
  }
  const stringMatch = text.match(/^(.*?)("[^"]*"|'[^']*')(.*)$/)
  if (stringMatch) {
    return (
      <>
        <span className='text-foreground/85'>{stringMatch[1]}</span>
        <span className='text-amber-700 dark:text-amber-300'>
          {stringMatch[2]}
        </span>
        <span className='text-foreground/75'>{stringMatch[3]}</span>
      </>
    )
  }
  return <span className='text-foreground/85'>{text}</span>
}

export function HowItWorks() {
  const { t } = useTranslation()
  const { status } = useStatus()
  const catalog = useHomeCatalog()
  const [activeTab, setActiveTab] = useState<SdkTabId>('curl')
  const [activeStep, setActiveStep] = useState<StepIndex>(1)

  const baseUrl = resolveBaseUrl(status?.server_address as string | undefined)
  const hostLabel = baseUrl.replace(/^https?:\/\//, '').replace(/\/v1$/, '')
  const exampleModel =
    catalog.floatingModels.find((m) => m.id === 'claude')?.modelName ??
    'claude-sonnet-5-5'
  const lines = buildQuickStartLines(activeTab, baseUrl, exampleModel)
  const snippet = lines.map((line) => line.text).join('\n')

  const steps: {
    index: StepIndex
    num: string
    title: string
    desc: string
  }[] = [
    {
      index: 0,
      num: '01',
      title: t('Create an API key in the console'),
      desc: t(
        'Generate scoped tokens with custom quotas, model allowlists, and IP rules.'
      ),
    },
    {
      index: 1,
      num: '02',
      title: t('Point base_url to the unified gateway'),
      desc: t(
        'Drop-in replacement for OpenAI, Anthropic, and Gemini SDKs with zero code rewrite.'
      ),
    },
    {
      index: 2,
      num: '03',
      title: t('Call any model with native SSE streaming'),
      desc: t(
        'Track per-request latency, token consumption, and billing audit logs in real time.'
      ),
    },
  ]

  const guarantees = [
    {
      title: t('Pay-As-You-Go Settlement'),
      desc: t(
        'Billed accurately from actual upstream token usage with transparent group pricing.'
      ),
    },
    {
      title: t('Multi-Channel Resilience'),
      desc: t(
        'Weighted pools with automatic failover keep production applications running smoothly.'
      ),
    },
    {
      title: t('Team & Enterprise Controls'),
      desc: t(
        'Granular token scopes, real-time usage analytics, and complete audit visibility.'
      ),
    },
  ]

  return (
    <section
      id='quickstart'
      className='border-border/70 relative z-10 scroll-mt-20 border-t px-6 py-24 md:py-28'
    >
      <div className='mx-auto max-w-6xl'>
        <div className='grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:items-center lg:gap-16'>
          <AnimateInView>
            <p className='text-primary mb-3 font-mono text-xs font-semibold tracking-[0.16em] uppercase'>
              {t('Quick Start')}
            </p>
            <h2 className='text-3xl leading-[1.15] font-bold tracking-tight sm:text-4xl'>
              {t('Five-minute integration')}
            </h2>
            <p className='text-muted-foreground mt-3 text-sm leading-relaxed sm:text-[15px]'>
              {t(
                'Swap base_url and api_key in your existing SDK. Everything else stays untouched.'
              )}
            </p>

            <div className='divide-border/70 border-border/70 mt-8 divide-y border-y'>
              {steps.map((step) => {
                const isSelected = activeStep === step.index
                return (
                  <button
                    key={step.num}
                    type='button'
                    onClick={() => setActiveStep(step.index)}
                    onMouseEnter={() => setActiveStep(step.index)}
                    className={cn(
                      'group relative flex w-full items-start gap-4 py-5 pl-3 text-left transition-colors',
                      isSelected ? 'bg-brand-soft/30' : 'hover:bg-panel/45'
                    )}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId='quickstart-step-bar'
                        transition={{
                          type: 'spring',
                          stiffness: 440,
                          damping: 34,
                        }}
                        className='bg-brand absolute inset-y-2 left-0 w-[2.5px] rounded-full shadow-[0_0_10px_rgb(255_191_0_/_0.65)]'
                      />
                    )}
                    <span
                      className={cn(
                        'mt-0.5 font-mono text-xs font-semibold tabular-nums transition-colors',
                        isSelected ? 'text-primary' : 'text-muted-foreground'
                      )}
                    >
                      {step.num}
                    </span>
                    <div className='min-w-0 flex-1 pr-2'>
                      <h3 className='text-base font-semibold tracking-tight'>
                        {step.title}
                      </h3>
                      <p className='text-muted-foreground mt-1 text-sm leading-relaxed'>
                        {step.desc}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </AnimateInView>

          {/* LoopToken-inspired multi-SDK interactive quick-start terminal */}
          <AnimateInView
            delay={120}
            animation='scale-in'
            className='border-border bg-card overflow-hidden rounded-2xl border shadow-[0_22px_54px_-28px_rgba(20,22,26,0.16)] dark:bg-panel dark:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65),inset_0_1px_0_rgb(255_255_255_/_0.04)]'
          >
            <div className='border-border/80 flex items-center gap-2 border-b px-4 py-2.5'>
              <div
                className='mr-2 flex items-center gap-1.5'
                aria-hidden='true'
              >
                <span className='bg-foreground/15 size-2.5 rounded-full' />
                <span className='bg-foreground/15 size-2.5 rounded-full' />
                <span className='bg-brand size-2.5 rounded-full shadow-[0_0_8px_rgb(255_191_0_/_0.55)]' />
              </div>
              <div className='flex items-center gap-1' role='tablist'>
                {SDK_TABS.map((tab) => {
                  const isActive = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type='button'
                      role='tab'
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        'relative -mb-[11px] px-2.5 pb-2.5 font-mono text-xs font-medium transition-colors',
                        isActive
                          ? 'text-primary font-semibold'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {tab.label}
                      {isActive && (
                        <motion.span
                          layoutId='quickstart-sdk-tab'
                          transition={{
                            type: 'spring',
                            stiffness: 460,
                            damping: 34,
                          }}
                          className='bg-brand absolute inset-x-1 bottom-0 h-[2px] rounded-full shadow-[0_0_10px_rgb(255_191_0_/_0.65)]'
                        />
                      )}
                    </button>
                  )
                })}
              </div>
              <div className='ml-auto flex items-center gap-2'>
                <span className='text-muted-foreground hidden max-w-[180px] truncate font-mono text-[11px] sm:inline'>
                  {hostLabel}
                </span>
                <CopyButton
                  value={snippet}
                  size='icon'
                  variant='ghost'
                  className='text-muted-foreground hover:text-primary size-7 rounded-md'
                  iconClassName='size-3.5'
                />
              </div>
            </div>

            <pre className='overflow-x-auto py-4 font-mono text-[13px] leading-[1.8]'>
              <code>
                {lines.map((line, idx) => {
                  const isHighlighted = line.step === activeStep
                  return (
                    <div
                      key={line.id}
                      className={cn(
                        'flex border-l-2 px-5 transition-colors duration-200',
                        isHighlighted
                          ? 'border-brand bg-brand-soft/45 dark:bg-brand/10'
                          : 'border-transparent'
                      )}
                    >
                      <span
                        aria-hidden='true'
                        className={cn(
                          'mr-4 w-5 shrink-0 text-right text-[11px] select-none tabular-nums',
                          isHighlighted
                            ? 'text-primary font-semibold'
                            : 'text-muted-foreground/45'
                        )}
                      >
                        {idx + 1}
                      </span>
                      <span className='whitespace-pre'>
                        {renderHighlightedCodeLine(line.text)}
                      </span>
                    </div>
                  )
                })}
              </code>
            </pre>
          </AnimateInView>
        </div>

        {/* Commercial 3-column guarantee strip (LoopToken style) */}
        <div className='border-border/75 bg-panel/45 mt-16 grid grid-cols-1 gap-6 rounded-2xl border p-6 md:grid-cols-3 md:gap-8 md:p-7'>
          {guarantees.map((item, i) => (
            <AnimateInView
              key={item.title}
              delay={i * 70}
              animation='fade-up'
              className='flex items-start gap-3'
            >
              <div className='border-brand-border bg-brand-soft text-primary mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border'>
                <Check className='size-3.5' strokeWidth={2.4} />
              </div>
              <div className='min-w-0'>
                <h3 className='text-sm font-semibold'>{item.title}</h3>
                <p className='text-muted-foreground mt-1 text-xs leading-relaxed'>
                  {item.desc}
                </p>
              </div>
            </AnimateInView>
          ))}
        </div>
      </div>
    </section>
  )
}
