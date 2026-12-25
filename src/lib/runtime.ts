import { CmsService, InMemoryRepository } from "./service";
import { seedDemo } from "./seed";
import { PostgresRepository } from "@/server/repository";

let instance: Promise<CmsService> | null = null;

export function getService(): Promise<CmsService> {
  if (!instance) {
    instance = (async () => {
      const url = process.env.DATABASE_URL;
      if (url) {
        const repo = new PostgresRepository(url);
        const loaded = await repo.load();
        return new CmsService(repo, loaded ?? undefined);
      }
      const service = new CmsService(new InMemoryRepository());
      seedDemo(service);
      return service;
    })();
    // Do not cache a rejected load forever: a transient database failure
    // at startup would otherwise break every later request until restart.
    instance.catch(() => { instance = null; });
  }
  return instance;
}
export const isDemoMode = () => !process.env.DATABASE_URL;
