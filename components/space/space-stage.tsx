'use client'

import dynamic from 'next/dynamic'
import { Component, type ReactNode, useEffect, useState } from 'react'
import { markReady } from '@/lib/journey'

const SpaceScene = dynamic(() => import('./space-scene'), { ssr: false })

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas')
    // three.js requires WebGL 2.
    const gl = canvas.getContext('webgl2')
    if (!gl) return false
    // Release the probe context so the real renderer can claim one.
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    markReady()
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function StaticSpace({ unavailable }: { unavailable: boolean }) {
  return (
    <div aria-hidden="true" className="fixed inset-0 bg-background">
      {unavailable && (
        <p className="absolute bottom-20 left-1/2 -translate-x-1/2 text-center text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
          3D view unavailable on this device
        </p>
      )}
    </div>
  )
}

export function SpaceStage() {
  const [support, setSupport] = useState<'pending' | 'yes' | 'no'>('pending')

  useEffect(() => {
    const ok = hasWebGL()
    setSupport(ok ? 'yes' : 'no')
    if (!ok) markReady()
  }, [])

  if (support === 'yes') {
    return (
      <SceneBoundary fallback={<StaticSpace unavailable />}>
        <SpaceScene />
      </SceneBoundary>
    )
  }

  return <StaticSpace unavailable={support === 'no'} />
}
