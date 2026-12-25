import type { Json } from "@/lib/models";

export type PreviewWidth = "desktop" | "tablet" | "mobile";

export interface BuilderPreviewProps {
  sections: Json[];
  width: string;
  setWidth: (w: PreviewWidth) => void;
}
