import { randomBytes } from "node:crypto";
import {
  ApiKey, Asset, AuditEvent, CmsDocument, CmsError, DocumentType, FieldDef, Membership,
  Organization, Permission, Project, ROLE_PERMISSIONS, Role, State, User, Webhook,
  documentTypeInput, emptyState, hashPassword, hashToken, id, localizeData, now, signWebhook,
  slugify, validateSections, verifyPassword,
} from "./core";

export interface Repository {
  load(): Promise<State | null>;
  save(state: State): Promise<void>;
  readonly mode: "demo" | "postgres";
}
export class InMemoryRepository implements Repository {
  readonly mode = "demo" as const;
  private state: State | null = null;
  async load() { return this.state; }
  async save(state: State) { this.state = state; }
}

// Webhook targets must be public http(s) URLs. Literal private, loopback,
// link-local (incl. cloud metadata), and reserved addresses are rejected,
// as are embedded credentials. DNS names that resolve to private addresses
// still need resolver-level checks before production use.
function assertPublicWebhookUrl(raw: string): void {
  let url: URL;
  try { url = new URL(raw); } catch { throw new CmsError(422, "webhook url must be a valid http(s) URL"); }
  if (url.protocol !== "http:" && url.protocol !== "https:")
    throw new CmsError(422, "webhook url must be http(s)");
  if (url.username || url.password)
    throw new CmsError(422, "webhook url must not contain credentials");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  const privateIpv4 = !!ipv4 && (() => {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254)
      || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
      || (a === 100 && b >= 64 && b <= 127) || a >= 240;
  })();
  const privateIpv6 = host === "::1" || host === "::" || /^fe[89ab]/.test(host) || /^f[cd]/.test(host);
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || privateIpv4 || privateIpv6)
    throw new CmsError(422, "webhook url must point to a public address");
}

// Max-based, not length-based: after history truncation to 50 entries,
// length + 1 would repeat version numbers and break restore-by-version.
const nextVersion = (doc: CmsDocument) => doc.versions.reduce((max, v) => Math.max(max, v.version), 0) + 1;

const publicUser = (u: User) => ({ id: u.id, email: u.email, name: u.name, createdAt: u.createdAt });

// Lazily built so unknown-email logins pay the same scrypt cost as real
// ones; otherwise response timing reveals which emails are registered.
let dummyPasswordHash: string | null = null;
const getDummyPasswordHash = () => (dummyPasswordHash ??= hashPassword(randomBytes(16).toString("hex")));

export class CmsService {
  state: State;
  constructor(private repo: Repository, initial?: State) { this.state = initial ?? emptyState(); }
  get mode() { return this.repo.mode; }
  async persist() { await this.repo.save(this.state); }

  audit(action: string, actorId: string | null, projectId: string | null, resource: string, organizationId: string | null = null) {
    const e: AuditEvent = { id: id("aud"), projectId, organizationId, actorId, action, resource, createdAt: now() };
    this.state.audit.unshift(e);
    this.state.audit = this.state.audit.slice(0, 500);
  }

