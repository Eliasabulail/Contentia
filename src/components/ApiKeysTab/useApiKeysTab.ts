import { apiKeysAdapter } from "@/lib/adapters/api-keys.adapter";
import type { ApiKeysTabProps } from "./ApiKeysTab.types";

export function useApiKeysTab({ projectId, keys }: ApiKeysTabProps) {
  const keyRows = keys.map((key) => ({
    ...key,
    meta: `${key.prefix}... - ${key.environmentKey}${key.revoked ? " - revoked" : ""}`,
  }));
  const curlExample = apiKeysAdapter.deliveryCurlExample(projectId);
  return { keyRows, curlExample };
}
