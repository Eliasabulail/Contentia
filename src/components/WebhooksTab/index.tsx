import { webhooksTabStyles as s } from "./WebhooksTab.styles";
import type { WebhooksTabProps } from "./WebhooksTab.types";
import { useWebhooksTab } from "./useWebhooksTab";

export function WebhooksTab(props: WebhooksTabProps) {
  const tab = useWebhooksTab(props);
  return (
    <section className={s.root}>
      <h1 className={s.title}>Webhooks</h1>
      <p className={s.intro}>
        HMAC-SHA256 signed payloads (<code>x-contentia-signature</code>), outbox queue,
        exponential backoff, max 5 attempts.
      </p>
      <form className={s.form} onSubmit={tab.submit}>
        <input
          className={s.input}
          placeholder="https://your-site.com/rebuild"
          value={tab.url}
          onChange={(e) => tab.setUrl(e.target.value)}
          required
        />
        <button className={s.submitButton}>Add</button>
      </form>
      {tab.createdSecret && (
        <p className={s.hookSecret}>New webhook secret (shown once, copy it now): {tab.createdSecret}</p>
      )}
      <div className={s.list}>
        {tab.hooks.map((h) => (
          <div key={h.id} className={s.hookCard}>
            <b className={s.hookUrl}>{h.url}</b>
            <p className={s.hookEvents}>{h.eventsLabel}</p>
            <p className={s.hookSecret}>secret: {h.secret}</p>
          </div>
        ))}
      </div>
      <button className={s.runButton} onClick={tab.runJobs}>
        Run jobs now (scheduled + outbox)
      </button>
      {tab.result && <p className={s.result}>{tab.result}</p>}
      <h2 className={s.outboxTitle}>Outbox</h2>
      <div className={s.outboxCard}>
        {tab.outbox.map((j) => (
          <div key={j.id} className={s.outboxRow}>
            <span>{j.label}</span>
            <b>{j.status}</b>
          </div>
        ))}
        {tab.outbox.length === 0 && (
          <p className={s.outboxEmpty}>
            No jobs yet. Publish something with a webhook configured.
          </p>
        )}
      </div>
    </section>
  );
}
