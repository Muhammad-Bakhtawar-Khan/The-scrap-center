import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Icon } from '@/components/Icon'
import { contactFor } from '@/lib/contact'
import { siteURL } from '@/lib/hosting'
import { getBusiness } from '@/lib/site-content'
import {
  isScrapGuideIndexable,
  scrapGuideDescription,
  scrapGuideRoot,
  scrapGuideTitle,
  scrapGuideTopics,
} from '@/lib/scrap-guides'

type Props = { params: Promise<{ parts?: string[] }> }
type Topic = (typeof scrapGuideTopics)[number]
type Article = Topic['articles'][number]

export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return [
    { parts: [] },
    ...scrapGuideTopics.flatMap((topic) => [
      { parts: [topic.id] },
      ...topic.articles.map((article) => ({ parts: [topic.id, article.slug] })),
    ]),
  ]
}

function resolve(parts: string[] = []) {
  if (parts.length === 0)
    return {
      title: scrapGuideTitle,
      description: scrapGuideDescription,
      url: scrapGuideRoot,
      topic: null,
      article: null,
    }
  const topic = scrapGuideTopics.find((t) => t.id === parts[0])
  if (!topic || parts.length > 2) notFound()
  if (parts.length === 1) return { ...topic, topic, article: null }
  const article = topic.articles.find((a) => a.slug === parts[1])
  if (!article) notFound()
  return { ...article, topic, article }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = resolve((await params).parts)
  const title = `${page.title} | Farooq Scrap Center`
  return {
    title,
    description: page.description,
    alternates: { canonical: page.url },
    robots: { index: isScrapGuideIndexable(), follow: true },
    openGraph: {
      title,
      description: page.description,
      type: page.article ? 'article' : 'website',
      url: page.url,
      locale: 'en_PK',
      siteName: 'Farooq Scrap Center',
    },
    twitter: { card: 'summary', title, description: page.description },
  }
}

const guideLink =
  'font-semibold text-[#d1f094] underline decoration-[#769258] underline-offset-4 hover:text-white'

