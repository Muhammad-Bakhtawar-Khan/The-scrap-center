import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import render from 'dom-serializer'
import { htmlToDOM } from 'html-react-parser'
import { sitemapCategories } from '../src/lib/sitemap-groups.mjs'

const build = process.env.STATIC_BUILD_DIR || '.next'
const vercel = process.env.STATIC_LAYOUT === 'vercel'
const output = vercel ? 'dist/scrapcenter-vercel' : 'dist/scrapcenter-static'
const site = new URL(process.env.STATIC_SITE_URL || 'http://localhost:3000')
const media = new URL(process.env.STATIC_MEDIA_ORIGIN || 'http://localhost:3000')
if (
  !/^https?:$/.test(site.protocol) ||
  site.username ||
  site.password ||
  site.search ||
  site.hash ||
  !/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]*\/?$/.test(site.pathname) ||
  !/^https?:$/.test(media.protocol) ||
  media.username ||
  media.password
) {
  throw new Error('Configure a valid STATIC_SITE_URL and STATIC_MEDIA_ORIGIN.')
}
const basePath = site.pathname.replace(/\/$/, '')
if (vercel && basePath) throw new Error('The Vercel snapshot requires a root origin.')
const local = (path) => `${basePath}${path}`
const registry = new Map()
const app = join(build, 'server/app')
for (const entry of await readdir(app, { recursive: true })) {
  if (!/\.(html|body)$/.test(entry)) continue
  let route = `/${entry
    .split('/')
    .filter((part) => !/^\(.*\)$/.test(part))
    .join('/')}`.replace(/\.(html|body)$/, '')
  if (route === '/index') route = '/'
  registry.set(route, join(app, entry))
}
const published = JSON.parse(await readFile(registry.get('/published-registry.json'), 'utf8'))
const pages = new Set(published.map(({ url }) => url))
const legacy = JSON.parse(
  await readFile(new URL('../docs/legacy-public-urls.json', import.meta.url)),
)
const missing = legacy.filter((path) => !pages.has(path) || !registry.has(path))
if (missing.length)
  throw new Error(`Snapshot would lose existing public URLs: ${missing.join(', ')}`)
if (
  pages.size !== published.length ||
  !pages.has('/') ||
  !pages.has('/developer') ||
  [...pages].some(
    (route) => !registry.has(route) || !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(route),
  )
) {
  throw new Error('Build registry is missing public routes or contains an invalid path.')
}
const index = process.env.STATIC_INDEX === 'true'
if (
  index &&
  (site.protocol !== 'https:' ||
    published.some((entry) => typeof entry.indexEligible !== 'boolean'))
) {
  throw new Error(
    'Indexing requires an HTTPS STATIC_SITE_URL and a build with editorial eligibility metadata.',
  )
}
const saved = new Map()
const all = (nodes) => nodes.flatMap((node) => [node, ...all(node.children ?? [])])
const esc = (v) => v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const pagePath = (route) => local(vercel || route === '/' ? route : `${route}/`)
const pageURL = (route) => `${site.origin}${pagePath(route)}`
const productionOrigin = new URL(
  all(htmlToDOM(await readFile(registry.get('/'), 'utf8'))).find(
    (node) => node.attribs?.rel === 'canonical',
  ).attribs.href,
).origin

function assetPath(path) {
  if (!path.startsWith('/api/media/file/')) return null
  const filename = decodeURIComponent(path.slice('/api/media/file/'.length))
  if (
    basename(filename) !== filename ||
    !/^[a-zA-Z0-9_.-]+\.(png|jpe?g|webp|gif|avif)$/i.test(filename)
  ) {
    throw new Error(`Unsupported public media path ${path}`)
  }
  const dest = `/assets/payload/${filename}`
  saved.set(path, dest)
  return local(dest)
}

function transformURL(input, sourceOrigin) {
  if (!input || input.startsWith('//') || !/^(\/|https?:\/\/)/i.test(input)) return input
  const absolute = !input.startsWith('/')
  const url = new URL(input, sourceOrigin)
  if (absolute && url.origin !== sourceOrigin) return input
  const path =
    assetPath(url.pathname) ??
    (pages.has(url.pathname) ? pagePath(url.pathname) : local(url.pathname))
  return `${absolute ? site.origin : ''}${path}${path.includes('/assets/payload/') ? '' : url.search}${url.hash}`
}

