import { useState } from "react";
import { FIELD_TYPES } from "@/lib/constants";
import { schemasAdapter } from "@/lib/adapters/schemas.adapter";
import type { Json } from "@/lib/models";
import { INITIAL_SCHEMA_FIELDS } from "./SchemasTab.constants";
import type { SchemasTabProps } from "./SchemasTab.types";

export function useSchemasTab({ projectId, run }: SchemasTabProps) {
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [fields, setFields] = useState<Json[]>(INITIAL_SCHEMA_FIELDS);

  const updateField = (index: number, patch: Json) =>
    setFields(fields.map((x, xi) => (xi === index ? { ...x, ...patch } : x)));

  const updateFieldType = (index: number, type: string) =>
    updateField(index, {
      type,
      options: type === "select" ? ["Option A", "Option B"] : undefined,
      referenceTo: type === "reference" ? ["author"] : undefined,
    });

  const addField = () => setFields([...fields, { name: "", title: "", type: "text" }]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(() => schemasAdapter.create(projectId, { name, title, fields }), "Schema created");
  };

  const fieldRows = fields.map((field, index) => ({
    index,
    name: String(field.name),
    title: String(field.title),
    type: String(field.type),
    required: !!field.required,
    localized: !!field.localized,
  }));

  return {
    name,
    setName,
    title,
    setTitle,
    fieldRows,
    fieldTypes: FIELD_TYPES,
    updateField,
    updateFieldType,
    addField,
    submit,
  };
}
