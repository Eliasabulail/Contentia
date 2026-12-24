import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./db/schema";
import type { Repository } from "@/lib/service";
import { emptyState, type State } from "@/lib/core";

const TABLES = [
  ["users", schema.users], ["sessions", schema.sessions], ["organizations", schema.organizations],
  ["projects", schema.projects], ["environments", schema.environments], ["memberships", schema.memberships],
  ["documentTypes", schema.documentTypes], ["documents", schema.documents], ["apiKeys", schema.apiKeys],
  ["assets", schema.assets], ["webhooks", schema.webhooks], ["outbox", schema.outbox], ["audit", schema.auditEvents],
] as const;

// Postgres repository. Writes are transactional replace-per-collection in
// this phase (correct and simple at early scale); row-level upserts are the
// documented next optimization before large tenants.
export class PostgresRepository implements Repository {
  readonly mode = "postgres" as const;
  private db;
  constructor(url: string) { this.db = drizzle(new Pool({ connectionString: url }), { schema }); }
  async load(): Promise<State | null> {
    const state = emptyState();
    let any = false;
    for (const [key, table] of TABLES) {
      const rows = await this.db.select().from(table);
      (state as unknown as Record<string, unknown[]>)[key] = rows.map((r) => r.data);
      if (rows.length) any = true;
    }
    return any ? state : null;
  }
  async save(state: State): Promise<void> {
    await this.db.transaction(async (tx) => {
      for (const [key, table] of TABLES) {
        await tx.delete(table);
        const rows = (state as unknown as Record<string, Record<string, unknown>[]>)[key] ?? [];
        if (rows.length) await tx.insert(table).values(rows.map((r) => ({
          id: String(r.id),
          organizationId: (r.organizationId as string) ?? null,
          projectId: (r.projectId as string) ?? null,
          data: r,
        })));
      }
    });
  }
}
