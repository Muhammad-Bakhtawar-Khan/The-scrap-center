# Scrap Center

Next.js App Router, React, Tailwind CSS and pnpm. Keep public pages statically exported to `out/`. Browser interactions use Supabase Auth, RLS-protected PostgreSQL and private Storage. Do not put service-role keys in the application, and use synthetic records in Make.

Keep public URL coverage (`docs/legacy-public-urls.json`), brand, layout and responsive styles. CRM lives under `/crm`. Database changes belong in `supabase/migrations`; live application is a separate explicit operation. Install with `pnpm install --frozen-lockfile`; build with `pnpm build`, or `figma make verify-deploy` in Make.
