import { Logo } from "@/components/Logo";
import { apiDocsScreenStyles as s } from "./ApiDocsScreen.styles";
import { resolveApiDocsScreen } from "./useApiDocsScreen";

export function ApiDocsScreen() {
  const docs = resolveApiDocsScreen();
  return (
    <main className={s.root}>
      <Logo />
      <h1 className={s.title}>{docs.title}</h1>
      <p className={s.intro}>
        Management API uses the session cookie. Delivery API uses a scoped API key and
        only ever returns published snapshots. Machine-readable spec:{" "}
        <a className={s.specLink} href="/api/openapi.json">
          /api/openapi.json
        </a>
      </p>
      <div className={s.tableCard}>
        <table className={s.table}>
          <tbody>
            {docs.rows.map((row) => (
              <tr key={row.path} className={s.row}>
                <td className={s.methodCell}>{row.method}</td>
                <td className={s.pathCell}>{row.path}</td>
                <td className={s.descriptionCell}>{row.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <pre className={s.curlExample}>{docs.curlExample}</pre>
    </main>
  );
}
