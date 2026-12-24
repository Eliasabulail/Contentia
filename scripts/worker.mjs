// Worker: run on a schedule (cron / Render cron) to publish scheduled
// documents and deliver webhook outbox jobs.
// Usage: CONTENTIA_URL=https://your-app CRON_SECRET=... node scripts/worker.mjs
const base = process.env.CONTENTIA_URL ?? "http://localhost:3000";
const res = await fetch(`${base}/api/internal/jobs/run`, {
  method: "POST",
  headers: { "content-type": "application/json", ...(process.env.CRON_SECRET ? { "x-cron-secret": process.env.CRON_SECRET } : {}) },
  body: "{}",
});
console.log(res.status, await res.text());
if (!res.ok) process.exit(1);
