import { request } from "@/lib/client/http";
import type { AuditView, Json } from "@/lib/models";

export function mapAuditEvent(dto: Json): AuditView {
  return {
    ...dto,
    id: String(dto.id ?? ""),
    action: String(dto.action ?? ""),
    resource: String(dto.resource ?? ""),
    createdAtLabel: new Date(String(dto.createdAt)).toLocaleString(),
  };
}

export const auditAdapter = {
  list: async (projectId: string): Promise<AuditView[]> =>
    (await request<Json[]>(`/api/projects/${projectId}/audit`)).map(mapAuditEvent),
};
