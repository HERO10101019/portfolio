'use client'

import { AdaptiveDpr } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, HueSaturation, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { journey, sampleTrack, type Keyframe } from '@/lib/journey'
import { BlackHole } from './black-hole'
import { Nebula, Starfield } from './deep-field'
import { Galaxy } from './galaxy'
import { Planet } from './planet'
import { sunDir } from './sun'
import { BASE_FOV, buildTracks, WORLD } from './world'

const EARTH_HIDE: string[] = []
const MARS_HIDE = ['deimos', 'phobos', 'animation']

// Sun direction (where the light comes from) per journey position.
// [t, x, y, z]
const SUN: Keyframe[] = [
  [0, 1, 0.5, 1],
  [2.7, 1, 0.45, 0.6],
  [3.4, 1, 0.55, 0.45], // Earth, phase 1: lit from the upper right, terminator across the limb
  [4.4, 0.9, 0.7, 0.4],
  [5.2, 0.35, 1, 0.3], // Earth, phase 2: lit from above → bright cap
  [7.0, -0.8, 0.5, 0.6],
  [7.8, -1, 0.35, 0.5], // Mars, phase 1: lit from the left
  [9.2, -0.9, 0.5, 0.45],
  [9.9, -0.35, 1, 0.35], // Mars, phase 2
  [12, 0.5, 0.5, 1],
]

const smooth = (x: number) => x * x * (3 - 2 * x)

/** The one camera that flies the whole journey. */
function Rig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const aspect = size.width / size.height
  const tracks = useMemo(() => buildTracks(aspect), [aspect])
  const look = useRef(new THREE.Vector3())
  const smoothed = useRef({ x: 0, y: 0 })
  const away = useRef(new THREE.Vector3())

  useEffect(() => {
    journey.compact = aspect < 0.9
  }, [aspect])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = journey.t
    const calm = journey.reducedMotion ? 0 : 1
    smoothed.current.x = THREE.MathUtils.damp(smoothed.current.x, journey.pointer.x * calm, 2.5, dt)
    smoothed.current.y = THREE.MathUtils.damp(smoothed.current.y, journey.pointer.y * calm, 2.5, dt)
    const { x: mx, y: my } = smoothed.current

    // Hero: the pointer slides the camera for real parallax against the galaxy.
    const hero = 1 - smooth(THREE.MathUtils.clamp((t - 0.2) / 0.7, 0, 1))
    camera.position.set(
      tracks.px(t) + mx * 0.45 * hero,
      tracks.py(t) + my * 0.28 * hero,
      tracks.pz(t),
    )

    // Never let the camera enter a planet, whatever the interpolation does.
    for (const key of ['earth', 'mars'] as const) {
      const w = WORLD[key]
      away.current.copy(camera.position).sub(w.pos)
      const dist = away.current.length()
      const min = w.R * 1.32
      if (dist < min) camera.position.copy(w.pos).add(away.current.multiplyScalar(min / dist))
    }

    look.current.set(tracks.lx(t), tracks.ly(t), tracks.lz(t))
    camera.up.set(0, 1, 0)
    camera.lookAt(look.current)
    camera.rotateZ(tracks.roll(t))
    // A touch of look-around everywhere, not just the hero.
    camera.rotateY(-mx * 0.012)
    camera.rotateX(my * 0.009)

    const fov = tracks.fov(t)
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  })
  return null
}

function Sun() {
  const ref = useRef<THREE.DirectionalLight>(null)
  const sample = useRef<number[]>([])
  useFrame(() => {
    const s = sampleTrack(SUN, journey.t, sample.current)
    ref.current?.position.set(s[0] * 1000, s[1] * 1000, s[2] * 1000)
    sunDir.set(s[0], s[1], s[2]).normalize()
  })
  return (
    <>
      <directionalLight ref={ref} intensity={3.4} color="#fff4e6" />
      <ambientLight intensity={0.07} color="#8fa6ff" />
    </>
  )
}

