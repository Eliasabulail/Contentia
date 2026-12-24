"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Logo } from "./Logo";
import { brand } from "@/lib/brand";
import { t, type Lang } from "@/lib/i18n";
import { FIELD_TYPES, SECTION_TYPES, type SectionType } from "@/lib/constants";

type Json = Record<string, unknown>;
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) } });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}
const post = <T,>(url: string, body: unknown) => api<T>(url, { method: "POST", body: JSON.stringify(body) });
const titleOf = (d: Json): string => {
  const data = (d.draftData ?? {}) as Json;
  const title = data.title ?? data.name ?? d.typeName;
  if (title && typeof title === "object") return String((title as Json).en ?? Object.values(title as Json)[0] ?? d.typeName);
  return String(title ?? d.typeName);
};

export function Studio() {
  const qc = useQueryClient();
  const [lang, setLang] = useState<Lang>("en");
  const [tab, setTab] = useState("content");
  const [projectId, setProjectId] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<Json>({});
  const [saveState, setSaveState] = useState("");
  const [error, setError] = useState("");
  const [q, setQ] = useState(""); const [typeFilter, setTypeFilter] = useState(""); const [statusFilter, setStatusFilter] = useState("");
  const [newType, setNewType] = useState("article"); const [newTitle, setNewTitle] = useState(""); const [newSlug, setNewSlug] = useState("");
  const [rawKey, setRawKey] = useState(""); const [scheduleAt, setScheduleAt] = useState("");
  const [previewWidth, setPreviewWidth] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const L = t[lang];

  const me = useQuery({ queryKey: ["me"], queryFn: () => api<Json>("/api/auth/me") });
  const projects = useMemo(() => (me.data?.projects as Json[] | undefined) ?? [], [me.data]);
  useEffect(() => { if (!projectId && projects[0]) setProjectId(String(projects[0].id)); }, [projects, projectId]);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; }, [lang]);

  const detail = useQuery({ queryKey: ["project", projectId], enabled: !!projectId, queryFn: () => api<Json>(`/api/projects/${projectId}`) });
  const docs = useQuery({ queryKey: ["docs", projectId, q, typeFilter, statusFilter], enabled: !!projectId, queryFn: () => api<Json[]>(`/api/projects/${projectId}/documents?q=${encodeURIComponent(q)}&type=${typeFilter}&status=${statusFilter}`) });
  const assets = useQuery({ queryKey: ["assets", projectId], enabled: !!projectId && tab === "media", queryFn: () => api<Json[]>(`/api/projects/${projectId}/assets`) });
  const keys = useQuery({ queryKey: ["keys", projectId], enabled: !!projectId && tab === "keys", queryFn: () => api<Json[]>(`/api/projects/${projectId}/api-keys`) });
  const hooks = useQuery({ queryKey: ["hooks", projectId], enabled: !!projectId && tab === "webhooks", queryFn: () => api<Json>(`/api/projects/${projectId}/webhooks`) });
  const audit = useQuery({ queryKey: ["audit", projectId], enabled: !!projectId && tab === "audit", queryFn: () => api<Json[]>(`/api/projects/${projectId}/audit`) });

  const types = (detail.data?.documentTypes as Json[] | undefined) ?? [];
  const selected = (docs.data ?? []).find((d) => d.id === selectedId);
  const selectedType = types.find((x) => x.name === selected?.typeName);
  useEffect(() => { if (selected) setDraft(JSON.parse(JSON.stringify(selected.draftData ?? {})) as Json); }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps
  const refresh = useCallback(() => { void qc.invalidateQueries(); }, [qc]);
  const run = async (fn: () => Promise<unknown>, okMsg = "") => {
    setError("");
    try { await fn(); if (okMsg) setSaveState(okMsg); refresh(); }
    catch (e) { setError((e as Error).message); }
  };

  const tabs = [["content", L.content], ["builder", L.builder], ["media", L.media], ["schemas", L.schemas], ["keys", L.apiKeys], ["webhooks", L.webhooks], ["members", L.members], ["audit", L.audit]] as const;
  const pageDocs = useMemo(() => (docs.data ?? []).filter((d) => d.typeName === "page"), [docs.data]);

  if (me.isLoading) return <main className="p-10 text-center text-slate-500">Loading {brand.name} Studio...</main>;
  if (me.isError) return <main className="p-10 text-center"><p className="mb-4">Please sign in.</p><a className="btn" href="/login">{L.signIn}</a></main>;

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="bg-slate-900 p-5 text-slate-300">
        <Logo light />
        <p className="mt-1 text-xs text-slate-400">{String((me.data?.user as Json)?.email ?? "")} - {String(detail.data?.role ?? "")}</p>
        <label className="label mt-6 !text-slate-400">Project</label>
        <select className="input !bg-slate-800 !text-white" value={projectId} onChange={(e) => { setProjectId(e.target.value); setSelectedId(""); }}>
          {projects.map((p) => <option key={String(p.id)} value={String(p.id)}>{String(p.name)}</option>)}
        </select>
        <nav className="mt-6 space-y-1">
          {tabs.map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} className={`block w-full rounded-lg px-3 py-2 text-start text-sm font-semibold ${tab === key ? "bg-brand-600 text-white" : "hover:bg-slate-800"}`}>{label}</button>
          ))}
        </nav>
        <div className="mt-8 flex gap-2">
          <button className="btn-ghost flex-1" onClick={() => setLang(lang === "en" ? "ar" : "en")}>{lang === "en" ? "العربية" : "English"}</button>
          <button className="btn-ghost flex-1" onClick={() => void run(async () => { await post("/api/auth/logout", {}); window.location.href = "/"; })}>{L.logout}</button>
        </div>
      </aside>

      <main className="p-5 lg:p-8">
        {!!me.data?.demoMode && <p className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">{L.demoBanner}</p>}
        {error && <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}

        {(tab === "content" || tab === "builder") && (
          <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
            <section>
              <h1 className="text-2xl font-extrabold">{tab === "builder" ? L.builder : L.content}</h1>
              <div className="card mt-4 space-y-3">
                <input className="input" placeholder={L.search} value={q} onChange={(e) => setQ(e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <select className="input" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}><option value="">All types</option>{types.map((x) => <option key={String(x.id)} value={String(x.name)}>{String(x.title)}</option>)}</select>
                  <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="">All statuses</option><option value="draft">{L.draft}</option><option value="published">{L.published}</option><option value="scheduled">{L.scheduled}</option></select>
                </div>
                <div className="space-y-2">
                  {(tab === "builder" ? pageDocs : docs.data ?? []).map((d) => (
                    <button key={String(d.id)} onClick={() => setSelectedId(String(d.id))} className={`block w-full rounded-xl border p-3 text-start ${selectedId === d.id ? "border-brand-500 bg-brand-50" : "border-slate-200 bg-white"}`}>
                      <span className="flex items-center justify-between gap-2"><b className="truncate">{titleOf(d)}</b><StatusBadge status={String(d.status)} published={!!d.publishedData} lang={lang} /></span>
                      <span className="mt-1 block text-xs text-slate-500">{String(d.typeName)} - {String(d.environmentKey)}</span>
                    </button>
                  ))}
                  {(docs.data ?? []).length === 0 && <p className="text-sm text-slate-500">No documents yet.</p>}
                </div>
              </div>
              <form className="card mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); void run(async () => {
                const dt = types.find((x) => x.name === newType); const fields = (dt?.fields as Json[] | undefined) ?? [];
                const data: Json = {};
                for (const f of fields) {
                  if (f.name === "title" || f.name === "name") data[String(f.name)] = f.localized ? { en: newTitle, ar: "" } : newTitle;
                  else if (f.name === "slug") data.slug = newSlug || newTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                  else if (f.type === "sections") data[String(f.name)] = [{ _type: "hero", heading: newTitle, description: "", primaryLabel: "Start", primaryHref: "/" }];
                  else if (f.type === "richText") data[String(f.name)] = f.localized ? { en: [""], ar: [""] } : [""];
                  else if (f.type === "boolean") data[String(f.name)] = false;
                }
                const created = await post<Json>(`/api/projects/${projectId}/documents`, { typeName: newType, data });
                setSelectedId(String(created.id)); setNewTitle(""); setNewSlug("");
              }, L.saved); }}>
                <h2 className="font-bold">{L.newDocument}</h2>
                <select className="input" value={newType} onChange={(e) => setNewType(e.target.value)}>{types.map((x) => <option key={String(x.id)} value={String(x.name)}>{String(x.title)}</option>)}</select>
                <input className="input" placeholder="Title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} required />
                <input className="input" placeholder="slug (optional)" value={newSlug} onChange={(e) => setNewSlug(e.target.value)} />
                <button className="btn w-full">Create draft</button>
              </form>
            </section>

            <section>
              {!selected || !selectedType ? <div className="card text-slate-500">Select a document to edit. Draft changes never affect the published snapshot until you publish.</div> : (
                <div className="card">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><h2 className="text-xl font-extrabold">{titleOf(selected)}</h2><p className="text-xs text-slate-500">{String(selected.typeName)} - schema v{String(selectedType.schemaVersion)} - updated {new Date(String(selected.updatedAt)).toLocaleString()}</p></div>
                    <StatusBadge status={String(selected.status)} published={!!selected.publishedData} lang={lang} />
                  </div>
                  <div className="mt-5 space-y-4">
                    {((selectedType.fields as Json[]) ?? []).map((f) => (
                      <FieldEditor key={String(f.name)} field={f} value={draft[String(f.name)]} docs={docs.data ?? []}
                        onChange={(v) => { setDraft({ ...draft, [String(f.name)]: v }); setSaveState("Unsaved changes"); }} />
                    ))}
                  </div>
                  {tab === "builder" && <BuilderPreview sections={(draft.sections as Json[] | undefined) ?? []} width={previewWidth} setWidth={setPreviewWidth} />}
                  <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                    <button className="btn" onClick={() => void run(async () => { setSaveState(L.saving); await api(`/api/documents/${selected.id}`, { method: "PATCH", body: JSON.stringify({ data: draft }) }); }, L.saved)}>{L.save}</button>
                    <button className="btn !bg-green-600 hover:!bg-green-700" onClick={() => void run(async () => { await api(`/api/documents/${selected.id}`, { method: "PATCH", body: JSON.stringify({ data: draft }) }); await post(`/api/documents/${selected.id}/actions`, { action: "publish" }); }, L.published)}>{L.publish}</button>
                    <input type="datetime-local" className="input !w-auto" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} />
                    <button className="btn-ghost" disabled={!scheduleAt} onClick={() => void run(() => post(`/api/documents/${selected.id}/actions`, { action: "publish", scheduledAt: new Date(scheduleAt).toISOString() }), L.scheduled)}>Schedule</button>
                    <button className="btn-ghost" onClick={() => void run(() => post(`/api/documents/${selected.id}/actions`, { action: "unpublish" }))}>{L.unpublish}</button>
                    <button className="btn-ghost !text-red-600" onClick={() => { if (confirm("Delete this document?")) void run(async () => { await api(`/api/documents/${selected.id}`, { method: "DELETE" }); setSelectedId(""); }); }}>Delete</button>
                    <span className="text-sm font-semibold text-slate-500">{saveState}</span>
                  </div>
                  <details className="mt-5"><summary className="cursor-pointer text-sm font-bold">Version history ({((selected.versions as Json[]) ?? []).length})</summary>
                    <div className="mt-2 space-y-1 text-sm">{((selected.versions as Json[]) ?? []).slice().reverse().map((v) => (
                      <div key={String(v.version)} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2"><span>v{String(v.version)} - {String(v.note)} - {new Date(String(v.savedAt)).toLocaleString()}</span>
                      <button className="font-semibold text-brand-600" onClick={() => void run(() => post(`/api/documents/${selected.id}/actions`, { action: "restore", version: v.version }))}>Restore as draft</button></div>))}
                    </div></details>
                </div>
              )}
            </section>
          </div>
        )}

        {tab === "media" && <MediaTab projectId={projectId} assets={assets.data ?? []} run={run} />}
        {tab === "schemas" && <SchemasTab projectId={projectId} types={types} run={run} />}
        {tab === "keys" && (
          <section className="max-w-3xl"><h1 className="text-2xl font-extrabold">{L.apiKeys}</h1>
            <p className="mt-2 text-sm text-slate-600">Delivery keys are hashed at rest, scoped to project + environment, and shown once. Published content only.</p>
            <button className="btn mt-4" onClick={() => void run(async () => { const k = await post<Json>(`/api/projects/${projectId}/api-keys`, { name: "Delivery key", environmentKey: "production" }); setRawKey(String(k.rawKey)); })}>Create production key</button>
            {rawKey && <p className="mt-4 break-all rounded-xl bg-slate-900 p-4 font-mono text-xs text-green-300">{rawKey}<span className="mt-1 block font-sans text-slate-300">Copy it now - it will not be shown again.</span></p>}
            <div className="mt-5 space-y-2">{(keys.data ?? []).map((k) => <div key={String(k.id)} className="card flex items-center justify-between"><div><b>{String(k.name)}</b><p className="text-xs text-slate-500">{String(k.prefix)}... - {String(k.environmentKey)}{k.revokedAt ? " - revoked" : ""}</p></div>{!k.revokedAt && <button className="btn-ghost !text-red-600" onClick={() => void run(() => api(`/api/api-keys/${k.id}`, { method: "DELETE" }))}>Revoke</button>}</div>)}</div>
            <pre className="mt-6 overflow-x-auto rounded-2xl bg-slate-900 p-5 text-xs text-slate-100">{`curl -H "x-api-key: cms_..." \\\n  /api/delivery/${projectId}/production/documents?type=article&locale=ar`}</pre>
          </section>
        )}
        {tab === "webhooks" && <WebhooksTab projectId={projectId} data={hooks.data} run={run} />}
        {tab === "members" && <MembersTab projectId={projectId} members={(detail.data?.members as Json[] | undefined) ?? []} run={run} />}
        {tab === "audit" && <section className="max-w-3xl"><h1 className="text-2xl font-extrabold">{L.audit}</h1><div className="card mt-4 space-y-2">{(audit.data ?? []).map((a) => <div key={String(a.id)} className="flex justify-between gap-3 border-b border-slate-50 pb-2 text-sm"><span><b>{String(a.action)}</b> - {String(a.resource)}</span><span className="text-slate-400">{new Date(String(a.createdAt)).toLocaleString()}</span></div>)}</div></section>}
      </main>
    </div>
  );
}

