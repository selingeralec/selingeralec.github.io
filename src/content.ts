// All site copy lives here so content can be edited without touching layout.

export const profile = {
  name: 'Alec Selinger',
  role: 'Frontend Developer',
  location: 'Madrid, Spain',
  // Working headline: still being workshopped.
  headline: 'Complex systems, simple interfaces.',
  intro:
    'I take difficult problems, dig in until I understand them, and turn them into interfaces people find easy to use. Nine years building React and TypeScript products, seven of them as the sole frontend developer on an integration platform.',
  languages: ['English', 'Spanish', 'German'],
}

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
