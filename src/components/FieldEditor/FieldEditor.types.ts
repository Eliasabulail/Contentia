import type { DocumentView, FieldView } from "@/lib/models";

export interface FieldEditorProps {
  field: FieldView;
  value: unknown;
  docs: DocumentView[];
  onChange: (v: unknown) => void;
}
