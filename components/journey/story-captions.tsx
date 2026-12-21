'use client'

import { BEATS } from '@/lib/journey'
import { Caption } from './beats'

/** The short "transmissions" shown while flying between worlds. */
export function StoryCaptions() {
  return (
    <>
      <Caption range={BEATS.diveA} kicker="Entering the Milky Way" line="Somewhere in here, a small blue world." label="Transit" />
      <Caption range={BEATS.diveB} kicker="Signal acquired" line="Approaching Earth." label="Transit" />
      <Caption range={BEATS.leaveEarth} kicker="Leaving Earth orbit" line="Next stop: the red planet." label="Transit" />
      <Caption range={BEATS.leaveMars} kicker="Gravitational anomaly detected" line="Something out here bends the light." label="Transit" />
    </>
  )
}