export default async function GuidePage({ params }: Props) {
  const page = resolve((await params).parts)
  const { topic, article } = page
  const crumbs = [
    { title: 'Home', url: '/' },
    { title: 'Services', url: '/services' },
    { title: 'Scrap guides', url: scrapGuideRoot },
    ...(topic ? [topic] : []),
    ...(article ? [article] : []),
  ]
  const origin = siteURL()
  const fullURL = `${origin}${page.url}`
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map(({ title, url }, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: title,
          item: `${origin}${url}`,
        })),
      },
      article
        ? {
            '@type': 'Article',
            headline: article.title,
            description: article.description,
            mainEntityOfPage: fullURL,
            inLanguage: 'en-PK',
            publisher: { '@id': `${origin}/#business` },
          }
        : {
            '@type': 'CollectionPage',
            name: page.title,
            description: page.description,
            url: fullURL,
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: (topic?.articles ?? scrapGuideTopics).map(
                ({ title, url }, index) => ({
                  '@type': 'ListItem',
                  position: index + 1,
                  name: title,
                  item: `${origin}${url}`,
                }),
              ),
            },
          },
    ],
  }
  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      <section className="border-b border-[#30412a] bg-[#142012]">
        <div className="mx-auto max-w-[1220px] px-5 pb-12 pt-7 sm:px-10 sm:pb-16">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-baseline gap-x-3 gap-y-2 text-xs leading-5 text-[#b3c3a2]">
              {crumbs.map(({ title, url }, i) => (
                <li className="flex min-w-0 items-baseline gap-3" key={url}>
                  {i > 0 && (
                    <span aria-hidden="true" className="text-[#829a72]">
                      /
                    </span>
                  )}
                  {url === page.url ? (
                    <span aria-current="page">{article ? 'This guide' : title}</span>
                  ) : (
                    <Link href={url} className="hover:text-[#d3fa82]">
                      {title}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          <p className="mt-9 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#c2f25b] sm:mt-12">
            <span className="h-px w-7 bg-[#c2f25b]" aria-hidden="true" />
            {article ? topic?.title : 'Farooq Scrap Center · Field guides'}
          </p>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold leading-[1.07] tracking-tight text-[#f0f5e9] sm:text-6xl">
            {page.title}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-[#c5d0bb] sm:text-lg">
            {page.description}
          </p>
        </div>
      </section>
      {article && topic ? (
        <ArticleBody article={article} topic={topic} />
      ) : (
        <GuideDirectory topic={topic} />
      )}
    </main>
  )
}

function GuideDirectory({ topic }: { topic: Topic | null }) {
  return (
    <section
      className="mx-auto max-w-[1220px] px-5 py-12 sm:px-10 sm:py-16"
      aria-labelledby="browse"
    >
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="browse" className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {topic ? 'Choose your situation' : 'Find the right starting point'}
        </h2>
        {topic && (
          <Link href={topic.service} className={guideLink}>
            Explore the related service <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
      {topic ? (
        <ul className="grid gap-px overflow-hidden rounded-xl border border-[#2d3c25] bg-[#2d3c25] md:grid-cols-2">
          {topic.articles.map((article) => (
            <li key={article.url} className="flex bg-[#141e12]">
              <Link
                href={article.url}
                prefetch={false}
                className="group flex w-full items-start justify-between gap-4 px-5 py-5 text-sm font-semibold leading-6 text-[#e2edd9] hover:bg-[#1b2a14] hover:text-[#d3fa82] sm:px-6"
              >
                {article.title}
                <Icon name="arrow" className="mt-1 size-4 shrink-0 text-[#a0c468]" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {scrapGuideTopics.map((t, i) => (
            <li key={t.id}>
              <Link
                href={t.url}
                prefetch={false}
                className="group flex h-full flex-col rounded-xl border border-[#34472b] bg-[#162114] p-5 hover:border-[#96bf64] sm:p-6"
              >
                <span aria-hidden="true" className="mb-6 font-mono text-xs text-[#abc87d]">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="text-lg font-semibold leading-snug text-[#f1f6ec] group-hover:text-[#d3fa82]">
                  {t.title}
                </h3>
                <p className="mt-3 flex-1 text-sm leading-6 text-[#b8c8ac]">{t.description}</p>
                <span className="mt-5 flex items-center justify-between gap-3 text-xs font-semibold text-[#c2f25b]">
                  {t.articles.length} guides <Icon name="arrow" className="size-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

async function ArticleBody({ article, topic }: { article: Article; topic: Topic }) {
  const contact = contactFor(
    await getBusiness(),
    `Assalam o Alaikum. I have a scrap enquiry about: ${article.title}. I can share my area, quantity and photos.`,
  )
  const i = topic.articles.indexOf(article)
  const related = [
    topic.articles[(i + topic.articles.length - 1) % topic.articles.length],
    topic.articles[(i + 1) % topic.articles.length],
  ]
  return (
    <div className="mx-auto grid max-w-[1220px] items-start gap-10 px-5 py-12 sm:px-10 sm:py-16 lg:grid-cols-[minmax(0,1fr)_320px]">
      <article className="min-w-0">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Before you ask for a quote
        </h2>
        <ol className="mt-6 divide-y divide-[#2c3b25] border-y border-[#2c3b25]">
          {article.steps.map((step, i) => (
            <li
              key={step}
              className="flex items-start gap-4 py-5 text-base leading-7 text-[#dbe5d2]"
            >
              <span
                aria-hidden="true"
                className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-[#233718] font-mono text-xs text-[#c2f25b]"
              >
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <section
          className="mt-9 rounded-xl border border-[#34472b] bg-[#151e12] p-5 sm:p-7"
          aria-labelledby="guide-question"
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#c2f25b]">
            A question worth asking
          </p>
          <h2
            id="guide-question"
            className="mt-3 text-xl font-semibold leading-snug text-[#eef6e9]"
          >
            {article.question}
          </h2>
          <p className="mt-3 text-base leading-7 text-[#c5d3ba]">{article.answer}</p>
        </section>
      </article>
      <aside aria-label="Enquiries and related guides" className="grid min-w-0 gap-5">
        <section
          className="rounded-xl border border-[#3c512d] bg-[#1a2915] p-6"
          aria-labelledby="ask-farooq"
        >
          <Icon name="chat" className="size-6 text-[#c2f25b]" />
          <h2 id="ask-farooq" className="mt-4 text-lg font-semibold">
            Ask Farooq Scrap Center
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#c0d0b3]">
            Tell us what you have and where it is. Price and collection depend on the actual lot and
            access.
          </p>
          <a
            href={contact.whatsapp === '/contact' ? '/contact#quote' : contact.whatsapp}
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#c2f25b] px-4 py-2 text-sm font-bold text-[#182610] hover:bg-[#d6fc89]"
          >
            {contact.whatsapp === '/contact' ? 'Contact the team' : 'Ask on WhatsApp'}
            <Icon name="northeast" className="size-4" />
          </a>
        </section>
        <section
          className="rounded-xl border border-[#34472b] p-6"
          aria-labelledby="related-guides"
        >
          <h2 id="related-guides" className="font-semibold">
            Related reading
          </h2>
          <ul className="mt-4 space-y-3 text-sm leading-6">
            <li>
              <Link prefetch={false} href={article.service} className={guideLink}>
                Related service and material information
              </Link>
            </li>
            {related.map((a) => (
              <li key={a.url}>
                <Link prefetch={false} href={a.url} className={guideLink}>
                  {a.title}
                </Link>
              </li>
            ))}
            <li>
              <Link prefetch={false} href={topic.url} className={guideLink}>
                All {topic.title.toLowerCase()} guides
              </Link>
            </li>
          </ul>
        </section>
      </aside>
    </div>
  )
}
