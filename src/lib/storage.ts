// Storage adapter interface. Demo adapter keeps a data URL on the asset
// record (in-memory demo / JSONB) and is clearly labeled. Production uses
// any S3-compatible bucket via env config; the signed-upload flow is the
// next media phase, so selecting S3 without it fails loudly, never silently.
export interface StorageAdapter {
  readonly kind: "demo-local" | "s3";
  put(input: { filename: string; mimeType: string; dataUrl: string }): Promise<{ url: string }>;
}
export class DemoLocalStorage implements StorageAdapter {
  readonly kind = "demo-local" as const;
  async put(input: { dataUrl: string }) { return { url: input.dataUrl }; }
}
export class S3Storage implements StorageAdapter {
  readonly kind = "s3" as const;
  async put(): Promise<{ url: string }> {
    throw new Error("S3 storage is configured but signed uploads are not wired in this phase - see README media phase");
  }
}
export function storageAdapter(): StorageAdapter {
  return process.env.S3_BUCKET ? new S3Storage() : new DemoLocalStorage();
}
