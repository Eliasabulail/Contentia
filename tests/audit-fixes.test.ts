import { describe, expect, it } from "vitest";
import { z } from "zod";
import { CmsService, InMemoryRepository } from "@/lib/service";
import { fail } from "@/lib/http";

function setup() {
  const s = new CmsService(new InMemoryRepository());
  const a = s.signup("a@test.app", "A", "password1");
  const userA = s.userForToken(a.token);
  const org = s.createOrganization(userA, "Org A");
  const project = s.createProject(userA, org.id, "Site A");
  s.createDocumentType(userA, project.id, { name: "article", title: "Article", fields: [
    { name: "title", title: "Title", type: "text", required: true, localized: true },
    { name: "slug", title: "Slug", type: "slug", required: true },
    { name: "subtitle", title: "Subtitle", type: "text" },
    { name: "body", title: "Body", type: "richText", localized: true },
    { name: "category", title: "Category", type: "select", options: ["News", "Guides"] },
    { name: "publishDate", title: "Publish date", type: "date" },
    { name: "heroImage", title: "Hero image", type: "image" },
    { name: "sections", title: "Sections", type: "sections" },
  ]});
  return { s, userA, project };
}

describe("audit fixes: sections and delivery", () => {
  it("rejects prototype-chain section types and nested unsafe URLs", () => {
    const { s, userA, project } = setup();
    for (const type of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
      expect(() => s.createDocument(userA, project.id, "article", {
        title: { en: "X" }, slug: `x-${type.toLowerCase()}`, sections: [{ _type: type, heading: "x" }],
      })).toThrow(/unregistered/);
    }
    expect(() => s.createDocument(userA, project.id, "article", {
      title: { en: "Y" }, slug: "y", sections: [{ _type: "hero", links: [{ href: "javascript:alert(1)" }] }],
    })).toThrow(/unsafe/);
  });

  it("delivery only returns schema fields and falls back for unknown locales", () => {
    const { s, userA, project } = setup();
    const { rawKey } = s.createApiKey(userA, project.id, "key");
    const doc = s.createDocument(userA, project.id, "article", {
      title: { en: "Hi", ar: "مرحبا" }, slug: "hi", internalNote: "do not deliver",
    });
    s.publish(userA, doc.id);
    const delivered = s.delivery(rawKey, project.id, "production", { locale: "fr" });
    expect(delivered[0]?.locale).toBe("en");
    expect(delivered[0]?.data.title).toBe("Hi");
    expect(delivered[0]?.data).not.toHaveProperty("internalNote");
  });

  it("validates date, select, richText item, and image URL values", () => {
    const { s, userA, project } = setup();
    const base = { title: { en: "X" }, slug: "x" };
    expect(() => s.createDocument(userA, project.id, "article", { ...base, publishDate: "not-a-date" })).toThrow(/date/);
    expect(() => s.createDocument(userA, project.id, "article", { ...base, category: 1 })).toThrow(/one of/);
    expect(() => s.createDocument(userA, project.id, "article", { ...base, body: { en: [{ html: "<b>x</b>" }] } })).toThrow(/structured/);
    expect(() => s.createDocument(userA, project.id, "article", { ...base, heroImage: "javascript:alert(1)" })).toThrow(/unsafe/);
  });
});

describe("audit fixes: membership, environments, scheduling, versions", () => {
  it("admin cannot demote the owner and members cannot change their own role", () => {
    const { s, userA, project } = setup();
    const admin = s.signup("admin@test.app", "Admin", "password1");
    s.addMember(userA, project.id, "admin@test.app", "admin");
    const adminUser = s.userForToken(admin.token);
    expect(() => s.addMember(adminUser, project.id, "a@test.app", "viewer")).toThrow(/owner/);
    expect(() => s.addMember(userA, project.id, "a@test.app", "admin")).toThrow(/own role/);
    expect(s.membership(project.id, userA.id)?.role).toBe("owner");
  });

  it("documents and API keys must use a real project environment", () => {
    const { s, userA, project } = setup();
    expect(() => s.createDocument(userA, project.id, "article", { title: { en: "X" }, slug: "x" }, "staging")).toThrow(/environment/);
    expect(() => s.createApiKey(userA, project.id, "key", "staging")).toThrow(/environment/);
  });

  it("rejects an invalid scheduledAt instead of scheduling forever", () => {
    const { s, userA, project } = setup();
    const doc = s.createDocument(userA, project.id, "article", { title: { en: "X" }, slug: "x" });
    expect(() => s.publish(userA, doc.id, "not-a-date")).toThrow(/scheduledAt/);
    expect(doc.status).toBe("draft");
  });

  it("version numbers stay unique after history truncation", () => {
    const { s, userA, project } = setup();
    const doc = s.createDocument(userA, project.id, "article", { title: { en: "X" }, slug: "x" });
    doc.versions = Array.from({ length: 50 }, (_, i) => ({
      version: i + 1, data: { title: { en: "X" }, slug: "x" }, savedBy: userA.id, savedAt: doc.createdAt, note: "seed",
    }));
    s.updateDocument(userA, doc.id, { title: { en: "Y" }, slug: "x" });
    s.updateDocument(userA, doc.id, { title: { en: "Z" }, slug: "x" });
    const versions = doc.versions.map((v) => v.version);
    expect(new Set(versions).size).toBe(versions.length);
    expect(versions.at(-1)).toBe(52);
  });
});

