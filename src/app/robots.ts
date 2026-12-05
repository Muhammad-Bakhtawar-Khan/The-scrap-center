import type { MetadataRoute } from 'next'
import { crawlerPolicy } from '@/lib/crawler-policy'
import { siteURL } from '@/lib/site-content'

export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/_next/'],
        disallow: crawlerPolicy.excludedSpaces,
      },
      ...crawlerPolicy.discovery.map((userAgent) => ({
        userAgent,
        allow: ['/', '/_next/'],
        disallow: crawlerPolicy.excludedSpaces,
      })),
      ...crawlerPolicy.trainingBlocked.map((userAgent) => ({ userAgent, disallow: '/' })),
    ],
    sitemap: `${siteURL()}/sitemap.xml`,
  }
}
