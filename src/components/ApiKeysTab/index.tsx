import { apiKeysTabStyles as s } from "./ApiKeysTab.styles";
import type { ApiKeysTabProps } from "./ApiKeysTab.types";
import { useApiKeysTab } from "./useApiKeysTab";

export function ApiKeysTab(props: ApiKeysTabProps) {
  const { keyRows, curlExample } = useApiKeysTab(props);
  return (
    <section className={s.root}>
      <h1 className={s.title}>{props.title}</h1>
      <p className={s.intro}>
        Delivery keys are hashed at rest, scoped to project + environment, and shown
        once. Published content only.
      </p>
      <button className={s.createButton} onClick={props.onCreateKey}>
        Create production key
      </button>
      {props.rawKey && (
        <p className={s.rawKey}>
          {props.rawKey}
          <span className={s.rawKeyNote}>
            Copy it now - it will not be shown again.
          </span>
        </p>
      )}
      <div className={s.list}>
        {keyRows.map((k) => (
          <div key={k.id} className={s.keyCard}>
            <div>
              <b>{k.name}</b>
              <p className={s.keyMeta}>{k.meta}</p>
            </div>
            {!k.revoked && (
              <button className={s.revokeButton} onClick={() => props.onRevokeKey(k.id)}>
                Revoke
              </button>
            )}
          </div>
        ))}
      </div>
      <pre className={s.curlExample}>{curlExample}</pre>
    </section>
  );
}
