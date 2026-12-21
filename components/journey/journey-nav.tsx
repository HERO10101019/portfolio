'use client'

import { useSyncExternalStore } from 'react'
import { cn } from '@/lib/utils'
import { getActiveIndex, journey, SECTIONS, subscribeActiveIndex } from '@/lib/journey'

export function JourneyNav() {
  const active = useSyncExternalStore(subscribeActiveIndex, getActiveIndex, () => 0)

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-6 py-6 md:px-14">
        <button
          type="button"
          onClick={() => journey.scrollToSection(0)}
          className="pointer-events-auto flex items-center gap-3 text-[11px] tracking-[0.32em] uppercase"
        >
          <span className="font-sans text-base font-semibold tracking-tight">YF</span>
          <span className="hidden text-muted-foreground sm:inline">Youssef Ferria</span>
        </button>
        <p className="text-[11px] tracking-[0.32em] text-muted-foreground uppercase" aria-live="polite">
          <span className="sr-only">Current location: </span>
          <span className="text-foreground">{SECTIONS[active].label}</span>
          <span className="hidden sm:inline"> — {SECTIONS[active].caption}</span>
        </p>
      </header>

      <nav
        aria-label="Journey"
        className="fixed top-1/2 right-6 z-40 hidden -translate-y-1/2 md:block md:right-10"
      >
        <ol className="flex flex-col items-end gap-4">
          {SECTIONS.map((s, i) => {
            const isActive = i === active
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => journey.scrollToSection(i)}
                  aria-current={isActive ? 'step' : undefined}
                  className="group flex items-center gap-3 py-1 text-[10px] tracking-[0.3em] uppercase"
                >
                  <span
                    className={cn(
                      'transition-all duration-500',
                      isActive
                        ? 'text-foreground opacity-100'
                        : 'text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
                    )}
                  >
                    {s.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'block h-px transition-all duration-500',
                      isActive ? 'w-10 bg-primary' : 'w-4 bg-foreground/30 group-hover:w-6 group-hover:bg-foreground/70',
                    )}
                  />
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <nav aria-label="Journey" className="fixed inset-x-0 bottom-0 z-40 md:hidden">
        <ol className="flex items-stretch justify-between border-t border-border bg-background/70 px-2 backdrop-blur-md">
          {SECTIONS.map((s, i) => {
            const isActive = i === active
            return (
              <li key={s.id} className="flex-1">
                <button
                  type="button"
                  onClick={() => journey.scrollToSection(i)}
                  aria-current={isActive ? 'step' : undefined}
                  aria-label={s.label}
                  className={cn(
                    'relative w-full py-3 text-[10px] tracking-[0.24em] transition-colors',
                    isActive ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {s.short}
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-x-1/4 top-0 h-px transition-colors',
                      isActive ? 'bg-primary' : 'bg-transparent',
                    )}
                  />
                </button>
              </li>
            )
          })}
        </ol>
      </nav>
    </>
  )
}