function rewriteJSON(data, sourceOrigin) {
  if (
    typeof data === 'string' &&
    (data.startsWith(`${sourceOrigin}/`) || data.startsWith('/api/media/file/'))
  ) {
    return transformURL(data, sourceOrigin)
  }
  if (Array.isArray(data)) return data.map((value) => rewriteJSON(value, sourceOrigin))
  if (data && typeof data === 'object') {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [
        key,
        key === '@context' ? value : rewriteJSON(value, sourceOrigin),
      ]),
    )
  }
  return data
}

function mutate(nodes, sourceOrigin, route, isIndexable) {
  const flat = all(nodes)
  const mainNav = flat.find((node) => node.attribs?.['aria-label'] === 'Main navigation')
  const navLinks = (mainNav?.children ?? []).filter((node) => node.name === 'a')
  const nav = `<details class="snapshot-menu"><summary>Menu</summary><nav aria-label="Mobile site navigation">${render(navLinks)}</nav></details>`
  const outputNodes = (items) =>
    items.flatMap((node) => {
      const a = node.attribs || {}
      if (node.name === 'script') {
        if (a.type !== 'application/ld+json') return []
        const data = JSON.parse((node.children ?? []).map((part) => part.data ?? '').join(''))
        node.children[0].data = JSON.stringify(rewriteJSON(data, sourceOrigin)).replaceAll(
          '<',
          '\\u003c',
        )
        return [node]
      }
      if (node.name === 'link' && (a.as === 'script' || a.rel === 'modulepreload')) return []
      if (node.name === 'form' && !('data-enquiry-form' in a)) {
        throw new Error(`Unexpected form on ${route}; add a static alternative.`)
      }
      if (node.name === 'button') {
        if (a['aria-controls'] === 'mobile-navigation') return outputNodes(htmlToDOM(nav))
        if (a['aria-label'] === 'Search the website') a['data-site-search'] = ''
        const image = node.children?.find((child) => child.name === 'img')
        if (image) {
          node.name = 'a'
          node.attribs = {
            href: image.attribs.src,
            class: a.class || '',
            'aria-label': a['aria-label'],
            'data-gallery-preview': '',
          }
        }
      }
      if (a.name === 'robots') a.content = isIndexable ? 'index, follow' : 'noindex, follow'
      if (a.rel === 'canonical' || a.property === 'og:url') {
        if (a.rel === 'canonical') a.href = pageURL(route)
        else a.content = pageURL(route)
      } else {
        for (const name of ['href', 'src']) {
          if (node.attribs?.[name])
            node.attribs[name] = transformURL(node.attribs[name], sourceOrigin)
        }
        if (['og:image', 'twitter:image'].includes(a.property || a.name) && a.content) {
          a.content = transformURL(a.content, sourceOrigin)
        }
      }
      for (const name of ['srcset', 'imagesrcset']) {
        if (a[name])
          a[name] = a[name]
            .split(',')
            .map((part) => {
              const [url, ...descriptor] = part.trim().split(/\s+/)
              return [transformURL(url, sourceOrigin), ...descriptor].join(' ')
            })
            .join(', ')
      }
      if (node.children) node.children = outputNodes(node.children)
      if (node.name === 'head') {
        node.children.push(
          ...htmlToDOM(
            `<link rel="stylesheet" href="${local('/snapshot.css')}"><script type="module" src="${local('/snapshot.mjs')}"></script>`,
          ),
        )
      }
      return [node]
    })
  return outputNodes(nodes)
}

