import { openEnquiry } from './scrap-enquiry.mjs'

const make = (tag, text, className) => {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (className) node.className = className
  return node
}
const localData = async (filename) => {
  const response = await fetch(new URL(filename, import.meta.url))
  if (!response.ok) throw new Error('Local resource unavailable')
  return response.json()
}
const link = (title, href) => {
  const node = make('a', title)
  node.href = href
  return node
}

for (const form of document.querySelectorAll('[data-enquiry-form]')) {
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    openEnquiry(form)
  })
  form.querySelector('[data-enquiry-submit]').disabled = false
}

function dialog(label) {
  const modal = make('dialog', null, 'snapshot-dialog')
  modal.setAttribute('aria-label', label)
  const close = make('button', 'Close')
  close.type = 'button'
  close.addEventListener('click', () => modal.close())
  modal.append(close)
  modal.addEventListener('close', () => modal.remove(), { once: true })
  document.body.append(modal)
  return modal
}

let pages
document.querySelector('[data-site-search]')?.addEventListener('click', async () => {
  const modal = dialog('Search the website')
  const heading = make('h2', 'Find what you need')
  const field = make('input')
  field.id = 'snapshot-site-search'
  field.type = 'search'
  field.placeholder = 'Try copper, pickup, or scrap rates…'
  const label = make('label', 'Search materials, services, and guides')
  label.htmlFor = field.id
  const status = make('p', 'Loading the resource index…')
  status.setAttribute('aria-live', 'polite')
  const results = make('ul')
  modal.append(heading, label, field, status, results)
  modal.showModal()
  field.focus()
  try {
    pages ??= await localData('snapshot-search.json')
  } catch {
    status.textContent = 'Search is unavailable. Use the site navigation to browse resources.'
    return
  }
  function renderMatches() {
    const query = field.value.trim().toLowerCase()
    const matches = pages.filter((item) =>
      `${item.title} ${item.category}`.toLowerCase().includes(query),
    )
    status.textContent = matches.length
      ? `Showing ${Math.min(40, matches.length)} of ${matches.length} resources`
      : 'No matching resources. Try another term.'
    results.replaceChildren(
      ...matches.slice(0, 40).map((item) => {
        const row = make('li')
        row.append(link(item.title, item.url))
        return row
      }),
    )
  }
  field.addEventListener('input', renderMatches)
  renderMatches()
})

const library = document.querySelector('[data-knowledge-explorer]')
if (library) {
  const query = library.querySelector('input[type=search]')
  const category = library.querySelector('select')
  const list = library.querySelector('[data-knowledge-list]')
  const count = library.querySelector('[data-knowledge-count]')
  const position = library.querySelector('[data-knowledge-position]')
  const nav = library.querySelector('nav')
  const [prev, next] = nav?.querySelectorAll('button') ?? []
  let page = 1
  localData('snapshot-knowledge.json')
    .then((items) => {
      function renderQuestions() {
        const term = query.value.trim().toLowerCase()
        const matches = items.filter(
          (item) =>
            (category.value === 'all' || category.value === item.category) &&
            `${item.question} ${item.answer} ${item.subcategory || ''} ${item.spokenVariant || ''}`
              .toLowerCase()
              .includes(term),
        )
        const pages = Math.max(1, Math.ceil(matches.length / 24))
        page = Math.min(Math.max(1, page), pages)
        const visible = matches.slice((page - 1) * 24, page * 24)
        count.textContent = `Showing ${visible.length} of ${matches.length} matching questions`
        position.textContent = `Page ${page} of ${pages}`
        if (nav) {
          nav.hidden = pages < 2
          prev.disabled = page === 1
          next.disabled = page === pages
          nav.querySelector('span').textContent = `${page} / ${pages}`
        }
        list.replaceChildren(
          ...visible.map((item) => {
            const details = make(
              'details',
              null,
              'rounded-lg border border-[#304326] bg-[#111b0f] open:border-[#58763d]',
            )
            const summary = make(
              'summary',
              null,
              'cursor-pointer px-5 py-4 text-sm font-medium text-[#dfe9d7]',
            )
            const name = [item.category, item.subcategory].filter(Boolean).join(' · ')
            summary.append(
              make('span', name, 'mb-2 block text-xs uppercase tracking-wide text-[#91af77]'),
            )
            summary.append(document.createTextNode(item.question))
            const content = make('div', null, 'border-t border-[#2c3d23] px-5 py-5')
            content.append(
              make(
                'p',
                item.answer,
                'max-w-4xl whitespace-pre-line text-sm leading-7 text-[#aebfa2]',
              ),
            )
            if (item.related) {
              const related = link(`Read ${item.related.title}`, item.related.url)
              related.className = 'mt-4 inline-block text-sm font-semibold text-[#c2f25b] underline'
              content.append(related)
            }
            details.append(summary, content)
            return details
          }),
        )
        if (!visible.length)
          list.append(make('p', 'No matching questions. Try a broader term.', 'p-4 text-sm'))
      }
      const reset = () => {
        page = 1
        renderQuestions()
      }
      query.addEventListener('input', reset)
      category.addEventListener('change', reset)
      prev?.addEventListener('click', () => {
        page--
        renderQuestions()
      })
      next?.addEventListener('click', () => {
        page++
        renderQuestions()
      })
      renderQuestions()
    })
    .catch(() => {
      count.textContent =
        'The search index could not be loaded. The first page of questions is available below.'
      if (nav) nav.hidden = true
    })
}

const rates = document.querySelector('#rates-search')
if (rates) {
  const rows = Array.from(document.querySelectorAll('[data-rate-search]'))
  const status = make('p', '', 'mb-4 text-sm text-[#bac9ae]')
  status.setAttribute('role', 'status')
  status.hidden = true
  rates.after(status)
  rates.addEventListener('input', () => {
    let count = 0
    for (const row of rows) {
      row.hidden = !row.dataset.rateSearch.toLowerCase().includes(rates.value.trim().toLowerCase())
      if (!row.hidden) count++
    }
    status.hidden = count > 0
    status.textContent = 'No matching materials. Try a broader term.'
  })
}

const filters = document.querySelectorAll('[data-gallery-filter]')
const figures = document.querySelectorAll('[data-gallery-category]')
for (const filter of filters) {
  filter.addEventListener('click', () => {
    const category = filter.dataset.galleryFilter
    for (const option of filters) option.setAttribute('aria-pressed', String(option === filter))
    for (const figure of figures)
      figure.hidden = category !== 'all' && figure.dataset.galleryCategory !== category
  })
}
for (const anchor of document.querySelectorAll('[data-gallery-preview]')) {
  anchor.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const modal = dialog(anchor.getAttribute('aria-label') || 'Gallery image')
    const image = make('img')
    image.src = anchor.href
    image.alt = anchor.querySelector('img')?.alt || ''
    modal.append(
      image,
      make(
        'p',
        'Promotional artwork is not proof of premises, equipment ownership, or staff.',
        'mt-4 text-sm',
      ),
    )
    modal.showModal()
  })
}
