import { SECTION_TYPES, type SectionType } from "@/lib/constants";
import type { Json } from "@/lib/models";
import type { SectionsEditorProps } from "./SectionsEditor.types";

export function useSectionsEditor({ value, onChange }: SectionsEditorProps) {
  const move = (i: number, dir: number) => {
    const next = [...value];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j]!, next[i]!];
    onChange(next);
  };
  const duplicate = (i: number) =>
    onChange([...value.slice(0, i + 1), { ...value[i] }, ...value.slice(i + 1)]);
  const remove = (i: number) => onChange(value.filter((_, x) => x !== i));
  const updateProp = (i: number, prop: string, next: string) =>
    onChange(value.map((x, xi) => (xi === i ? { ...x, [prop]: next } : x)));
  const add = (type: SectionType) =>
    onChange([...value, { _type: type, heading: SECTION_TYPES[type].title }]);

  const sections = value.map((section: Json, index: number) => {
    const definition = SECTION_TYPES[section._type as SectionType];
    return {
      index,
      title: definition?.title ?? String(section._type),
      props: (definition?.props ?? []).map((prop) => ({
        name: prop,
        value: String(section[prop] ?? ""),
      })),
    };
  });
  const addOptions = (Object.keys(SECTION_TYPES) as SectionType[]).map((type) => ({
    type,
    title: SECTION_TYPES[type].title,
  }));

  return { sections, addOptions, move, duplicate, remove, updateProp, add };
}
