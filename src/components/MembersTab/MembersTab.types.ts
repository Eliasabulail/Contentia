import type { MemberView } from "@/lib/models";
import type { RunFn } from "@/components/shared.types";

export interface MembersTabProps {
  projectId: string;
  members: MemberView[];
  run: RunFn;
}
