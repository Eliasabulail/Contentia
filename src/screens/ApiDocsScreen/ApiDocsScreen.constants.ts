export const API_DOC_ROWS: [string, string, string][] = [
  ["POST", "/api/auth/signup", "Create account, workspace and first project"],
  ["POST", "/api/auth/login", "Sign in (httpOnly session cookie)"],
  ["GET", "/api/projects/:id/documents?q=&type=&status=", "List/search documents in the studio"],
  ["POST", "/api/projects/:id/documents", "Create a draft document"],
  ["PATCH", "/api/documents/:id", "Save draft (published snapshot untouched)"],
  ["POST", "/api/documents/:id/actions", "publish / unpublish / restore, optional scheduledAt"],
  ["GET", "/api/delivery/:projectId/:environment/documents?type=&slug=&locale=ar", "Published content only, x-api-key header"],
  ["GET", "/api/openapi.json", "OpenAPI 3 description"],
];
