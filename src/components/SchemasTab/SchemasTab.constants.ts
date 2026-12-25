import type { Json } from "@/lib/models";

export const INITIAL_SCHEMA_FIELDS: Json[] = [
  { name: "title", title: "Title", type: "text", required: true, localized: true },
  { name: "slug", title: "Slug", type: "slug", required: true },
];
