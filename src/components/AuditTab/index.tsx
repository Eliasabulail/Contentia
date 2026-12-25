import { auditTabStyles as s } from "./AuditTab.styles";
import type { AuditTabProps } from "./AuditTab.types";

export function AuditTab({ title, entries }: AuditTabProps) {
  return (
    <section className={s.root}>
      <h1 className={s.title}>{title}</h1>
      <div className={s.listCard}>
        {entries.map((a) => (
          <div key={a.id} className={s.row}>
            <span>
              <b>{a.action}</b> - {a.resource}
            </span>
            <span className={s.timestamp}>{a.createdAtLabel}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
