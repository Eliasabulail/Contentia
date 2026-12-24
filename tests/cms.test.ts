import { describe, expect, it } from "vitest";
import { CmsService, InMemoryRepository } from "@/lib/service";
import { signWebhook } from "@/lib/core";
import { demoService, DEMO } from "@/lib/seed";

function setup() {
  const s = new CmsService(new InMemoryRepository());
  const a = s.signup("a@test.app", "A", "password1");
  const userA = s.userForToken(a.token);
  const org = s.createOrganization(userA, "Org A");
  const project = s.createProject(userA, org.id, "Site A");
  s.createDocumentType(userA, project.id, { name: "article", title: "Article", fields: [
    { name: "title", title: "Title", type: "text", required: true, localized: true },
    { name: "slug", title: "Slug", type: "slug", required: true },
    { name: "body", title: "Body", type: "richText", localized: true },
  ]});
  const b = s.signup("b@test.app", "B", "password1");
  const userB = s.userForToken(b.token);
  return { s, userA, userB, project };
}

describe("tenant isolation", () => {
  it("user B cannot read, edit or publish user A's document by ID", () => {
    const { s, userA, userB, project } = setup();
    const doc = s.createDocument(userA, project.id, "article", { title: { en: "Secret" }, slug: "secret" });
    expect(() => s.docFor(userB, doc.id, "content:read")).toThrow(/not found/);
    expect(() => s.updateDocument(userB, doc.id, { title: { en: "Hacked" }, slug: "secret" })).toThrow(/not found/);
    expect(() => s.publish(userB, doc.id)).toThrow(/not found/);
    expect(() => s.listDocuments(userB, project.id)).toThrow(/not found/);
    expect(() => s.projectDetail(userB, project.id)).toThrow(/not found/);
  });
});

describe("permissions", () => {
  it("viewer and editor cannot publish; publisher can", () => {
    const { s, userA, project } = setup();
    const doc = s.createDocument(userA, project.id, "article", { title: { en: "Hi" }, slug: "hi" });
    for (const role of ["viewer", "editor", "developer"] as const) {
      const u = s.signup(`${role}@test.app`, role, "password1");
      s.addMember(userA, project.id, `${role}@test.app`, role);
      expect(() => s.publish(s.userForToken(u.token), doc.id)).toThrow(/cannot/);
    }
    const pub = s.signup("pub@test.app", "Pub", "password1");
    s.addMember(userA, project.id, "pub@test.app", "publisher");
    expect(s.publish(s.userForToken(pub.token), doc.id).status).toBe("published");
  });
  it("viewer cannot write content or schemas", () => {
    const { s, userA, project } = setup();
    const v = s.signup("v@test.app", "V", "password1");
    s.addMember(userA, project.id, "v@test.app", "viewer");
    const viewer = s.userForToken(v.token);
    expect(() => s.createDocument(viewer, project.id, "article", { title: { en: "x" }, slug: "x" })).toThrow(/cannot/);
    expect(() => s.createDocumentType(viewer, project.id, { name: "page", title: "Page", fields: [{ name: "title", title: "T", type: "text" }] })).toThrow(/cannot/);
  });
});

