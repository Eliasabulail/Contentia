import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { FIELD_TYPES, SECTION_TYPES, type SectionType } from "./constants";
export { FIELD_TYPES, SECTION_TYPES, type FieldType, type SectionType } from "./constants";

export type Role = "owner" | "admin" | "developer" | "editor" | "publisher" | "viewer";
export type Permission =
  | "project:read" | "project:update" | "members:manage"
  | "schema:read" | "schema:write"
  | "content:read" | "content:write" | "content:publish" | "content:delete"
  | "assets:read" | "assets:write"
  | "api_keys:manage" | "webhooks:manage" | "audit:read";

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: ["project:read","project:update","members:manage","schema:read","schema:write","content:read","content:write","content:publish","content:delete","assets:read","assets:write","api_keys:manage","webhooks:manage","audit:read"],
  admin: ["project:read","project:update","members:manage","schema:read","schema:write","content:read","content:write","content:publish","content:delete","assets:read","assets:write","api_keys:manage","webhooks:manage","audit:read"],
  developer: ["project:read","schema:read","schema:write","content:read","content:write","assets:read","assets:write","api_keys:manage","webhooks:manage","audit:read"],
  editor: ["project:read","schema:read","content:read","content:write","assets:read","assets:write"],
  publisher: ["project:read","schema:read","content:read","content:write","content:publish","assets:read","assets:write"],
  viewer: ["project:read","schema:read","content:read","assets:read"],
};


export const fieldSchema = z.object({
  name: z.string().regex(/^[a-z][a-zA-Z0-9_]*$/, "field name must be camelCase identifier"),
  title: z.string().min(1).max(80),
  type: z.enum(FIELD_TYPES),
  required: z.boolean().optional().default(false),
  unique: z.boolean().optional().default(false),
  localized: z.boolean().optional().default(false),
  options: z.array(z.string().min(1)).optional(),
  referenceTo: z.array(z.string().min(1)).optional(),
  helpText: z.string().max(200).optional(),
}).superRefine((f, ctx) => {
  if (f.type === "select" && (!f.options || f.options.length === 0))
    ctx.addIssue({ code: "custom", message: `select field ${f.name} needs options` });
  if (f.type === "reference" && (!f.referenceTo || f.referenceTo.length === 0))
    ctx.addIssue({ code: "custom", message: `reference field ${f.name} needs referenceTo` });
});
export type FieldDef = z.infer<typeof fieldSchema>;

export const documentTypeInput = z.object({
  name: z.string().regex(/^[a-z][a-zA-Z0-9_]*$/),
  title: z.string().min(1).max(80),
  fields: z.array(fieldSchema).min(1).max(60),
}).superRefine((v, ctx) => {
  const names = v.fields.map((f) => f.name);
  if (new Set(names).size !== names.length)
    ctx.addIssue({ code: "custom", message: "duplicate field names" });
});

