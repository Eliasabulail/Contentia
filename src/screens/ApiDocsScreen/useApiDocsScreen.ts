import { brand } from "@/lib/brand";
import { API_DOC_ROWS } from "./ApiDocsScreen.constants";

// Server screen: plain resolver, not a React hook. The endpoint strings are
// documentation text shown to readers, not calls made by this page.
export function resolveApiDocsScreen() {
  const title = `${brand.name} API`;
  const rows = API_DOC_ROWS.map(([method, path, description]) => ({
    method,
    path,
    description,
  }));
  const curlExample = `curl -H "x-api-key: cms_..." \\\n  https://${brand.domain}/api/delivery/PROJECT_ID/production/documents?type=article&locale=ar`;
  return { title, rows, curlExample };
}
