'use client'

import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { contactLinks, profile } from '@/lib/content'
import { BEATS, journey } from '@/lib/journey'
import { Beat, Kicker, Words } from './beats'

export function ContactSection() {
  return (
    <Beat range={BEATS.contact} fadeIn={0.6} label="Contact">
      <div className="absolute inset-0 flex flex-col">
        <div className="flex flex-1 flex-col items-center gap-7 px-6 pt-24 text-center md:justify-start md:pt-[11vh]">
          <Kicker num="04" place="Beyond the Event Horizon" topic="Contact" className="justify-center" />
          <h2 className="max-w-6xl font-serif text-[clamp(1.6rem,4.3vw,4.3rem)] leading-[1.08] text-balance text-glow">
            <Words text="Let's build something *extraordinary.*" />
          </h2>
          <p data-r className="max-w-md font-sans text-[1rem] leading-relaxed font-light text-pretty text-foreground/80 text-glow md:text-[1.15rem]">
            {"Every great journey begins with an idea. Let's turn yours into reality."}
          </p>

          <ul className="mt-2 grid w-full max-w-4xl grid-cols-1 gap-x-10 md:grid-cols-2">
            {contactLinks.map((link) => {
              const row = (
                <>
                  <span className="w-20 shrink-0 text-left text-[10px] tracking-[0.28em] text-muted-foreground uppercase">
                    {link.label}
                  </span>
                  <span className="flex-1 truncate text-left text-[0.95rem]">{link.value}</span>
                  {link.href ? (
                    <ArrowUpRight aria-hidden="true" className="size-4 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  ) : (
                    <span className="text-[9px] tracking-[0.2em] text-muted-foreground/60 uppercase">Placeholder</span>
                  )}
                </>
              )
              return (
                <li key={link.label} data-r className="border-t border-border">
                  {link.href ? (
                    <a
                      href={link.href}
                      target={link.href.startsWith('mailto:') ? undefined : '_blank'}
                      rel="noreferrer"
                      className="group pointer-events-auto flex items-center gap-4 py-3.5 transition-colors hover:text-primary"
                    >
                      {row}
                    </a>
                  ) : (
                    <div className="flex items-center gap-4 py-3.5 text-foreground/70">{row}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>

        <footer
          data-r
          className="pointer-events-auto flex flex-col items-center justify-between gap-3 px-6 py-5 text-[10px] tracking-[0.24em] text-foreground/60 uppercase text-glow md:flex-row md:px-14"
        >
          <p>
            {'\u00A9'} {new Date().getFullYear()} {profile.name}
          </p>
          <p className="hidden md:block">Built with Next.js & Three.js</p>
          <button
            type="button"
            onClick={() => journey.scrollToSection(0)}
            className="flex items-center gap-2 transition-colors hover:text-foreground"
          >
            Return to origin
            <ArrowUp aria-hidden="true" className="size-3.5" />
          </button>
        </footer>
      </div>
    </Beat>
  )
}