export interface User { id: string; email: string; name: string; passwordHash: string; createdAt: string }
export interface Session { id: string; userId: string; tokenHash: string; expiresAt: string }
export interface Organization { id: string; name: string; slug: string; ownerId: string; plan: "free" | "pro" | "business"; createdAt: string }
export interface Project { id: string; organizationId: string; name: string; slug: string; defaultLocale: string; locales: string[]; createdAt: string }
export interface Environment { id: string; projectId: string; name: string; key: string }
export interface Membership { id: string; projectId: string; userId: string; role: Role }
export interface DocumentType { id: string; projectId: string; name: string; title: string; fields: FieldDef[]; schemaVersion: number; createdAt: string; updatedAt: string }
export type DocStatus = "draft" | "published" | "scheduled";
export interface DocVersion { version: number; data: Record<string, unknown>; savedBy: string; savedAt: string; note: string }
export interface CmsDocument {
  id: string; projectId: string; environmentKey: string; typeName: string;
  draftData: Record<string, unknown>; publishedData: Record<string, unknown> | null;
  status: DocStatus; scheduledAt: string | null; publishedAt: string | null;
  versions: DocVersion[]; createdBy: string; updatedBy: string; createdAt: string; updatedAt: string;
}
export interface ApiKey { id: string; projectId: string; environmentKey: string; name: string; keyHash: string; prefix: string; createdBy: string; createdAt: string; revokedAt: string | null; lastUsedAt: string | null }
export interface Asset { id: string; projectId: string; filename: string; mimeType: string; size: number; altText: string; url: string; storage: "demo-local" | "s3"; createdBy: string; createdAt: string }
export interface Webhook { id: string; projectId: string; url: string; events: string[]; secret: string; active: boolean; createdAt: string }
export interface OutboxJob { id: string; projectId: string; webhookId: string; event: string; payload: Record<string, unknown>; status: "pending" | "delivered" | "failed"; attempts: number; nextAttemptAt: string; lastError: string | null; createdAt: string }
export interface AuditEvent { id: string; projectId: string | null; organizationId: string | null; actorId: string | null; action: string; resource: string; createdAt: string }

export interface State {
  users: User[]; sessions: Session[]; organizations: Organization[]; projects: Project[];
  environments: Environment[]; memberships: Membership[]; documentTypes: DocumentType[];
  documents: CmsDocument[]; apiKeys: ApiKey[]; assets: Asset[]; webhooks: Webhook[];
  outbox: OutboxJob[]; audit: AuditEvent[];
}
export const emptyState = (): State => ({ users: [], sessions: [], organizations: [], projects: [], environments: [], memberships: [], documentTypes: [], documents: [], apiKeys: [], assets: [], webhooks: [], outbox: [], audit: [] });

export class CmsError extends Error { constructor(public status: number, message: string) { super(message); } }
export const id = (p: string) => `${p}_${randomBytes(9).toString("hex")}`;
export const now = () => new Date().toISOString();
export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9\u0600-\u06FF]+/g, "-").replace(/^-+|-+$/g, "") || "item";
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}
export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}
export const signWebhook = (secret: string, body: string) =>
  "sha256=" + createHmac("sha256", secret).update(body).digest("hex");

export interface Section { _type: SectionType; [k: string]: unknown }

function assertNoUnsafeUrls(value: unknown, field: string): void {
  if (typeof value === "string") {
    if (/^\s*(javascript:|data:text\/html)/i.test(value))
      throw new CmsError(422, `unsafe URL in section field ${field}`);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) assertNoUnsafeUrls(item, field);
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) assertNoUnsafeUrls(v, k);
  }
}

export function validateSections(value: unknown): Section[] {
  if (!Array.isArray(value)) throw new CmsError(422, "sections must be an array");
  for (const s of value) {
    // hasOwn, not `in`: "constructor"/"toString"/"__proto__" are on the
    // prototype chain and must not pass as registered section types.
    if (!s || typeof s !== "object" || !("_type" in s) || !Object.hasOwn(SECTION_TYPES, String((s as Section)._type)))
      throw new CmsError(422, `unregistered section type: ${String((s as Section)?._type)}`);
    assertNoUnsafeUrls(s, "_type");
  }
  return value as Section[];
}

// Per-field localization: localized values are { en: ..., ar: ... }.
export function localizeValue(value: unknown, locale: string, fallback = "en"): unknown {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    if ("en" in obj || "ar" in obj) return obj[locale] ?? obj[fallback] ?? Object.values(obj)[0] ?? null;
  }
  return value;
}
export function localizeData(data: Record<string, unknown>, fields: FieldDef[], locale: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  // Schema fields only: keys outside the schema (stale fields, injected
  // extras) stay in the draft record but never reach the delivery API.
  for (const f of fields) if (f.name in data) out[f.name] = f.localized ? localizeValue(data[f.name], locale) : data[f.name];
  return out;
}