describe("audit fixes: schema, assets, webhooks", () => {
  it("schema update cannot silently rename the type or drop a published-only field", () => {
    const { s, userA, project } = setup();
    const doc = s.createDocument(userA, project.id, "article", { title: { en: "X" }, slug: "x", subtitle: "published only" });
    s.publish(userA, doc.id);
    s.updateDocument(userA, doc.id, { title: { en: "X" }, slug: "x" });
    const fields = [
      { name: "title", title: "Title", type: "text", required: true, localized: true },
      { name: "slug", title: "Slug", type: "slug", required: true },
    ];
    expect(() => s.updateDocumentType(userA, project.id, "article", { name: "post", title: "Post", fields })).toThrow(/rename/);
    expect(() => s.updateDocumentType(userA, project.id, "article", { name: "article", title: "Article", fields })).toThrow(/contains data/);
  });

  it("asset used only by published content cannot be deleted", () => {
    const { s, userA, project } = setup();
    const asset = s.addAsset(userA, project.id, { filename: "hero.png", mimeType: "image/png", size: 1000, url: "data:image/png;base64,x", storage: "demo-local" });
    const doc = s.createDocument(userA, project.id, "article", { title: { en: asset.id }, slug: "uses-asset" });
    s.publish(userA, doc.id);
    s.updateDocument(userA, doc.id, { title: { en: "changed" }, slug: "uses-asset" });
    expect(() => s.deleteAsset(userA, asset.id)).toThrow(/used by content/);
  });

  it("rejects SVG, MIME-spoofed, oversized, and unsafe asset URLs", () => {
    const { s, userA, project } = setup();
    const add = (input: Parameters<CmsService["addAsset"]>[2]) => () => s.addAsset(userA, project.id, input);
    expect(add({ filename: "x.svg", mimeType: "image/svg+xml", size: 10, url: "data:image/svg+xml;base64,x", storage: "demo-local" })).toThrow(/not allowed/);
    expect(add({ filename: "x.png", mimeType: "image/png", size: 10, url: "data:text/html;base64,x", storage: "demo-local" })).toThrow(/does not match/);
    expect(add({ filename: "x.png", mimeType: "image/png", size: 10, url: `data:image/png;base64,${"A".repeat(7_100_000)}`, storage: "demo-local" })).toThrow(/too large/);
    expect(add({ filename: "x.png", mimeType: "image/png", size: -1, url: "javascript:alert(1)", storage: "demo-local" })).toThrow();
  });

  it("rejects private webhook targets and masks secrets in lists", () => {
    const { s, userA, project } = setup();
    for (const url of [
      "http://localhost:3000/hook", "http://127.0.0.1/hook", "http://10.0.0.5/hook",
      "http://172.16.0.5/hook", "http://192.168.1.5/hook", "http://169.254.169.254/latest/meta-data",
      "http://[::1]/hook", "https://user:pass@example.com/hook",
    ]) {
      expect(() => s.createWebhook(userA, project.id, url, ["document.published"])).toThrow(/webhook url/);
    }
    const hook = s.createWebhook(userA, project.id, "https://example.com/hook", ["document.published"]);
    expect(hook.secret).toMatch(/^whsec_/);
    const listed = s.listWebhooks(userA, project.id).webhooks[0]!;
    expect(listed.secret).not.toBe(hook.secret);
    expect(listed.secret).toContain("••••");
  });
});

describe("audit fixes: HTTP errors", () => {
  it("maps validation and malformed JSON errors to client errors, not 500", async () => {
    const zodError = z.object({ email: z.string().email() }).safeParse({ email: "nope" });
    if (zodError.success) throw new Error("expected zod failure");
    expect(fail(zodError.error).status).toBe(422);
    expect(fail(new SyntaxError("Unexpected token")).status).toBe(400);
    const body = await fail(zodError.error).json() as { error: string };
    expect(body.error).toMatch(/email/);
  });
});
