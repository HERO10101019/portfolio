'use client'

import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { journey, markReady, sampleTrack, type Keyframe, starVisibility } from '@/lib/journey'
import { measureLocal } from './bounds'
import { starFragment, starVertex } from './shaders'

const URL = '/models/galaxy.glb'

// [t, opacity] — the galaxy is left behind once the camera has dived through it.
// [t, opacity] — the distant sky galaxy.
const SKY: Keyframe[] = [
  [0, 0],
  [1.3, 0],
  [2.4, 1],
]
const SKY_OFFSET = new THREE.Vector3(-1500, 700, -1700)
const SKY_RADIUS = 2700

const FADE: Keyframe[] = [
  [0, 1],
  [1.45, 1],
  [1.9, 0],
]

export function Galaxy() {
  const { scene } = useGLTF(URL)
  const outer = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const pixelRatio = useThree((s) => s.viewport.dpr)
  const sample = useRef<number[]>([])
  const skySample = useRef<number[]>([])
  const back = useRef<THREE.Group>(null)
  const backSpin = useRef<THREE.Group>(null)

  const { material, offset, scale, backScene, backMaterial } = useMemo(() => {
    let points: THREE.Points | null = null
    scene.traverse((o) => {
      if (!points && (o as THREE.Points).isPoints) points = o as THREE.Points
    })
    const found = points as THREE.Points | null
    const mat = new THREE.ShaderMaterial({
      vertexShader: starVertex,
      fragmentShader: starFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 2.4 },
        uMinSize: { value: 0.9 },
        uPixelRatio: { value: 1 },
        uTwinkle: { value: 0.55 },
        uOpacity: { value: 1 },
      },
    })
    const bmat = mat.clone()
    bmat.uniforms = THREE.UniformsUtils.clone(mat.uniforms)
    bmat.uniforms.uSize.value = 5
    bmat.uniforms.uMinSize.value = 1.7
    if (!found) return { material: mat, offset: new THREE.Vector3(), scale: 1, backScene: scene, backMaterial: bmat }

    const geo = found.geometry
    const count = geo.attributes.position.count
    const src = geo.attributes.color as THREE.BufferAttribute | undefined
    const colors = new Float32Array(count * 3)
    const rand = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      if (src) {
        colors[i * 3] = src.getX(i)
        colors[i * 3 + 1] = src.getY(i)
        colors[i * 3 + 2] = src.getZ(i)
      } else {
        colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = 1
      }
      rand[i] = Math.random()
    }
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1))
    found.material = mat
    found.frustumCulled = false

    const { center, size } = measureLocal(scene, found)
    const radius = Math.max(size.x, size.z) / 2
    // The same stars again, enormous and following the camera: the sky every planet sits inside.
    const bs = scene.clone(true)
    bs.traverse((o) => {
      if ((o as THREE.Points).isPoints) {
        ;(o as THREE.Points).material = bmat
        o.frustumCulled = false
      }
    })
    return { material: mat, offset: center.negate(), scale: 1 / radius, backScene: bs, backMaterial: bmat }
  }, [scene])

  useEffect(() => {
    markReady()
    return () => {
      material.dispose()
      backMaterial.dispose()
    }
  }, [material, backMaterial])

  useFrame((state, delta) => {
    const { t, compact, reducedMotion, drag, zoom } = journey
    material.uniforms.uTime.value = state.clock.elapsedTime
    material.uniforms.uPixelRatio.value = pixelRatio
    const s = sampleTrack(FADE, t, sample.current)
    material.uniforms.uOpacity.value = s[0]
    material.uniforms.uSize.value = 3.4

    // Sky: fades in as the near galaxy is left behind, then stays for the whole journey.
    const sky = sampleTrack(SKY, t, skySample.current)[0] * starVisibility(t)
    backMaterial.uniforms.uTime.value = state.clock.elapsedTime
    backMaterial.uniforms.uPixelRatio.value = pixelRatio
    backMaterial.uniforms.uOpacity.value = sky
    if (back.current && backSpin.current) {
      back.current.visible = sky > 0.01
      back.current.position.copy(state.camera.position).add(SKY_OFFSET)
      if (!reducedMotion) backSpin.current.rotation.y += delta * 0.004
    }

    if (!outer.current || !spin.current) return
    outer.current.visible = s[0] > 0.01
    if (!outer.current.visible) return

    // Interactive view (drag / zoom) only applies while we're still at the origin.
    const hero = 1 - Math.min(1, t * 2.5)
    const z = (1 - zoom) * -6 * hero
    if (compact) outer.current.position.set(0, 0.4, -2 + z)
    else outer.current.position.set(2.3, 0.1, z)
    outer.current.scale.setScalar(compact ? 11 : 17)

    const auto = reducedMotion ? 0 : delta * 0.035
    spin.current.rotation.y += auto
    const targetYaw = drag.yaw * hero
    const targetPitch = 0.95 + drag.pitch * hero - Math.min(t, 1) * 0.35
    outer.current.rotation.y = THREE.MathUtils.damp(outer.current.rotation.y, targetYaw, 3, delta)
    outer.current.rotation.x = THREE.MathUtils.damp(outer.current.rotation.x, targetPitch, 3, delta)
  })

  return (
    <>
    <group ref={back} rotation={[0.95, 0, -0.18]} scale={SKY_RADIUS} visible={false}>
      <group ref={backSpin}>
        <group scale={scale}>
          <primitive object={backScene} position={offset} />
        </group>
      </group>
    </group>
    <group ref={outer} rotation={[0.95, 0, -0.18]}>
      <group ref={spin}>
        <group scale={scale}>
          <primitive object={scene} position={offset} />
        </group>
      </group>
    </group>
    </>
  )
}

useGLTF.preload(URL)
