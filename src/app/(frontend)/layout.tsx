import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './styles.css'
import { Header, Footer } from '@/components/SiteChrome'
import { siteURL } from '@/lib/site-content'

const title = 'Farooq & Sons Scrap Center | Scrap Buying & Collection in Karachi'
const description =
  'Explore scrap materials, learn how selling works, and try the demo scrap enquiry form.'

export const metadata: Metadata = {
  metadataBase: new URL(siteURL()),
  title,
  description,
  robots: { index: false, follow: true },
  icons: { icon: '/favicon-farooq.svg' },
  openGraph: { title, description },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0d130e] text-[#edf2e7] antialiased">
        <div id="root" tabIndex={-1}>
          <a className="figma-bypass-link" href="#main-content">
            Skip to content
          </a>
          <Header />
          {children}
          <Footer />
        </div>
      </body>
    </html>
  )
}
