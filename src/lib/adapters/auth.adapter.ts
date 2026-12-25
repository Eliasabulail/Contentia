import { postJson, request } from "@/lib/client/http";
import type { Json, ProjectSummary, SessionView } from "@/lib/models";

export function mapSession(dto: Json): SessionView {
  const user = (dto.user as Json | undefined) ?? {};
  return {
    user: { ...user, email: String(user.email ?? "") },
    projects: ((dto.projects as Json[] | undefined) ?? []).map(
      (p): ProjectSummary => ({ ...p, id: String(p.id), name: String(p.name) }),
    ),
    demoMode: !!dto.demoMode,
  };
}

export const authAdapter = {
  me: async (): Promise<SessionView> => mapSession(await request<Json>("/api/auth/me")),
  authenticate: (mode: "login" | "signup", input: { email: string; name: string; password: string }) =>
    postJson<Json>(`/api/auth/${mode}`, input, "Something went wrong"),
  logout: () => postJson<Json>("/api/auth/logout", {}),
};
