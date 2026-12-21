'use client'

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useEffect } from 'react'
import { clamp, journey, SECTIONS, sectionIndexAt, setActiveIndex, TOTAL, UNIT_VH } from '@/lib/journey'

const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

/**
 * Owns smooth scrolling and turns the scroll position into the single journey
 * clock (`journey.t`, in units of UNIT_VH viewport-heights) that both the
 * camera and every text beat read. Easing lives HERE so the DOM and the WebGL
 * scene always see the same value.
 */
export function ScrollDirector() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    journey.reducedMotion = reduced
    gsap.registerPlugin(ScrollTrigger)

    const unitPx = () => window.innerHeight * UNIT_VH
    const lenis = new Lenis({ lerp: reduced ? 1 : 0.07, smoothWheel: !reduced, wheelMultiplier: 0.6, touchMultiplier: 1.1 })
    lenis.on('scroll', ScrollTrigger.update)
    lenis.on('scroll', ({ scroll }: { scroll: number }) => {
      journey.target = clamp(scroll / unitPx(), 0, TOTAL)
    })

    const tick = (time: number, deltaMs: number) => {
      lenis.raf(time * 1000)
      const dt = Math.min(deltaMs / 1000, 0.05)
      const lambda = reduced ? 40 : 4.2
      journey.t += (journey.target - journey.t) * (1 - Math.exp(-lambda * dt))
      if (Math.abs(journey.t - journey.target) < 1e-4) journey.t = journey.target
      setActiveIndex(sectionIndexAt(journey.t))
    }
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    journey.scrollToSection = (index: number) => {
      const dest = (SECTIONS[index]?.at ?? 0) * unitPx()
      const travelled = Math.abs(dest - window.scrollY) / unitPx()
      lenis.scrollTo(dest, {
        duration: reduced ? 0 : clamp(2.2 + travelled * 0.32, 3, 8),
        easing: easeInOutCubic,
        immediate: reduced,
      })
    }

    const onPointer = (e: PointerEvent) => {
      journey.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      journey.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    const ro = new ResizeObserver(() => {
      journey.target = clamp(window.scrollY / unitPx(), 0, TOTAL)
      ScrollTrigger.refresh()
    })
    ro.observe(document.body)
    journey.target = clamp(window.scrollY / unitPx(), 0, TOTAL)
    journey.t = journey.target

    return () => {
      ro.disconnect()
      window.removeEventListener('pointermove', onPointer)
      gsap.ticker.remove(tick)
      lenis.destroy()
      journey.scrollToSection = () => {}
    }
  }, [])

  return null
}
