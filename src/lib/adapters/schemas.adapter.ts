import { postJson } from "@/lib/client/http";
import type { Json } from "@/lib/models";

export const schemasAdapter = {
  create: (projectId: string, input: { name: string; title: string; fields: Json[] }) =>
    postJson<Json>(`/api/projects/${projectId}/schemas`, input),
};
