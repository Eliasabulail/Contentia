import { request } from "@/lib/client/http";
import type { DocumentTypeView, FieldView, Json, MemberView, ProjectDetailView } from "@/lib/models";

const mapField = (f: Json): FieldView => ({
  ...f,
  name: String(f.name), title: String(f.title), type: String(f.type),
  required: !!f.required, localized: !!f.localized,
  options: f.options as string[] | undefined,
  referenceTo: f.referenceTo as string[] | undefined,
});

export function mapProjectDetail(dto: Json): ProjectDetailView {
  return {
    ...dto,
    role: String(dto.role ?? ""),
    documentTypes: ((dto.documentTypes as Json[] | undefined) ?? []).map(
      (x): DocumentTypeView => ({
        ...x,
        id: String(x.id), name: String(x.name), title: String(x.title),
        schemaVersion: Number(x.schemaVersion),
        fields: ((x.fields as Json[] | undefined) ?? []).map(mapField),
      }),
    ),
    members: ((dto.members as Json[] | undefined) ?? []).map(
      (m): MemberView => ({
        ...m,
        userId: String(m.userId), name: String(m.name),
        email: String(m.email), role: String(m.role),
      }),
    ),
  };
}

export const projectsAdapter = {
  getProject: async (projectId: string): Promise<ProjectDetailView> =>
    mapProjectDetail(await request<Json>(`/api/projects/${projectId}`)),
};
