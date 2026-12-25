"use client";
import { brand } from "@/lib/brand";
import { Logo } from "@/components/Logo";
import { StatusBadge } from "@/components/StatusBadge";
import { FieldEditor } from "@/components/FieldEditor";
import { BuilderPreview } from "@/components/BuilderPreview";
import { MediaTab } from "@/components/MediaTab";
import { SchemasTab } from "@/components/SchemasTab";
import { ApiKeysTab } from "@/components/ApiKeysTab";
import { WebhooksTab } from "@/components/WebhooksTab";
import { MembersTab } from "@/components/MembersTab";
import { AuditTab } from "@/components/AuditTab";
import { studioStyles as s } from "./Studio.styles";
import { useStudio } from "./useStudio";

export function Studio() {
  const studio = useStudio();
  const { L, lang, tab } = studio;

  if (studio.me.isLoading)
    return <main className={s.loading}>Loading {brand.name} Studio...</main>;
  if (studio.me.isError)
    return (
      <main className={s.signInPrompt}>
        <p className={s.signInText}>Please sign in.</p>
        <a className={s.signInButton} href="/login">
          {L.signIn}
        </a>
      </main>
    );

  return (
    <div dir={studio.dir} className={s.root}>
      <aside className={s.sidebar}>
        <Logo light />
        <p className={s.userLine}>{studio.userLine}</p>
        <label className={s.projectLabel}>Project</label>
        <select
          className={s.projectSelect}
          value={studio.projectId}
          onChange={(e) => studio.selectProject(e.target.value)}
        >
          {studio.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <nav className={s.nav}>
          {studio.tabs.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => studio.setTab(key)}
              className={s.navButton(tab === key)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className={s.sidebarActions}>
          <button className={s.sidebarActionButton} onClick={studio.toggleLang}>
            {lang === "en" ? "العربية" : "English"}
          </button>
          <button className={s.sidebarActionButton} onClick={studio.logout}>
            {L.logout}
          </button>
        </div>
      </aside>

      <main className={s.main}>
        {!!studio.me.data?.demoMode && <p className={s.demoBanner}>{L.demoBanner}</p>}
        {studio.error && <p className={s.errorBanner}>{studio.error}</p>}

        {(tab === "content" || tab === "builder") && (
          <div className={s.contentGrid}>
            <section>
              <h1 className={s.sectionTitle}>{studio.contentTitle}</h1>
              <div className={s.filterCard}>
                <input
                  className={s.input}
                  placeholder={L.search}
                  value={studio.q}
                  onChange={(e) => studio.setQ(e.target.value)}
                />
                <div className={s.filterRow}>
                  <select
                    className={s.input}
                    value={studio.typeFilter}
                    onChange={(e) => studio.setTypeFilter(e.target.value)}
                  >
                    <option value="">All types</option>
                    {studio.types.map((x) => (
                      <option key={x.id} value={x.name}>
                        {x.title}
                      </option>
                    ))}
                  </select>
                  <select
                    className={s.input}
                    value={studio.statusFilter}
                    onChange={(e) => studio.setStatusFilter(e.target.value)}
                  >
                    <option value="">All statuses</option>
                    <option value="draft">{L.draft}</option>
                    <option value="published">{L.published}</option>
                    <option value="scheduled">{L.scheduled}</option>
                  </select>
                </div>
                <div className={s.documentList}>
                  {studio.listedDocs.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => studio.setSelectedId(d.id)}
                      className={s.documentButton(studio.selectedId === d.id)}
                    >
                      <span className={s.documentButtonHeader}>
                        <b className={s.documentTitle}>{d.title}</b>
                        <StatusBadge
                          status={d.status}
                          published={!!d.publishedData}
                          lang={lang}
                        />
                      </span>
                      <span className={s.documentMeta}>
                        {d.typeName} - {d.environmentKey}
                      </span>
                    </button>
                  ))}
                  {!studio.hasDocuments && (
                    <p className={s.emptyList}>No documents yet.</p>
                  )}
                </div>
              </div>
              <form className={s.newDocumentForm} onSubmit={studio.createDocument}>
                <h2 className={s.newDocumentTitle}>{L.newDocument}</h2>
                <select
                  className={s.input}
                  value={studio.newType}
                  onChange={(e) => studio.setNewType(e.target.value)}
                >
                  {studio.types.map((x) => (
                    <option key={x.id} value={x.name}>
                      {x.title}
                    </option>
                  ))}
                </select>
                <input
                  className={s.input}
                  placeholder="Title"
                  value={studio.newTitle}
                  onChange={(e) => studio.setNewTitle(e.target.value)}
                  required
                />
                <input
                  className={s.input}
                  placeholder="slug (optional)"
                  value={studio.newSlug}
                  onChange={(e) => studio.setNewSlug(e.target.value)}
                />
                <button className={s.createButton}>Create draft</button>
              </form>
            </section>

            <section>
              {!studio.selected || !studio.selectedType ? (
                <div className={s.editorEmpty}>
                  Select a document to edit. Draft changes never affect the published
                  snapshot until you publish.
                </div>
              ) : (
                <div className={s.editorCard}>
                  <div className={s.editorHeader}>
                    <div>
                      <h2 className={s.editorTitle}>{studio.selected.title}</h2>
                      <p className={s.editorMeta}>{studio.editorMeta}</p>
                    </div>
                    <StatusBadge
                      status={studio.selected.status}
                      published={!!studio.selected.publishedData}
                      lang={lang}
                    />
                  </div>
                  <div className={s.editorFields}>
                    {studio.selectedType.fields.map((f) => (
                      <FieldEditor
                        key={f.name}
                        field={f}
                        value={studio.draft[f.name]}
                        docs={studio.docs.data ?? []}
                        onChange={(v) => studio.updateDraftField(f.name, v)}
                      />
                    ))}
                  </div>
                  {tab === "builder" && (
                    <BuilderPreview
                      sections={studio.previewSections}
                      width={studio.previewWidth}
                      setWidth={studio.setPreviewWidth}
                    />
                  )}
                  <div className={s.editorActions}>
                    <button className={s.saveButton} onClick={studio.saveDocument}>
                      {L.save}
                    </button>
                    <button className={s.publishButton} onClick={studio.publishDocument}>
                      {L.publish}
                    </button>
                    <input
                      type="datetime-local"
                      className={s.scheduleInput}
                      value={studio.scheduleAt}
                      onChange={(e) => studio.setScheduleAt(e.target.value)}
                    />
                    <button
                      className={s.ghostButton}
                      disabled={!studio.scheduleAt}
                      onClick={studio.scheduleDocument}
                    >
                      Schedule
                    </button>
                    <button className={s.ghostButton} onClick={studio.unpublishDocument}>
                      {L.unpublish}
                    </button>
                    <button className={s.deleteButton} onClick={studio.deleteDocument}>
                      Delete
                    </button>
                    <span className={s.saveState}>{studio.saveState}</span>
                  </div>
                  <details className={s.history}>
                    <summary className={s.historySummary}>
                      Version history ({studio.selected.versions.length})
                    </summary>
                    <div className={s.historyList}>
                      {studio.versionRows.map((v) => (
                        <div key={v.version} className={s.historyRow}>
                          <span>
                            v{v.version} - {v.note} - {v.savedAtLabel}
                          </span>
                          <button
                            className={s.restoreButton}
                            onClick={() => studio.restoreVersion(v.version)}
                          >
                            Restore as draft
                          </button>
                        </div>
                      ))}
                    </div>
                  </details>
                </div>
              )}
            </section>
          </div>
        )}

        {tab === "media" && (
          <MediaTab
            projectId={studio.projectId}
            assets={studio.assets.data ?? []}
            run={studio.run}
          />
        )}
        {tab === "schemas" && (
          <SchemasTab projectId={studio.projectId} types={studio.types} run={studio.run} />
        )}
        {tab === "keys" && (
          <ApiKeysTab
            projectId={studio.projectId}
            title={L.apiKeys}
            keys={studio.keys.data ?? []}
            rawKey={studio.rawKey}
            onCreateKey={studio.createApiKey}
            onRevokeKey={studio.revokeApiKey}
          />
        )}
        {tab === "webhooks" && (
          <WebhooksTab projectId={studio.projectId} data={studio.hooks.data} run={studio.run} />
        )}
        {tab === "members" && (
          <MembersTab
            projectId={studio.projectId}
            members={studio.detail.data?.members ?? []}
            run={studio.run}
          />
        )}
        {tab === "audit" && (
          <AuditTab title={L.audit} entries={studio.audit.data ?? []} />
        )}
      </main>
    </div>
  );
}
