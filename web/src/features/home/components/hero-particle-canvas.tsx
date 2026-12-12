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
import { useEffect, useRef } from 'react'

import { useTheme } from '@/context/theme-provider'
import { cn } from '@/lib/utils'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  depth: number
  tone: 'gold' | 'amber' | 'neutral'
  phase: number
}

interface HeroParticleCanvasProps {
  className?: string
}

const PARTICLE_COUNT = 64
const LINK_DISTANCE = 135

function createParticles(width: number, height: number): Particle[] {
  const items: Particle[] = []
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const depth = 0.35 + ((i * 37) % 65) / 100
    const toneIndex = i % 7
    let tone: Particle['tone'] = 'neutral'
    if (toneIndex === 0 || toneIndex === 2 || toneIndex === 5) {
      tone = 'gold'
    } else if (toneIndex === 3) {
      tone = 'amber'
    }

    const angle = ((i * 137.5) % 360) * (Math.PI / 180)
    const speed = (0.12 + depth * 0.22) * (i % 2 === 0 ? 1 : -1)

    items.push({
      x: (((i * 97 + 23) % 100) / 100) * width,
      y: (((i * 53 + 11) % 100) / 100) * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 0.9 + depth * 1.4,
      depth,
      tone,
      phase: i * 0.7,
    })
  }
  return items
}

export function HeroParticleCanvas(props: HeroParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const isDark = resolvedTheme === 'dark'
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    let width = canvas.clientWidth || window.innerWidth
    let height = canvas.clientHeight || 720
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth
      height = canvas.clientHeight || 720
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    const particles = createParticles(width, height)

    const pointer = { x: width * 0.5, y: height * 0.45, active: false }
    const handlePointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.active =
        pointer.x >= 0 &&
        pointer.x <= rect.width &&
        pointer.y >= 0 &&
        pointer.y <= rect.height
    }
    const handlePointerLeave = () => {
      pointer.active = false
    }

    let isVisible = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting
      },
      { threshold: 0.05 }
    )
    observer.observe(canvas)

    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerleave', handlePointerLeave)

    let rafId = 0

    const drawFrame = (timeMs: number) => {
      ctx.clearRect(0, 0, width, height)

      // Update positions if motion is allowed
      if (!reducedMotion) {
        for (const p of particles) {
          p.x += p.vx
          p.y += p.vy

          if (pointer.active) {
            const dx = pointer.x - p.x
            const dy = pointer.y - p.y
            const distSq = dx * dx + dy * dy
            if (distSq > 400 && distSq < 38000) {
              const force = 0.00018 * p.depth
              p.x += dx * force
              p.y += dy * force
            }
          }

          if (p.x < -20) p.x = width + 20
          if (p.x > width + 20) p.x = -20
          if (p.y < -20) p.y = height + 20
          if (p.y > height + 20) p.y = -20
        }
      }

      // Draw subtle golden constellation links
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i]
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const dist = Math.hypot(dx, dy)
          if (dist < LINK_DISTANCE) {
            const strength = 1 - dist / LINK_DISTANCE
            const alpha = isDark ? strength * 0.14 : strength * 0.12
            ctx.strokeStyle = isDark
              ? `rgba(255, 191, 0, ${alpha.toFixed(3)})`
              : `rgba(180, 122, 0, ${alpha.toFixed(3)})`
            ctx.lineWidth = 0.75
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
      }

      // Draw layered glowing particles
      const t = timeMs * 0.0014
      for (const p of particles) {
        const twinkle = reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(t + p.phase)
        let color: string
        if (p.tone === 'gold') {
          color = isDark
            ? `rgba(255, 210, 77, ${(0.82 * p.depth * twinkle).toFixed(3)})`
            : `rgba(217, 152, 0, ${(0.68 * p.depth * twinkle).toFixed(3)})`
        } else if (p.tone === 'amber') {
          color = isDark
            ? `rgba(255, 154, 20, ${(0.72 * p.depth * twinkle).toFixed(3)})`
            : `rgba(186, 108, 0, ${(0.52 * p.depth * twinkle).toFixed(3)})`
        } else {
          color = isDark
            ? `rgba(148, 163, 184, ${(0.38 * p.depth * twinkle).toFixed(3)})`
            : `rgba(100, 116, 139, ${(0.28 * p.depth * twinkle).toFixed(3)})`
        }

        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    if (reducedMotion) {
      drawFrame(0)
    } else {
      const loop = (timeMs: number) => {
        if (isVisible) {
          drawFrame(timeMs)
        }
        rafId = requestAnimationFrame(loop)
      }
      rafId = requestAnimationFrame(loop)
    }

    return () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerleave', handlePointerLeave)
    }
  }, [resolvedTheme])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden='true'
      className={cn(
        'pointer-events-none absolute inset-0 -z-10 size-full',
        props.className
      )}
    />
  )
}
