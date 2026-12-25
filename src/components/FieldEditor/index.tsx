import { SectionsEditor } from "@/components/SectionsEditor";
import { fieldEditorStyles as s } from "./FieldEditor.styles";
import type { FieldEditorProps } from "./FieldEditor.types";
import { useFieldEditor } from "./useFieldEditor";

export function FieldEditor(props: FieldEditorProps) {
  const editor = useFieldEditor(props);
  const { field, value, onChange } = props;

  const renderOne = (v: unknown, set: (x: unknown) => void, dir?: string) => {
    if (editor.type === "textarea")
      return (
        <textarea dir={dir} className={s.input} rows={3} value={editor.textValue(v)}
          onChange={(e) => set(e.target.value)} />
      );
    if (editor.type === "richText")
      return (
        <textarea dir={dir} className={s.input} rows={5}
          placeholder="One paragraph per blank line" value={editor.richTextValue(v)}
          onChange={(e) => editor.richTextChange(set)(e.target.value)} />
      );
    if (editor.type === "number")
      return (
        <input className={s.input} type="number" value={editor.numberValue(v)}
          onChange={(e) => editor.numberChange(set)(e.target.value)} />
      );
    if (editor.type === "boolean")
      return (
        <input type="checkbox" className={s.checkbox} checked={!!v}
          onChange={(e) => set(e.target.checked)} />
      );
    if (editor.type === "date")
      return (
        <input className={s.input} type="date" value={editor.textValue(v)}
          onChange={(e) => set(e.target.value)} />
      );
    if (editor.type === "select")
      return (
        <select className={s.input} value={editor.textValue(v)}
          onChange={(e) => set(e.target.value)}>
          <option value="">-</option>
          {editor.selectOptions.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      );
    if (editor.type === "reference")
      return (
        <select className={s.input} value={editor.textValue(v)}
          onChange={(e) => set(e.target.value)}>
          <option value="">-</option>
          {editor.referenceOptions.map((d) => (
            <option key={d.id} value={d.id}>{d.title}</option>
          ))}
        </select>
      );
    if (editor.type === "sections")
      return <SectionsEditor value={editor.sectionsValue(v)} onChange={set} />;
    return (
      <input dir={dir} className={s.input} value={editor.textValue(v)}
        onChange={(e) => set(e.target.value)} />
    );
  };

  return (
    <div>
      <label className={s.label}>
        {field.title}
        {field.required ? " *" : ""}{" "}
        <span className={s.labelMeta}>{editor.labelMeta}</span>
      </label>
      {editor.localized ? (
        <div className={s.localizedGrid}>
          {editor.locales.map((locale) => (
            <div key={locale.key}>
              <span className={s.localeTag}>{locale.tag}</span>
              {renderOne(locale.value, locale.set, locale.dir)}
            </div>
          ))}
        </div>
      ) : (
        renderOne(value, onChange)
      )}
    </div>
  );
}
