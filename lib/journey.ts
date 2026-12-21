/**
 * The whole experience runs on ONE continuous clock: the journey position `t`,
 * measured in "units" (1 unit = UNIT_VH of a viewport of scrolling).
 *
 *   0 ........ galaxy (hero)
 *   1 – 2.5 .. dive through the galaxy, Earth appears far away
 *   2.5 – 5.7  EARTH   phase 1 (framed)  →  phase 2 (sinks to the bottom)
 *   5.7 – 7.0  fly over Earth, Mars appears far away
 *   7.0 – 10.6 MARS    phase 1 (framed)  →  phase 2 (sinks to the bottom)
 *   10.6 – 12  fly over Mars, the black hole appears far away
 *   12 – 15.6  BLACK HOLE  (one beat per project)
 *   15.6 – 18  pass the black hole → contact
 *
 * Both the camera (WebGL) and every text beat (DOM) read the same `t`, so
 * they can never drift apart.
 */

export const TOTAL = 18
/** One journey unit equals this fraction of the viewport height of scroll. */
export const UNIT_VH = 1.35

export const SECTIONS = [
  { id: 'galaxy', label: 'Galaxy', short: 'GAL', caption: 'Origin', at: 0 },
  { id: 'earth', label: 'Earth', short: 'EAR', caption: 'About', at: 3.3 },
  { id: 'mars', label: 'Mars', short: 'MAR', caption: 'Skills', at: 7.8 },
  { id: 'black-hole', label: 'Black Hole', short: 'BH', caption: 'Focus', at: 12.6 },
  { id: 'contact', label: 'Contact', short: 'CON', caption: 'Beyond', at: 17.4 },
] as const

export type SectionId = (typeof SECTIONS)[number]['id']

/** Which section "owns" a journey position (used by the nav + header). */
export function sectionIndexAt(t: number) {
  if (t < 2.4) return 0
  if (t < 6.3) return 1
  if (t < 10.9) return 2
  if (t < 16.1) return 3
  return 4
}

/** Beat windows [from, to] — shared by the 3D poses and the DOM text. */
export const BEATS = {
  hero: [-1, 0.95],
  diveA: [0.8, 2.1],
  diveB: [1.95, 3.1],
  earth1: [3.15, 4.5],
  earth2: [4.65, 6.0],
  leaveEarth: [6.0, 7.45],
  mars1: [7.45, 9.1],
  mars2: [9.3, 10.8],
  leaveMars: [10.85, 12.4],
  proj1: [12.45, 13.7],
  proj2: [13.7, 14.9],
  proj3: [14.9, 16.0],
  contact: [16.7, 99],
} as const satisfies Record<string, readonly [number, number]>

/**
 * Mutable, render-free store shared between the DOM scroll director and the
 * WebGL scene. `target` follows the scroll; `t` is the eased value both read.
 */
export const journey = {
  target: 0,
  t: 0,
  pointer: { x: 0, y: 0 },
  drag: { yaw: 0, pitch: 0 },
  zoom: 1,
  reducedMotion: false,
  compact: false,
  ready: false,
  scrollToSection: (_index: number) => {},
}

type Listener = (index: number) => void
const listeners = new Set<Listener>()
let activeIndex = 0

export function setActiveIndex(index: number) {
  if (index === activeIndex) return
  activeIndex = index
  listeners.forEach((l) => l(index))
}

export function subscribeActiveIndex(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getActiveIndex() {
  return activeIndex
}

const readyListeners = new Set<() => void>()
export function markReady() {
  if (journey.ready) return
  journey.ready = true
  document.documentElement.classList.add('is-ready')
  readyListeners.forEach((l) => l())
}
export function subscribeReady(listener: () => void) {
  readyListeners.add(listener)
  return () => {
    readyListeners.delete(listener)
  }
}

/* ---------- keyframe sampling ---------- */

export type Keyframe = [t: number, ...values: number[]]

const smooth = (x: number) => x * x * (3 - 2 * x)

/** Piecewise smoothstep track (eases to rest at every key). Good for colours / light. */
export function sampleTrack(track: Keyframe[], t: number, out: number[]) {
  const n = track[0].length - 1
  if (t <= track[0][0]) {
    for (let i = 0; i < n; i++) out[i] = track[0][i + 1]
    return out
  }
  const last = track[track.length - 1]
  if (t >= last[0]) {
    for (let i = 0; i < n; i++) out[i] = last[i + 1]
    return out
  }
  for (let k = 0; k < track.length - 1; k++) {
    const a = track[k]
    const b = track[k + 1]
    if (t >= a[0] && t <= b[0]) {
      const f = smooth((t - a[0]) / (b[0] - a[0]))
      for (let i = 0; i < n; i++) out[i] = a[i + 1] + (b[i + 1] - a[i + 1]) * f
      return out
    }
  }
  return out
}

/**
 * Monotone cubic (Fritsch–Carlson) spline. Unlike smoothstep it keeps its
 * velocity through intermediate keys — so the camera FLIES through a transit
 * instead of stopping at every keyframe — yet it comes to a perfect rest on a
 * hold (two equal consecutive values), and never overshoots.
 */
export function makeTrack(keys: [number, number][]) {
  const n = keys.length
  const xs = keys.map((k) => k[0])
  const ys = keys.map((k) => k[1])
  const d: number[] = []
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i])
  const m: number[] = new Array(n)
  m[0] = d[0]
  m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
    } else {
      const a = m[i] / d[i]
      const b = m[i + 1] / d[i]
      const s = a * a + b * b
      if (s > 9) {
        const k = 3 / Math.sqrt(s)
        m[i] = k * a * d[i]
        m[i + 1] = k * b * d[i]
      }
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    let lo = 0
    let hi = n - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (xs[mid] <= x) lo = mid
      else hi = mid
    }
    const h = xs[hi] - xs[lo]
    const t = (x - xs[lo]) / h
    const t2 = t * t
    const t3 = t2 * t
    return (
      (2 * t3 - 3 * t2 + 1) * ys[lo] +
      (t3 - 2 * t2 + t) * h * m[lo] +
      (-2 * t3 + 3 * t2) * ys[hi] +
      (t3 - t2) * h * m[hi]
    )
  }
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/**
 * How much of the background starfield / galaxy / nebula is visible [t, 0..1].
 * Parked at a planet the sky is pitch black and only the planet is lit.
 */
export const STAR_VIS: Keyframe[] = [
  [0, 1],
  [2.45, 1],
  [3.2, 0],
  [6.0, 0],
  [6.7, 0.5],
  [7.4, 0],
  [10.9, 0],
  [11.6, 0.5],
  [12.4, 0],
  [18, 0],
]

const visOut: number[] = []
export function starVisibility(t: number) {
  return sampleTrack(STAR_VIS, t, visOut)[0]
}
