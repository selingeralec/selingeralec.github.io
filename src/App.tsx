import { Footer } from './components/Footer'
import { Nav } from './layout/Nav'
import { About } from './sections/About/About'
import { CaseStudy } from './sections/CaseStudy/CaseStudy'
import { Experience } from './sections/Experience/Experience'
import { Hero } from './sections/Hero/Hero'
import { SkillsMarquee } from './sections/SkillsMarquee/SkillsMarquee'

/** The whole site: one page, with the nav jumping between its sections. */
export function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <SkillsMarquee />
        <Experience />
        <CaseStudy />
        <About />
      </main>
      <Footer />
    </>
  )
}