function StatusBadge({ status, published, lang }: { status: string; published: boolean; lang: Lang }) {
  const L = t[lang];
  const label = status === "scheduled" ? L.scheduled : published && status === "published" ? L.published : published ? `${L.published} + ${L.draft}` : L.draft;
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${published ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{label}</span>;
}

function FieldEditor({ field, value, docs, onChange }: { field: Json; value: unknown; docs: Json[]; onChange: (v: unknown) => void }) {
  const type = String(field.type); const localized = !!field.localized;
  const renderOne = (v: unknown, set: (x: unknown) => void, dir?: string) => {
    if (type === "textarea") return <textarea dir={dir} className="input" rows={3} value={String(v ?? "")} onChange={(e) => set(e.target.value)} />;
    if (type === "richText") return <textarea dir={dir} className="input" rows={5} placeholder="One paragraph per blank line" value={Array.isArray(v) ? v.join("\n\n") : String(v ?? "")} onChange={(e) => set(e.target.value.split(/\n\s*\n/))} />;
    if (type === "number") return <input className="input" type="number" value={v === undefined ? "" : String(v)} onChange={(e) => set(e.target.value === "" ? undefined : Number(e.target.value))} />;
    if (type === "boolean") return <input type="checkbox" className="h-5 w-5" checked={!!v} onChange={(e) => set(e.target.checked)} />;
    if (type === "date") return <input className="input" type="date" value={String(v ?? "")} onChange={(e) => set(e.target.value)} />;
    if (type === "select") return <select className="input" value={String(v ?? "")} onChange={(e) => set(e.target.value)}><option value="">-</option>{((field.options as string[]) ?? []).map((o) => <option key={o}>{o}</option>)}</select>;
    if (type === "reference") return <select className="input" value={String(v ?? "")} onChange={(e) => set(e.target.value)}><option value="">-</option>{docs.filter((d) => ((field.referenceTo as string[]) ?? []).includes(String(d.typeName))).map((d) => <option key={String(d.id)} value={String(d.id)}>{titleOf(d)}</option>)}</select>;
    if (type === "sections") return <SectionsEditor value={(v as Json[] | undefined) ?? []} onChange={set} />;
    return <input dir={dir} className="input" value={String(v ?? "")} onChange={(e) => set(e.target.value)} />;
  };
  return (
    <div>
      <label className="label">{String(field.title)}{field.required ? " *" : ""} <span className="normal-case text-slate-400">({type}{localized ? ", EN/AR" : ""})</span></label>
      {localized ? (
        <div className="grid gap-2 md:grid-cols-2">
          <div><span className="text-xs font-bold text-slate-400">EN</span>{renderOne((value as Json | undefined)?.en, (x) => onChange({ ...((value as Json) ?? {}), en: x }), "ltr")}</div>
          <div><span className="text-xs font-bold text-slate-400">AR</span>{renderOne((value as Json | undefined)?.ar, (x) => onChange({ ...((value as Json) ?? {}), ar: x }), "rtl")}</div>
        </div>
      ) : renderOne(value, onChange)}
    </div>
  );
}

function SectionsEditor({ value, onChange }: { value: Json[]; onChange: (v: Json[]) => void }) {
  const move = (i: number, dir: number) => { const next = [...value]; const j = i + dir; if (j < 0 || j >= next.length) return; [next[i], next[j]] = [next[j]!, next[i]!]; onChange(next); };
  return (
    <div className="space-y-3 rounded-xl bg-slate-50 p-3">
      {value.map((s, i) => (
        <div key={i} className="rounded-xl bg-white p-3 shadow-sm">
          <div className="flex items-center justify-between"><b className="text-sm">{SECTION_TYPES[s._type as SectionType]?.title ?? String(s._type)}</b>
            <span className="flex gap-1"><button className="btn-ghost !px-2 !py-1" onClick={() => move(i, -1)}>↑</button><button className="btn-ghost !px-2 !py-1" onClick={() => move(i, 1)}>↓</button>
            <button className="btn-ghost !px-2 !py-1" onClick={() => onChange([...value.slice(0, i + 1), { ...s }, ...value.slice(i + 1)])}>Duplicate</button>
            <button className="btn-ghost !px-2 !py-1 !text-red-600" onClick={() => onChange(value.filter((_, x) => x !== i))}>Remove</button></span></div>
          <div className="mt-2 grid gap-2 md:grid-cols-2">
            {(SECTION_TYPES[s._type as SectionType]?.props ?? []).map((p) => (
              <label key={p} className="text-xs font-semibold text-slate-500">{p}<input className="input mt-1" value={String(s[p] ?? "")} onChange={(e) => onChange(value.map((x, xi) => xi === i ? { ...x, [p]: e.target.value } : x))} /></label>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">{(Object.keys(SECTION_TYPES) as SectionType[]).map((k) => (
        <button key={k} className="btn-ghost" onClick={() => onChange([...value, { _type: k, heading: SECTION_TYPES[k].title }])}>+ {SECTION_TYPES[k].title}</button>))}
      </div>
    </div>
  );
}

function BuilderPreview({ sections, width, setWidth }: { sections: Json[]; width: string; setWidth: (w: "desktop" | "tablet" | "mobile") => void }) {
  const max = width === "mobile" ? 390 : width === "tablet" ? 768 : 1100;
  return (
    <div className="mt-6">
      <div className="flex items-center justify-between"><h3 className="font-bold">Live preview (draft)</h3>
        <span className="flex gap-1">{(["desktop", "tablet", "mobile"] as const).map((w) => <button key={w} className={`btn-ghost !px-3 !py-1 capitalize ${width === w ? "!border-brand-500 text-brand-700" : ""}`} onClick={() => setWidth(w)}>{w}</button>)}</span></div>
      <div className="mx-auto mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all" style={{ maxWidth: max }}>
        {sections.map((s, i) => (
          <div key={i} className={s._type === "hero" ? "bg-slate-900 px-8 py-14 text-center text-white" : s._type === "cta" ? "bg-brand-600 px-8 py-10 text-center text-white" : "px-8 py-10 text-center"}>
            <h4 className="text-2xl font-extrabold">{String(s.heading ?? s.quote ?? "")}</h4>
            {!!s.description && <p className="mx-auto mt-2 max-w-xl opacity-80">{String(s.description)}</p>}
            {!!s.author && <p className="mt-2 text-sm opacity-70">{String(s.author)}</p>}
            {!!s.primaryLabel && <span className="mt-4 inline-block rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-900">{String(s.primaryLabel)}</span>}
          </div>
        ))}
        {sections.length === 0 && <p className="p-8 text-center text-slate-400">Add a section to preview.</p>}
      </div>
    </div>
  );
}

function MediaTab({ projectId, assets, run }: { projectId: string; assets: Json[]; run: (fn: () => Promise<unknown>, msg?: string) => Promise<void> }) {
  const [alt, setAlt] = useState("");
  return <section><h1 className="text-2xl font-extrabold">Media library</h1>
    <p className="mt-2 text-sm text-slate-600">Demo storage adapter keeps files on the asset record; set S3_* env vars for production object storage (signed uploads are the next media step).</p>
    <div className="card mt-4 flex flex-wrap items-center gap-3">
      <input className="input !w-64" placeholder="Alt text" value={alt} onChange={(e) => setAlt(e.target.value)} />
      <input type="file" accept="image/*,.pdf,.txt" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = () => void run(() => post(`/api/projects/${projectId}/assets`, { filename: file.name, mimeType: file.type || "text/plain", size: file.size, altText: alt, dataUrl: String(reader.result) }), "Uploaded");
        reader.readAsDataURL(file); }} />
    </div>
    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{assets.map((a) => (
      <div key={String(a.id)} className="card">
        {String(a.mimeType).startsWith("image/") ? <img src={String(a.url)} alt={String(a.altText)} className="h-36 w-full rounded-lg object-cover" /> : <div className="flex h-36 items-center justify-center rounded-lg bg-slate-100 font-bold">{String(a.mimeType)}</div>}
        <p className="mt-2 truncate text-sm font-semibold">{String(a.filename)}</p>
        <p className="text-xs text-slate-500">{Math.round(Number(a.size) / 1024)} KB - {String(a.storage)} - {String(a.id)}</p>
        <button className="btn-ghost mt-2 !text-red-600" onClick={() => void run(() => api(`/api/assets/${a.id}`, { method: "DELETE" }))}>Delete</button>
      </div>))}</div>
  </section>;
}

function SchemasTab({ projectId, types, run }: { projectId: string; types: Json[]; run: (fn: () => Promise<unknown>, msg?: string) => Promise<void> }) {
  const [name, setName] = useState(""); const [title, setTitle] = useState("");
  const [fields, setFields] = useState<Json[]>([{ name: "title", title: "Title", type: "text", required: true, localized: true }, { name: "slug", title: "Slug", type: "slug", required: true }]);
  return <section className="max-w-4xl"><h1 className="text-2xl font-extrabold">Schemas</h1>
    <div className="mt-4 grid gap-4 md:grid-cols-2">{types.map((x) => <div key={String(x.id)} className="card"><b>{String(x.title)}</b> <span className="text-xs text-slate-500">{String(x.name)} - v{String(x.schemaVersion)}</span>
      <ul className="mt-2 text-sm text-slate-600">{((x.fields as Json[]) ?? []).map((f) => <li key={String(f.name)}>{String(f.name)} - {String(f.type)}{f.localized ? " - EN/AR" : ""}{f.required ? " - required" : ""}</li>)}</ul></div>)}</div>
    <form className="card mt-6 space-y-3" onSubmit={(e) => { e.preventDefault(); void run(() => post(`/api/projects/${projectId}/schemas`, { name, title, fields }), "Schema created"); }}>
      <h2 className="font-bold">New document type</h2>
      <div className="grid gap-2 md:grid-cols-2"><input className="input" placeholder="name (camelCase)" value={name} onChange={(e) => setName(e.target.value)} required /><input className="input" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
      {fields.map((f, i) => <div key={i} className="grid gap-2 md:grid-cols-[1fr_1fr_140px_auto_auto]">
        <input className="input" placeholder="fieldName" value={String(f.name)} onChange={(e) => setFields(fields.map((x, xi) => xi === i ? { ...x, name: e.target.value } : x))} />
        <input className="input" placeholder="Field title" value={String(f.title)} onChange={(e) => setFields(fields.map((x, xi) => xi === i ? { ...x, title: e.target.value } : x))} />
        <select className="input" value={String(f.type)} onChange={(e) => setFields(fields.map((x, xi) => xi === i ? { ...x, type: e.target.value, options: e.target.value === "select" ? ["Option A", "Option B"] : undefined, referenceTo: e.target.value === "reference" ? ["author"] : undefined } : x))}>{FIELD_TYPES.map((ft) => <option key={ft}>{ft}</option>)}</select>
        <label className="flex items-center gap-1 text-xs font-semibold"><input type="checkbox" checked={!!f.required} onChange={(e) => setFields(fields.map((x, xi) => xi === i ? { ...x, required: e.target.checked } : x))} /> required</label>
        <label className="flex items-center gap-1 text-xs font-semibold"><input type="checkbox" checked={!!f.localized} onChange={(e) => setFields(fields.map((x, xi) => xi === i ? { ...x, localized: e.target.checked } : x))} /> EN/AR</label>
      </div>)}
      <div className="flex gap-2"><button type="button" className="btn-ghost" onClick={() => setFields([...fields, { name: "", title: "", type: "text" }])}>+ Field</button><button className="btn">Create schema</button></div>
    </form></section>;
}

function WebhooksTab({ projectId, data, run }: { projectId: string; data?: Json; run: (fn: () => Promise<unknown>, msg?: string) => Promise<void> }) {
  const [url, setUrl] = useState(""); const [result, setResult] = useState("");
  const hooks = (data?.webhooks as Json[] | undefined) ?? []; const outbox = (data?.outbox as Json[] | undefined) ?? [];
  return <section className="max-w-3xl"><h1 className="text-2xl font-extrabold">Webhooks</h1>
    <p className="mt-2 text-sm text-slate-600">HMAC-SHA256 signed payloads (<code>x-contentia-signature</code>), outbox queue, exponential backoff, max 5 attempts.</p>
    <form className="card mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); void run(() => post(`/api/projects/${projectId}/webhooks`, { url, events: ["document.published", "document.unpublished", "document.created", "document.updated", "document.deleted", "asset.created"] }), "Webhook created"); }}>
      <input className="input" placeholder="https://your-site.com/rebuild" value={url} onChange={(e) => setUrl(e.target.value)} required /><button className="btn">Add</button></form>
    <div className="mt-4 space-y-2">{hooks.map((h) => <div key={String(h.id)} className="card"><b className="break-all">{String(h.url)}</b><p className="text-xs text-slate-500">{((h.events as string[]) ?? []).join(", ")}</p><p className="break-all font-mono text-xs text-slate-400">secret: {String(h.secret)}</p></div>)}</div>
    <button className="btn mt-5" onClick={() => void run(async () => { const r = await post<Json>("/api/internal/jobs/run", {}); setResult(JSON.stringify(r)); })}>Run jobs now (scheduled + outbox)</button>
    {result && <p className="mt-3 rounded-xl bg-slate-900 p-4 font-mono text-xs text-green-300">{result}</p>}
    <h2 className="mt-6 font-bold">Outbox</h2>
    <div className="card mt-2 space-y-2 text-sm">{outbox.map((j) => <div key={String(j.id)} className="flex justify-between border-b border-slate-50 pb-2"><span>{String(j.event)} - attempts {String(j.attempts)}{j.lastError ? ` - ${String(j.lastError)}` : ""}</span><b>{String(j.status)}</b></div>)}{outbox.length === 0 && <p className="text-slate-500">No jobs yet. Publish something with a webhook configured.</p>}</div>
  </section>;
}

function MembersTab({ projectId, members, run }: { projectId: string; members: Json[]; run: (fn: () => Promise<unknown>, msg?: string) => Promise<void> }) {
  const [email, setEmail] = useState(""); const [role, setRole] = useState("editor");
  return <section className="max-w-3xl"><h1 className="text-2xl font-extrabold">Members & roles</h1>
    <div className="card mt-4 space-y-2">{members.map((m) => <div key={String(m.userId)} className="flex justify-between border-b border-slate-50 pb-2 text-sm"><span>{String(m.name)} - {String(m.email)}</span><b className="capitalize">{String(m.role)}</b></div>)}</div>
    <form className="card mt-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void run(() => post(`/api/projects/${projectId}/members`, { email, role }), "Member added"); }}>
      <input className="input !w-72" type="email" placeholder="teammate@email.com (must sign up first)" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <select className="input !w-40" value={role} onChange={(e) => setRole(e.target.value)}>{["admin", "developer", "editor", "publisher", "viewer"].map((r) => <option key={r}>{r}</option>)}</select>
      <button className="btn">Add / update role</button></form>
    <p className="mt-3 text-sm text-slate-500">Editors cannot publish. Publishers can. Developers manage schemas, keys and webhooks. Viewers are read-only. All checks run on the server.</p>
  </section>;
}