// Use the same anonymous search visitors use; keep only public display fields.
async function getPublicAnswers() {
  const read = async (page) => {
    const url = new URL('/knowledge-base/search', media.origin)
    url.searchParams.set('page', String(page))
    const response = await fetch(url, { signal: AbortSignal.timeout(90000) })
    if (!response.ok)
      throw new Error(`Cannot export public FAQ page ${page}: HTTP ${response.status}`)
    return response.json()
  }
  const first = await read(1)
  const items = [...first.items]
  for (let page = 2; page <= first.pageCount; page += 4) {
    const results = await Promise.all(
      Array.from({ length: Math.min(4, first.pageCount - page + 1) }, (_, n) => read(page + n)),
    )
    items.push(...results.flatMap((result) => result.items))
  }
  if (items.length !== first.total || new Set(items.map((item) => item.id)).size !== items.length) {
    throw new Error(
      'Public FAQ results changed during export. Retry with a consistent source build.',
    )
  }
  return items.map(({ question, answer, category, subcategory, spokenVariant, relatedPage }) => ({
    question,
    answer,
    category,
    subcategory,
    spokenVariant,
    related:
      relatedPage?.slug && pages.has(relatedPage.slug === 'home' ? '/' : `/${relatedPage.slug}`)
        ? {
            title: relatedPage.title || 'the related guide',
            url: pagePath(relatedPage.slug === 'home' ? '/' : `/${relatedPage.slug}`),
          }
        : undefined,
  }))
}

const answers = await getPublicAnswers()
await mkdir(output, { recursive: true })
if ((await readdir(output)).length)
  throw new Error(`Move or clear ${output} before regenerating it.`)
await cp('public', output, {
  recursive: true,
  filter: (path) =>
    !basename(path).startsWith('.') && !/^scrapcenter-.*\.zip$/.test(basename(path)),
})
await cp(
  fileURLToPath(new URL('./static-browser.mjs', import.meta.url)),
  join(output, 'snapshot.mjs'),
)
await writeFile(
  join(output, 'snapshot-search.json'),
  JSON.stringify(
    published
      .filter(({ url }) => url !== '/')
      .map(({ url, title, category }) => ({ url: pagePath(url), title, category })),
  ),
)
await writeFile(join(output, 'snapshot-knowledge.json'), JSON.stringify(answers))
for (const entry of await readdir(join(build, 'static'), { recursive: true })) {
  const ext = extname(entry)
  if (!['.css', '.woff2', '.woff', '.ttf', '.otf', '.svg'].includes(ext)) continue
  const source = join(build, 'static', entry)
  const dest = join(output, '_next/static', entry)
  await mkdir(dirname(dest), { recursive: true })
  if (ext === '.css' && basePath) {
    await writeFile(
      dest,
      (await readFile(source, 'utf8')).replaceAll('/_next/static/', local('/_next/static/')),
    )
  } else await cp(source, dest)
}

for (const page of published) {
  const nodes = htmlToDOM(await readFile(registry.get(page.url), 'utf8'))
  const canonical = all(nodes).find((node) => node.attribs?.rel === 'canonical')?.attribs.href
  const sourceOrigin = new URL(canonical).origin
  const dest = vercel
    ? join(output, page.url === '/' ? 'index.html' : `${page.url.slice(1)}.html`)
    : join(output, page.url.slice(1), 'index.html')
  await mkdir(dirname(dest), { recursive: true })
  await writeFile(dest, render(mutate(nodes, sourceOrigin, page.url, index && page.indexEligible)))
}
const notFound = registry.get('/_not-found')
if (notFound) {
  await writeFile(
    join(output, '404.html'),
    render(mutate(htmlToDOM(await readFile(notFound, 'utf8')), productionOrigin, '/404', false)),
  )
}
// Preserve the existing sitemap endpoints; derive all membership from one registry.
const entries = published.filter((page) => index && page.indexEligible)
const declaration = '<?xml version="1.0" encoding="UTF-8"?>\n'
const xmlNS = 'http://www.sitemaps.org/schemas/sitemap/0.9'
const xml = (filename, body) => writeFile(join(output, filename), declaration + body + '\n')
const urlset = (items) =>
  `<urlset xmlns="${xmlNS}">${items
    .map(
      (page) =>
        `<url><loc>${esc(pageURL(page.url))}</loc>${page.lastmod ? `<lastmod>${esc(page.lastmod)}</lastmod>` : ''}</url>`,
    )
    .join('')}</urlset>`
