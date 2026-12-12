// All site copy lives here so content can be edited without touching layout.
import {
  siCypress,
  siDocker,
  siFigma,
  siJavascript,
  siJest,
  siMongodb,
  siPostman,
  siReact,
  siRedux,
  siReduxsaga,
  siTestinglibrary,
  siTypescript,
  siVite,
} from 'simple-icons'
import type { FlagCode } from './components/Flag'

/** A brand logo from simple-icons, or a letter badge where no official icon is available. */
export type TechLogo = { path: string; hex: string } | { monogram: string; hex: string }

export type Tech = { name: string; logo: TechLogo }

const icon = ({ path, hex }: { path: string; hex: string }): TechLogo => ({ path, hex })

/** Top row of the home page carousel: the tools I use. */
export const tools: Tech[] = [
  { name: 'TypeScript', logo: icon(siTypescript) },
  { name: 'JavaScript', logo: icon(siJavascript) },
  { name: 'React', logo: icon(siReact) },
  { name: 'Redux', logo: icon(siRedux) },
  { name: 'Redux-Saga', logo: icon(siReduxsaga) },
  { name: 'Jest', logo: icon(siJest) },
  { name: 'React Testing Library', logo: icon(siTestinglibrary) },
  { name: 'Cypress', logo: icon(siCypress) },
  { name: 'Playwright', logo: { monogram: 'Pw', hex: '2EAD33' } },
  { name: 'Vite', logo: icon(siVite) },
  { name: 'Docker', logo: icon(siDocker) },
  { name: 'MongoDB', logo: icon(siMongodb) },
  { name: 'Postman', logo: icon(siPostman) },
  { name: 'Figma', logo: icon(siFigma) },
  { name: 'Photoshop', logo: { monogram: 'Ps', hex: '31A8FF' } },
]

/**
 * Bottom row of the carousel: skills phrased the way product manager and
 * frontend developer job ads phrase them, so search engines pick them up.
 */
export const skills: string[] = [
  'Digital architecture',
  'UI/UX design',
  'Product design',
  'Design systems',
  'Frontend architecture',
  'Product management',
  'Product strategy',
  'Roadmapping',
  'User research',
  'Prototyping',
  'Information architecture',
  'Accessibility (WCAG)',
  'Responsive design',
  'Agile & Scrum',
  'Stakeholder management',
  'Requirements gathering',
  'Data visualisation',
  'API integration',
  'Performance optimisation',
  'Technical documentation',
]

export const hero = {
  // TODO: title still undecided.
  // Words in *asterisks* render as gradient italic serif (see components/Emphasis).
  title: 'Software *developer*.',
  subtitle: 'I like taking complex problems and transforming them into clean, scalable interfaces.',
}

export const profile = {
  name: 'Alec Selinger',
  role: 'Frontend Developer',
  location: 'Madrid, Spain',
  intro:
    'I take difficult problems, dig in until I understand them, and turn them into interfaces people find easy to use. Nine years building React and TypeScript products, seven of them as the sole frontend developer on an integration platform.',
  /** Flags are ISO country codes drawn by components/Flag.tsx: gb, us, es, de. */
  languages: [
    { name: 'English', flag: 'gb' },
    { name: 'Spanish', flag: 'es' },
    { name: 'German', flag: 'de' },
  ] satisfies { name: string; flag: FlagCode }[],
}

/** The astrophotography timelapse in About, scrubbed by scrolling. */
export const timelapse = {
  alt: 'Timelapse of star trails wheeling over a granite rock spire at night.',
  credit: `© 2026 ${profile.name}`,
}

/** One stop on the CV timeline. Dates are "YYYY-MM" or "YYYY"; no end means ongoing. */
export type Role = {
  start: string
  end?: string
  title: string
  org: string
  place?: string
  /** Two or three short lines: only what matters. */
  highlights: string[]
  stack?: string[]
  kind?: 'work' | 'education'
}

