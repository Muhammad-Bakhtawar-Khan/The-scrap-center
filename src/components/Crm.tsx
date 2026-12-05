'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase-browser'

const field = 'rounded border border-[#526548] bg-[#101a10] px-3 py-2'
const button = 'rounded bg-[#c2f25b] px-4 py-2 font-semibold text-[#172310] disabled:opacity-50'
const statuses = ['new', 'contacted', 'qualified', 'closed']
const quoteStatuses = ['draft', 'sent', 'accepted', 'declined']
type Enquiry = {
  id: string
  material: string
  area: string
  status: string
  staff_notes: string
  message: string
  quantity: string
  kind: string
  created_at: string
  customers: { name: string; phone: string } | null
  quotations: { id: string; amount: number; status: string }[]
}

export function Crm() {
  const [member, setMember] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [rows, setRows] = useState<Enquiry[]>([])
  const [files, setFiles] = useState<string[]>([])
  const [selected, setSelected] = useState('')
  const [notice, setNotice] = useState('')
  async function load() {
    const { data, error } = await supabase
      .from('enquiries')
      .select(
        'id,material,area,status,staff_notes,message,quantity,kind,created_at,customers(name,phone),quotations(id,amount,status)',
      )
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) setNotice('Could not load enquiries.')
    else setRows((data ?? []) as unknown as Enquiry[])
  }
  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== 'INITIAL_SESSION' && event !== 'SIGNED_OUT' && event !== 'SIGNED_IN') return
      setSignedIn(Boolean(session))
      if (!session) {
        setMember(false)
        setRows([])
        setSelected('')
        setFiles([])
      }
    })
    return () => listener.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!signedIn) return
    let active = true
    void supabase
      .from('crm_staff')
      .select('role')
      .maybeSingle()
      .then(({ data, error }) => {
        if (active) {
          setMember(Boolean(data))
          if (error) setNotice('Could not verify staff access.')
        }
      })
    return () => {
      active = false
    }
  }, [signedIn])
  useEffect(() => {
    if (!member) return
    void load()
    const channel = supabase
      .channel('crm-enquiries')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'enquiries' },
        () => void load(),
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [member])
  async function loadFiles(id: string) {
    const { data, error } = await supabase.storage.from('crm-files').list(id)
    setFiles(error ? [] : (data ?? []).map((file) => file.name))
    if (error) setNotice('Could not list files.')
  }
  const row = rows.find((entry) => entry.id === selected)
  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 px-5 py-12">
      <h1 className="text-4xl font-semibold">Staff CRM</h1>
      <p role="status" className="text-[#c2f25b]">
        {notice}
      </p>
      {!signedIn ? (
        <form
          className="grid max-w-sm gap-3"
          onSubmit={async (e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            const { error } = await supabase.auth.signInWithPassword({
              email: String(form.get('email')),
              password: String(form.get('password')),
            })
            setNotice(error ? 'Sign-in failed. Check your credentials.' : '')
          }}
        >
          <label className="grid gap-1">
            Staff email
            <input className={field} name="email" type="email" required autoComplete="username" />
          </label>
          <label className="grid gap-1">
            Password
            <input
              className={field}
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>
          <button className={button}>Sign in</button>
        </form>
      ) : (
        <button className={button} onClick={() => void supabase.auth.signOut()}>
          Sign out
        </button>
      )}
      {signedIn && !member && (
        <p>Access requires a staff account provisioned by your administrator.</p>
      )}
      {member && (
        <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
          <section className="space-y-2">
            <h2 className="text-xl">Recent enquiries</h2>
            {!rows.length && <p>No enquiries yet.</p>}
            {rows.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={selected === item.id}
                className={`${field} block w-full text-left`}
                onClick={() => {
                  setSelected(item.id)
                  setFiles([])
                  void loadFiles(item.id)
                }}
              >
                {item.material} · {item.status}
                <br />
                <small>
                  {item.customers?.name} · {item.area}
                </small>
              </button>
            ))}
          </section>
          {row && (
            <section className="space-y-5" key={row.id}>
              <h2 className="text-xl">{row.material}</h2>
              <p>
                {row.customers?.name} · {row.customers?.phone}
              </p>
              <p>
                {row.area} · {row.kind} · {row.quantity}
              </p>
              <p className="whitespace-pre-wrap">{row.message}</p>
              <form
                className="grid gap-2"
                onSubmit={async (e) => {
                  e.preventDefault()
                  const data = new FormData(e.currentTarget)
                  const result = await supabase
                    .from('enquiries')
                    .update({ status: data.get('status'), staff_notes: data.get('notes') })
                    .eq('id', row.id)
                  setNotice(result.error ? 'Could not save enquiry.' : 'Enquiry saved.')
                  if (!result.error) void load()
                }}
              >
                <label className="grid gap-1">
                  Status
                  <select className={field} name="status" defaultValue={row.status}>
                    {statuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1">
                  Staff notes
                  <textarea
                    className={field}
                    name="notes"
                    maxLength={5000}
                    defaultValue={row.staff_notes}
                  />
                </label>
                <button className={button}>Save enquiry</button>
              </form>
              <h3 className="text-lg">Quotations</h3>
              {row.quotations.map((q) => (
                <label key={q.id} className="flex items-center gap-2">
                  PKR {q.amount}{' '}
                  <select
                    aria-label={`Status for quote ${q.id}`}
                    className={field}
                    value={q.status}
                    onChange={async (e) => {
                      const { error } = await supabase
                        .from('quotations')
                        .update({ status: e.target.value })
                        .eq('id', q.id)
                      setNotice(error ? 'Could not update quotation.' : 'Quotation updated.')
                      void load()
                    }}
                  >
                    {quoteStatuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              ))}
              <form
                className="flex flex-wrap gap-2"
                onSubmit={async (e) => {
                  e.preventDefault()
                  const form = e.currentTarget
                  const data = new FormData(form)
                  const result = await supabase
                    .from('quotations')
                    .insert({ enquiry_id: row.id, amount: Number(data.get('amount')) })
                  setNotice(result.error ? 'Could not create quotation.' : 'Quotation created.')
                  if (!result.error) {
                    form.reset()
                    void load()
                  }
                }}
              >
                <input
                  aria-label="Amount in PKR"
                  name="amount"
                  type="number"
                  min="0"
                  max="9999999999.99"
                  step="0.01"
                  required
                  className={field}
                />
                <button className={button}>Add quotation</button>
              </form>
              <h3 className="text-lg">Private files</h3>
              <form
                className="flex flex-wrap gap-2"
                onSubmit={async (e) => {
                  e.preventDefault()
                  const form = e.currentTarget
                  const file = new FormData(form).get('file')
                  if (!(file instanceof File) || !file.size) return
                  const ext = (
                    {
                      'image/jpeg': 'jpg',
                      'image/png': 'png',
                      'image/webp': 'webp',
                      'application/pdf': 'pdf',
                    } as Record<string, string>
                  )[file.type]
                  if (!ext || file.size > 10485760) {
                    setNotice('Use a PDF or supported image up to 10 MB.')
                    return
                  }
                  const { error } = await supabase.storage
                    .from('crm-files')
                    .upload(`${row.id}/${crypto.randomUUID()}.${ext}`, file)
                  setNotice(error ? 'Upload failed.' : 'File uploaded.')
                  if (!error) {
                    form.reset()
                    void loadFiles(row.id)
                  }
                }}
              >
                <input
                  aria-label="Attachment"
                  name="file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  required
                />
                <button className={button}>Upload file</button>
              </form>
              {files.map((name) => (
                <div key={name} className="flex flex-wrap gap-3">
                  <button
                    className="underline"
                    onClick={async () => {
                      const { data, error } = await supabase.storage
                        .from('crm-files')
                        .download(`${row.id}/${name}`)
                      if (error) {
                        setNotice('Download failed.')
                        return
                      }
                      const url = URL.createObjectURL(data)
                      const link = document.createElement('a')
                      link.href = url
                      link.download = name
                      link.click()
                      setTimeout(() => URL.revokeObjectURL(url), 1000)
                    }}
                  >
                    {name}
                  </button>
                  <button
                    className="underline"
                    onClick={async () => {
                      if (!confirm('Delete this attachment?')) return
                      const { error } = await supabase.storage
                        .from('crm-files')
                        .remove([`${row.id}/${name}`])
                      setNotice(error ? 'Delete failed.' : 'Attachment deleted.')
                      if (!error) void loadFiles(row.id)
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </section>
          )}
        </div>
      )}
    </main>
  )
}
