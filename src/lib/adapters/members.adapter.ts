import { postJson } from "@/lib/client/http";
import type { Json } from "@/lib/models";

export const membersAdapter = {
  add: (projectId: string, input: { email: string; role: string }) =>
    postJson<Json>(`/api/projects/${projectId}/members`, input),
};
