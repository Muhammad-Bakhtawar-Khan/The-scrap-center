import type { Business } from '@/lib/content-types'

export function contactFor(business: Business) {
  return {
    details: '/contact',
    quote: '/contact#quote',
    directions: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address)}`,
  }
}
