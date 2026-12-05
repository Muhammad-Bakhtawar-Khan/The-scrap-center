# Scrap Center frontend

This project uses Next.js App Router, React, TypeScript, Tailwind CSS v4 and pnpm. Its public site is a static export in `out/`; do not add request-time handlers, server actions, credentials, or a database. The dev server is supervised by Figma Make; do not start a second dev server in Make.

- Public pages: `src/app/(frontend)/`.
- Local content and demo data: `src/content/`; legacy URL coverage is tracked in `docs/legacy-public-urls.json`.
- Assets: `public/`. Keep core visual assets and fonts local. Preserve the current brand, layout and responsive styles.
- Browser interactions belong in client components. Enquiries are local demo interactions only and must not transmit or persist personal details.
- Install with `pnpm install --frozen-lockfile`. Build with `pnpm build` (Next.js static export); the Make equivalent is `figma make verify-deploy`. Verify public URLs and navigation in the export before delivery.
