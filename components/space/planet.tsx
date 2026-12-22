'use client'

import { useAnimations, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { journey } from '@/lib/journey'
import { measureLocal } from './bounds'
import { sunDir } from './sun'
import { moonOffset } from './world'

type PlanetProps = {
  url: string
  /** Material name of the main sphere, used to normalise radius to 1. */
  surfaceMaterial: string
  /** Node name fragments to hide (e.g. moons that would orbit into the camera). */
  hide?: string[]
  /** Material names whose meshes are hidden (atmosphere shells). */
  hideMaterials?: string[]
  /** Called once the model has loaded (used to stage the next download). */
  onReady?: () => void
  /** Fixed place in the shared world: centre + radius. */
  world: { pos: THREE.Vector3; R: number }
  /** The planet grows out of the dark once the camera is this close (world units). */
  reveal: number
  /** Radians per second around the planet's own axis. */
  spin: number
  /** Axial tilt in radians. */
  tilt: number
  /** Extra tilt toward/away from the viewer (radians). */
  tiltX?: number
  atmosphere?: { material: string; color: string; opacity: number }
  /** Sun-side Fresnel glow around the limb. */
  rim?: { color: string; power: number; intensity: number }
  /** Detach the moon from the model and float it where it reads well (journey times: in0, in1, out0, out1). */
  moon?: { name: string; radius: number; show: [number, number, number, number] }
}

const rimVertex = /* glsl */ `
  varying vec3 vN;
  varying vec3 vW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const rimFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uSun;
  uniform vec3 uCenter;
  uniform float uPower;
  uniform float uIntensity;
  varying vec3 vN;
  varying vec3 vW;
  void main() {
    vec3 v = normalize(cameraPosition - vW);
    float fres = pow(1.0 - max(dot(normalize(vN), v), 0.0), uPower);
    float lit = smoothstep(-0.25, 0.55, dot(normalize(vN), uSun));
    gl_FragColor = vec4(uColor * fres * lit * uIntensity, 1.0);
  }
`

const moonCache = new WeakMap<THREE.Object3D, THREE.Group | null>()

export function Planet({
  url,
  surfaceMaterial,
  hide = [],
  hideMaterials = [],
  onReady,
  world,
  reveal,
  spin,
  tilt,
  tiltX = 0,
  atmosphere,
  rim,
  moon,
}: PlanetProps) {
  const { scene, animations } = useGLTF(url)
  const root = useRef<THREE.Group>(null)
  const axis = useRef<THREE.Group>(null)
  const moonRef = useRef<THREE.Group>(null)
  const rimMat = useMemo(
    () =>
      rim
        ? new THREE.ShaderMaterial({
            vertexShader: rimVertex,
            fragmentShader: rimFragment,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.FrontSide,
            uniforms: {
              uColor: { value: new THREE.Color(rim.color) },
              uSun: { value: new THREE.Vector3(1, 0.5, 1) },
              uCenter: { value: new THREE.Vector3() },
              uPower: { value: rim.power },
              uIntensity: { value: rim.intensity },
            },
          })
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const moonNode = useMemo(() => {
    if (!moon) return null
    // The moon is pulled out of the cached model on first use; remember it so a remount still finds it.
    if (moonCache.has(scene)) return moonCache.get(scene) ?? null
    let node: THREE.Object3D | null = null
    scene.traverse((o) => {
      if (!node && o.name.toLowerCase().includes(moon.name)) node = o
    })
    if (!node) {
      moonCache.set(scene, null)
      return null
    }
    const n = node as THREE.Object3D
    n.removeFromParent()
    n.position.set(0, 0, 0)
    n.rotation.set(0, 0, 0)
    n.scale.set(1, 1, 1)
    n.visible = true
    n.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(n)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    n.position.sub(center)
    const holder = new THREE.Group()
    holder.add(n)
    holder.scale.setScalar((moon.radius * 2) / Math.max(size.x, size.y, size.z))
    moonCache.set(scene, holder)
    return holder
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene])
  const moonPos = useMemo(() => (typeof window === 'undefined' ? new THREE.Vector3() : moonOffset(window.innerWidth / window.innerHeight)), [])
  const moonOK = typeof window !== 'undefined' && window.innerWidth / window.innerHeight >= 1
  const { actions } = useAnimations(animations, scene)

  const { offset, scale } = useMemo(() => {
    scene.traverse((o) => {
      if (hide.some((h) => o.name.toLowerCase().includes(h))) o.visible = false
      if (moon && o.name.toLowerCase().includes(moon.name)) return
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        mesh.frustumCulled = false
        const own = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
        if (own && hideMaterials.includes(own.name)) mesh.visible = false
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial
          if (std.map) std.map.anisotropy = 8
          if (std.name === surfaceMaterial) {
            // Matte it down: the baked specular makes a hard white hot-spot on the oceans.
            std.roughnessMap = null
            std.metalnessMap = null
            std.roughness = 0.88
            std.metalness = 0
            const phys = std as THREE.MeshPhysicalMaterial
            if ('specularIntensity' in phys) phys.specularIntensity = 0.16
            std.needsUpdate = true
          }
          if (atmosphere && std.name === atmosphere.material) {
            // Render the shell as a thin back-face halo instead of an opaque rim.
            std.alphaTest = 0
            std.map = null
            std.color.set(atmosphere.color)
            std.emissive?.set(0x000000)
            std.transparent = true
            std.opacity = atmosphere.opacity
            std.depthWrite = false
            std.side = THREE.BackSide
            std.blending = THREE.AdditiveBlending
            std.needsUpdate = true
          }
        })
      }
    })
    let surface: THREE.Mesh | null = null
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (surface || !mesh.isMesh) return
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
      if (mat?.name === surfaceMaterial) surface = mesh
    })
    const { center, size } = measureLocal(scene, surface ?? scene)
    return { offset: center.negate(), scale: 2 / Math.max(size.x, size.y, size.z) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, surfaceMaterial])

  useEffect(() => {
    Object.values(actions).forEach((a) => a?.play())
  }, [actions])

  useEffect(() => {
    onReady?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useFrame(({ camera }, delta) => {
    if (!root.current || !axis.current) return
    const dist = camera.position.distanceTo(world.pos)
    // Hidden until the camera is close, then it swells out of the distance.
    const grow = THREE.MathUtils.smoothstep(reveal - dist, 0, 140)
    // …and gone once the camera has flown well past it.
    const passed = camera.position.z < world.pos.z - world.R * 3
    root.current.visible = grow > 0.001 && !passed
    if (!root.current.visible) return
    root.current.position.copy(world.pos)
    root.current.scale.setScalar(world.R * (0.55 + 0.45 * grow) * grow ** 0.35)
    if (rimMat) rimMat.uniforms.uSun.value.copy(sunDir)
    if (moon && moonRef.current) {
      const [a, b, c, d] = moon.show
      const t = journey.t
      const k = THREE.MathUtils.smoothstep(t, a, b) * (1 - THREE.MathUtils.smoothstep(t, c, d))
      moonRef.current.visible = moonOK && k > 0.01
      moonRef.current.scale.setScalar(Math.max(k, 0.001))
      moonRef.current.rotation.y += delta * 0.02
    }
    axis.current.rotation.y += delta * spin * (journey.reducedMotion ? 0.25 : 1)
  })

  return (
    <group ref={root} visible={false}>
      {rimMat && (
        <mesh material={rimMat} renderOrder={5} frustumCulled={false}>
          <sphereGeometry args={[1.035, 96, 64]} />
        </mesh>
      )}
      {moonNode && (
        <group ref={moonRef} position={moonPos} visible={false}>
          <primitive object={moonNode} />
        </group>
      )}
      <group rotation={[tiltX, 0, tilt]}>
        <group ref={axis}>
          <group scale={scale}>
            <primitive object={scene} position={offset} />
          </group>
        </group>
      </group>
    </group>
  )
}
