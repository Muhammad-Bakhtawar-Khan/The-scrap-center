import { getContent, getKnowledgeQuestions, hrefFor, siteURL } from './site-content'
import {
  developerPath,
  developerPortrait,
  developerTitle,
  isIndexEligible,
  isPublicIndexable,
} from './public-pages'
import { scrapGuideRegistry, scrapGuideRoot } from './scrap-guides'
import { sitemapCategories } from './sitemap-groups.mjs'

const feeds: Record<string, string> = sitemapCategories
const esc = (v: string) =>
  v
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
export async function serveFeed(feed: string) {
  const pages = await getContent()
  const developerSlug = developerPath.slice(1)
  const cmsPages = pages.filter((page) => hrefFor(page.slug) !== developerPath)
  const collision = cmsPages.find(({ slug }) => {
    const url = hrefFor(slug)
    return url === scrapGuideRoot || url.startsWith(`${scrapGuideRoot}/`)
  })
  if (collision)
    throw new Error(`Legacy content overlaps the reserved guide namespace: ${collision.slug}`)
  const entries = [
    ...cmsPages.map((p) => ({
      id: p.id,
      title: p.title,
      url: hrefFor(p.slug),
      category: p.category,
      parent: typeof p.parent === 'object' ? p.parent?.slug : null,
      indexable: isPublicIndexable(p.slug, p.approved, p.indexable),
      indexEligible: isIndexEligible(p.slug, p.approved, p.indexable),
      sitemapImage: p.hero && typeof p.hero === 'object' ? (p.hero.url ?? null) : null,
      lastmod: p.updatedAt,
    })),
    {
      id: 'developer',
      title: developerTitle,
      url: developerPath,
      category: 'page',
      parent: null,
      indexable: isPublicIndexable(developerSlug),
      indexEligible: isIndexEligible(developerSlug),
      sitemapImage: developerPortrait,
      lastmod: '',
    },
  ]
  if (!cmsPages.some((p) => p.slug === 'knowledge-base')) {
    const knowledge = await getKnowledgeQuestions()
    entries.push({
      id: 'knowledge-base',
      title: 'Scrap selling knowledge base',
      url: '/knowledge-base',
      category: 'faq',
      parent: null,
      indexable: isPublicIndexable('knowledge-base'),
      indexEligible: isIndexEligible('knowledge-base'),
      sitemapImage: null,
      lastmod: knowledge.reduce(
        (latest, item) => (item.updatedAt > latest ? item.updatedAt : latest),
        '',
      ),
    })
  }
  entries.push(...scrapGuideRegistry())
  const indexable = entries.filter((entry) => entry.indexable)
  const origin = siteURL()
  if (feed === 'published-registry.json') {
    return Response.json(entries, { headers: { 'X-Robots-Tag': 'noindex' } })
  }
  const urlset = (items: typeof indexable) =>
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items
      .map(
        (p) =>
          `<url><loc>${esc(`${origin}${p.url}`)}</loc>${p.lastmod ? `<lastmod>${esc(p.lastmod)}</lastmod>` : ''}</url>`,
      )
      .join('')}</urlset>`
  let body: string
  if (feed === 'sitemap.xml') {
    body = urlset(indexable)
  } else if (feed === 'sitemap-index.xml') {
    body = `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[
      ...Object.keys(feeds),
      'sitemap-images.xml',
    ]
      .map((name) => `<sitemap><loc>${esc(`${origin}/${name}`)}</loc></sitemap>`)
      .join('')}</sitemapindex>`
  } else if (feed === 'sitemap-images.xml') {
    body = `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${indexable
      .flatMap(({ url, sitemapImage }) => {
        return sitemapImage
          ? [
              `<url><loc>${esc(`${origin}${url}`)}</loc><image:image><image:loc>${esc(new URL(sitemapImage, origin).href)}</image:loc></image:image></url>`,
            ]
          : []
      })
      .join('')}</urlset>`
  } else if (feeds[feed]) {
    body = urlset(indexable.filter((p) => feeds[feed] === p.category))
  } else return new Response('Not found', { status: 404 })
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>${body}`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}
