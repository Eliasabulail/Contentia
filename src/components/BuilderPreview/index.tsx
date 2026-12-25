import { builderPreviewStyles as s } from "./BuilderPreview.styles";
import type { BuilderPreviewProps } from "./BuilderPreview.types";
import { useBuilderPreview } from "./useBuilderPreview";

export function BuilderPreview(props: BuilderPreviewProps) {
  const { maxWidth, widths, previewSections } = useBuilderPreview(props);
  return (
    <div className={s.root}>
      <div className={s.header}>
        <h3 className={s.title}>Live preview (draft)</h3>
        <span className={s.widthSwitch}>
          {widths.map((w) => (
            <button
              key={w}
              className={s.widthButton(props.width === w)}
              onClick={() => props.setWidth(w)}
            >
              {w}
            </button>
          ))}
        </span>
      </div>
      <div className={s.frame} style={{ maxWidth }}>
        {previewSections.map((section) => (
          <div key={section.index} className={s.section(section.type)}>
            <h4 className={s.heading}>{section.heading}</h4>
            {!!section.description && <p className={s.description}>{section.description}</p>}
            {!!section.author && <p className={s.author}>{section.author}</p>}
            {!!section.primaryLabel && (
              <span className={s.primaryLabel}>{section.primaryLabel}</span>
            )}
          </div>
        ))}
        {previewSections.length === 0 && <p className={s.empty}>Add a section to preview.</p>}
      </div>
    </div>
  );
}
