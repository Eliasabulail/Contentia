import type { DocumentTypeView } from "@/lib/models";
import type { RunFn } from "@/components/shared.types";

export interface SchemasTabProps {
  projectId: string;
  types: DocumentTypeView[];
  run: RunFn;
}
