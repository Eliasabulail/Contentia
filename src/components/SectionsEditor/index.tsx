import { sectionsEditorStyles as s } from "./SectionsEditor.styles";
import type { SectionsEditorProps } from "./SectionsEditor.types";
import { useSectionsEditor } from "./useSectionsEditor";

export function SectionsEditor(props: SectionsEditorProps) {
  const { sections, addOptions, move, duplicate, remove, updateProp, add } =
    useSectionsEditor(props);
  return (
    <div className={s.root}>
      {sections.map((section) => (
        <div key={section.index} className={s.sectionCard}>
          <div className={s.sectionHeader}>
            <b className={s.sectionTitle}>{section.title}</b>
            <span className={s.actions}>
              <button className={s.actionButton} onClick={() => move(section.index, -1)}>↑</button>
              <button className={s.actionButton} onClick={() => move(section.index, 1)}>↓</button>
              <button className={s.actionButton} onClick={() => duplicate(section.index)}>Duplicate</button>
              <button className={s.removeButton} onClick={() => remove(section.index)}>Remove</button>
            </span>
          </div>
          <div className={s.propsGrid}>
            {section.props.map((prop) => (
              <label key={prop.name} className={s.propLabel}>
                {prop.name}
                <input
                  className={s.propInput}
                  value={prop.value}
                  onChange={(e) => updateProp(section.index, prop.name, e.target.value)}
                />
              </label>
            ))}
          </div>
        </div>
      ))}
      <div className={s.addRow}>
        {addOptions.map((option) => (
          <button key={option.type} className={s.addButton} onClick={() => add(option.type)}>
            + {option.title}
          </button>
        ))}
      </div>
    </div>
  );
}
