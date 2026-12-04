# Publish the Scrap Center public site

## Recommended: a static production deployment

The Vercel-ready folder contains rendered pages, public media, search indexes,
CSS and a small browser module. It does not ship Payload, `/admin`, private
media, historic enquiries, database access, or a server inquiry endpoint.
Both inquiry forms prepare a `wa.me` message in the browser. Visitors review it,
attach any photos, and send it in WhatsApp. Site search and the knowledge base
work from public data in the export and do not query the CMS after deployment.

The managed Make project still contains the original CMS records and upload
relationships. It is the source for updating and rebuilding the site; do not
remove it or erase the database as part of a public-host cutover. There is no
production admin login in the static output. Later edits to the original pages,
photos, FAQs or rates require another build, export and upload. New guides are
versioned in `src/content/scrap-guides/` and also require a rebuild.

### Production-folder build

Run from the connected Make project, using its existing managed environment.
`STATIC_MEDIA_ORIGIN` must be a working instance of the same app, with the same
public assets and knowledge base. Do not build from an empty database. The exporter
refuses to produce a snapshot missing any URL from `legacy-public-urls.json`.
The Make validation command runs a production build without publishing.
Move a previous `dist/scrapcenter-vercel` out of the way before regenerating.

```sh
figma make verify-deploy
STATIC_LAYOUT=vercel STATIC_INDEX=true \
STATIC_SITE_URL=https://scrapcenter.vercel.app \
STATIC_MEDIA_ORIGIN="http://localhost:${PORT:-3000}" \
pnpm export:static
```

1. From `dist/scrapcenter-vercel`, use an authenticated Vercel CLI (`vercel link`)
   to select the intended project. The artifact's own `vercel.json` uses no
   framework runtime, slashless clean URLs, and no app-level build command.
   Remove any conflicting dashboard build/output overrides for this static
   deployment; do not run `pnpm build` in the artifact folder.
2. Use `vercel --prod` from that folder after verifying project and domain
   ownership. Ensure the intended project owns `scrapcenter.vercel.app`.
   Deploying from the folder does not require pushing the source repository.
3. On the assigned domain, request `/`, `/contact`, `/scrap-guides`, an article,
   `/knowledge-base`, `/developer`, `/sitemap.xml` and `/robots.txt`. Verify a
   nonexistent URL and `/admin` return 404, and confirm the WhatsApp destination
   without sending a live test message unless authorised by the business.
4. Submit `https://scrapcenter.vercel.app/sitemap.xml` in the matching verified
   Search Console property. The sitemap includes only canonical indexable pages.
   The pre-existing review gate is unchanged for older pages. A reachable sitemap
   is not a guarantee of crawling, indexing or rankings.

### Netlify Drop and other file hosts

Omit `STATIC_LAYOUT=vercel` to create `dist/scrapcenter-static`. It uses directory
indexes. Upload the folder containing `index.html` to Netlify Drop or a file host;
do not upload `.next`. For GitHub Pages, include any repository base path in
`STATIC_SITE_URL`. Use the actual destination for correct canonical and asset
URLs. Leave `STATIC_INDEX` unset on test and mirror deployments to avoid duplicate
indexing. On the primary host only, use `STATIC_INDEX=true` and the final HTTPS
origin. The export applies the existing editorial eligibility rules independently
of the preview's global noindex setting.

### What remains in the source project

The Make production validation and preview continue using the existing managed
backend. The root Next.js host configuration from the previous deployment work
still describes the original full-stack source build, not this static artifact.
Use the exported artifact for a CMS-free public deployment. Do not transfer
private records, upload collections, service credentials or staff sessions to the
public folder. New text and FAQs are short decision guides, not rate feeds or
claims of collection availability. Confirm local services and current rates with
the business before changing those claims.
