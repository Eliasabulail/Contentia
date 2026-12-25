import { schemasTabStyles as s } from "./SchemasTab.styles";
import type { SchemasTabProps } from "./SchemasTab.types";
import { useSchemasTab } from "./useSchemasTab";

export function SchemasTab(props: SchemasTabProps) {
  const tab = useSchemasTab(props);
  return (
    <section className={s.root}>
      <h1 className={s.title}>Schemas</h1>
      <div className={s.grid}>
        {props.types.map((x) => (
          <div key={x.id} className={s.typeCard}>
            <b>{x.title}</b>{" "}
            <span className={s.typeMeta}>
              {x.name} - v{x.schemaVersion}
            </span>
            <ul className={s.fieldList}>
              {x.fields.map((f) => (
                <li key={f.name}>
                  {f.name} - {f.type}
                  {f.localized ? " - EN/AR" : ""}
                  {f.required ? " - required" : ""}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <form className={s.form} onSubmit={tab.submit}>
        <h2 className={s.formTitle}>New document type</h2>
        <div className={s.nameRow}>
          <input
            className={s.input}
            placeholder="name (camelCase)"
            value={tab.name}
            onChange={(e) => tab.setName(e.target.value)}
            required
          />
          <input
            className={s.input}
            placeholder="Title"
            value={tab.title}
            onChange={(e) => tab.setTitle(e.target.value)}
            required
          />
        </div>
        {tab.fieldRows.map((f) => (
          <div key={f.index} className={s.fieldRow}>
            <input
              className={s.input}
              placeholder="fieldName"
              value={f.name}
              onChange={(e) => tab.updateField(f.index, { name: e.target.value })}
            />
            <input
              className={s.input}
              placeholder="Field title"
              value={f.title}
              onChange={(e) => tab.updateField(f.index, { title: e.target.value })}
            />
            <select
              className={s.input}
              value={f.type}
              onChange={(e) => tab.updateFieldType(f.index, e.target.value)}
            >
              {tab.fieldTypes.map((ft) => (
                <option key={ft}>{ft}</option>
              ))}
            </select>
            <label className={s.flagLabel}>
              <input
                type="checkbox"
                checked={f.required}
                onChange={(e) => tab.updateField(f.index, { required: e.target.checked })}
              />{" "}
              required
            </label>
            <label className={s.flagLabel}>
              <input
                type="checkbox"
                checked={f.localized}
                onChange={(e) => tab.updateField(f.index, { localized: e.target.checked })}
              />{" "}
              EN/AR
            </label>
          </div>
        ))}
        <div className={s.actions}>
          <button type="button" className={s.addFieldButton} onClick={tab.addField}>
            + Field
          </button>
          <button className={s.submitButton}>Create schema</button>
        </div>
      </form>
    </section>
  );
}
