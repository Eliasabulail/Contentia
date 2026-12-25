import { mediaTabStyles as s } from "./MediaTab.styles";
import type { MediaTabProps } from "./MediaTab.types";
import { useMediaTab } from "./useMediaTab";

export function MediaTab(props: MediaTabProps) {
  const { alt, setAlt, handleFileChange, removeAsset } = useMediaTab(props);
  return (
    <section>
      <h1 className={s.title}>Media library</h1>
      <p className={s.intro}>
        Demo storage adapter keeps files on the asset record; set S3_* env vars for
        production object storage (signed uploads are the next media step).
      </p>
      <div className={s.uploadCard}>
        <input
          className={s.altInput}
          placeholder="Alt text"
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
        />
        <input type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif,.pdf,.txt" onChange={handleFileChange} />
      </div>
      <div className={s.grid}>
        {props.assets.map((a) => (
          <div key={a.id} className={s.assetCard}>
            {a.isImage ? (
              <img src={a.url} alt={a.altText} className={s.assetImage} />
            ) : (
              <div className={s.assetFallback}>{a.mimeType}</div>
            )}
            <p className={s.assetName}>{a.filename}</p>
            <p className={s.assetMeta}>
              {a.sizeKb} KB - {a.storage} - {a.id}
            </p>
            <button className={s.deleteButton} onClick={() => removeAsset(a.id)}>
              Delete
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
