// Client-side HTTP transport only: base path, JSON, session cookie (same
// origin), and error normalization. Endpoints live in the adapters.
// The server-side helpers in src/lib/http.ts are a separate concern.
const BASE = "";

export async function request<T>(path: string, init?: RequestInit, fallbackError?: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? fallbackError ?? `Request failed (${res.status})`);
  return data;
}

export const postJson = <T,>(path: string, body: unknown, fallbackError?: string) =>
  request<T>(path, { method: "POST", body: JSON.stringify(body) }, fallbackError);
