import { Footer } from './components/Footer'
import { CaseStudy } from './sections/CaseStudy/CaseStudy'
import { Hero } from './sections/Hero/Hero'
import { StyleOne } from './sections/StyleOne/StyleOne'
import { StyleThree } from './sections/StyleThree/StyleThree'
import { StyleTwo } from './sections/StyleTwo/StyleTwo'

export default function App() {
  return (
    <>
      <Hero />
      <main>
        <StyleOne />
        <StyleTwo />
        <StyleThree />
        <CaseStudy />
      </main>
      <Footer />
    </>
  )
}
