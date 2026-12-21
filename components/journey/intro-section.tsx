'use client'

import { Minus, Plus, RotateCcw } from 'lucide-react'
import { useEffect } from 'react'
import { profile } from '@/lib/content'
import { BEATS, clamp, journey } from '@/lib/journey'
import { Beat, Kicker, Words } from './beats'

const ZOOM_MIN = 0.6
const ZOOM_MAX = 1.7

export function IntroSection() {
  // Drag to orbit / ctrl+wheel to zoom the galaxy — only while we are still at the origin.
  useEffect(() => {
    let dragging = false
    let lastX = 0
    let lastY = 0
    const atOrigin = () => journey.target < 0.5

    const down = (e: PointerEvent) => {
      if (!atOrigin() || (e.target as HTMLElement).closest('button, a, nav, header')) return
      dragging = true
      lastX = e.clientX
      lastY = e.clientY
    }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      journey.drag.yaw += (e.clientX - lastX) * 0.005
      journey.drag.pitch = clamp(journey.drag.pitch + (e.clientY - lastY) * 0.003, -0.7, 0.55)
      lastX = e.clientX
      lastY = e.clientY
    }
    const up = () => {
      dragging = false
    }
    const wheel = (e: WheelEvent) => {
      if (!atOrigin() || (!e.ctrlKey && !e.metaKey)) return
      e.preventDefault()
      journey.zoom = clamp(journey.zoom - e.deltaY * 0.01, ZOOM_MIN, ZOOM_MAX)
    }
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('wheel', wheel, { passive: false })
    return () => {
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('wheel', wheel)
    }
  }, [])

  const zoomBy = (amount: number) => {
    journey.zoom = clamp(journey.zoom + amount, ZOOM_MIN, ZOOM_MAX)
  }
  const resetView = () => {
    journey.zoom = 1
    journey.drag.yaw = 0
    journey.drag.pitch = 0
  }

  const btn =
    'flex size-9 items-center justify-center text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground'

  return (
    <Beat range={BEATS.hero} fadeIn={0.35} fadeOut={0.45} stagger={0.05} label="Introduction">
      <div className="absolute inset-0 flex flex-col justify-between px-6 pt-24 pb-10 md:px-14 md:pb-12">
        <div data-r>
          <div className="entrance" style={{ '--delay': '200ms' } as React.CSSProperties}>
            <Kicker num="00" place="Milky Way" topic="Origin" />
          </div>
        </div>

        <div className="flex flex-col gap-9">
          <div className="flex flex-col gap-6">
            <div data-r>
              <h1
                className="entrance font-serif font-extralight text-[clamp(2.6rem,9.6vw,9.4rem)] leading-[0.92] tracking-[-0.03em] text-glow"
                style={{ '--delay': '300ms' } as React.CSSProperties}
              >
                Youssef
                <br />
                <span className="accent-italic !font-light">Ferria</span>
              </h1>
            </div>
            <div data-r>
              <div
                className="entrance flex flex-col gap-3 md:flex-row md:items-center md:gap-10"
                style={{ '--delay': '500ms' } as React.CSSProperties}
              >
                <p className="kicker !gap-0 !text-primary !tracking-[0.5em] md:text-[12px]">{profile.role}</p>
                <span aria-hidden="true" className="hidden h-px w-14 bg-border md:block" />
                <p className="max-w-md font-sans text-[0.98rem] leading-relaxed font-light text-pretty text-foreground/75 text-glow md:text-[1.1rem]">
                  {`\u201C${profile.tagline}\u201D`}
                </p>
              </div>
            </div>
          </div>

          <div data-r>
            <div
              className="entrance flex items-end justify-between gap-6"
              style={{ '--delay': '800ms' } as React.CSSProperties}
            >
              <button
                type="button"
                onClick={() => journey.scrollToSection(1)}
                className="group pointer-events-auto flex items-center gap-4 text-[11px] tracking-[0.32em] text-muted-foreground uppercase transition-colors hover:text-foreground"
              >
                <span aria-hidden="true" className="relative block h-12 w-px overflow-hidden bg-border">
                  <span className="scroll-line absolute inset-0 bg-primary" />
                </span>
                Scroll to explore the universe
              </button>

              <div className="pointer-events-auto hidden items-center gap-4 md:flex">
                <p className="text-[11px] tracking-[0.28em] text-muted-foreground uppercase">Drag to orbit</p>
                <div className="flex items-center border border-border">
                  <button type="button" onClick={() => zoomBy(-0.2)} aria-label="Zoom out" className={btn}>
                    <Minus className="size-4" />
                  </button>
                  <button type="button" onClick={resetView} aria-label="Reset view" className={`${btn} border-x border-border`}>
                    <RotateCcw className="size-3.5" />
                  </button>
                  <button type="button" onClick={() => zoomBy(0.2)} aria-label="Zoom in" className={btn}>
                    <Plus className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Beat>
  )
}
