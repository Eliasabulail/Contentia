// Client-safe constants (no Node imports).
export const FIELD_TYPES = ["text","textarea","number","boolean","date","slug","select","reference","richText","image","sections"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const SECTION_TYPES = {
  hero: { title: "Hero", props: ["heading", "description", "primaryLabel", "primaryHref"] },
  featureGrid: { title: "Feature grid", props: ["heading", "description"] },
  testimonial: { title: "Testimonial", props: ["quote", "author"] },
  cta: { title: "Call to action", props: ["heading", "primaryLabel", "primaryHref"] },
  richTextBlock: { title: "Text block", props: ["heading", "description"] },
} as const;
export type SectionType = keyof typeof SECTION_TYPES;
