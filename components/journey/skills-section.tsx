'use client'

import { type SkillGroup, skillGroups } from '@/lib/content'
import { BEATS } from '@/lib/journey'
import { Beat, Kicker, Words } from './beats'

function Group({ group }: { group: SkillGroup }) {
  return (
    <div data-r className="flex flex-col gap-3 border-t border-border pt-3">
      <h3 className="flex items-baseline gap-2 text-[11px] tracking-[0.28em] uppercase">
        <span className="text-primary">{group.code}</span>
        <span className="text-foreground/70">{group.name}</span>
      </h3>
      <ul className="flex flex-col gap-1.5">
        {group.items.map((item, i) => (
          <li
            key={item}
            className="group pointer-events-auto flex items-baseline gap-3 text-[0.86rem] text-foreground/90 text-glow transition-colors md:text-[0.95rem] duration-300 hover:text-primary"
          >
            <span className="w-5 text-[10px] tabular-nums text-muted-foreground/70 transition-colors group-hover:text-primary">
              {String(i + 1).padStart(2, '0')}
            </span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

function SkillsBeat({
  range,
  groups,
  title,
  topic,
  note,
}: {
  range: readonly [number, number]
  groups: SkillGroup[]
  title: string
  topic: string
  note?: string
}) {
  return (
    <Beat range={range} label={`Skills — ${topic}`}>
      <div className="absolute inset-0 flex items-start px-6 pt-24 md:items-center md:px-14 md:pt-0 lg:pl-[8vw]">
        <div className="flex w-full flex-col gap-8 md:w-[58%] lg:w-[52%]">
          <div className="flex flex-col gap-5">
            <Kicker num="02" place="Mars" topic={topic} />
            <h2 className="font-serif text-[clamp(1.6rem,3.1vw,3rem)] leading-[1.1] text-balance text-glow">
              <Words text={title} />
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-7 md:grid-cols-3">
            {groups.map((g) => (
              <Group key={g.name} group={g} />
            ))}
          </div>
          {note && (
            <p data-r className="max-w-md text-[11px] leading-relaxed tracking-[0.18em] text-muted-foreground uppercase">
              {note}
            </p>
          )}
        </div>
      </div>
    </Beat>
  )
}

export function SkillsSection() {
  return (
    <>
      <SkillsBeat range={BEATS.mars1} groups={skillGroups.slice(0, 3)} title="Toolkit for a *new frontier.*" topic="Build" />
      <SkillsBeat
        range={BEATS.mars2}
        groups={skillGroups.slice(3)}
        title="Foundations *beneath* the surface."
        topic="Foundations"
        note="Topics I work with and keep learning — not proficiency ratings."
      />
    </>
  )
}
