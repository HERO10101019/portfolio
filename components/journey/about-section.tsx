'use client'

import { profile } from '@/lib/content'
import { BEATS } from '@/lib/journey'
import { Beat, Kicker, Words } from './beats'
import { ScrambleText } from './scramble-text'

/** Earth, phase 1 — the planet is huge and framed; the introduction sits on the right. */
export function AboutIntro() {
  return (
    <Beat range={BEATS.earth1} label="About">
      <div className="absolute inset-0 flex items-start px-6 pt-24 md:items-center md:justify-end md:px-14 md:pt-0 lg:pr-[8vw]">
        <div className="flex w-full flex-col gap-6 md:w-[46%] lg:w-[36%]">
          <Kicker num="01" place="Earth" topic="About" />
          <h2 className="font-serif text-[clamp(1.6rem,3.2vw,3.1rem)] leading-[1.1] text-glow">
            <Words text="Hello from *planet Earth.*" />
          </h2>
          <div data-r className="flex flex-col gap-2">
            <p className="text-[1.05rem] font-medium tracking-tight text-foreground">{profile.name}</p>
            <p className="kicker !text-primary">{profile.title}</p>
          </div>
          <p data-r className="text-[0.95rem] leading-[1.8] font-light text-pretty text-foreground/85 text-glow md:text-[1.04rem]">
            {profile.bio}
          </p>
          <div data-r className="flex items-baseline justify-between gap-4 border-t border-border pt-4">
            <p className="font-sans text-[0.95rem] leading-tight font-medium md:text-base">{profile.degree.name}</p>
            <p className="font-serif text-lg text-primary tabular-nums">{profile.degree.year}</p>
          </div>
        </div>
      </div>
    </Beat>
  )
}

/** Earth, phase 2 — the planet has sunk to a horizon; the focus areas float above it. */
export function AboutFocus() {
  return (
    <Beat range={BEATS.earth2} label="Focus and mission">
      <div className="absolute inset-0 flex flex-col justify-start gap-6 px-6 pt-24 md:w-[52%] md:px-14 md:pt-[14vh] lg:pl-[8vw]">
        <Kicker num="01" place="Earth" topic="Focus" />
        <h2 className="max-w-3xl font-serif text-[clamp(1.5rem,2.9vw,2.8rem)] leading-[1.1] text-balance text-glow">
          <Words text="Built on *curiosity,* shaped by *code.*" />
        </h2>
        <ul className="grid max-w-xl grid-cols-2 gap-x-8 gap-y-4">
          {profile.focus.map((f, i) => (
            <li key={f} data-r className="flex flex-col gap-2 border-t border-border pt-3">
              <span className="kicker !gap-0 !text-primary">{String(i + 1).padStart(2, '0')}</span>
              <span className="text-[0.95rem] leading-snug text-foreground/90 text-glow">{f}</span>
            </li>
          ))}
        </ul>
        <dl data-r className="hidden max-w-xl grid-cols-1 gap-3 text-[11px] tracking-[0.24em] uppercase md:grid">
          {profile.telemetry.map((row) => (
            <div key={row.key} className="flex flex-col gap-1.5">
              <dt className="text-muted-foreground">{row.key}</dt>
              <dd className="text-foreground">
                <ScrambleText text={row.value} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Beat>
  )
}
