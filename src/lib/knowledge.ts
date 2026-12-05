import { scrapGuideTopics } from './scrap-guides'

const categories = [
  'materials',
  'materials',
  'materials',
  'industrial',
  'business',
  'process',
  'pricing',
  'locations',
]
export function getPublicKnowledgeItems() {
  return Array.from(
    new Map(
      scrapGuideTopics.flatMap((topic, index) =>
        topic.articles.map(
          (article) =>
            [
              article.question.toLowerCase(),
              {
                id: article.url,
                question: article.question,
                answer: article.answer,
                category: categories[index],
                relatedPage: { slug: article.url.slice(1), title: article.title },
              },
            ] as const,
        ),
      ),
    ).values(),
  )
}
