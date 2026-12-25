import { membersTabStyles as s } from "./MembersTab.styles";
import type { MembersTabProps } from "./MembersTab.types";
import { useMembersTab } from "./useMembersTab";

export function MembersTab(props: MembersTabProps) {
  const tab = useMembersTab(props);
  return (
    <section className={s.root}>
      <h1 className={s.title}>Members &amp; roles</h1>
      <div className={s.listCard}>
        {props.members.map((m) => (
          <div key={m.userId} className={s.memberRow}>
            <span>
              {m.name} - {m.email}
            </span>
            <b className={s.memberRole}>{m.role}</b>
          </div>
        ))}
      </div>
      <form className={s.form} onSubmit={tab.submit}>
        <input
          className={s.emailInput}
          type="email"
          placeholder="teammate@email.com (must sign up first)"
          value={tab.email}
          onChange={(e) => tab.setEmail(e.target.value)}
          required
        />
        <select
          className={s.roleSelect}
          value={tab.role}
          onChange={(e) => tab.setRole(e.target.value)}
        >
          {tab.roles.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <button className={s.submitButton}>Add / update role</button>
      </form>
      <p className={s.note}>
        Editors cannot publish. Publishers can. Developers manage schemas, keys and
        webhooks. Viewers are read-only. All checks run on the server.
      </p>
    </section>
  );
}
