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
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ModelPerfBadge } from '../model-perf-badge'

describe('ModelPerfBadge', () => {
  it('renders telemetry metrics cleanly in a dedicated 3-column grid without hosting footer children', () => {
    const { container } = render(
      <ModelPerfBadge
        perf={{
          avg_latency_ms: 2080,
          success_rate: 100,
          avg_tps: 5.3,
          recent_success_series: [{ ts: 1, success_rate: 100 }],
        }}
      />
    )

    expect(screen.getByText('100.00%')).toBeTruthy()
    expect(screen.getByText('2.08s')).toBeTruthy()
    expect(screen.getByText('5.30t/s')).toBeTruthy()
    const dl = container.querySelector('dl')
    expect(dl?.className).toContain('grid-cols-[minmax(0,1fr)_auto_auto]')
  })

  it('renders dash placeholders when telemetry is unavailable', () => {
    render(<ModelPerfBadge perf={undefined} />)
    expect(screen.getByText('—s')).toBeTruthy()
    expect(screen.getByText('—t/s')).toBeTruthy()
  })
})
