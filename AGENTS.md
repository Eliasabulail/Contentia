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
- Component structure: every component lives in its own folder
  (`src/components/ComponentName/`, screens in `src/screens/ScreenName/`) with
  `index.tsx` (JSX only), `useComponentName.ts` (all state/effects/handlers,
  adapter and query calls, derived values; omitted only for zero-logic
  components like Logo and AuditTab), `ComponentName.styles.ts` (all Tailwind
  class strings, semantically named; omitted only when a component has no
  classes, like StudioScreen), plus `ComponentName.constants.ts` /
  `ComponentName.types.ts` when real constants or non-trivial types exist.
  Route pages under `src/app/` stay thin and render a screen. Server screens
  (HomeScreen, ApiDocsScreen) keep a plain `resolve*` resolver in their `use*.ts` file
  instead of a React hook so they are never client-ified. `src/app/layout.tsx`
  is the framework root layout (metadata + html/body, no classes) and stays
  as-is. Hooks call adapters; `index.tsx` never imports adapters or fetch.