/** Fetches the heavier planet models after the galaxy is on screen. */
function useModelUrls() {
  const max = useThree((s) => s.gl.capabilities.maxTextureSize)
  // Full 8K textures wherever the GPU can hold them.
  const suffix = max >= 8192 ? '' : '-4k'
  return { earth: '/models/earth.glb', mars: `/models/mars${suffix}.glb` }
}

function Worlds() {
  const urls = useModelUrls()
  // The models are ~20 MB in total: fetch them one after another (Earth first) instead of all at
  // once, so the first planet shows up as early as possible on a slow connection.
  const [stage, setStage] = useState(0)
  const advance = (to: number) => setStage((s) => Math.max(s, to))
  useEffect(() => {
    // Never leave the visitor waiting on a planet they have already scrolled up to.
    const id = window.setInterval(() => {
      const t = journey.t
      if (t > 5.5) advance(1)
      if (t > 9.5) advance(2)
    }, 400)
    return () => window.clearInterval(id)
  }, [])
  return (
    <>
      <Suspense fallback={null}>
        <Planet url={urls.earth} onReady={() => advance(1)} surfaceMaterial="Planet" hide={EARTH_HIDE} world={WORLD.earth} reveal={700} spin={0.035} tilt={0.41} tiltX={0.18} hideMaterials={['Atmosphere.002']} moon={{ name: 'moon', radius: 0.2, show: [4.45, 4.95, 6.2, 6.8] }} />
      </Suspense>
      {stage >= 1 && (
        <Suspense fallback={null}>
          <Planet url={urls.mars} onReady={() => advance(2)} surfaceMaterial="8k_mars" hide={MARS_HIDE} world={WORLD.mars} reveal={800} spin={0.03} tilt={-0.44} tiltX={0.15} hideMaterials={['Atmosphere']} />
        </Suspense>
      )}
      {stage >= 2 && (
        <Suspense fallback={null}>
          <BlackHole />
        </Suspense>
      )}
    </>
  )
}

/** Bloom swells around the black hole, where the render relies on a hot, glowing disc. */
function PostFx() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bloom = useRef<any>(null)
  useFrame(() => {
    if (!bloom.current) return
    const t = journey.t
    const near = Math.min(1, Math.max(0, (t - 11.4) / 1.2)) * Math.min(1, Math.max(0, (17.6 - t) / 1.0))
    bloom.current.intensity = 0.6 + 0.7 * near
  })
  return (
    <EffectComposer multisampling={0}>
      <Bloom ref={bloom} mipmapBlur intensity={0.6} luminanceThreshold={0.9} luminanceSmoothing={0.2} />
      <Vignette eskil={false} offset={0.25} darkness={0.75} />
      <HueSaturation saturation={0.22} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}

export default function SpaceScene() {
  const [compact] = useState(
    () => typeof window !== 'undefined' && window.innerWidth / window.innerHeight < 0.9,
  )

  return (
    <Canvas
      className="!fixed inset-0 !h-dvh !w-full"
      dpr={compact ? [1, 1.5] : [1, 1.75]}
      camera={{ position: [0, 0.4, 10], fov: BASE_FOV, near: 0.3, far: 6000 }}
      gl={{ antialias: !compact, powerPreference: 'high-performance', stencil: false }}
      aria-hidden="true"
    >
      <color attach="background" args={['#03040a']} />
      <Rig />
      <Sun />
      <Nebula />
      {/* distant background shell (no parallax) + near tube along the flight path */}
      <Starfield mode="shell" count={compact ? 2400 : 6500} />
      <Starfield mode="tube" count={compact ? 3500 : 11000} />
      <Suspense fallback={null}>
        <Galaxy />
      </Suspense>
      <Worlds />
      {!compact && (
        <PostFx />
      )}
      <AdaptiveDpr pixelated={false} />
    </Canvas>
  )
}
