'use client'

import { useAnimations, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { journey } from '@/lib/journey'
import { measureLocal } from './bounds'
import { WORLD } from './world'

const URL = '/models/blackhole.glb'
const HORIZON = 0.115 // black shadow radius relative to the outer disc radius
const GLOW_GAIN = 4 // the viewer blooms the emissive layers hard; we reproduce that here
const GLOW_TINT = new THREE.Color(1, 0.78, 0.5)
const RING_TINT = new THREE.Color(1, 0.7, 0.4) // dark gold, like the reference render // warm, like the reference render
const RING_GAIN = 0.8 // the viewer lights the discs; unlit they need a lift
const TILT = 0 // edge-on: the lensed ring is baked for this view

/**
 * The model relies on KHR_materials_pbrSpecularGlossiness (unsupported in
 * three.js), which turns it into lit grey. Everything in it is self-luminous,
 * so every material is rebuilt as unlit, keeping the file's own textures,
 * emissive strength and alpha exactly as authored.
 */
/** three.js reads alphaMap from the green channel; the file keeps its mask in the base colour's alpha. */
function alphaToGreen(map: THREE.Texture): THREE.Texture | null {
  const img = map.image as CanvasImageSource & { width: number; height: number }
  if (!img || typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < data.data.length; i += 4) {
    const a = data.data[i + 3]
    data.data[i] = data.data[i + 1] = data.data[i + 2] = a
    data.data[i + 3] = 255
  }
  ctx.putImageData(data, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.flipY = false
  tex.wrapS = map.wrapS
  tex.wrapT = map.wrapT
  return tex
}

function toUnlit(source: THREE.MeshStandardMaterial): THREE.Material {
  const glows = !!source.emissiveMap
  const tex = glows ? source.emissiveMap : source.map
  if (tex) {
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 16
  }
  const base = source.color
  const dark = base.r + base.g + base.b < 0.02
  // Glow layers: emissive texture x emissive factor x emissive strength, exactly as authored.
  const color = glows
    ? source.emissive.clone().multiplyScalar((source.emissiveIntensity ?? 1) * GLOW_GAIN).multiply(GLOW_TINT)
    : dark
      ? new THREE.Color(0, 0, 0)
      : base.clone().multiplyScalar(RING_GAIN).multiply(RING_TINT)
  const mat = new THREE.MeshBasicMaterial({
    map: tex ?? null,
    color,
    transparent: source.transparent,
    opacity: source.opacity,
    alphaTest: source.alphaTest,
    // The shells are single-sided and inside-out: only their far inner faces show, which is
    // what draws the lensed arch behind the shadow. Flat discs are visible from both sides.
    side: source.name.startsWith('ring') ? THREE.DoubleSide : THREE.FrontSide,
    depthWrite: !source.transparent,
  })
  // MASK layers: colour from the emissive texture, cut-out from the base colour's alpha.
  if (glows && source.alphaTest > 0 && source.map) mat.alphaMap = alphaToGreen(source.map)
  mat.name = source.name
  mat.userData.unlit = true
  return mat
}

export function BlackHole() {
  const { scene, animations } = useGLTF(URL)
  const root = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const { actions } = useAnimations(animations, scene)

  const { offset, scale } = useMemo(() => {
    // The file carries a stray tiny "planet" far off to the side: drop it.
    const strays: THREE.Object3D[] = []
    scene.traverse((o) => {
      if (o.name.startsWith('Planet_Planet')) strays.push(o)
    })
    strays.forEach((o) => o.parent?.remove(o))
    scene.updateMatrixWorld(true)
    const converted = new Map<string, THREE.Material>()
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.frustumCulled = false
      const source = mesh.material as THREE.MeshStandardMaterial
      // Already converted on a previous mount (useGLTF caches the scene).
      if ((source as THREE.Material).userData.unlit) return
      let next = converted.get(source.name)
      if (!next) {
        next = toUnlit(source)
        converted.set(source.name, next)
      }
      mesh.material = next
    })
    const { center, size } = measureLocal(scene)
    return { offset: center.negate(), scale: 2 / Math.max(size.x, size.z) }
  }, [scene])

  useEffect(() => {
    Object.values(actions).forEach((a) => a?.play())
  }, [actions])

  useFrame(({ camera, clock }) => {
    const { reducedMotion } = journey
    if (!root.current || !spin.current) return
    const w = WORLD.bh
    const dist = camera.position.distanceTo(w.pos)
    // Swells out of the dark like the planets do.
    const grow = THREE.MathUtils.smoothstep(800 - dist, 0, 140)
    root.current.visible = grow > 0.001
    if (!root.current.visible) return
    root.current.position.copy(w.pos)
    root.current.scale.setScalar(w.R * (0.55 + 0.45 * grow) * grow ** 0.35)
    root.current.rotation.x = TILT
    // The lensed arch is baked for one viewing direction, so it must not turn with the clock
    // (a full spin swings the disc through edge-on). A gentle sway keeps it alive.
    spin.current.rotation.y = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.25) * 0.05
  })

  return (
    <group ref={root} visible={false} rotation={[TILT, 0, 0]}>
      <mesh renderOrder={0} frustumCulled={false}>
        <sphereGeometry args={[HORIZON, 64, 48]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <group ref={spin}>
        <group scale={scale}>
          <primitive object={scene} position={offset} />
        </group>
      </group>
    </group>
  )
}
