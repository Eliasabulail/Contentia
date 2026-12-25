import { useState } from "react";
import { mediaAdapter } from "@/lib/adapters/media.adapter";
import type { MediaTabProps } from "./MediaTab.types";

export function useMediaTab({ projectId, run }: MediaTabProps) {
  const [alt, setAlt] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () =>
      void run(
        () =>
          mediaAdapter.upload(projectId, {
            filename: file.name,
            mimeType: file.type || "text/plain",
            size: file.size,
            altText: alt,
            dataUrl: String(reader.result),
          }),
        "Uploaded",
      );
    reader.readAsDataURL(file);
  };

  const removeAsset = (assetId: string) => void run(() => mediaAdapter.remove(assetId));

  return { alt, setAlt, handleFileChange, removeAsset };
}
