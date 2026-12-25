import {
  PREVIEW_MAX_WIDTH,
  PREVIEW_WIDTHS,
} from "./BuilderPreview.constants";
import type { BuilderPreviewProps } from "./BuilderPreview.types";

export function useBuilderPreview({ sections, width }: BuilderPreviewProps) {
  const maxWidth = PREVIEW_MAX_WIDTH[width] ?? PREVIEW_MAX_WIDTH.desktop;
  const previewSections = sections.map((section, index) => ({
    index,
    type: section._type,
    heading: String(section.heading ?? section.quote ?? ""),
    description: section.description ? String(section.description) : "",
    author: section.author ? String(section.author) : "",
    primaryLabel: section.primaryLabel ? String(section.primaryLabel) : "",
  }));
  return { maxWidth, widths: PREVIEW_WIDTHS, previewSections };
}
