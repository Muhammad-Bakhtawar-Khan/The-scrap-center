'use client'

import { useEffect, useState } from 'react'
import { openEnquiry, whatsappNumber } from '../../public/scrap-enquiry.mjs'
import { Icon } from './Icon'

const enquiryAreas = [
  'Garden East',
  'Garden West',
  'Lasbella',
  'DHA / Defence',
  'Clifton',
  'PECHS',
  'Bahadurabad',
  'Gulshan-e-Iqbal',
  'Gulistan-e-Jauhar',
  'North Nazimabad',
  'Nazimabad',
  'North Karachi',
  'New Karachi',
  'Korangi',
  'Landhi',
  'Malir',
  'Saddar',
  'Lyari',
  'Baldia Town',
  'Orangi Town',
  'SITE Area',
  'Shah Faisal Colony',
  'Federal B Area',
]

const materials = [
  'Iron / steel',
  'Copper / cables',
  'Aluminium / brass',
  'Raddi / paper / cartons',
  'Plastic',
  'Home appliances',
  'Computers / IT',
  'Office furniture',
  'Batteries / UPS',
  'Machinery / industrial',
  'Restaurant equipment',
  'Institutional equipment',
  'Mixed / other',
]

const input =
  'mt-2 w-full rounded-md border border-[#526548] bg-[#0e160e] px-3.5 py-3 text-base text-[#e6eddf] placeholder:text-[#a4b299] focus:border-[#c2f25b] focus:outline-none sm:text-sm'

export function QuoteForm({ whatsapp }: { whatsapp?: string }) {
  const number = whatsappNumber(whatsapp)
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  if (!number)
    return (
      <section id="quote" className="rounded-xl border border-[#35452c] bg-[#172113] p-6">
        <h2 className="text-xl font-semibold">Request a scrap quote</h2>
        <p className="mt-3 text-sm text-[#c8d3bf]">
          A confirmed WhatsApp contact is unavailable. Please use the contact details on the site.
        </p>
      </section>
    )
  return (
    <form
      id="quote"
      data-enquiry-form
      data-whatsapp-number={number}
      method="post"
      onSubmit={(event) => {
        event.preventDefault()
        openEnquiry(event.currentTarget)
      }}
      className="scroll-mt-8 rounded-xl border border-[#35452c] bg-[#172113] p-6 sm:p-8"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#c2f25b]/10 text-[#c2f25b]">
          <Icon name="chat" />
        </span>
        <div>
          <h3 className="text-xl font-semibold tracking-tight">Get a scrap quote on WhatsApp</h3>
          <p className="mt-1 text-sm leading-6 text-[#bac9ae]">
            Review and send your message in WhatsApp. Attach photos in the chat.
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-medium text-[#c8d3bf]">
          Your name *
          <input
            className={input}
            name="name"
            autoComplete="name"
            placeholder="Full name"
            maxLength={100}
            required
          />
        </label>
        <label className="text-xs font-medium text-[#c8d3bf]">
          Phone / WhatsApp *
          <input
            className={input}
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="03XX XXXXXXX"
            minLength={10}
            maxLength={22}
            required
          />
        </label>
        <label className="text-xs font-medium text-[#c8d3bf]">
          Material or items *
          <select className={input} name="material" required defaultValue="">
            <option disabled value="">
              Select your material
            </option>
            {materials.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-[#c8d3bf]">
          Karachi area *
          <input
            className={input}
            name="area"
            list="karachi-enquiry-areas"
            placeholder="Choose or type your area"
            maxLength={100}
            required
          />
          <datalist id="karachi-enquiry-areas">
            {enquiryAreas.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
        </label>
        <label className="text-xs font-medium text-[#c8d3bf]">
          Estimated quantity
          <input
            className={input}
            name="quantity"
            maxLength={80}
            placeholder="e.g. 100 kg / 3 items / not sure"
          />
        </label>
        <label className="text-xs font-medium text-[#c8d3bf]">
          How can we help?
          <select className={input} name="kind" defaultValue="quotation">
            <option value="quotation">I’d like a quotation</option>
            <option value="pickup">Check pickup availability</option>
            <option value="industrial">Industrial / bulk enquiry</option>
          </select>
        </label>
        <label className="text-xs font-medium text-[#c8d3bf] sm:col-span-2">
          Anything else?
          <textarea
            className={input}
            name="message"
            rows={3}
            maxLength={600}
            placeholder="Condition, access or preferred collection time"
          />
        </label>
      </div>
      <label className="mt-4 flex items-start gap-2 text-xs leading-5 text-[#bac9ae]">
        <input name="consent" type="checkbox" required className="mt-1 accent-[#c2f25b]" />
        I agree to share these details on WhatsApp so the team can reply about my enquiry.
      </label>
      <p hidden data-enquiry-error role="alert" className="mt-4 text-xs text-[#ffaaa0]">
        Check your name, phone, material, area and consent before continuing.
      </p>
      <button
        type="submit"
        data-enquiry-submit
        disabled={!ready}
        className="mt-5 flex min-h-11 w-full items-center justify-center gap-3 rounded-md bg-[#c2f25b] px-5 py-3 text-sm font-bold text-[#1b2a10] hover:bg-[#d0ff75] disabled:opacity-50"
      >
        Continue to WhatsApp <Icon name="northeast" className="size-4" />
      </button>
      <p className="mt-3 text-center text-xs leading-5 text-[#bac9ae]">
        Nothing is sent until you tap Send in WhatsApp. This is not a booking confirmation.
      </p>
      <p className="mt-3 text-center text-xs leading-5 text-[#bac9ae]">
        Form not opening?{' '}
        <a className="font-semibold text-[#c2f25b] underline underline-offset-4" href={whatsapp}>
          Open WhatsApp directly
        </a>
        .
      </p>
    </form>
  )
}
