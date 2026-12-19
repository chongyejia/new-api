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
import { describe, expect, it } from 'vitest'

import type { PricingData } from '@/features/pricing/types'

import {
  buildHomeCatalog,
  canSelfRegister,
  resolveDocsLink,
  splitInternalHref,
} from '../home-catalog'

describe('home-catalog module', () => {
  it('derives live counts, flagship slots, marquee pills, and featured pricing from /api/pricing', () => {
    const livePayload: PricingData = {
      success: true,
      vendors: [
        { id: 1, name: 'OpenAI', icon: 'OpenAI' },
        { id: 2, name: 'Anthropic', icon: 'Claude.Color' },
        { id: 3, name: 'Google', icon: 'Gemini.Color' },
        { id: 4, name: '阿里巴巴', icon: 'Qwen.Color' },
        { id: 5, name: 'DeepSeek', icon: 'DeepSeek.Color' },
        { id: 7, name: 'Moonshot', icon: 'Moonshot' },
      ],
      data: [
        {
          id: 1,
          model_name: 'gpt-6.2-sol',
          vendor_id: 1,
          quota_type: 0,
          model_ratio: 1,
          model_price: 0,
          completion_ratio: 4,
          enable_groups: ['default'],
          supported_endpoint_types: ['openai'],
          tags: '对话,旗舰',
        },
        {
          id: 2,
          model_name: 'claude-sonnet-5-5',
          vendor_id: 2,
          quota_type: 0,
          model_ratio: 1.5,
          model_price: 0,
          completion_ratio: 3,
          enable_groups: ['default'],
          supported_endpoint_types: ['anthropic', 'openai'],
          tags: '对话,代码',
        },
        {
          id: 3,
          model_name: 'gemini-4-neon',
          vendor_id: 3,
          quota_type: 0,
          model_ratio: 0.25,
          model_price: 0,
          completion_ratio: 3,
          enable_groups: ['default'],
          supported_endpoint_types: ['gemini', 'openai'],
          tags: '对话,旗舰',
        },
        {
          id: 4,
          model_name: 'qwen4-max',
          vendor_id: 4,
          quota_type: 0,
          model_ratio: 0.8,
          model_price: 0,
          completion_ratio: 3,
          enable_groups: ['default'],
          supported_endpoint_types: ['openai'],
          tags: '对话,旗舰',
        },
        {
          id: 5,
          model_name: 'deepseek-v4-pro',
          vendor_id: 5,
          quota_type: 0,
          model_ratio: 1,
          model_price: 0,
          completion_ratio: 3,
          enable_groups: ['default'],
          supported_endpoint_types: ['openai'],
          tags: '对话,推理',
        },
        {
          id: 6,
          model_name: 'kimi-k3.1-pro',
          vendor_id: 7,
          quota_type: 0,
          model_ratio: 0.6,
          model_price: 0,
          completion_ratio: 3,
          enable_groups: ['default'],
          supported_endpoint_types: ['openai'],
          tags: '对话,长上下文',
        },
      ],
      group_ratio: { default: 1 },
      usable_group: { default: { desc: 'Default group', ratio: 1 } },
      supported_endpoint: { openai: '/v1/chat/completions' },
      auto_groups: ['default'],
    }

    const view = buildHomeCatalog(livePayload)
    expect(view.isLive).toBe(true)
    expect(view.modelCount).toBe(6)
    expect(view.vendorCount).toBe(6)
    expect(view.floatingModels.map((m) => m.modelName)).toEqual([
      'deepseek-v4-pro',
      'claude-sonnet-5-5',
      'gpt-6.2-sol',
      'gemini-4-neon',
      'qwen4-max',
      'kimi-k3.1-pro',
    ])
    expect(view.featuredPricingModels).toHaveLength(5)
    expect(view.marqueeRowOne.length + view.marqueeRowTwo.length).toBe(6)
  })

  it('uses clean 2026 flagship fallback fixture when offline and never shows deleted legacy models', () => {
    const view = buildHomeCatalog(undefined)
    expect(view.isLive).toBe(false)
    expect(view.vendorCount).toBe(9)
    const allNames = [
      ...view.floatingModels.map((m) => m.modelName),
      ...view.marqueeRowOne.map((m) => m.modelName),
      ...view.marqueeRowTwo.map((m) => m.modelName),
    ]
    for (const stale of ['gpt-4.1', 'claude-sonnet-4-5', 'gemini-2.5-pro', 'deepseek-v3.2', 'glm-4.7', 'kimi-k2']) {
      expect(allNames).not.toContain(stale)
    }
  })

  it('routes default upstream docs.newapi.pro links to internal /#quickstart while preserving custom docs URLs', () => {
    expect(resolveDocsLink(undefined)).toEqual({
      href: '/#quickstart',
      external: false,
    })
    expect(resolveDocsLink('')).toEqual({
      href: '/#quickstart',
      external: false,
    })
    expect(resolveDocsLink('https://docs.newapi.pro')).toEqual({
      href: '/#quickstart',
      external: false,
    })
    expect(resolveDocsLink('https://docs.newapi.pro/api/')).toEqual({
      href: '/#quickstart',
      external: false,
    })
    expect(resolveDocsLink('https://docs.aixhub.cn/guide')).toEqual({
      href: 'https://docs.aixhub.cn/guide',
      external: true,
    })
    expect(splitInternalHref('/#quickstart')).toEqual({
      to: '/',
      hash: 'quickstart',
    })
    expect(splitInternalHref('/pricing')).toEqual({ to: '/pricing' })
  })

  it('determines self-registration availability from self_use_mode_enabled and register_enabled', () => {
    expect(canSelfRegister(null)).toBe(false)
    expect(canSelfRegister(undefined)).toBe(false)
    expect(
      canSelfRegister({ self_use_mode_enabled: true, register_enabled: true })
    ).toBe(false)
    expect(
      canSelfRegister({ self_use_mode_enabled: false, register_enabled: false })
    ).toBe(false)
    expect(
      canSelfRegister({ self_use_mode_enabled: false, register_enabled: true })
    ).toBe(true)
    expect(canSelfRegister({ self_use_mode_enabled: false })).toBe(true)
  })
})
