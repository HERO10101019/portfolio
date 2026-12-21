'use client'

import { projects } from '@/lib/content'
import { BEATS } from '@/lib/journey'
import { Beat, Kicker, Words } from './beats'

/** One beat per focus area: the black hole drifts while each entry takes its turn. */
export function ProjectsSection() {
  const ranges = [BEATS.proj1, BEATS.proj2, BEATS.proj3]
  return (
    <>
      {projects.map((project, i) => (
        <Beat key={project.name} range={ranges[i] ?? BEATS.proj3} fadeIn={0.5} fadeOut={0.4} label={`Focus ${i + 1}`}>
          <div className="absolute inset-0 flex items-start px-6 pt-24 md:items-center md:px-14 md:pt-0 lg:pl-[8vw]">
            <div className="flex w-full flex-col gap-4 md:w-[50%] md:gap-5 lg:w-[40%]">
              <Kicker num="03" place="Black Hole" topic="Focus" />
              <div className="flex items-end gap-5">
                <span data-r className="font-serif font-extralight text-[clamp(2.4rem,4.4vw,4rem)] leading-[0.9] text-primary">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span data-r className="kicker !gap-0 pb-1">/ {String(projects.length).padStart(2, '0')}</span>
              </div>
              <h2 className="font-serif text-[clamp(1.5rem,2.9vw,2.8rem)] leading-[1.1] text-balance text-glow">
                <Words text={project.name} />
              </h2>
              <p data-r className="max-w-md text-[0.95rem] leading-[1.8] font-light text-pretty text-foreground/85 text-glow md:text-[1.04rem]">
                {project.description}
              </p>
              <p data-r className="kicker !gap-0 !text-foreground/60">{project.tags.join(' · ')}</p>
            </div>
          </div>
        </Beat>
      ))}
    </>
  )
}
