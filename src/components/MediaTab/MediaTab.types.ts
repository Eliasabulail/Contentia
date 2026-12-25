import type { AssetView } from "@/lib/models";
import type { RunFn } from "@/components/shared.types";

export interface MediaTabProps {
  projectId: string;
  assets: AssetView[];
  run: RunFn;
}
