// PostgreSQL schema (Drizzle). Scope columns are explicit for tenant
// filtering and indexing; the full entity is stored as validated JSONB.
// Run migrations with: pnpm db:generate (then apply with drizzle-kit migrate).
import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

const entity = (name: string) => pgTable(name, {
  id: text("id").primaryKey(),
  organizationId: text("organization_id"),
  projectId: text("project_id"),
  data: jsonb("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index(`${name}_project_idx`).on(t.projectId), index(`${name}_org_idx`).on(t.organizationId)]);

export const users = entity("users");
export const sessions = entity("sessions");
export const organizations = entity("organizations");
export const projects = entity("projects");
export const environments = entity("environments");
export const memberships = entity("memberships");
export const documentTypes = entity("document_types");
export const documents = entity("documents");
export const apiKeys = entity("api_keys");
export const assets = entity("assets");
export const webhooks = entity("webhooks");
export const outbox = entity("outbox_jobs");
export const auditEvents = entity("audit_events");
