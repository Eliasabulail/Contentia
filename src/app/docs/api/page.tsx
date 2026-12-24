import { Logo } from "@/components/Logo";
import { brand } from "@/lib/brand";
const rows = [
  ["POST", "/api/auth/signup", "Create account, workspace and first project"],
  ["POST", "/api/auth/login", "Sign in (httpOnly session cookie)"],
  ["GET", "/api/projects/:id/documents?q=&type=&status=", "List/search documents in the studio"],
  ["POST", "/api/projects/:id/documents", "Create a draft document"],
  ["PATCH", "/api/documents/:id", "Save draft (published snapshot untouched)"],
  ["POST", "/api/documents/:id/actions", "publish / unpublish / restore, optional scheduledAt"],
  ["GET", "/api/delivery/:projectId/:environment/documents?type=&slug=&locale=ar", "Published content only, x-api-key header"],
  ["GET", "/api/openapi.json", "OpenAPI 3 description"],
];
export default function ApiDocs() {
  return <main className="mx-auto max-w-4xl px-6 py-10"><Logo />
    <h1 className="mt-8 text-3xl font-extrabold">{brand.name} API</h1>
    <p className="mt-2 text-slate-600">Management API uses the session cookie. Delivery API uses a scoped API key and only ever returns published snapshots. Machine-readable spec: <a className="font-semibold text-brand-600" href="/api/openapi.json">/api/openapi.json</a></p>
    <div className="card mt-8 overflow-x-auto p-0"><table className="w-full text-start text-sm"><tbody>
      {rows.map(([m, p, d]) => <tr key={p} className="border-b border-slate-100"><td className="px-4 py-3 font-bold text-brand-700">{m}</td><td className="px-4 py-3 font-mono text-xs">{p}</td><td className="px-4 py-3 text-slate-600">{d}</td></tr>)}
    </tbody></table></div>
    <pre className="mt-6 overflow-x-auto rounded-2xl bg-slate-900 p-5 text-xs text-slate-100">{`curl -H "x-api-key: cms_..." \\\n  https://${brand.domain}/api/delivery/PROJECT_ID/production/documents?type=article&locale=ar`}</pre>
  </main>;
}
