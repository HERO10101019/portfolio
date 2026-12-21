import * as THREE from 'three'
import { makeTrack } from '@/lib/journey'

export const BASE_FOV = 40
const TAN = Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2))

/**
 * Planets are FIXED in one shared world, hundreds of units apart, so the
 * camera really travels between them (they grow out of the distance) and one
 * can never intersect another.
 */
export const WORLD = {
  earth: { pos: new THREE.Vector3(0, 0, -700), R: 60 },
  mars: { pos: new THREE.Vector3(120, 20, -1500), R: 45 },
  // R = outer radius of the accretion disk.
  bh: { pos: new THREE.Vector3(-100, -10, -2500), R: 70 },
} as const

export type PlanetKey = keyof typeof WORLD

type Comp = { nx: number; ny: number; rho: number; px?: { nx: number; ny: number } }
type Pose = {
  u: number
  free?: { pos: [number, number, number]; look: [number, number, number] }
  at?: { planet: PlanetKey } & Comp
  fov?: number
  roll?: number
}

/**
 * Camera poses along the journey.
 *  nx, ny : where the planet CENTRE sits on screen (−1..1, ny<0 = below centre)
 *  rho    : planet radius as a multiple of the half viewport height
 * Two consecutive equal poses = a hold (the planet sits still while text plays).
 */
const E1: Comp = { nx: -0.78, ny: -1.0, rho: 2.1, px: { nx: -0.15, ny: -1.0 } } // phase 1: huge, ~half visible, lower-left
const E2: Comp = { nx: 0.62, ny: -1.7, rho: 2.05, px: { nx: 0, ny: -1.35 } } // phase 2: a big part rises from the lower right
const M1: Comp = { nx: 0.9, ny: -0.4, rho: 2.25, px: { nx: 0.3, ny: -1.15 } } // enters from the right, cropped
const M2: Comp = { nx: 0.62, ny: -1.25, rho: 2.4, px: { nx: 0.15, ny: -1.35 } }
// The black hole is framed with a long lens (BH_FOV): the camera stays outside the disc while the
// lensed ring still fills the frame. nx/ny are scaled by BH_S to account for the narrower field.
const BH_FOV = 14
const BH_S = Math.tan(THREE.MathUtils.degToRad(BH_FOV / 2)) / TAN
const B1: Comp = { nx: 0.22 * BH_S, ny: 0.0, rho: 1.3, px: { nx: 0.05, ny: -0.17 } }
const B2: Comp = { nx: 0.2 * BH_S, ny: 0.0, rho: 1.3, px: { nx: 0.05, ny: -0.17 } }
const B3: Comp = { nx: 0.18 * BH_S, ny: 0.0, rho: 1.3, px: { nx: 0.05, ny: -0.17 } }
const BH_END: Comp = { nx: 0.0, ny: -1.55 * BH_S, rho: 1.3, px: { nx: 0, ny: -0.5 } }

export const POSES: Pose[] = [
  // — hero: the galaxy fills the screen
  { u: 0, free: { pos: [0, 0.4, 10], look: [1.2, 0, 0] } },
  { u: 0.3, free: { pos: [0, 0.4, 10], look: [1.2, 0, 0] } },
  // — dive: straight into the core and out the other side (fov kick = speed)
  { u: 0.95, free: { pos: [1.1, 0.2, 5.2], look: [1.7, 0.1, -3] }, fov: 46, roll: 0.04 },
  { u: 1.4, free: { pos: [1.9, 0.1, -1.5], look: [1.9, 0.1, -40] }, fov: 66, roll: 0.16 },
  { u: 1.95, free: { pos: [1.9, 0.3, -70], look: [1.9, 0.3, -300] }, fov: 48, roll: 0.05 },
  // — Earth appears far away, then rushes toward us
  { u: 2.7, at: { planet: 'earth', nx: -0.18, ny: 0.2, rho: 0.3 }, fov: 40, roll: 0 },
  { u: 3.35, at: { planet: 'earth', ...E1 } },
  { u: 4.35, at: { planet: 'earth', ...E1 } },
  { u: 5.15, at: { planet: 'earth', ...E2 } },
  { u: 6.0, at: { planet: 'earth', ...E2 } },
  // — fly over Earth (camera glides above it; it sinks out of the bottom), Mars appears
  { u: 6.45, free: { pos: [14, 100, -735], look: [38, 88, -840] }, roll: -0.03 },
  { u: 7.0, at: { planet: 'mars', nx: 0.2, ny: 0.2, rho: 0.28 } },
  { u: 7.75, at: { planet: 'mars', ...M1 } },
  { u: 9.1, at: { planet: 'mars', ...M1 } },
  { u: 9.85, at: { planet: 'mars', ...M2 } },
  { u: 10.9, at: { planet: 'mars', ...M2 } },
  // — fly over Mars, the black hole appears
  { u: 11.4, free: { pos: [112, 96, -1530], look: [80, 84, -1700] }, roll: 0.03 },
  { u: 11.8, at: { planet: 'bh', nx: 0.28, ny: 0.2, rho: 0.34 } },
  { u: 12.5, at: { planet: 'bh', ...B1 }, fov: BH_FOV },
  { u: 13.5, at: { planet: 'bh', ...B1 }, fov: BH_FOV },
  { u: 14.2, at: { planet: 'bh', ...B2 }, fov: BH_FOV },
  { u: 14.8, at: { planet: 'bh', ...B2 }, fov: BH_FOV },
  { u: 15.4, at: { planet: 'bh', ...B3 }, fov: BH_FOV },
  { u: 16.0, at: { planet: 'bh', ...B3 }, fov: BH_FOV },
  // — beyond: pass above the event horizon
  { u: 17.0, at: { planet: 'bh', ...BH_END }, fov: BH_FOV },
  { u: 18, at: { planet: 'bh', ...BH_END }, fov: BH_FOV },
]