  // ---- auth ----
  signup(email: string, name: string, password: string) {
    email = email.toLowerCase().trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new CmsError(422, "invalid email");
    if (password.length < 8) throw new CmsError(422, "password must be at least 8 characters");
    if (password.length > 1024) throw new CmsError(422, "password is too long");
    if (this.state.users.some((u) => u.email === email)) throw new CmsError(409, "email already registered");
    const user: User = { id: id("usr"), email, name: name.trim() || email.split("@")[0]!, passwordHash: hashPassword(password), createdAt: now() };
    this.state.users.push(user);
    this.audit("auth.signup", user.id, null, user.email);
    return { user: publicUser(user), token: this.createSession(user.id) };
  }
  login(email: string, password: string) {
    const user = this.state.users.find((u) => u.email === email.toLowerCase().trim());
    const passwordOk = password.length <= 1024
      && verifyPassword(password, user?.passwordHash ?? getDummyPasswordHash());
    if (!user || !passwordOk) throw new CmsError(401, "invalid email or password");
    this.audit("auth.login", user.id, null, user.email);
    return { user: publicUser(user), token: this.createSession(user.id) };
  }
  createSession(userId: string) {
    this.state.sessions = this.state.sessions.filter((x) => x.expiresAt > now());
    const token = randomBytes(32).toString("hex");
    this.state.sessions.push({ id: id("ses"), userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 30 * 864e5).toISOString() });
    return token;
  }
  userForToken(token: string | undefined): User {
    if (!token) throw new CmsError(401, "not signed in");
    const s = this.state.sessions.find((x) => x.tokenHash === hashToken(token) && x.expiresAt > now());
    const user = s && this.state.users.find((u) => u.id === s.userId);
    if (!user) throw new CmsError(401, "session expired");
    return user;
  }
  logout(token: string | undefined) {
    if (token) this.state.sessions = this.state.sessions.filter((s) => s.tokenHash !== hashToken(token));
  }

  // ---- organizations / projects / membership ----
  createOrganization(user: User, name: string): Organization {
    const org: Organization = { id: id("org"), name: name.trim(), slug: slugify(name) + "-" + randomBytes(2).toString("hex"), ownerId: user.id, plan: "free", createdAt: now() };
    if (!org.name) throw new CmsError(422, "organization name required");
    this.state.organizations.push(org);
    this.audit("organization.created", user.id, null, org.name, org.id);
    return org;
  }
  organizationsFor(user: User) {
    const projectOrgIds = new Set(this.state.memberships.filter((m) => m.userId === user.id)
      .map((m) => this.state.projects.find((p) => p.id === m.projectId)?.organizationId));
    return this.state.organizations.filter((o) => o.ownerId === user.id || projectOrgIds.has(o.id));
  }
  createProject(user: User, organizationId: string, name: string): Project {
    const org = this.state.organizations.find((o) => o.id === organizationId);
    if (!org || org.ownerId !== user.id) throw new CmsError(404, "organization not found");
    const project: Project = { id: id("prj"), organizationId, name: name.trim(), slug: slugify(name), defaultLocale: "en", locales: ["en", "ar"], createdAt: now() };
    if (!project.name) throw new CmsError(422, "project name required");
    this.state.projects.push(project);
    this.state.environments.push(
      { id: id("env"), projectId: project.id, name: "Production", key: "production" },
      { id: id("env"), projectId: project.id, name: "Development", key: "development" },
    );
    this.state.memberships.push({ id: id("mem"), projectId: project.id, userId: user.id, role: "owner" });
    this.audit("project.created", user.id, project.id, project.name, organizationId);
    return project;
  }
  projectsFor(user: User) {
    const ids = new Set(this.state.memberships.filter((m) => m.userId === user.id).map((m) => m.projectId));
    return this.state.projects.filter((p) => ids.has(p.id)).map((p) => ({
      ...p, role: this.membership(p.id, user.id)?.role,
      environments: this.state.environments.filter((e) => e.projectId === p.id),
    }));
  }
  membership(projectId: string, userId: string): Membership | undefined {
    return this.state.memberships.find((m) => m.projectId === projectId && m.userId === userId);
  }
  // Deny by default; cross-tenant access returns 404 so existence is not leaked.
  require(user: User, projectId: string, permission: Permission): { project: Project; role: Role } {
    const project = this.state.projects.find((p) => p.id === projectId);
    const m = project && this.membership(projectId, user.id);
    if (!project || !m) throw new CmsError(404, "project not found");
    if (!ROLE_PERMISSIONS[m.role].includes(permission)) throw new CmsError(403, `role ${m.role} cannot ${permission}`);
    return { project, role: m.role };
  }
  addMember(user: User, projectId: string, email: string, role: Role) {
    this.require(user, projectId, "members:manage");
    const target = this.state.users.find((u) => u.email === email.toLowerCase().trim());
    if (!target) throw new CmsError(404, "no Contentia user with that email yet - ask them to sign up first");
    if (role === "owner") throw new CmsError(422, "owner role cannot be granted here");
    if (target.id === user.id) throw new CmsError(422, "you cannot change your own role");
    const existing = this.membership(projectId, target.id);
    if (existing?.role === "owner") throw new CmsError(422, "the project owner role cannot be changed here");
    if (existing) existing.role = role;
    else this.state.memberships.push({ id: id("mem"), projectId, userId: target.id, role });
    this.audit("member.added", user.id, projectId, `${target.email} as ${role}`);
    return { email: target.email, role };
  }
  members(user: User, projectId: string) {
    this.require(user, projectId, "project:read");
    return this.state.memberships.filter((m) => m.projectId === projectId).map((m) => {
      const u = this.state.users.find((x) => x.id === m.userId);
      return { userId: m.userId, email: u?.email, name: u?.name, role: m.role };
    });
  }

  // ---- schema engine ----
  createDocumentType(user: User, projectId: string, input: unknown): DocumentType {
    this.require(user, projectId, "schema:write");
    const parsed = documentTypeInput.safeParse(input);
    if (!parsed.success) throw new CmsError(422, parsed.error.issues.map((i) => i.message).join("; "));
    if (this.state.documentTypes.some((t) => t.projectId === projectId && t.name === parsed.data.name))
      throw new CmsError(409, `document type ${parsed.data.name} already exists`);
    const dt: DocumentType = { id: id("typ"), projectId, name: parsed.data.name, title: parsed.data.title, fields: parsed.data.fields as FieldDef[], schemaVersion: 1, createdAt: now(), updatedAt: now() };
    this.state.documentTypes.push(dt);
    this.audit("schema.created", user.id, projectId, dt.name);
    return dt;
  }
  updateDocumentType(user: User, projectId: string, typeName: string, input: unknown): DocumentType {
    this.require(user, projectId, "schema:write");
    const dt = this.state.documentTypes.find((t) => t.projectId === projectId && t.name === typeName);
    if (!dt) throw new CmsError(404, "document type not found");
    const parsed = documentTypeInput.safeParse(input);
    if (!parsed.success) throw new CmsError(422, parsed.error.issues.map((i) => i.message).join("; "));
    if (parsed.data.name !== typeName) throw new CmsError(422, "document type rename is not supported");
    // Safe evolution: removing a field that holds data is blocked, never
    // silent. Published snapshots count too, not just drafts.
    const removed = dt.fields.filter((f) => !parsed.data.fields.some((n) => n.name === f.name));
    for (const f of removed) {
      const holds = (data: Record<string, unknown> | null) => !!data && data[f.name] !== undefined && data[f.name] !== "";
      const inUse = this.state.documents.some((d) => d.projectId === projectId && d.typeName === typeName && (holds(d.draftData) || holds(d.publishedData)));
      if (inUse) throw new CmsError(422, `field ${f.name} contains data and cannot be removed`);
    }
    dt.fields = parsed.data.fields as FieldDef[]; dt.title = parsed.data.title;
    dt.schemaVersion += 1; dt.updatedAt = now();
    this.audit("schema.updated", user.id, projectId, `${dt.name} v${dt.schemaVersion}`);
    return dt;
  }
  documentTypes(user: User, projectId: string) {
    this.require(user, projectId, "schema:read");
    return this.state.documentTypes.filter((t) => t.projectId === projectId);
  }
  typeFor(projectId: string, typeName: string): DocumentType {
    const dt = this.state.documentTypes.find((t) => t.projectId === projectId && t.name === typeName);
    if (!dt) throw new CmsError(422, `unknown document type ${typeName}`);
    return dt;
  }

  validateData(projectId: string, dt: DocumentType, data: Record<string, unknown>, selfId?: string) {
    const errors: string[] = [];
    for (const f of dt.fields) {
      const raw = data[f.name];
      const values = f.localized && raw && typeof raw === "object" ? Object.values(raw as Record<string, unknown>) : [raw];
      const present = values.some((v) => v !== undefined && v !== null && v !== "");
      if (f.required && !present) { errors.push(`${f.title} is required`); continue; }
      if (!present) continue;
      for (const v of values) {
        if (v === undefined || v === null || v === "") continue;
        if (["text", "textarea", "slug", "date", "image"].includes(f.type) && typeof v !== "string") errors.push(`${f.title} must be text`);
        if (f.type === "slug" && typeof v === "string" && !/^[a-z0-9\u0600-\u06FF]+(?:-[a-z0-9\u0600-\u06FF]+)*$/.test(v)) errors.push(`${f.title} must be a valid slug`);
        if (f.type === "number" && typeof v !== "number") errors.push(`${f.title} must be a number`);
        if (f.type === "boolean" && typeof v !== "boolean") errors.push(`${f.title} must be true/false`);
        if (f.type === "select" && (typeof v !== "string" || !(f.options ?? []).includes(v))) errors.push(`${f.title} must be one of: ${(f.options ?? []).join(", ")}`);
        if (f.type === "date" && typeof v === "string" && Number.isNaN(Date.parse(v))) errors.push(`${f.title} must be a valid date`);
        if (f.type === "number" && typeof v === "number" && !Number.isFinite(v)) errors.push(`${f.title} must be a number`);
        if (f.type === "image" && typeof v === "string" && /^\s*(javascript:|data:text\/html)/i.test(v)) errors.push(`${f.title} has an unsafe URL`);
        if (f.type === "reference") {
          const ref = this.state.documents.find((d) => d.id === v && d.projectId === projectId);
          if (!ref || !(f.referenceTo ?? []).includes(ref.typeName)) errors.push(`${f.title} must reference a ${(f.referenceTo ?? []).join("/")} document in this project`);
        }
        if (f.type === "richText" && !(typeof v === "string" || (Array.isArray(v) && v.every((item) => typeof item === "string")))) errors.push(`${f.title} must be structured paragraphs`);
        if (f.type === "sections") { try { validateSections(v); } catch (e) { errors.push((e as Error).message); } }
      }
      if (f.unique || f.type === "slug") {
        const mine = JSON.stringify(raw);
        const clash = this.state.documents.some((d) => d.projectId === projectId && d.typeName === dt.name && d.id !== selfId && JSON.stringify(d.draftData[f.name]) === mine);
        if (clash) errors.push(`${f.title} must be unique in ${dt.title}`);
      }
    }
    if (errors.length) throw new CmsError(422, errors.join("; "));
  }

  requireEnvironment(projectId: string, environmentKey: string) {
    if (!this.state.environments.some((e) => e.projectId === projectId && e.key === environmentKey))
      throw new CmsError(422, `unknown environment ${environmentKey} for this project`);
  }

  // ---- documents ----
  createDocument(user: User, projectId: string, typeName: string, data: Record<string, unknown>, environmentKey = "production"): CmsDocument {
    this.require(user, projectId, "content:write");
    this.requireEnvironment(projectId, environmentKey);
    const dt = this.typeFor(projectId, typeName);
    this.validateData(projectId, dt, data);
    const doc: CmsDocument = {
      id: id("doc"), projectId, environmentKey, typeName, draftData: data, publishedData: null,
      status: "draft", scheduledAt: null, publishedAt: null,
      versions: [{ version: 1, data, savedBy: user.id, savedAt: now(), note: "created" }],
      createdBy: user.id, updatedBy: user.id, createdAt: now(), updatedAt: now(),
    };
    this.state.documents.push(doc);
    this.audit("document.created", user.id, projectId, `${typeName}/${doc.id}`);
    this.enqueue(projectId, "document.created", { documentId: doc.id, type: typeName });
    return doc;
  }
  listDocuments(user: User, projectId: string, q = "", typeName = "", status = "") {
    this.require(user, projectId, "content:read");
    return this.state.documents.filter((d) => d.projectId === projectId)
      .filter((d) => !typeName || d.typeName === typeName)
      .filter((d) => !status || d.status === status)
      .filter((d) => !q || JSON.stringify(d.draftData).toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  docFor(user: User, documentId: string, permission: Permission): CmsDocument {
    const doc = this.state.documents.find((d) => d.id === documentId);
    if (!doc) throw new CmsError(404, "document not found");
    this.require(user, doc.projectId, permission); // 404 for other tenants, 403 for wrong role
    return doc;
  }
  updateDocument(user: User, documentId: string, data: Record<string, unknown>): CmsDocument {
    const doc = this.docFor(user, documentId, "content:write");
    const dt = this.typeFor(doc.projectId, doc.typeName);
    this.validateData(doc.projectId, dt, data, doc.id);
    doc.draftData = data; doc.updatedBy = user.id; doc.updatedAt = now();
    if (doc.status === "published") doc.status = "draft"; // unpublished changes exist; published snapshot untouched
    doc.versions.push({ version: nextVersion(doc), data, savedBy: user.id, savedAt: now(), note: "draft saved" });
    doc.versions = doc.versions.slice(-50);
    this.audit("document.updated", user.id, doc.projectId, `${doc.typeName}/${doc.id}`);
    this.enqueue(doc.projectId, "document.updated", { documentId: doc.id, type: doc.typeName });
    return doc;
  }
  publish(user: User, documentId: string, scheduledAt?: string | null): CmsDocument {
    const doc = this.docFor(user, documentId, "content:publish");
    const dt = this.typeFor(doc.projectId, doc.typeName);
    this.validateData(doc.projectId, dt, doc.draftData, doc.id);
    if (scheduledAt) {
      const when = new Date(scheduledAt);
      if (Number.isNaN(when.getTime())) throw new CmsError(422, "scheduledAt must be a valid date");
      if (when.toISOString() > now()) {
        doc.status = "scheduled"; doc.scheduledAt = when.toISOString();
        this.audit("document.scheduled", user.id, doc.projectId, `${doc.typeName}/${doc.id} at ${doc.scheduledAt}`);
        return doc;
      }
    }
    this.applyPublish(doc, user.id);
    return doc;
  }
  applyPublish(doc: CmsDocument, actorId: string | null) {
    doc.publishedData = JSON.parse(JSON.stringify(doc.draftData)) as Record<string, unknown>;
    doc.status = "published"; doc.publishedAt = now(); doc.scheduledAt = null; doc.updatedAt = now();
    doc.versions.push({ version: nextVersion(doc), data: doc.publishedData, savedBy: actorId ?? "system", savedAt: now(), note: "published" });
    doc.versions = doc.versions.slice(-50);
    this.audit("document.published", actorId, doc.projectId, `${doc.typeName}/${doc.id}`);
    this.enqueue(doc.projectId, "document.published", { documentId: doc.id, type: doc.typeName });
  }
  unpublish(user: User, documentId: string): CmsDocument {
    const doc = this.docFor(user, documentId, "content:publish");
    doc.publishedData = null; doc.status = "draft"; doc.publishedAt = null; doc.scheduledAt = null; doc.updatedAt = now();
    this.audit("document.unpublished", user.id, doc.projectId, `${doc.typeName}/${doc.id}`);
    this.enqueue(doc.projectId, "document.unpublished", { documentId: doc.id, type: doc.typeName });
    return doc;
  }
  deleteDocument(user: User, documentId: string) {
    const doc = this.docFor(user, documentId, "content:delete");
    this.state.documents = this.state.documents.filter((d) => d.id !== doc.id);
    this.audit("document.deleted", user.id, doc.projectId, `${doc.typeName}/${doc.id}`);
    this.enqueue(doc.projectId, "document.deleted", { documentId: doc.id, type: doc.typeName });
  }
  restoreVersion(user: User, documentId: string, version: number): CmsDocument {
    const doc = this.docFor(user, documentId, "content:write");
    const v = doc.versions.find((x) => x.version === version);
    if (!v) throw new CmsError(404, "version not found");
    return this.updateDocument(user, documentId, JSON.parse(JSON.stringify(v.data)) as Record<string, unknown>);
  }

  // ---- API keys + delivery ----
  createApiKey(user: User, projectId: string, name: string, environmentKey = "production") {
    this.require(user, projectId, "api_keys:manage");
    this.requireEnvironment(projectId, environmentKey);
    const raw = "cms_" + randomBytes(24).toString("hex");
    const key: ApiKey = { id: id("key"), projectId, environmentKey, name: name || "Delivery key", keyHash: hashToken(raw), prefix: raw.slice(0, 12), createdBy: user.id, createdAt: now(), revokedAt: null, lastUsedAt: null };
    this.state.apiKeys.push(key);
    this.audit("api_key.created", user.id, projectId, key.name);
    return { ...key, keyHash: undefined, rawKey: raw }; // raw shown once
  }
  listApiKeys(user: User, projectId: string) {
    this.require(user, projectId, "api_keys:manage");
    return this.state.apiKeys.filter((k) => k.projectId === projectId).map(({ keyHash: _h, ...rest }) => rest);
  }
  revokeApiKey(user: User, keyId: string) {
    const key = this.state.apiKeys.find((k) => k.id === keyId);
    if (!key) throw new CmsError(404, "api key not found");
    this.require(user, key.projectId, "api_keys:manage");
    key.revokedAt = now();
    this.audit("api_key.revoked", user.id, key.projectId, key.name);
    return { revoked: true };
  }
  delivery(rawKey: string | undefined, projectId: string, environmentKey: string, opts: { type?: string; slug?: string; locale?: string } = {}) {
    if (!rawKey) throw new CmsError(401, "api key required");
    const key = this.state.apiKeys.find((k) => k.keyHash === hashToken(rawKey) && !k.revokedAt);
    if (!key || key.projectId !== projectId || key.environmentKey !== environmentKey)
      throw new CmsError(401, "invalid api key for this project/environment");
    key.lastUsedAt = now();
    const project = this.state.projects.find((p) => p.id === projectId);
    const locale = opts.locale && project?.locales.includes(opts.locale) ? opts.locale : (project?.defaultLocale ?? "en");
    return this.state.documents
      .filter((d) => d.projectId === projectId && d.environmentKey === environmentKey && d.publishedData !== null)
      .filter((d) => !opts.type || d.typeName === opts.type)
      .map((d) => {
        const dt = this.state.documentTypes.find((t) => t.projectId === projectId && t.name === d.typeName);
        const data = dt ? localizeData(d.publishedData!, dt.fields, locale) : d.publishedData!;
        return { id: d.id, type: d.typeName, locale, publishedAt: d.publishedAt, data };
      })
      .filter((d) => !opts.slug || d.data.slug === opts.slug);
  }

  // ---- media ----
  addAsset(user: User, projectId: string, input: { filename: string; mimeType: string; size: number; altText?: string; url: string; storage: "demo-local" | "s3" }): Asset {
    this.require(user, projectId, "assets:write");
    if (!Number.isFinite(input.size) || input.size <= 0) throw new CmsError(422, "file size is invalid");
    if (input.size > 5 * 1024 * 1024) throw new CmsError(422, "file too large (5MB limit in this phase)");
    // Exact allowlist: image/svg+xml is scriptable and must not be stored
    // and later rendered as an image/document URL.
    const allowed = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif", "application/pdf", "text/plain"];
    if (!allowed.includes(input.mimeType)) throw new CmsError(422, "file type not allowed");
    if (input.url.startsWith("data:")) {
      // The claimed size/mime are client-supplied; verify both against the
      // actual payload so the 5MB cap cannot be bypassed by lying.
      const match = /^data:([^;,]+)(;base64)?,/.exec(input.url);
      if (!match || match[1] !== input.mimeType) throw new CmsError(422, "file data does not match its declared type");
      const payload = input.url.slice(match[0].length);
      const decodedBytes = match[2] ? Math.floor(payload.length * 3 / 4) : payload.length;
      if (decodedBytes > 5 * 1024 * 1024) throw new CmsError(422, "file too large (5MB limit in this phase)");
    } else if (!input.url.startsWith("https://")) {
      throw new CmsError(422, "asset url must be a data URL or https URL");
    }
    const asset: Asset = { id: id("ast"), projectId, filename: input.filename.replace(/[^\w.\- ]/g, "_"), mimeType: input.mimeType, size: input.size, altText: input.altText ?? "", url: input.url, storage: input.storage, createdBy: user.id, createdAt: now() };
    this.state.assets.unshift(asset);
    this.audit("asset.created", user.id, projectId, asset.filename);
    this.enqueue(projectId, "asset.created", { assetId: asset.id });
    return asset;
  }
  listAssets(user: User, projectId: string) {
    this.require(user, projectId, "assets:read");
    return this.state.assets.filter((a) => a.projectId === projectId);
  }
  deleteAsset(user: User, assetId: string) {
    const asset = this.state.assets.find((a) => a.id === assetId);
    if (!asset) throw new CmsError(404, "asset not found");
    this.require(user, asset.projectId, "assets:write");
    const inUse = this.state.documents.some((d) => d.projectId === asset.projectId
      && (JSON.stringify(d.draftData).includes(asset.id) || JSON.stringify(d.publishedData ?? {}).includes(asset.id)));
    if (inUse) throw new CmsError(409, "asset is used by content and cannot be deleted");
    this.state.assets = this.state.assets.filter((a) => a.id !== assetId);
    this.audit("asset.deleted", user.id, asset.projectId, asset.filename);
  }

  // ---- webhooks + outbox ----
  createWebhook(user: User, projectId: string, url: string, events: string[]): Webhook {
    this.require(user, projectId, "webhooks:manage");
    assertPublicWebhookUrl(url);
    const hook: Webhook = { id: id("whk"), projectId, url, events: events.length ? events : ["document.published"], secret: "whsec_" + randomBytes(18).toString("hex"), active: true, createdAt: now() };
    this.state.webhooks.push(hook);
    this.audit("webhook.created", user.id, projectId, url);
    return hook;
  }
  listWebhooks(user: User, projectId: string) {
    this.require(user, projectId, "webhooks:manage");
    // Secret is returned once, at creation; lists only show a masked tail.
    const webhooks = this.state.webhooks.filter((w) => w.projectId === projectId)
      .map((w) => ({ ...w, secret: `whsec_••••${w.secret.slice(-4)}` }));
    return { webhooks, outbox: this.state.outbox.filter((j) => j.projectId === projectId).slice(0, 50) };
  }
  enqueue(projectId: string, event: string, payload: Record<string, unknown>) {
    for (const hook of this.state.webhooks.filter((w) => w.projectId === projectId && w.active && w.events.includes(event))) {
      this.state.outbox.unshift({ id: id("job"), projectId, webhookId: hook.id, event, payload, status: "pending", attempts: 0, nextAttemptAt: now(), lastError: null, createdAt: now() });
    }
    this.state.outbox = this.state.outbox.slice(0, 500);
  }
  async processOutbox(fetchFn: typeof fetch = fetch): Promise<{ delivered: number; failed: number; retried: number }> {
    let delivered = 0, failed = 0, retried = 0;
    for (const job of this.state.outbox.filter((j) => j.status === "pending" && j.nextAttemptAt <= now())) {
      const hook = this.state.webhooks.find((w) => w.id === job.webhookId);
      if (!hook) { job.status = "failed"; job.lastError = "webhook deleted"; failed++; continue; }
      const body = JSON.stringify({ id: job.id, event: job.event, createdAt: job.createdAt, data: job.payload });
      job.attempts += 1;
      try {
        const res = await fetchFn(hook.url, { method: "POST", redirect: "error", headers: { "content-type": "application/json", "x-contentia-event": job.event, "x-contentia-signature": signWebhook(hook.secret, body) }, body, signal: AbortSignal.timeout(5000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        job.status = "delivered"; job.lastError = null; delivered++;
      } catch (e) {
        job.lastError = (e as Error).message;
        if (job.attempts >= 5) { job.status = "failed"; failed++; }
        else { job.nextAttemptAt = new Date(Date.now() + Math.min(3600, 30 * 2 ** job.attempts) * 1000).toISOString(); retried++; }
      }
    }
    return { delivered, failed, retried };
  }

  // ---- scheduled publishing + audit ----
  runScheduled(): number {
    let count = 0;
    for (const doc of this.state.documents.filter((d) => d.status === "scheduled" && d.scheduledAt && d.scheduledAt <= now())) {
      this.applyPublish(doc, null); count++;
    }
    return count;
  }
  auditLog(user: User, projectId: string) {
    this.require(user, projectId, "audit:read");
    return this.state.audit.filter((a) => a.projectId === projectId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 100);
  }
  projectDetail(user: User, projectId: string) {
    const { project, role } = this.require(user, projectId, "project:read");
    return {
      project, role,
      environments: this.state.environments.filter((e) => e.projectId === projectId),
      documentTypes: this.state.documentTypes.filter((t) => t.projectId === projectId),
      members: this.members(user, projectId),
      counts: {
        documents: this.state.documents.filter((d) => d.projectId === projectId).length,
        published: this.state.documents.filter((d) => d.projectId === projectId && d.publishedData).length,
        assets: this.state.assets.filter((a) => a.projectId === projectId).length,
      },
    };
  }
}
export { publicUser };
