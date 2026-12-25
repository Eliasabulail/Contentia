// View models for the studio UI. Adapters map API DTOs into these shapes;
// pages and components only ever see view models, never raw endpoints.
export type Json = Record<string, unknown>;

export interface ProjectSummary extends Json { id: string; name: string }
export interface SessionView {
  user: Json & { email: string };
  projects: ProjectSummary[];
  demoMode: boolean;
}

export interface FieldView extends Json {
  name: string; title: string; type: string;
  required?: boolean; localized?: boolean;
  options?: string[]; referenceTo?: string[];
}
export interface DocumentTypeView extends Json {
  id: string; name: string; title: string; schemaVersion: number; fields: FieldView[];
}
export interface MemberView extends Json { userId: string; name: string; email: string; role: string }
export interface ProjectDetailView extends Json {
  role: string; documentTypes: DocumentTypeView[]; members: MemberView[];
}

export interface VersionView extends Json { version: number; note: string; savedAtLabel: string }
export interface DocumentView extends Json {
  id: string; typeName: string; environmentKey: string; status: string;
  draftData: Json; publishedData: unknown; versions: VersionView[];
  title: string; updatedAtLabel: string;
}

export interface AssetView extends Json {
  id: string; filename: string; mimeType: string; altText: string;
  url: string; storage: string; sizeKb: number; isImage: boolean;
}

export interface ApiKeyView extends Json {
  id: string; name: string; prefix: string; environmentKey: string;
  revokedAt: unknown; revoked: boolean;
}

export interface WebhookView extends Json { id: string; url: string; events: string[]; secret: string }
export interface OutboxJobView extends Json {
  id: string; event: string; attempts: number; status: string; lastError: unknown;
}
export interface WebhooksView { webhooks: WebhookView[]; outbox: OutboxJobView[] }

export interface AuditView extends Json {
  id: string; action: string; resource: string; createdAtLabel: string;
}
