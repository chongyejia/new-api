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
import type { ModelPerfBadgeData } from '../components/model-perf-badge'

export function hasModelPerfData(
  perf: ModelPerfBadgeData | undefined
): boolean {
  if (!perf) return false
  const hasSeries = (perf.recent_success_series ?? []).some(
    (point) =>
      Number.isFinite(point.ts) &&
      Number.isFinite(point.success_rate) &&
      point.success_rate >= 0 &&
      point.success_rate <= 100
  )
  const hasSuccessRate =
    perf.success_rate != null &&
    Number.isFinite(perf.success_rate) &&
    perf.success_rate >= 0 &&
    perf.success_rate <= 100
  return (
    hasSeries ||
    hasSuccessRate ||
    (Number.isFinite(perf.avg_latency_ms) && perf.avg_latency_ms > 0) ||
    (Number.isFinite(perf.avg_tps) && perf.avg_tps > 0)
  )
}
