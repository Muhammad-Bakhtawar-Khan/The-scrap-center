# Deploy the frontend

Use Node.js 24 and pnpm 10.34.3 (pinned in the repository). Run `pnpm install --frozen-lockfile` and `pnpm build`. The `out/` directory is the complete site, including HTML, JS, fonts, static images, and search and sitemap files. There is no runtime process to start.

- **Vercel:** Import the repository. The checked-in `vercel.json` uses a static project, runs `pnpm build`, and serves `out/`. Remove any conflicting build or output overrides from older projects.
- **Netlify:** Import the repository. `netlify.toml` sets `pnpm build` and `out/`. Alternatively, drop the `out/` folder into Netlify Drop. Do not enable a server adapter.
- **Figma Make:** `figma make verify-deploy` checks the static artifact without publishing.

No environment variables are required. `SITE_URL` is optional if you want to override the canonical origin used in generated metadata; the code also recognizes the host's automatic project URL when available. Demo content is marked `noindex` by default.

The legacy URL manifest and checked-in guide articles are preserved. `src/content/demo.json` supplies local examples in place of unavailable original records. Sample illustrations are not business photographs, and the site does not show live rates or fabricated reviews. To update the static content, edit the repository and rebuild. Existing external hosted records were not queried, migrated, or deleted.
