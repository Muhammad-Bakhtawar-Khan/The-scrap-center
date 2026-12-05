# Initial import setup

`figma make verify-bootstrap` passed preflight, toolchain setup, and dependency
installation, but the development server returned HTTP 500 for `/`.
Next.js could not parse the incomplete storage plugin configuration in
`src/lib/standalone-payload.ts` (reported at line 39). The module is compiled
through `src/payload.config.ts` even when the managed Make backend is selected.

Restore the intended standalone storage configuration from a known-good
revision before rerunning bootstrap. This app-source repair is outside initial
setup. Once bootstrap passes, run `figma make verify-deploy` followed by
`figma make verify-deploy-preview`; keep the existing Next.js `.next` output
and `aws/lambda/nextjs` adapter.
