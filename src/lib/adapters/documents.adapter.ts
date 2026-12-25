import { postJson, request } from "@/lib/client/http";
import type { DocumentView, Json, VersionView } from "@/lib/models";

export function documentTitle(dto: Json): string {
  const data = (dto.draftData ?? {}) as Json;
  const title = data.title ?? data.name ?? dto.typeName;
  if (title && typeof title === "object")
    return String((title as Json).en ?? Object.values(title as Json)[0] ?? dto.typeName);
  return String(title ?? dto.typeName);
}

export function mapDocument(dto: Json): DocumentView {
  return {
    ...dto,
    id: String(dto.id),
    typeName: String(dto.typeName),
    environmentKey: String(dto.environmentKey),
    status: String(dto.status),
    draftData: (dto.draftData ?? {}) as Json,
    publishedData: dto.publishedData ?? null,
    versions: ((dto.versions as Json[] | undefined) ?? []).map(
      (v): VersionView => ({
        ...v,
        version: Number(v.version),
        note: String(v.note),
        savedAtLabel: new Date(String(v.savedAt)).toLocaleString(),
      }),
    ),
    title: documentTitle(dto),
    updatedAtLabel: new Date(String(dto.updatedAt)).toLocaleString(),
  };
}

export interface DocumentFilters { q: string; type: string; status: string }

export const documentsAdapter = {
  list: async (projectId: string, filters: DocumentFilters): Promise<DocumentView[]> => {
    const rows = await request<Json[]>(
      `/api/projects/${projectId}/documents?q=${encodeURIComponent(filters.q)}&type=${filters.type}&status=${filters.status}`,
    );
    return rows.map(mapDocument);
  },
  create: async (projectId: string, typeName: string, data: Json): Promise<DocumentView> =>
    mapDocument(await postJson<Json>(`/api/projects/${projectId}/documents`, { typeName, data })),
  save: (documentId: string, data: Json) =>
    request<Json>(`/api/documents/${documentId}`, { method: "PATCH", body: JSON.stringify({ data }) }),
  action: (documentId: string, action: string, extra: Json = {}) =>
    postJson<Json>(`/api/documents/${documentId}/actions`, { action, ...extra }),
  remove: (documentId: string) =>
    request<Json>(`/api/documents/${documentId}`, { method: "DELETE" }),
};
