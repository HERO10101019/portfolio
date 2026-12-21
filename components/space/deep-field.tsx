'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { journey, sampleTrack, type Keyframe, starVisibility } from '@/lib/journey'
import { nebulaFragment, nebulaVertex, starFragment, starVertex } from './shaders'

const STAR_TINTS = ['#ffffff', '#cfdcff', '#a9c8ff', '#ffe9cf', '#e3d9ff']

export function Starfield({ count, mode }: { count: number; mode: 'shell' | 'tube' }) {
  const ref = useRef<THREE.Points>(null)
  const pixelRatio = useThree((s) => s.viewport.dpr)

  const { geometry, material } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const rand = new Float32Array(count)
    const c = new THREE.Color()
    for (let i = 0; i < count; i++) {
      if (mode === 'shell') {
        // Far background — follows the camera, so it never parallaxes.
        const r = 2200 + Math.random() * 600
        const u = Math.random() * 2 - 1
        const th = Math.random() * Math.PI * 2
        const s = Math.sqrt(1 - u * u)
        pos[i * 3] = r * s * Math.cos(th)
        pos[i * 3 + 1] = r * u
        pos[i * 3 + 2] = r * s * Math.sin(th)
      } else {
        // Near field strewn along the whole flight path (z: +40 … −2900).
        pos[i * 3] = (Math.random() - 0.5) * 900
        pos[i * 3 + 1] = (Math.random() - 0.5) * 700
        pos[i * 3 + 2] = 40 - Math.random() * 2940
      }
      c.set(STAR_TINTS[Math.floor(Math.random() * STAR_TINTS.length)])
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
      rand[i] = Math.random()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1))
    const mat = new THREE.ShaderMaterial({
      vertexShader: starVertex,
      fragmentShader: starFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: mode === 'shell' ? 1 : 26 },
        uMinSize: { value: 0.9 },
        uPixelRatio: { value: 1 },
        uTwinkle: { value: 0.7 },
        uOpacity: { value: mode === 'shell' ? 0.8 : 0.9 },
      },
    })
    return { geometry: geo, material: mat }
  }, [count, mode])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
    material.uniforms.uPixelRatio.value = pixelRatio
    const vis = starVisibility(journey.t)
    material.uniforms.uOpacity.value = (mode === 'shell' ? 0.8 : 0.9) * vis
    if (ref.current) ref.current.visible = vis > 0.005
    if (mode === 'shell' && ref.current) ref.current.position.copy(state.camera.position)
  })

  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />
}

// [t, rA, gA, bA, rB, gB, bB, intensity]
const NEBULA: Keyframe[] = [
  [0, 0.08, 0.1, 0.32, 0.3, 0.2, 0.55, 0.38], // galaxy: deep blue / violet
  [1.5, 0.14, 0.16, 0.42, 0.34, 0.24, 0.6, 0.46], // inside the core: brighter
  [3.3, 0.04, 0.12, 0.3, 0.1, 0.24, 0.46, 0.3], // Earth: cold blue
  [5.5, 0.06, 0.1, 0.3, 0.2, 0.14, 0.42, 0.28],
  [7.8, 0.3, 0.12, 0.07, 0.22, 0.1, 0.3, 0.3], // Mars: rust dust
  [10.5, 0.24, 0.1, 0.08, 0.2, 0.1, 0.32, 0.26],
  [12.6, 0.3, 0.16, 0.06, 0.28, 0.12, 0.42, 0.34], // black hole: ember + violet
  [16.5, 0.1, 0.08, 0.28, 0.26, 0.16, 0.5, 0.3], // beyond: deep violet
]

export function Nebula() {
  const sample = useRef<number[]>([])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: nebulaVertex,
        fragmentShader: nebulaFragment,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTintA: { value: new THREE.Color() },
          uTintB: { value: new THREE.Color() },
          uIntensity: { value: 0.5 },
          uTime: { value: 0 },
        },
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])

  const mesh = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    mesh.current?.position.copy(state.camera.position)
    const s = sampleTrack(NEBULA, journey.t, sample.current)
    material.uniforms.uTintA.value.setRGB(s[0], s[1], s[2])
    material.uniforms.uTintB.value.setRGB(s[3], s[4], s[5])
    const vis = starVisibility(journey.t)
    material.uniforms.uIntensity.value = s[6] * vis
    if (mesh.current) mesh.current.visible = vis > 0.005
    material.uniforms.uTime.value = journey.reducedMotion ? 0 : state.clock.elapsedTime
  })

  return (
    <mesh ref={mesh} material={material} rotation={[0.3, 0, 0.2]} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[400, 48, 32]} />
    </mesh>
  )
}
