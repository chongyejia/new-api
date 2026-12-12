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
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from './card'
import { IconBadge, type IconBadgeTone } from './icon-badge'

type TitledCardProps = {
  title: ReactNode
  description?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  children?: ReactNode
  disableHoverEffect?: boolean
  className?: string
  headerClassName?: string
  contentClassName?: string
  iconClassName?: string
  iconTone?: IconBadgeTone
  titleClassName?: string
  descriptionClassName?: string
}

export function TitledCard(props: TitledCardProps) {
  return (
    <Card
      data-card-hover={props.disableHoverEffect ? 'false' : undefined}
      className={cn(
        'cyj-surface-card gap-0 overflow-hidden rounded-2xl py-0',
        props.className
      )}
    >
      <CardHeader
        className={cn(
          'border-border/75 bg-panel/35 border-b p-3 !pb-3 sm:p-5 sm:!pb-5',
          props.headerClassName
        )}
      >
        <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
          <div className='flex min-w-0 items-center gap-3'>
            {props.icon != null && (
              <IconBadge
                size='title'
                tone={props.iconTone}
                className={props.iconClassName}
              >
                {props.icon}
              </IconBadge>
            )}
            <div className='min-w-0'>
              <CardTitle
                className={cn(
                  'text-lg tracking-tight sm:text-xl',
                  props.titleClassName
                )}
              >
                {props.title}
              </CardTitle>
              {props.description != null && (
                <CardDescription
                  className={cn('text-xs sm:text-sm', props.descriptionClassName)}
                >
                  {props.description}
                </CardDescription>
              )}
            </div>
          </div>
          {props.action != null && (
            <div className='w-full shrink-0 sm:w-auto'>{props.action}</div>
          )}
        </div>
      </CardHeader>
      <CardContent className={cn('p-3 sm:p-5', props.contentClassName)}>
        {props.children}
      </CardContent>
    </Card>
  )
}
