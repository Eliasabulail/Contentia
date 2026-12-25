import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { t, type Lang } from "@/lib/i18n";
import type { Json } from "@/lib/models";
import { authAdapter } from "@/lib/adapters/auth.adapter";
import { projectsAdapter } from "@/lib/adapters/projects.adapter";
import { documentsAdapter } from "@/lib/adapters/documents.adapter";
import { mediaAdapter } from "@/lib/adapters/media.adapter";
import { apiKeysAdapter } from "@/lib/adapters/api-keys.adapter";
import { webhooksAdapter } from "@/lib/adapters/webhooks.adapter";
import { auditAdapter } from "@/lib/adapters/audit.adapter";
import type { PreviewWidth, StudioTab } from "./Studio.types";

export function useStudio() {
  const qc = useQueryClient();
  const [lang, setLang] = useState<Lang>("en");
  const [tab, setTab] = useState<StudioTab>("content");
  const [projectId, setProjectId] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<Json>({});
  const [saveState, setSaveState] = useState("");
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [newType, setNewType] = useState("article");
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [rawKey, setRawKey] = useState("");
  const [scheduleAt, setScheduleAt] = useState("");
  const [previewWidth, setPreviewWidth] = useState<PreviewWidth>("desktop");
  const L = t[lang];

  const me = useQuery({ queryKey: ["me"], queryFn: () => authAdapter.me() });
  const projects = useMemo(() => me.data?.projects ?? [], [me.data]);
  useEffect(() => {
    if (!projectId && projects[0]) setProjectId(projects[0].id);
  }, [projects, projectId]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const detail = useQuery({
    queryKey: ["project", projectId],
    enabled: !!projectId,
    queryFn: () => projectsAdapter.getProject(projectId),
  });
  const docs = useQuery({
    queryKey: ["docs", projectId, q, typeFilter, statusFilter],
    enabled: !!projectId,
    queryFn: () =>
      documentsAdapter.list(projectId, { q, type: typeFilter, status: statusFilter }),
  });
  const assets = useQuery({
    queryKey: ["assets", projectId],
    enabled: !!projectId && tab === "media",
    queryFn: () => mediaAdapter.list(projectId),
  });
  const keys = useQuery({
    queryKey: ["keys", projectId],
    enabled: !!projectId && tab === "keys",
    queryFn: () => apiKeysAdapter.list(projectId),
  });
  const hooks = useQuery({
    queryKey: ["hooks", projectId],
    enabled: !!projectId && tab === "webhooks",
    queryFn: () => webhooksAdapter.get(projectId),
  });
  const audit = useQuery({
    queryKey: ["audit", projectId],
    enabled: !!projectId && tab === "audit",
    queryFn: () => auditAdapter.list(projectId),
  });

  const types = detail.data?.documentTypes ?? [];
  const selected = (docs.data ?? []).find((d) => d.id === selectedId);
  const selectedType = types.find((x) => x.name === selected?.typeName);
  useEffect(() => {
    if (selected) setDraft(JSON.parse(JSON.stringify(selected.draftData)) as Json);
  }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps
  const refresh = useCallback(() => {
    void qc.invalidateQueries();
  }, [qc]);
  const run = async (fn: () => Promise<unknown>, okMsg = "") => {
    setError("");
    try {
      await fn();
      if (okMsg) setSaveState(okMsg);
      refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const tabs: { key: StudioTab; label: string }[] = [
    { key: "content", label: L.content },
    { key: "builder", label: L.builder },
    { key: "media", label: L.media },
    { key: "schemas", label: L.schemas },
    { key: "keys", label: L.apiKeys },
    { key: "webhooks", label: L.webhooks },
    { key: "members", label: L.members },
    { key: "audit", label: L.audit },
  ];
  const pageDocs = useMemo(
    () => (docs.data ?? []).filter((d) => d.typeName === "page"),
    [docs.data],
  );
  const listedDocs = tab === "builder" ? pageDocs : docs.data ?? [];
  const hasDocuments = (docs.data ?? []).length > 0;
  const dir = lang === "ar" ? "rtl" : "ltr";
  const userLine = `${me.data?.user.email ?? ""} - ${detail.data?.role ?? ""}`;
  const contentTitle = tab === "builder" ? L.builder : L.content;
  const editorMeta = selected && selectedType
    ? `${selected.typeName} - schema v${selectedType.schemaVersion} - updated ${selected.updatedAtLabel}`
    : "";
  const previewSections = (draft.sections as Json[] | undefined) ?? [];
  const versionRows = selected ? selected.versions.slice().reverse() : [];

  const selectProject = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    setSelectedId("");
  };
  const toggleLang = () => setLang(lang === "en" ? "ar" : "en");
  const logout = () =>
    void run(async () => {
      await authAdapter.logout();
      window.location.href = "/";
    });

  const createDocument = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const dt = types.find((x) => x.name === newType);
      const fields = dt?.fields ?? [];
      const data: Json = {};
      for (const f of fields) {
        if (f.name === "title" || f.name === "name")
          data[String(f.name)] = f.localized ? { en: newTitle, ar: "" } : newTitle;
        else if (f.name === "slug")
          data.slug = newSlug || newTitle.toLowerCase().trim()
            .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-").replace(/^-+|-+$/g, "");
        else if (f.type === "sections")
          data[String(f.name)] = [
            {
              _type: "hero",
              heading: newTitle,
              description: "",
              primaryLabel: "Start",
              primaryHref: "/",
            },
          ];
        else if (f.type === "richText")
          data[String(f.name)] = f.localized ? { en: [""], ar: [""] } : [""];
        else if (f.type === "boolean") data[String(f.name)] = false;
      }
      const created = await documentsAdapter.create(projectId, newType, data);
      setSelectedId(created.id);
      setNewTitle("");
      setNewSlug("");
    }, L.saved);
  };

  const updateDraftField = (fieldName: string, value: unknown) => {
    setDraft({ ...draft, [fieldName]: value });
    setSaveState("Unsaved changes");
  };
  const saveDocument = () => {
    if (!selected) return;
    void run(async () => {
      setSaveState(L.saving);
      await documentsAdapter.save(selected.id, draft);
    }, L.saved);
  };
  const publishDocument = () => {
    if (!selected) return;
    void run(async () => {
      await documentsAdapter.save(selected.id, draft);
      await documentsAdapter.action(selected.id, "publish");
    }, L.published);
  };
  const scheduleDocument = () => {
    if (!selected) return;
    const when = new Date(scheduleAt);
    if (!scheduleAt || Number.isNaN(when.getTime())) {
      setError("Pick a valid date and time to schedule publishing");
      return;
    }
    void run(async () => {
      await documentsAdapter.save(selected.id, draft);
      await documentsAdapter.action(selected.id, "publish", { scheduledAt: when.toISOString() });
    }, L.scheduled);
  };
  const unpublishDocument = () => {
    if (!selected) return;
    void run(() => documentsAdapter.action(selected.id, "unpublish"));
  };
  const deleteDocument = () => {
    if (!selected) return;
    if (confirm("Delete this document?"))
      void run(async () => {
        await documentsAdapter.remove(selected.id);
        setSelectedId("");
      });
  };
  const restoreVersion = (version: number) => {
    if (!selected) return;
    const restored = selected.versions.find((v) => v.version === version) as Json | undefined;
    void run(async () => {
      await documentsAdapter.action(selected.id, "restore", { version });
      if (restored?.data) setDraft(JSON.parse(JSON.stringify(restored.data)) as Json);
    }, L.saved);
  };

  const createApiKey = () =>
    void run(async () => {
      setRawKey(await apiKeysAdapter.createProductionKey(projectId));
    });
  const revokeApiKey = (keyId: string) =>
    void run(() => apiKeysAdapter.revoke(keyId));

  return {
    L,
    lang,
    dir,
    tab,
    setTab,
    tabs,
    toggleLang,
    logout,
    me,
    projects,
    projectId,
    selectProject,
    userLine,
    detail,
    docs,
    listedDocs,
    hasDocuments,
    types,
    selected,
    selectedId,
    setSelectedId,
    selectedType,
    draft,
    updateDraftField,
    saveState,
    error,
    q,
    setQ,
    typeFilter,
    setTypeFilter,
    statusFilter,
    setStatusFilter,
    newType,
    setNewType,
    newTitle,
    setNewTitle,
    newSlug,
    setNewSlug,
    createDocument,
    contentTitle,
    editorMeta,
    previewSections,
    previewWidth,
    setPreviewWidth,
    scheduleAt,
    setScheduleAt,
    saveDocument,
    publishDocument,
    scheduleDocument,
    unpublishDocument,
    deleteDocument,
    versionRows,
    restoreVersion,
    assets,
    keys,
    rawKey,
    createApiKey,
    revokeApiKey,
    hooks,
    audit,
    run,
  };
}
