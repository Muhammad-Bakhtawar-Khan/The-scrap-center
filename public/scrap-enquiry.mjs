const kinds = {
  quotation: 'Scrap quotation',
  pickup: 'Scrap pickup enquiry',
  industrial: 'Industrial / bulk scrap enquiry',
}

export function whatsappNumber(href = '') {
  return /^https:\/\/wa\.me\/([1-9]\d{7,14})(?:\?|$)/.exec(href)?.[1] || ''
}

export function enquiryURL(number, data) {
  if (!/^[1-9]\d{7,14}$/.test(number)) return null
  const details = (key) => String(data.get(key) ?? '').trim()
  const kind = details('kind')
  if (!Object.prototype.hasOwnProperty.call(kinds, kind) || data.get('consent') !== 'on')
    return null
  if (!['name', 'phone', 'material', 'area'].every((key) => details(key))) return null
  const fields = [
    `Enquiry: ${kinds[kind]}`,
    `Name: ${details('name')}`,
    `Phone / WhatsApp: ${details('phone')}`,
    `Karachi area: ${details('area')}`,
    `Material / items: ${details('material')}`,
    details('quantity') && `Estimated quantity: ${details('quantity')}`,
    details('message') && `Notes: ${details('message')}`,
  ].filter(Boolean)
  const message = [
    'Assalam o Alaikum, Farooq Scrap Center.',
    '',
    ...fields,
    '',
    'Please let me know the next step. I can attach photos in this chat.',
  ].join('\n')
  return `https://wa.me/${number}?text=${encodeURIComponent(new TextDecoder().decode(new TextEncoder().encode(message)))}`
}

export function openEnquiry(form) {
  const data = new FormData(form)
  const href = enquiryURL(form.dataset.whatsappNumber, data)
  if (!href) {
    const error = form.querySelector('[data-enquiry-error]')
    if (error) error.hidden = false
    return
  }
  window.dispatchEvent(
    new CustomEvent('farooq:whatsapp-handoff', { detail: { enquiryType: data.get('kind') } }),
  )
  window.location.assign(href)
}
