import { useState } from "react";
import { webhooksAdapter } from "@/lib/adapters/webhooks.adapter";
import type { WebhooksTabProps } from "./WebhooksTab.types";

export function useWebhooksTab({ projectId, data, run }: WebhooksTabProps) {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState("");
  const [createdSecret, setCreatedSecret] = useState("");
  const hooks = (data?.webhooks ?? []).map((hook) => ({
    ...hook,
    eventsLabel: hook.events.join(", "),
  }));
  const outbox = (data?.outbox ?? []).map((job) => ({
    ...job,
    label: `${job.event} - attempts ${job.attempts}${job.lastError ? ` - ${String(job.lastError)}` : ""}`,
  }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // The full secret is returned only at creation; capture and show it
    // once, because list responses carry a masked tail only.
    void run(async () => {
      const created = await webhooksAdapter.create(projectId, url);
      setCreatedSecret(String(created.secret ?? ""));
      setUrl("");
    }, "Webhook created");
  };
  const runJobs = () =>
    void run(async () => {
      const r = await webhooksAdapter.runJobs();
      setResult(JSON.stringify(r));
    });

  return { url, setUrl, result, createdSecret, hooks, outbox, submit, runJobs };
}
