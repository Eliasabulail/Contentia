import { t } from "@/lib/i18n";
import type { StatusBadgeProps } from "./StatusBadge.types";

export function useStatusBadge({ status, published, lang }: StatusBadgeProps) {
  const L = t[lang];
  const label =
    status === "scheduled"
      ? L.scheduled
      : published && status === "published"
        ? L.published
        : published
          ? `${L.published} + ${L.draft}`
          : L.draft;
  return { label };
}
