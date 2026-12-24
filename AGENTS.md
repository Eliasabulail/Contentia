# Contentia - agent instructions

- Stack: Next.js 15.5.x (never 15.1.2, CVE-vulnerable), React 19, strict
  TypeScript, Tailwind 3, Zod, TanStack Query, Drizzle + PostgreSQL, Vitest.
- Plain code comments only. No AI attribution anywhere.
- Security rules: deny by default; permission-check every server operation;
  tenant-scope every query; cross-tenant IDs return 404; drafts must never
  reach the delivery API; API keys hashed at rest and shown once.
- Demo mode (no DATABASE_URL) must stay clearly labeled non-production.
  Never present demo data or unwired billing/storage as production.
- Before claiming done: pnpm typecheck, pnpm lint, pnpm test, pnpm build.
  Report exact results; never claim an unrun test passed.
- Schema changes: version them, never silently drop fields with data.
- Branding: src/lib/brand.ts only.