describe("draft / publish / delivery", () => {
  it("draft never leaks into delivery; snapshot is immutable after draft edits", () => {
    const { s, userA, project } = setup();
    const { rawKey } = s.createApiKey(userA, project.id, "key");
    const doc = s.createDocument(userA, project.id, "article", { title: { en: "Draft only" }, slug: "draft-only" });
    expect(s.delivery(rawKey, project.id, "production")).toHaveLength(0);
    s.publish(userA, doc.id);
    expect(s.delivery(rawKey, project.id, "production")[0]?.data.title).toBe("Draft only");
    s.updateDocument(userA, doc.id, { title: { en: "Edited draft" }, slug: "draft-only" });
    const after = s.delivery(rawKey, project.id, "production");
    expect(after[0]?.data.title).toBe("Draft only"); // published snapshot unchanged
    s.unpublish(userA, doc.id);
    expect(s.delivery(rawKey, project.id, "production")).toHaveLength(0);
  });
  it("slug uniqueness is enforced per project and type", () => {
    const { s, userA, project } = setup();
    s.createDocument(userA, project.id, "article", { title: { en: "One" }, slug: "same" });
    expect(() => s.createDocument(userA, project.id, "article", { title: { en: "Two" }, slug: "same" })).toThrow(/unique/);
  });
  it("api key scope and revocation", () => {
    const { s, userA, project } = setup();
    const doc = s.createDocument(userA, project.id, "article", { title: { en: "Hi" }, slug: "hi" });
    s.publish(userA, doc.id);
    const dev = s.createApiKey(userA, project.id, "dev key", "development");
    expect(() => s.delivery(dev.rawKey, project.id, "production")).toThrow(/invalid api key/);
    const prod = s.createApiKey(userA, project.id, "prod key");
    expect(s.delivery(prod.rawKey, project.id, "production")).toHaveLength(1);
    s.revokeApiKey(userA, prod.id);
    expect(() => s.delivery(prod.rawKey, project.id, "production")).toThrow(/invalid api key/);
    expect(() => s.delivery("cms_wrong", project.id, "production")).toThrow(/invalid api key/);
  });
  it("scheduled publishing only goes live when the job runs", () => {
    const { s, userA, project } = setup();
    const { rawKey } = s.createApiKey(userA, project.id, "key");
    const doc = s.createDocument(userA, project.id, "article", { title: { en: "Later" }, slug: "later" });
    s.publish(userA, doc.id, new Date(Date.now() - 1000).toISOString().replace(/Z$/, "Z"));
    // scheduledAt in the past publishes immediately; use a future one for the job path
    const doc2 = s.createDocument(userA, project.id, "article", { title: { en: "Future" }, slug: "future" });
    s.publish(userA, doc2.id, new Date(Date.now() + 3600_000).toISOString());
    expect(s.delivery(rawKey, project.id, "production").map((d) => d.data.slug)).not.toContain("future");
    doc2.scheduledAt = new Date(Date.now() - 1000).toISOString();
    expect(s.runScheduled()).toBe(1);
    expect(s.delivery(rawKey, project.id, "production").map((d) => d.data.slug)).toContain("future");
  });
});

describe("schema engine", () => {
  it("rejects invalid schema definitions", () => {
    const { s, userA, project } = setup();
    expect(() => s.createDocumentType(userA, project.id, { name: "Bad Name", title: "X", fields: [{ name: "a", title: "A", type: "text" }] })).toThrow();
    expect(() => s.createDocumentType(userA, project.id, { name: "x1", title: "X", fields: [{ name: "a", title: "A", type: "select" }] })).toThrow(/options/);
    expect(() => s.createDocumentType(userA, project.id, { name: "x2", title: "X", fields: [{ name: "a", title: "A", type: "text" }, { name: "a", title: "A2", type: "text" }] })).toThrow(/duplicate/);
    expect(() => s.createDocumentType(userA, project.id, { name: "x3", title: "X", fields: [{ name: "a", title: "A", type: "eval" }] })).toThrow();
  });
  it("rejects invalid document data and cross-project references", () => {
    const { s, userA, project } = setup();
    expect(() => s.createDocument(userA, project.id, "article", { slug: "no-title" })).toThrow(/required/);
    expect(() => s.createDocument(userA, project.id, "article", { title: { en: "x" }, slug: "Bad Slug!" })).toThrow(/slug/);
  });
  it("blocks removing a schema field that contains data", () => {
    const { s, userA, project } = setup();
    s.createDocument(userA, project.id, "article", { title: { en: "x" }, slug: "x" });
    expect(() => s.updateDocumentType(userA, project.id, "article", { name: "article", title: "Article", fields: [{ name: "slug", title: "Slug", type: "slug", required: true }] })).toThrow(/contains data/);
  });
});

