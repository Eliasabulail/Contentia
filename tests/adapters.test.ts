import { afterEach, describe, expect, it, vi } from "vitest";
import { request } from "@/lib/client/http";
import { mapSession } from "@/lib/adapters/auth.adapter";
import { documentTitle, mapDocument } from "@/lib/adapters/documents.adapter";
import { mapAsset } from "@/lib/adapters/media.adapter";
import { mapApiKey } from "@/lib/adapters/api-keys.adapter";
import { mapAuditEvent } from "@/lib/adapters/audit.adapter";
import { mapWebhooks } from "@/lib/adapters/webhooks.adapter";

afterEach(() => vi.restoreAllMocks());

describe("client http", () => {
  it("normalizes server errors to the error message", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "Nope" }), { status: 403 })));
    await expect(request("/x")).rejects.toThrow("Nope");
  });
  it("falls back to status text when no error field", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    await expect(request("/x")).rejects.toThrow("Request failed (500)");
  });
  it("uses caller fallback when provided", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    await expect(request("/x", undefined, "Something went wrong")).rejects.toThrow("Something went wrong");
  });
});

describe("adapter mappers", () => {
  it("maps session with defaults", () => {
    const s = mapSession({ user: { email: "a@b.c" }, projects: [{ id: "p1", name: "Site" }], demoMode: true });
    expect(s.user.email).toBe("a@b.c");
    expect(s.projects[0]?.name).toBe("Site");
    expect(s.demoMode).toBe(true);
    expect(mapSession({}).projects).toEqual([]);
    expect(mapSession({}).demoMode).toBe(false);
  });
  it("derives document title from localized draft data", () => {
    expect(documentTitle({ typeName: "article", draftData: { title: { en: "Hello", ar: "مرحبا" } } })).toBe("Hello");
    expect(documentTitle({ typeName: "article", draftData: { name: "Plain" } })).toBe("Plain");
    expect(documentTitle({ typeName: "article", draftData: {} })).toBe("article");
  });
  it("maps document with title and formatted dates", () => {
    const d = mapDocument({ id: "d1", typeName: "page", status: "draft", draftData: { title: "Home" }, publishedData: null, updatedAt: "2026-12-24T10:00:00.000Z", versions: [{ version: 2, note: "edit", savedAt: "2026-12-24T10:00:00.000Z" }] });
    expect(d.title).toBe("Home");
    expect(d.updatedAtLabel).toBe(new Date("2026-12-24T10:00:00.000Z").toLocaleString());
    expect(d.versions[0]?.savedAtLabel).toBe(new Date("2026-12-24T10:00:00.000Z").toLocaleString());
  });
  it("maps asset size and image flag", () => {
    const a = mapAsset({ id: "a1", filename: "x.png", mimeType: "image/png", size: 2048, altText: "", url: "data:,", storage: "demo-local" });
    expect(a.sizeKb).toBe(2);
    expect(a.isImage).toBe(true);
    expect(mapAsset({ mimeType: "application/pdf", size: 512 }).isImage).toBe(false);
  });
  it("maps api key revoked flag", () => {
    expect(mapApiKey({ id: "k1", revokedAt: null }).revoked).toBe(false);
    expect(mapApiKey({ id: "k1", revokedAt: "2026-01-01" }).revoked).toBe(true);
  });
  it("maps audit and webhooks with defaults", () => {
    expect(mapAuditEvent({ id: "e1", action: "doc.publish", resource: "d1", createdAt: "2026-12-24T10:00:00.000Z" }).createdAtLabel)
      .toBe(new Date("2026-12-24T10:00:00.000Z").toLocaleString());
    expect(mapWebhooks({})).toEqual({ webhooks: [], outbox: [] });
  });
});
