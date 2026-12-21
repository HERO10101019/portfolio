import { AboutFocus, AboutIntro } from '@/components/journey/about-section'
import { ContactSection } from '@/components/journey/contact-section'
import { CosmicCursor } from '@/components/journey/cosmic-cursor'
import { IntroSection } from '@/components/journey/intro-section'
import { JourneyNav } from '@/components/journey/journey-nav'
import { LaunchLoader } from '@/components/journey/launch-loader'
import { ProjectsSection } from '@/components/journey/projects-section'
import { ScrollDirector } from '@/components/journey/scroll-director'
import { SkillsSection } from '@/components/journey/skills-section'
import { StoryCaptions } from '@/components/journey/story-captions'
import { SpaceStage } from '@/components/space/space-stage'
import { TOTAL, UNIT_VH } from '@/lib/journey'

export default function Page() {
  return (
    <>
      <SpaceStage />
      <ScrollDirector />
      <JourneyNav />
      {/* The only thing that scrolls: it gives the journey its length. */}
      <div aria-hidden="true" style={{ height: `${(TOTAL * UNIT_VH + 1) * 100}dvh` }} />
      {/* Everything the visitor reads is pinned and driven by the journey clock. */}
      <main className="pointer-events-none fixed inset-0 z-10">
        <IntroSection />
        <StoryCaptions />
        <AboutIntro />
        <AboutFocus />
        <SkillsSection />
        <ProjectsSection />
        <ContactSection />
      </main>
      <LaunchLoader />
      <CosmicCursor />
    </>
  )
}
