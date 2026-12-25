import type { ApiKeyView } from "@/lib/models";

export interface ApiKeysTabProps {
  projectId: string;
  title: string;
  keys: ApiKeyView[];
  rawKey: string;
  onCreateKey: () => void;
  onRevokeKey: (keyId: string) => void;
}
