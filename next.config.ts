import type { NextConfig } from 'next'

const previewOrigin = process.env.FIGMA_PUBLIC_URL

const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  allowedDevOrigins: previewOrigin ? [new URL(previewOrigin).hostname] : [],
  experimental: { cpus: 2 },
}

export default config
