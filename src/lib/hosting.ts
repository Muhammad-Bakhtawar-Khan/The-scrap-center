// Optional hosting metadata. It is never required to render or build the site.
export function siteURL() {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const configured = process.env.SITE_URL || (host && `https://${host}`) || process.env.URL
  try {
    const url = new URL(configured || 'http://localhost:3000')
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password)
      return url.origin
  } catch {
    // Keep builds portable when no valid public origin has been configured.
  }
  return 'http://localhost:3000'
}

export function siteIndexingEnabled() {
  // This repository ships demo data, not the original published records.
  return false
}
