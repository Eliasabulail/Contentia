import type { Json } from "@/lib/models";

export interface SectionsEditorProps {
  value: Json[];
  onChange: (v: Json[]) => void;
}
