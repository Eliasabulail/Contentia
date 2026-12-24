import { ok } from "@/lib/http";
import { brand } from "@/lib/brand";
export async function GET() {
  return ok({
    openapi: "3.0.3",
    info: { title: `${brand.name} API`, version: "0.1.0", description: "Management API (session cookie) and Delivery API (API key, published content only)." },
    paths: {
      "/api/auth/signup": { post: { summary: "Create account + workspace", responses: { "201": { description: "Created" } } } },
      "/api/auth/login": { post: { summary: "Sign in", responses: { "200": { description: "OK" } } } },
      "/api/projects/{id}/documents": { get: { summary: "List documents (q, type, status)", responses: { "200": { description: "OK" } } }, post: { summary: "Create draft document", responses: { "201": { description: "Created" } } } },
      "/api/documents/{id}": { patch: { summary: "Save draft", responses: { "200": { description: "OK" } } } },
      "/api/documents/{id}/actions": { post: { summary: "publish | unpublish | restore (scheduledAt supported)", responses: { "200": { description: "OK" } } } },
      "/api/delivery/{projectId}/{environment}/documents": { get: { summary: "Published content only. Query: type, slug, locale. Header: x-api-key", responses: { "200": { description: "OK" }, "401": { description: "Invalid key" } } } },
    },
  });
}