/** Newest first. Mirrors the downloadable CV, trimmed to the essentials. */
export const experience: Role[] = [
  {
    start: '2019-11',
    title: 'Frontend Developer',
    org: 'Faciligate',
    place: 'Madrid',
    highlights: [
      'Sole frontend owner of 1Gateway, an integration platform',
      'Replaced a static dashboard with a visual workflow builder',
      'Built its design system, component library and CI/CD',
    ],
    stack: ['React', 'TypeScript', 'Redux', 'MUI'],
  },
  {
    start: '2017-02',
    end: '2019-02',
    title: 'Freelance Frontend Developer',
    org: 'Self-employed',
    place: 'Spain',
    highlights: [
      'Ran client projects end to end, from scoping to launch',
      'Shipped React apps from wireframe to production',
      'Led responsive UI/UX redesigns',
    ],
    stack: ['React', 'JavaScript', 'HTML/CSS'],
  },
  {
    start: '2011',
    end: '2015',
    title: 'B.Sc. Computer Science',
    org: 'Northeastern University',
    highlights: [],
    kind: 'education',
  },
]

export const links = {
  email: 'selingeralec@gmail.com',
  github: 'https://github.com/selingeralec',
  linkedin: 'https://www.linkedin.com/in/USERNAME', // TODO: LinkedIn URL
  cv: `${import.meta.env.BASE_URL}alec-selinger-cv.pdf`,
}

export type Feature = {
  title: string
  description: string
  tags: string[]
  /** Path under /public, e.g. "screenshots/diagram.png" */
  image?: string
}

export const caseStudy = {
  company: 'Faciligate',
  product: '1Gateway',
  period: '2019 – present',
  role: 'Sole frontend developer',
  title: 'Turning a static dashboard into a visual integration workspace',
  stack: ['React', 'TypeScript', 'MUI', 'Redux'],
  summary:
    '1Gateway is an integration platform: users configure plugins that connect to external systems, transform data and send it elsewhere. Its main uses are synchronising service desk products and CMDB federation.',
  problem:
    'The main screen was a static list of installed components. Users had no picture of how data moved through their integrations, and every process shared one cluttered screen.',
  highlight: {
    title: 'Session recovery',
    problem:
      'After 30 minutes of inactivity the backend timed out and the frontend failed silently. Anyone mid-way through configuring a plugin lost their work.',
    solution:
      'I added a warning before the session expired and persisted staged form data, so users could recover exactly where they left off after logging back in.',
    tags: ['State persistence', 'Auth', 'UX'],
  },
  features: [
    {
      title: 'Node-based flow diagram',
      description:
        'Replaced the static dashboard with a configurable diagram that shows how data flows from one system to another.',
      tags: ['Data visualisation', 'Interaction design'],
    },
    {
      title: 'Product workspaces',
      description:
        'Tabs per integrated product (Freshdesk, ServiceNow, System) so users work on one integration at a time.',
      tags: ['Information architecture'],
    },
    {
      title: 'New visual identity and dark theme',
      description:
        'Moved from the default MUI v4 theme to a custom design system, with a full dark theme.',
      tags: ['Design systems', 'Theming', 'MUI'],
    },
    {
      title: 'Diagram drawer',
      description:
        'Click any node for a configuration overview, related plugins, product info and plugin controls, without leaving the diagram.',
      tags: ['Component design'],
    },
    {
      title: 'Global search',
      description: 'Jump straight to any plugin by plugin or product name.',
      tags: ['Navigation'],
    },
    {
      title: 'Health overview',
      description: 'The state of every installed plugin at a glance.',
      tags: ['Monitoring', 'Dashboards'],
    },
    {
      title: 'Global refresh',
      description: 'Refresh data immediately, or set an interval to refresh automatically.',
      tags: ['Data fetching'],
    },
  ] satisfies Feature[],
}
