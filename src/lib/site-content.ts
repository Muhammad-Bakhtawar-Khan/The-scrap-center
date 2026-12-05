import routes from '../../docs/legacy-public-urls.json'
import demo from '@/content/demo.json'
import { scrapGuideTopics } from './scrap-guides'
import type { Business, Content, Gallery, Review, ScrapRate } from './content-types'
export { siteURL } from './hosting'

const illustrations = [
  ['materials', 'Sorted scrap materials', 'recycle'],
  ['appliances', 'Household appliances', 'appliance'],
  ['commercial', 'Commercial clearances', 'building'],
  ['industrial', 'Industrial scrap', 'factory'],
  ['brand', 'Farooq Scrap Center', 'brand'],
] as const
const gallery: Gallery[] = illustrations.map(([category, title, file]) => ({
  id: file,
  title,
  category,
  image: { url: `/images/demo/${file}.svg`, alt: title },
  caption: 'Sample illustration for the frontend demo.',
}))
const guides = scrapGuideTopics.flatMap((topic) => topic.articles)
const overrides: Record<string, { title: string; description: string }> = demo.pages
const roots: Record<string, string> = {
  materials: 'material',
  services: 'service',
  industrial: 'industrial',
  locations: 'location',
  guides: 'guide',
  blog: 'article',
  faq: 'faq',
}
const services = new Set([
  'scrap-buying',
  'scrap-collection',
  'scrap-pickup',
  'household-scrap',
  'commercial-scrap',
  'institutional-scrap',
  'restaurant-equipment-scrap',
  'bungalow-clearance',
])
function classify(slug: string) {
  if (roots[slug]) return roots[slug]
  if (services.has(slug)) return 'service'
  if (/^image-/.test(slug)) return 'page'
  if (/^scrap-buyer-|^karachi$|near-me|mere-qareeb/.test(slug)) return 'location'
  if (/factory|industrial|warehouse|machinery|godown|demolition|bulk-scrap/.test(slug))
    return 'industrial'
  if (/^how-|^prepare-|^safe-|checklist|^separate-/.test(slug)) return 'guide'
  if (/scrap|batter|plastic|metals|electronics/.test(slug)) return 'material'
  if (/buyer|bech|where-|kharid/.test(slug)) return 'article'
  return 'page'
}
const pages: Content[] = routes
  .filter((url) => url !== '/developer')
  .map((url) => {
    const slug = url.slice(1) || 'home'
    const title =
      overrides[slug]?.title ??
      (slug === 'home'
        ? 'Farooq Scrap Center'
        : slug
            .replace(/^image-/, '')
            .split('-')
            .map((word) =>
              ['ac', 'ups', 'faq', 'dha', 'pechs'].includes(word)
                ? word.toUpperCase()
                : word[0].toUpperCase() + word.slice(1),
            )
            .join(' '))
    const category = classify(slug)
    const guide = guides.find((item) => item.service === url)
    const description =
      overrides[slug]?.description ??
      guide?.description ??
      `Explore ${title.toLowerCase()} and plan a scrap enquiry in Karachi.`
    const image =
      slug === 'home'
        ? gallery[4]
        : slug.startsWith('image-')
          ? gallery[
              /appliance/.test(slug) ? 1 : /office|school|restaurant|hospital/.test(slug) ? 2 : 0
            ]
          : undefined
    return {
      id: slug,
      slug,
      title,
      category,
      description,
      introduction: description,
      updatedAt: '',
      ...(image ? { hero: image.image } : {}),
      ...(slug === 'faq'
        ? {
            questions: scrapGuideTopics.map((topic) => {
              const { question, answer } = topic.articles[0]
              return { question, answer }
            }),
          }
        : {}),
      ...(guide && slug !== 'home'
        ? {
            sections: [{ heading: 'What to prepare', body: guide.steps.join('\n\n') }],
            questions: [{ question: guide.question, answer: guide.answer }],
          }
        : {}),
    }
  })
const bySlug = new Map(pages.map((page) => [page.slug, page]))
const groupByCategory = new Map(Object.entries(roots).map(([slug, category]) => [category, slug]))
const parentBySlug = new Map(
  pages.map((page) => [
    page.slug,
    page.slug.startsWith('image-') ? 'images' : groupByCategory.get(page.category),
  ]),
)
for (const page of pages) {
  const parent = parentBySlug.get(page.slug)
  if (parent && parent !== page.slug) page.parent = bySlug.get(parent)
}
export const getContent = async () => pages
export const getContentBySlug = async (slug: string) => bySlug.get(slug)
export const getBusiness = async (): Promise<Business> => demo.business
export const getRates = async (): Promise<ScrapRate[]> => demo.rates
export const getGallery = async () => gallery
export const getReviews = async (): Promise<Review[]> => []
export const hrefFor = (slug: string | null | undefined) => (slug === 'home' ? '/' : `/${slug}`)
