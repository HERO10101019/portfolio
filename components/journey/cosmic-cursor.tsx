'use client'

import { useEffect, useRef } from 'react'

/** A small star with a trailing orbit ring that widens over interactive elements. */
export function CosmicCursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || reduced) return
    const root = document.documentElement
    root.classList.add('has-custom-cursor')

    const pos = { x: -100, y: -100 }
    const trail = { x: -100, y: -100 }
    let hover = 0
    let hoverTarget = 0
    let raf = 0

    const move = (e: PointerEvent) => {
      pos.x = e.clientX
      pos.y = e.clientY
      const el = e.target as HTMLElement | null
      hoverTarget = el?.closest('a, button') ? 1 : 0
    }
    const frame = () => {
      trail.x += (pos.x - trail.x) * 0.16
      trail.y += (pos.y - trail.y) * 0.16
      hover += (hoverTarget - hover) * 0.15
      if (dot.current) dot.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`
      if (ring.current) {
        const s = 1 + hover * 0.9
        ring.current.style.transform = `translate3d(${trail.x}px, ${trail.y}px, 0) scale(${s})`
        ring.current.style.opacity = String(0.45 + hover * 0.4)
      }
      raf = requestAnimationFrame(frame)
    }
    window.addEventListener('pointermove', move, { passive: true })
    raf = requestAnimationFrame(frame)
    return () => {
      root.classList.remove('has-custom-cursor')
      window.removeEventListener('pointermove', move)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] hidden [@media(pointer:fine)]:block">
      <div ref={ring} className="absolute -top-4 -left-4 size-8 rounded-full border border-primary/70 opacity-0" />
      <div
        ref={dot}
        className="absolute -top-[3px] -left-[3px] size-1.5 rounded-full bg-foreground shadow-[0_0_12px_2px_var(--primary)]"
      />
    </div>
  )
}