/**
 * Camera position for a composition. The planet's angular radius is
 * atan(rho·tan(fov/2)); its centre sits in direction (nx·tanW, ny·tanH, −1).
 * Solving with the TRUE distance (not just depth) keeps big, far-off-axis
 * planets exactly as large and as cropped as designed.
 */
export function cameraFor(planet: PlanetKey, c: { nx: number; ny: number; rho: number }, aspect: number) {
  const k = Math.min(1, aspect)
  const { R, pos } = WORLD[planet]
  const alpha = Math.atan(c.rho * TAN * k)
  // The black hole is a flat disk (no limb curvature); planets are spheres.
  const D = planet === 'bh' ? R / Math.tan(alpha) : R / Math.sin(alpha)
  const a = c.nx * TAN * aspect
  const b = c.ny * TAN
  const len = Math.sqrt(a * a + b * b + 1)
  return new THREE.Vector3(pos.x - (D * a) / len, pos.y - (D * b) / len, pos.z + D / len)
}

export type CameraTracks = ReturnType<typeof buildTracks>

/** Resolves the pose list for the current aspect ratio into smooth tracks. */
export function buildTracks(aspect: number) {
  const portrait = aspect < 0.85
  const rows = POSES.map((p) => {
    let pos: [number, number, number]
    let look: [number, number, number]
    if (p.free) {
      pos = p.free.pos
      look = p.free.look
    } else {
      const { planet, rho } = p.at!
      const comp = portrait && p.at!.px ? p.at!.px : p.at!
      const cam = cameraFor(planet, { nx: comp.nx, ny: comp.ny, rho }, aspect)
      pos = [cam.x, cam.y, cam.z]
      look = [pos[0], pos[1], pos[2] - 100]
    }
    return { u: p.u, pos, look, fov: p.fov ?? BASE_FOV, roll: p.roll ?? 0 }
  })
  const ch = (f: (r: (typeof rows)[number]) => number) => makeTrack(rows.map((r) => [r.u, f(r)]))
  return {
    px: ch((r) => r.pos[0]),
    py: ch((r) => r.pos[1]),
    pz: ch((r) => r.pos[2]),
    lx: ch((r) => r.look[0]),
    ly: ch((r) => r.look[1]),
    lz: ch((r) => r.look[2]),
    fov: ch((r) => r.fov),
    roll: ch((r) => r.roll),
  }
}

/**
 * Where the Moon floats, as an offset from Earth's centre in Earth radii: the upper right
 * of the frame while Earth sits low in phase 2 (so it never crosses the text column).
 */
export function moonOffset(aspect: number) {
  const cam = cameraFor('earth', E2, aspect)
  const x = 0.5 * TAN * aspect
  const y = 0.5 * TAN
  const dist = 2.2 * cam.distanceTo(WORLD.earth.pos)
  const p = new THREE.Vector3(cam.x + x * dist, cam.y + y * dist, cam.z - dist)
  return p.sub(WORLD.earth.pos).divideScalar(WORLD.earth.R)
}
