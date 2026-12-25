import type { Json } from "@/lib/models";
import type { FieldEditorProps } from "./FieldEditor.types";

export function useFieldEditor({ field, value, docs, onChange }: FieldEditorProps) {
  const type = field.type;
  const localized = !!field.localized;
  const labelMeta = `(${type}${localized ? ", EN/AR" : ""})`;

  const textValue = (v: unknown) => String(v ?? "");
  const richTextValue = (v: unknown) =>
    Array.isArray(v) ? v.join("\n\n") : String(v ?? "");
  const richTextChange = (set: (x: unknown) => void) => (next: string) =>
    set(next.split(/\n\s*\n/));
  const numberValue = (v: unknown) => (v === undefined ? "" : String(v));
  const numberChange = (set: (x: unknown) => void) => (next: string) =>
    set(next === "" ? undefined : Number(next));
  const selectOptions = field.options ?? [];
  const referenceOptions = docs
    .filter((d) => (field.referenceTo ?? []).includes(d.typeName))
    .map((d) => ({ id: d.id, title: d.title }));
  const sectionsValue = (v: unknown) => (v as Json[] | undefined) ?? [];

  const locales = [
    {
      key: "en",
      tag: "EN",
      dir: "ltr",
      value: (value as Json | undefined)?.en,
      set: (x: unknown) => onChange({ ...((value as Json) ?? {}), en: x }),
    },
    {
      key: "ar",
      tag: "AR",
      dir: "rtl",
      value: (value as Json | undefined)?.ar,
      set: (x: unknown) => onChange({ ...((value as Json) ?? {}), ar: x }),
    },
  ];

  return {
    type,
    localized,
    labelMeta,
    locales,
    textValue,
    richTextValue,
    richTextChange,
    numberValue,
    numberChange,
    selectOptions,
    referenceOptions,
    sectionsValue,
  };
}
