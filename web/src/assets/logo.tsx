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
import type { SVGProps } from 'react'

import { cn } from '@/lib/utils'

export function Logo({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      id='newapi-logo'
      viewBox='0 0 24 24'
      xmlns='http://www.w3.org/2000/svg'
      height='24'
      width='24'
      fill='none'
      className={cn('size-6', className)}
      {...props}
    >
      <title>New API</title>
      <rect
        x='1'
        y='1'
        width='22'
        height='22'
        rx='5.5'
        fill='#0B1018'
        stroke='#FFBF00'
        strokeOpacity='0.36'
        strokeWidth='0.8'
      />
      <path
        d='M 18.15 13.31 A 6.28 6.28 0 1 1 14.35 6.18'
        stroke='#FFBF00'
        strokeWidth='1.9'
        strokeLinecap='round'
      />
      <circle cx='17.55' cy='9.05' r='1.15' fill='#FFE47A' />
      <path
        d='M 12 8.05 C 12.42 10.5 13.5 11.58 15.95 12 C 13.5 12.42 12.42 13.5 12 15.95 C 11.58 13.5 10.5 12.42 8.05 12 C 10.5 11.58 11.58 10.5 12 8.05 Z'
        fill='#FFBF00'
      />
    </svg>
  )
}
