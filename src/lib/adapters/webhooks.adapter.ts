import { postJson, request } from "@/lib/client/http";
import type { Json, OutboxJobView, WebhookView, WebhooksView } from "@/lib/models";

const WEBHOOK_EVENTS = [
  "document.published", "document.unpublished", "document.created",
  "document.updated", "document.deleted", "asset.created",
];

export function mapWebhooks(dto: Json): WebhooksView {
  return {
    webhooks: ((dto.webhooks as Json[] | undefined) ?? []).map(
      (h): WebhookView => ({
        ...h,
        id: String(h.id), url: String(h.url),
        events: (h.events as string[] | undefined) ?? [],
        secret: String(h.secret),
      }),
    ),
    outbox: ((dto.outbox as Json[] | undefined) ?? []).map(
      (j): OutboxJobView => ({
        ...j,
        id: String(j.id), event: String(j.event),
        attempts: Number(j.attempts), status: String(j.status),
        lastError: j.lastError ?? null,
      }),
    ),
  };
}

export const webhooksAdapter = {
  get: async (projectId: string): Promise<WebhooksView> =>
    mapWebhooks(await request<Json>(`/api/projects/${projectId}/webhooks`)),
  create: (projectId: string, url: string) =>
    postJson<Json>(`/api/projects/${projectId}/webhooks`, { url, events: WEBHOOK_EVENTS }),
  runJobs: () => postJson<Json>("/api/internal/jobs/run", {}),
};
