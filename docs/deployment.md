# Deploy the frontend

Use Node.js 24 and pnpm 10.34.3 (pinned in the repository). Run `pnpm install --frozen-lockfile` and `pnpm build`. The `out/` directory is the complete site, including HTML, JS, fonts, static images, and search and sitemap files. There is no runtime process to start.

- **Vercel:** Import the repository. The checked-in `vercel.json` uses a static project, runs `pnpm build`, and serves `out/`. Remove any conflicting build or output overrides from older projects.
- **Netlify:** Import the repository. `netlify.toml` sets `pnpm build` and `out/`. Alternatively, drop the `out/` folder into Netlify Drop. Do not enable a server adapter.
- **Figma Make:** `figma make verify-deploy` checks the static artifact without publishing.

No environment variables are required. `SITE_URL` is optional if you want to override the canonical origin used in generated metadata; the code also recognizes the host's automatic project URL when available. Demo content is marked `noindex` by default.

The legacy URL manifest and checked-in guide articles are preserved. `src/content/demo.json` supplies local examples in place of unavailable original records. Sample illustrations are not business photographs, and the site does not show live rates or fabricated reviews. To update the static content, edit the repository and rebuild. Existing external hosted records were not queried, migrated, or deleted.

## Supabase CRM rollout

The connected Make project supplies a public browser key. For Vercel, set
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the intended project. Never use a service-role key as a browser setting. The static export calls Supabase directly; it does not need Vercel Functions.

1. Review and apply `supabase/migrations/20261205000000_crm.sql` to a dedicated staging project through an authorized database connection or the Supabase SQL Editor.
2. Disable public signups for this staff-only login flow. Provision test Auth users in the Supabase Dashboard. In the SQL Editor, grant the intended user access with `insert into public.crm_staff (user_id, role) values ('<auth-user-uuid>', 'staff');`. Staff membership is administered in Supabase, not by browser writes. Both assigned roles can operate the CRM.
3. Run `supabase/tests/permissions.sql`; it rolls back the synthetic write. In the browser, test `/contact` and `/crm/`: submit a synthetic enquiry, sign in, edit status and notes, create a quotation, change its status, and upload, download and delete a synthetic file. Sign in as a user without staff membership and confirm all CRM reads and writes fail. Test with two staff sessions to validate realtime refresh. Do not use Make for real PII.
4. Before enabling real submissions, configure rate limiting/abuse protection for the public intake, account recovery and MFA policy, retention/deletion and backups; verify the same controls against production. The shared private bucket is staff-only, not a public upload endpoint.

### Legacy imports

No original data was migrated. Obtain an authorized export of Business, Content (including publication metadata and block/relationship IDs), Tags, Folders, Knowledge Questions, Scrap Rates, Gallery, Reviews, Enquiries, and Media/Enquiry Photos manifests and original files. Provide uploaded files separately with legacy record IDs and privacy classification; never put private attachments or account exports in Git. Map legacy customer, enquiry, and quotation identifiers to destination UUIDs using the migration's `legacy_id` fields. Provision Auth accounts by invitation; do not import password hashes into browser code. Editorial records and media editing are not yet migrated: public pages still use the checked-in static source, and require an editorial import and admin workflow before full CMS parity.