await xml('sitemap.xml', urlset(entries))
for (const [filename, category] of Object.entries(sitemapCategories)) {
  await xml(filename, urlset(entries.filter((page) => page.category === category)))
}
const imageFeed = entries.flatMap((page) => {
  if (!page.sitemapImage) return []
  const image = new URL(transformURL(page.sitemapImage, productionOrigin), site.origin)
  return [
    `<url><loc>${esc(pageURL(page.url))}</loc><image:image><image:loc>${esc(image.href)}</image:loc></image:image></url>`,
  ]
})
await xml(
  'sitemap-images.xml',
  `<urlset xmlns="${xmlNS}" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${imageFeed.join('')}</urlset>`,
)
const feeds = [...Object.keys(sitemapCategories), 'sitemap-images.xml']
await xml(
  'sitemap-index.xml',
  `<sitemapindex xmlns="${xmlNS}">${feeds.map((file) => `<sitemap><loc>${esc(`${site.origin}${local(`/${file}`)}`)}</loc></sitemap>`).join('')}</sitemapindex>`,
)
for (const [path, dest] of saved) {
  const response = await fetch(new URL(path, media.origin), { signal: AbortSignal.timeout(20000) })
  if (!response.ok || !/^image\//.test(response.headers.get('content-type') || '')) {
    throw new Error(`Cannot include public media ${path}: HTTP ${response.status}`)
  }
  const target = join(output, dest.slice(1))
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, Buffer.from(await response.arrayBuffer()))
}
await writeFile(
  join(output, 'snapshot.css'),
  `
.snapshot-menu{position:relative;font-size:.85rem}.snapshot-menu summary{cursor:pointer;padding:.6rem}
.snapshot-menu nav{position:absolute;right:0;top:100%;width:min(15rem,75vw);padding:.6rem;background:#131f0e;border:1px solid #394d2c;z-index:50}
.snapshot-menu nav a{display:block;padding:.6rem}
.snapshot-dialog{width:min(90vw,42rem);max-height:85vh;margin:auto;padding:1.5rem;overflow:auto;border:1px solid #4b6540;border-radius:.75rem;color:#f0f5e9;background:#162114}
.snapshot-dialog::backdrop{background:#050905d9}
.snapshot-dialog input{display:block;width:100%;border:1px solid #506645;border-radius:.4rem;margin-block:.6rem;padding:.75rem;background:#0d130e}
.snapshot-dialog a{display:block;padding:.55rem 0;color:#d4f695;text-decoration:underline}
.snapshot-dialog button{border:1px solid #77945f;border-radius:.3rem;padding:.4rem .8rem;margin:0 0 .8rem auto;display:block}
.snapshot-dialog img{max-width:100%;max-height:70vh;margin:auto;object-fit:contain}
[data-gallery-filter][aria-pressed=true]{background:#c2f25b;color:#19280e;border-color:#c2f25b}
[data-gallery-filter][aria-pressed=false]{background:transparent;color:#b9c8ae;border-color:#34462b}
[hidden]{display:none!important}
`,
)
const robots = (await readFile(registry.get('/robots.txt'), 'utf8'))
  .trim()
  .replace(/^Sitemap: .+\n?/gm, '')
  .trim()
  .replace(
    /Disallow: \/published-registry\.json/g,
    `Disallow: ${local('/snapshot-search.json')}\nDisallow: ${local('/snapshot-knowledge.json')}`,
  )
await writeFile(
  join(output, 'robots.txt'),
  `${robots}\n${index ? `\nSitemap: ${site.origin}${local('/sitemap.xml')}\n` : ''}`,
)
if (vercel) {
  await writeFile(
    join(output, 'vercel.json'),
    JSON.stringify(
      {
        framework: null,
        cleanUrls: true,
        trailingSlash: false,
        headers: ['snapshot-search.json', 'snapshot-knowledge.json'].map((name) => ({
          source: `/${name}`,
          headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
        })),
      },
      null,
      2,
    ) + '\n',
  )
}
await writeFile(join(output, '.nojekyll'), '')
console.log(
  `${published.length} HTML routes, ${answers.length} public FAQs, ${saved.size} bundled public media files, ${entries.length} indexable sitemap URLs in ${output}`,
)