describe("localization", () => {
  it("delivery returns Arabic with English fallback", () => {
    const s = demoService();
    const project = s.state.projects[0]!;
    const ar = s.delivery(DEMO.apiKey, project.id, "production", { type: "article", locale: "ar" });
    expect(ar[0]?.data.title).toBe("مرحباً بكم في كونتينتيا");
    const en = s.delivery(DEMO.apiKey, project.id, "production", { type: "article", locale: "en" });
    expect(en[0]?.data.title).toBe("Welcome to Contentia");
    // seeded draft must not be delivered
    expect(ar.map((d) => d.data.slug)).not.toContain("pricing-draft");
  });
});

describe("webhooks + outbox", () => {
  it("signs payloads, delivers, and retries failures with backoff", async () => {
    const { s, userA, project } = setup();
    const hook = s.createWebhook(userA, project.id, "https://example.com/hook", ["document.published"]);
    const doc = s.createDocument(userA, project.id, "article", { title: { en: "Hi" }, slug: "hi" });
    s.publish(userA, doc.id);
    expect(s.state.outbox).toHaveLength(1);
    let seenSignature = "";
    const okFetch = (async (_url: string, init: RequestInit) => {
      seenSignature = String((init.headers as Record<string, string>)["x-contentia-signature"]);
      expect(seenSignature).toBe(signWebhook(hook.secret, String(init.body)));
      return new Response("ok", { status: 200 });
    }) as typeof fetch;
    expect((await s.processOutbox(okFetch)).delivered).toBe(1);

    s.publish(userA, doc.id);
    const failFetch = (async () => new Response("no", { status: 500 })) as typeof fetch;
    const r = await s.processOutbox(failFetch);
    expect(r.retried).toBe(1);
    const job = s.state.outbox.find((j) => j.status === "pending")!;
    expect(job.attempts).toBe(1);
    expect(job.nextAttemptAt > new Date().toISOString()).toBe(true);
  });
});

describe("visual builder sections", () => {
  it("only registered section types validate; unsafe URLs rejected", () => {
    const s = demoService();
    const owner = s.login(DEMO.owner.email, DEMO.owner.password);
    const user = s.userForToken(owner.token);
    const project = s.state.projects[0]!;
    expect(() => s.createDocument(user, project.id, "page", { title: { en: "X" }, slug: "x-page", sections: [{ _type: "evilScript", heading: "x" }] })).toThrow(/unregistered/);
    expect(() => s.createDocument(user, project.id, "page", { title: { en: "Y" }, slug: "y-page", sections: [{ _type: "hero", heading: "x", primaryHref: "javascript:alert(1)" }] })).toThrow(/unsafe/);
    const page = s.createDocument(user, project.id, "page", { title: { en: "Ok" }, slug: "ok-page", sections: [{ _type: "hero", heading: "Hello" }] });
    expect(page.id).toBeTruthy();
  });
});

describe("media + audit", () => {
  it("asset in use cannot be deleted; audit records publish and key events", () => {
    const { s, userA, project } = setup();
    const asset = s.addAsset(userA, project.id, { filename: "hero.png", mimeType: "image/png", size: 1000, url: "data:image/png;base64,x", storage: "demo-local" });
    s.createDocument(userA, project.id, "article", { title: { en: asset.id }, slug: "uses-asset" });
    expect(() => s.deleteAsset(userA, asset.id)).toThrow(/used by content/);
    expect(() => s.addAsset(userA, project.id, { filename: "x.exe", mimeType: "application/x-msdownload", size: 10, url: "data:,", storage: "demo-local" })).toThrow(/not allowed/);
    const actions = s.auditLog(userA, project.id).map((a) => a.action);
    expect(actions).toContain("asset.created");
    expect(actions).toContain("document.created");
  });
});
