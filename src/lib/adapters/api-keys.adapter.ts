import { postJson, request } from "@/lib/client/http";
import type { ApiKeyView, Json } from "@/lib/models";

export function mapApiKey(dto: Json): ApiKeyView {
  return {
    ...dto,
    id: String(dto.id ?? ""),
    name: String(dto.name ?? ""),
    prefix: String(dto.prefix ?? ""),
    environmentKey: String(dto.environmentKey ?? ""),
    revokedAt: dto.revokedAt ?? null,
    revoked: !!dto.revokedAt,
  };
}

export const apiKeysAdapter = {
  list: async (projectId: string): Promise<ApiKeyView[]> =>
    (await request<Json[]>(`/api/projects/${projectId}/api-keys`)).map(mapApiKey),
  createProductionKey: async (projectId: string): Promise<string> => {
    const created = await postJson<Json>(`/api/projects/${projectId}/api-keys`, {
      name: "Delivery key",
      environmentKey: "production",
    });
    return String(created.rawKey);
  },
  revoke: (keyId: string) => request<Json>(`/api/api-keys/${keyId}`, { method: "DELETE" }),
  deliveryCurlExample: (projectId: string) =>
    `curl -H "x-api-key: cms_..." \\\n  /api/delivery/${projectId}/production/documents?type=article&locale=ar`,
};
