# Contentia

Multi-tenant headless CMS SaaS - structured content studio, visual page
builder, English + Arabic (RTL) localization, and a published-only delivery
API. Built from the Modern Headless CMS blueprint (24 Dec 2026).

## Run it (demo mode, zero config)

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Demo login (prefilled on the login page): `demo@contentia.app` / `demo1234`
Also seeded: `editor@contentia.app`, `publisher@contentia.app`,
`viewer@contentia.app` (same password) and a demo delivery key
`cms_demo_contentia_delivery_key_0001`.

**Demo mode honesty:** with no `DATABASE_URL`, data lives in memory, resets
on restart, and is NOT production. The studio shows a banner saying so.

## Production mode

Set `DATABASE_URL` (PostgreSQL, e.g. Supabase), apply migrations
(`db/migrations/`, generated with `pnpm db:generate`), set `CRON_SECRET`,
and schedule `pnpm worker` (scheduled publishing + webhook outbox).
See `.env.example`.

## Verify

```bash
pnpm typecheck
pnpm lint
pnpm test       # tenant isolation, permissions, draft leak, keys, webhooks...
pnpm build
```

## What works in v1

- Landing page EN/AR with pricing (Free / Pro $9 per seat / Business $99
  per project). Billing via Paddle is **not wired yet** - no fake checkout.
- Auth: email/password (scrypt hashes), httpOnly session cookie.
- Organizations, projects, production/development environments, memberships
  with owner/admin/developer/editor/publisher/viewer roles. Every server
  operation permission-checked, deny by default; cross-tenant IDs return 404.
- Schema engine: document types as validated data (never eval), fields
  text/textarea/number/boolean/date/slug/select/reference/richText/image/
  sections, required/unique/localized flags, schema versioning, removing a
  field that holds data is blocked.
- Rich text v1 = structured paragraphs (JSON array), localized per field.
- Studio: search/filter content list, schema-generated editor with EN/AR
  inputs, save state, draft vs published, version history + restore.
- Publishing: published snapshot separate from draft (editing a draft never
  changes delivery), unpublish, scheduled publishing via worker endpoint.
- Delivery API: published content only, API keys hashed at rest, shown once,
  scoped to project+environment, revocable. `?type=&slug=&locale=ar`.
- Visual page builder: registered sections only (hero, feature grid,
  testimonial, CTA, text), reorder/duplicate/remove, inspector, responsive
  desktop/tablet/mobile draft preview. Unsafe URLs rejected.
- Media library: upload (5MB verified against the actual payload, exact
  type allowlist - no SVG), alt text, usage-checked
  delete. Storage adapter interface: demo-local adapter in demo mode;
  S3-compatible config exists but signed uploads are the next media step and
  fail loudly if selected before then.
- Webhooks: HMAC-SHA256 signed, secret shown once at creation (masked in
  lists), public http(s) targets only, outbox queue, exponential backoff,
  max 5 attempts, delivery history in the studio.
- Localization: per-field EN/AR values with fallback in delivery; full RTL
  studio and landing toggle.
- Audit log for auth, membership, schema, publish, API key, asset events.
- OpenAPI: `/api/openapi.json` and a human page at `/docs/api`.

## Honest stubs / next phases

1. Billing (Paddle checkout + plan limits enforcement).
2. S3 signed uploads + image variants/CDN; media usage tracking by ID in
   image fields.
3. Postgres repository writes are transactional replace-per-collection in
   this phase (correct at early scale); row-level upserts before large
   tenants. RLS as defense-in-depth.
4. Review/approval workflow states, comments, presence.
5. Email invitations (members must sign up first today), password reset,
   OAuth/SSO.
6. GraphQL delivery API, full-text search engine, rate limiting on delivery.
7. Deployment (Vercel + managed Postgres + cron worker) - not deployed yet.

## Architecture

One Next.js App Router modular monolith: Studio + management API + delivery
API. Domain logic in `src/lib/service.ts` (permission + tenant checks),
types/permissions/schema validation in `src/lib/core.ts`, repository
interface with in-memory demo and Drizzle/Postgres implementations
(`src/server/`). Branding lives in `src/lib/brand.ts` - rename in one edit.
See `docs/decisions/ADR-001-architecture.md`.
