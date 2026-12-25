import type { WebhooksView } from "@/lib/models";
import type { RunFn } from "@/components/shared.types";

export interface WebhooksTabProps {
  projectId: string;
  data?: WebhooksView;
  run: RunFn;
}
