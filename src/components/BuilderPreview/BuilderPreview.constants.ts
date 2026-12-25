import type { PreviewWidth } from "./BuilderPreview.types";

export const PREVIEW_WIDTHS: PreviewWidth[] = ["desktop", "tablet", "mobile"];

export const PREVIEW_MAX_WIDTH: Record<string, number> = {
  mobile: 390,
  tablet: 768,
  desktop: 1100,
};
