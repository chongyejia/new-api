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
import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeSwitch } from '@/components/theme-switch'
import { Skeleton } from '@/components/ui/skeleton'
import { useSystemConfig } from '@/hooks/use-system-config'

type AuthLayoutProps = {
  children: React.ReactNode
}

export function AuthLayout(props: AuthLayoutProps) {
  const { t } = useTranslation()
  const { systemName, logo, loading } = useSystemConfig()

  return (
    <div className='bg-background text-foreground relative flex min-h-svh flex-col overflow-x-clip'>
      {/* Chongyejia Gold × LoopToken ambient backdrop */}
      <div
        aria-hidden='true'
        className='cyj-aurora-subpage pointer-events-none absolute inset-x-0 top-0 h-[440px]'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_55%_45%_at_50%_20%,black_15%,transparent_100%)] bg-[size:4rem_4rem] opacity-25 dark:opacity-20'
      />

      {/* Minimal utility actions */}
      <div className='relative z-10 flex items-center justify-end gap-1.5 px-4 pt-4 sm:px-8 sm:pt-6'>
        <LanguageSwitcher />
        <ThemeSwitch />
      </div>

      {/* Centered LoopToken-inspired auth card */}
      <main className='relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-8 sm:py-12'>
        <Link
          to='/'
          className='group mb-6 flex items-center gap-2.5 transition-opacity hover:opacity-85'
        >
          <div className='flex size-9 items-center justify-center overflow-hidden rounded-xl shadow-xs'>
            {loading ? (
              <Skeleton className='size-full rounded-xl' />
            ) : (
              <img
                src={logo}
                alt={t('Logo')}
                className='size-full rounded-xl object-contain'
              />
            )}
          </div>
          {loading ? (
            <Skeleton className='h-6 w-24' />
          ) : (
            <h1 className='text-lg font-semibold tracking-tight'>
              {systemName}
            </h1>
          )}
        </Link>

        <div className='border-border bg-card/95 w-full max-w-[440px] rounded-2xl border p-6 shadow-[0_22px_60px_-30px_rgba(20,22,26,0.2)] backdrop-blur-xl sm:p-8 dark:bg-card/90 dark:shadow-[0_28px_80px_-28px_rgba(0,0,0,0.75),inset_0_1px_0_rgb(255_255_255_/_0.04)]'>
          {props.children}
        </div>

        <Link
          to='/'
          className='text-muted-foreground hover:text-primary mt-6 inline-flex items-center gap-1.5 text-xs font-medium transition-colors'
        >
          <ArrowLeft className='size-3.5' aria-hidden='true' />
          <span>{t('Back to Home')}</span>
        </Link>
      </main>
    </div>
  )
}
