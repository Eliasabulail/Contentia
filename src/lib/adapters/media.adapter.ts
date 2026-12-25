import { postJson, request } from "@/lib/client/http";
import type { AssetView, Json } from "@/lib/models";

export function mapAsset(dto: Json): AssetView {
  const mimeType = String(dto.mimeType ?? "");
  return {
    ...dto,
    id: String(dto.id ?? ""),
    filename: String(dto.filename ?? ""),
    mimeType,
    altText: String(dto.altText ?? ""),
    url: String(dto.url ?? ""),
    storage: String(dto.storage ?? ""),
    sizeKb: Math.round(Number(dto.size ?? 0) / 1024),
    isImage: mimeType.startsWith("image/"),
  };
}

export interface AssetUpload {
  filename: string; mimeType: string; size: number; altText: string; dataUrl: string;
}

export const mediaAdapter = {
  list: async (projectId: string): Promise<AssetView[]> =>
    (await request<Json[]>(`/api/projects/${projectId}/assets`)).map(mapAsset),
  upload: (projectId: string, input: AssetUpload) =>
    postJson<Json>(`/api/projects/${projectId}/assets`, input),
  remove: (assetId: string) => request<Json>(`/api/assets/${assetId}`, { method: "DELETE" }),
};
