export type Media = { url: string; alt: string }
export type Content = {
  id: string
  slug: string
  title: string
  description: string
  category: string
  introduction: string
  updatedAt: string
  approved?: boolean
  indexable?: boolean
  icon?: string
  eyebrow?: string
  parent?: Content
  hero?: Media
  meta?: { title?: string; description?: string; image?: Media }
  article?: boolean
  sections?: { id?: string; heading: string; body: string }[]
  questions?: { id?: string; question: string; answer: string }[]
}
export type Business = {
  name: string
  tagline: string
  address: string
  hours?: string
}
export type ScrapRate = {
  id: string
  name: string
  localName?: string
  grade?: string
  conditions?: string
}
export type Gallery = {
  id: string
  title: string
  category: string
  image: Media
  caption: string
}
export type Review = {
  id: string
  body: string
  customer: string
  reviewDate?: string
  sourceURL?: string
}
