'use client'

import gsap from 'gsap'
import { type ReactNode, useEffect, useRef } from 'react'
import { journey } from '@/lib/journey'
import { cn } from '@/lib/utils'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
const smooth = (x: number) => x * x * (3 - 2 * x)

type BeatProps = {
  /** Journey window [from, to] during which this beat is on screen. */
  range: readonly [number, number]
  /** Journey units each element takes to arrive. */
  fadeIn?: number
  /** Journey units the whole beat takes to leave. */
  fadeOut?: number
  /** Delay between consecutive elements. */
  stagger?: number
  className?: string
  children: ReactNode
  label?: string
}

/**
 * A pinned block of copy driven by the journey clock. Elements marked
 * `data-r` arrive one after another and leave together; because it reads the
 * same `journey.t` as the camera, text and planet can never disagree.
 *   data-r            fade + rise + un-blur
 *   data-r="mask"     slides up out of a clipping mask (used by <Words>)
 *   data-r="line"     a rule that draws itself
 */
export function Beat({ range, fadeIn = 0.4, fadeOut = 0.4, stagger = 0.05, className, children, label }: BeatProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const items = Array.from(el.querySelectorAll<HTMLElement>('[data-r]'))
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const [from, to] = range
    let hidden = true

    const tick = () => {
      const u = journey.t
      const inside = u > from - 0.02 && u < to + 0.02
      if (!inside) {
        if (!hidden) {
          el.style.visibility = 'hidden'
          hidden = true
        }
        return
      }
      if (hidden) {
        el.style.visibility = 'visible'
        hidden = false
      }
      const out = to > 50 ? 1 : smooth(clamp01((to - u) / fadeOut))
      for (let i = 0; i < items.length; i++) {
        const it = items[i]
        const pin = easeOut(clamp01((u - from - Math.min(i * stagger, 0.6)) / fadeIn))
        const v = pin * out
        const kind = it.dataset.r
        if (kind === 'mask') {
          const y = reduced ? 0 : (1 - pin) * 112 - (1 - out) * 112
          it.style.transform = `translate3d(0,${y}%,0)`
          it.style.opacity = reduced ? String(v) : '1'
        } else if (kind === 'line') {
          it.style.transform = `scaleX(${v})`
          it.style.opacity = String(Math.min(1, v * 2))
        } else {
          const y = reduced ? 0 : (1 - pin) * 38 - (1 - out) * 30
          it.style.opacity = String(v)
          it.style.transform = `translate3d(0,${y}px,0)`
          it.style.filter = reduced || v > 0.995 ? 'none' : `blur(${((1 - v) * 7).toFixed(2)}px)`
        }
      }
    }

    tick()
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [range, fadeIn, fadeOut, stagger])

  return (
    <div
      ref={ref}
      role="region"
      aria-label={label}
      style={{ visibility: 'hidden' }}
      className={cn('pointer-events-none absolute inset-0', className)}
    >
      {children}
    </div>
  )
}

/**
 * Headline that reveals word by word from behind a mask.
 * Wrap words in *asterisks* for the italic accent: "Toolkit for a *new frontier*".
 */
export function Words({ text, className }: { text: string; className?: string }) {
  const tokens = text.split(' ')
  let accent = false
  return (
    <span className={className}>
      {tokens.map((raw, i) => {
        let word = raw
        const starts = word.startsWith('*')
        if (starts) accent = true
        const ends = word.endsWith('*')
        word = word.replace(/\*/g, '')
        const isAccent = accent
        if (ends) accent = false
        return (
          <span key={i}>
            <span className="word-mask">
              <span data-r="mask" className={cn('word-inner', isAccent && 'accent-italic')}>
                {word}
              </span>
            </span>
            {i < tokens.length - 1 ? ' ' : ''}
          </span>
        )
      })}
    </span>
  )
}

export function Kicker({
  num,
  place,
  topic,
  className,
}: {
  num: string
  place: string
  topic: string
  className?: string
}) {
  return (
    <p data-r className={cn('kicker', className)}>
      <span className="kicker-num">{num}</span>
      <span aria-hidden="true" className="kicker-rule" />
      <span>{place}</span>
      <span aria-hidden="true" className="opacity-40">/</span>
      <span className="text-foreground/85">{topic}</span>
    </p>
  )
}

/** Short centred transmission shown while flying between worlds. */
export function Caption({
  range,
  kicker,
  line,
  label,
}: {
  range: readonly [number, number]
  kicker: string
  line: string
  label: string
}) {
  return (
    <Beat range={range} fadeIn={0.4} fadeOut={0.55} stagger={0.04} label={label}>
      <div className="absolute inset-x-0 top-[62%] flex flex-col items-center gap-5 px-6 text-center md:top-[64%]">
        <p data-r className="kicker justify-center">
          <span aria-hidden="true" className="kicker-rule" />
          {kicker}
          <span aria-hidden="true" className="kicker-rule" />
        </p>
        <h2 className="max-w-4xl font-serif text-[clamp(1.35rem,2.8vw,2.8rem)] leading-[1.15] text-balance text-glow">
          <Words text={line} />
        </h2>
      </div>
    </Beat>
  )
}
