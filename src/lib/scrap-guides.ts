import electrical from '@/content/scrap-guides/electrical'
import equipment from '@/content/scrap-guides/equipment'
import karachi from '@/content/scrap-guides/karachi'
import metals from '@/content/scrap-guides/metals'
import pickup from '@/content/scrap-guides/pickup'
import pricing from '@/content/scrap-guides/pricing'
import property from '@/content/scrap-guides/property'
import recyclables from '@/content/scrap-guides/recyclables'
import { siteIndexingEnabled } from './hosting'

export const scrapGuideRoot = '/scrap-guides'
export const scrapGuideTitle = 'The Karachi Scrap Selling Guide'
export const scrapGuideDescription =
  'Practical advice for selling scrap in Karachi: identify what you have, compare offers, and plan a safe handover from a home, shop, godown or factory.'

const topics = [
  [
    'metal',
    'Metals & offcuts',
    'Identify loha, copper, aluminium, brass and steel before comparing a rate for your actual lot.',
    'metals',
    metals,
  ],
  [
    'paper-plastic',
    'Raddi, cartons & plastic',
    'Sort dry paper, packaging and polymers without mixing reusable stock or unknown residues into the lot.',
    'materials',
    recyclables,
  ],
  [
    'battery-electrical',
    'Batteries & electrical scrap',
    'Find out what to document, release or separate before selling batteries, appliances, cable or office IT.',
    'electronics',
    electrical,
  ],
  [
    'plant-machinery',
    'Factory & machinery scrap',
    'Prepare an inventory for retired plant, machine tools and industrial stock, with responsibility for moving them clearly agreed.',
    'industrial-scrap',
    equipment,
  ],
  [
    'business-clearance',
    'Office & commercial clearances',
    'Separate saleable items from leased assets, fixed fittings and sensitive records during a property or business clearance.',
    'commercial-scrap',
    property,
  ],
  [
    'collection',
    'Pickup & handover',
    'Describe the load, agree a safe vehicle approach, and decide how the lot will be checked, weighed and handed over.',
    'scrap-collection',
    pickup,
  ],
  [
    'quote-pricing',
    'Rates & quotation checks',
    'Ask for a quote by grade and compare the actual proceeds after weighing, loading and any agreed deductions.',
    'scrap-rates',
    pricing,
  ],
  [
    'karachi',
    'Karachi area guides',
    'Plan the details specific to your locality and property: the right block, access point, loading window and person at the gate.',
    'locations',
    karachi,
  ],
] as const

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const seen = new Set<string>()

export const scrapGuideTopics = topics.map(([id, title, description, service, source]) => {
  const url = `${scrapGuideRoot}/${id}`
  const articles = source
    .trim()
    .split('\n')
    .map((line) => {
      const [slug, title, description, checklist, question, answer, service, extra] =
        line.split('|')
      if (
        !slugPattern.test(slug) ||
        !title ||
        !description ||
        !checklist ||
        !question ||
        !answer ||
        !service ||
        extra !== undefined
      ) {
        throw new Error(`Incomplete scrap guide: ${id}/${slug}`)
      }
      const articleURL = `${url}/${slug}`
      const steps = checklist.split('~')
      if (seen.has(articleURL) || steps.length !== 3 || steps.some((step) => !step.trim())) {
        throw new Error(`Duplicate URL or invalid checklist: ${articleURL}`)
      }
      seen.add(articleURL)
      return {
        slug,
        title,
        description,
        url: articleURL,
        steps,
        question,
        answer,
        service: `/${service}`,
      }
    })
  return { id, title, description, url, service: `/${service}`, articles }
})

export function isScrapGuideIndexable() {
  return siteIndexingEnabled()
}

export function scrapGuideRegistry() {
  const entry = ({ url, title }: { url: string; title: string }) => ({
    id: `editorial:${url}`,
    title,
    url,
    category: 'guide' as const,
    indexable: isScrapGuideIndexable(),
    indexEligible: true,
    sitemapImage: null,
    lastmod: '',
  })
  return [
    { ...entry({ url: scrapGuideRoot, title: scrapGuideTitle }), parent: 'guides' },
    ...scrapGuideTopics.flatMap((topic) => [
      { ...entry(topic), parent: scrapGuideRoot.slice(1) },
      ...topic.articles.map((article) => ({ ...entry(article), parent: topic.url.slice(1) })),
    ]),
  ]
}

export function scrapGuidesFor(service: string) {
  return scrapGuideTopics
    .flatMap((topic) => topic.articles)
    .filter((article) => article.service === service)
    .slice(0, 3)
}
