# ADR-001: Modular monolith, repository interface, demo mode

Status: accepted (24 Dec 2026)

## Decision
One Next.js App Router application hosts the Studio, management API,
delivery API and preview. Domain rules and RBAC live in a service layer;
persistence sits behind a Repository interface with two implementations:
in-memory demo (seeded, labeled, resets on restart) and Drizzle/PostgreSQL
(explicit tenant scope columns + validated JSONB entities, generated
migrations). Webhooks and scheduled publishing run through an outbox +
worker endpoint protected by CRON_SECRET.

## Why
Same-origin auth cookies and draft preview are simpler and safer in one
app; a separate API service adds CORS/token plumbing without a scaling
need yet. The repository interface keeps demo honesty (never fake
production) while making the Postgres path real from day one.

## Consequences
- Postgres writes are transactional replace-per-collection in v1; row-level
  upserts are required before large tenants.
- Arabic/RTL localization is a v1 differentiator, modeled per-field.
- Billing (Paddle) and S3 signed uploads are explicit later phases.
