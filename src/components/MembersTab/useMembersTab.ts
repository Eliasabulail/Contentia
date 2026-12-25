import { useState } from "react";
import { membersAdapter } from "@/lib/adapters/members.adapter";
import { MEMBER_ROLES } from "./MembersTab.constants";
import type { MembersTabProps } from "./MembersTab.types";

export function useMembersTab({ projectId, run }: MembersTabProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("editor");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(() => membersAdapter.add(projectId, { email, role }), "Member added");
  };

  return { email, setEmail, role, setRole, roles: MEMBER_ROLES, submit };
}
