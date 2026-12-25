import { statusBadgeStyles } from "./StatusBadge.styles";
import type { StatusBadgeProps } from "./StatusBadge.types";
import { useStatusBadge } from "./useStatusBadge";

export function StatusBadge(props: StatusBadgeProps) {
  const { label } = useStatusBadge(props);
  return <span className={statusBadgeStyles.badge(props.published)}>{label}</span>;
}
