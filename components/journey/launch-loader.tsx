'use client'

import { useProgress } from '@react-three/drei'
import { useSyncExternalStore } from 'react'
import { cn } from '@/lib/utils'
import { journey, subscribeReady } from '@/lib/journey'

export function LaunchLoader() {
  const ready = useSyncExternalStore(subscribeReady, () => journey.ready, () => false)
  const { progress } = useProgress()

  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={ready}
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-background transition-opacity duration-1000',
        ready ? 'pointer-events-none opacity-0' : 'opacity-100',
      )}
    >
      <p className="text-[11px] tracking-[0.4em] text-muted-foreground uppercase">Calibrating instruments</p>
      <div className="h-px w-48 overflow-hidden bg-border">
        <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${Math.max(4, progress)}%` }} />
      </div>
      <p className="text-[11px] tabular-nums tracking-[0.3em] text-foreground">{Math.round(progress)}%</p>
    </div>
  )
}
