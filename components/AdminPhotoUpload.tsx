"use client";

import { useRef, useState } from "react";
import { CollapsibleSection } from "@/components/CollapsibleSection";
import { adminPhotoError, ADMIN_PHOTO_TYPES } from "@/lib/admin-upload";

type Upload = { file: File; status: "waiting" | "uploading" | "done" | "error"; message?: string };

export function AdminPhotoUpload({ onUploaded }: { onUploaded: () => void }) {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  async function uploadFiles(items: Upload[]) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    const next = items.map((item) => ({ ...item }));
    try {
      for (let i = 0; i < next.length; i++) {
        if (next[i].status === "done") continue;
        const item = next[i];
        const validationError = adminPhotoError(item.file);
        if (validationError) {
          next[i] = { ...item, status: "error", message: validationError };
          setUploads([...next]);
          continue;
        }
        next[i] = { ...item, status: "uploading" };
        setUploads([...next]);
        try {
          const body = new FormData();
          body.append("file", item.file);
          const response = await fetch("/api/admin/photos/upload", { method: "POST", body });
          if (response.status === 413) throw new Error("La imagen supera el tamaño permitido por el servidor.");
          const result = await response.json();
          if (!response.ok) throw new Error(result.error ?? "No se pudo guardar la foto.");
          const score: number | null = result.nsfwScore;
          next[i] = { ...item, status: "done", message: score == null
            ? "Aprobada · Sin análisis disponible"
            : `Aprobada · NSFW ${Math.round(score * 100)}%${score >= 0.7 ? " · Revisá el contenido sensible" : ""}` };
          window.dispatchEvent(new Event("admin:refresh"));
          onUploaded();
        } catch (error) {
          next[i] = { ...item, status: "error", message: error instanceof Error ? error.message : "No se pudo guardar la foto." };
        }
        setUploads([...next]);
      }
    } finally {
      setBusy(false);
      running.current = false;
    }
  }

  const completed = uploads.filter((item) => item.status === "done").length;
  return (
    <CollapsibleSection title="Precargar fotos" defaultOpen={true}>
      <p id="admin-photo-help" className="mb-3 max-w-2xl text-sm leading-relaxed text-ink/70">
        Estas fotos se aprueban automáticamente y pueden aparecer de inmediato en la proyección. También se incluyen en la galería cuando se revele.
      </p>
      <label htmlFor="admin-photo-files" className="mb-2 block text-base text-ink">Elegí fotos para el evento</label>
      <input id="admin-photo-files" type="file" multiple accept={ADMIN_PHOTO_TYPES.join(",")} disabled={busy}
        aria-describedby="admin-photo-help admin-photo-formats"
        className="block w-full min-w-0 max-w-full text-sm text-ink file:mr-3 file:rounded-sm file:border-0 file:bg-[var(--codex-green)] file:px-3 file:py-3 file:text-[var(--codex-bg)] disabled:opacity-60"
        onChange={(event) => {
          const items: Upload[] = Array.from(event.target.files ?? []).map((file) => ({ file, status: "waiting" }));
          event.target.value = "";
          setUploads(items);
          if (items.length) void uploadFiles(items);
        }} />
      <p id="admin-photo-formats" className="mt-2 text-sm text-ink/65">JPEG, PNG o WebP. Hasta 10 MB por foto. Disponible aunque la carga de invitados esté cerrada.</p>
      {uploads.length > 0 && <>
        <p role="status" className="mt-4 text-sm text-ink">{completed} de {uploads.length} fotos guardadas{busy ? " · Subiendo…" : ""}</p>
        <ul className="mt-2 space-y-2 text-sm">
          {uploads.map((item, index) => <li key={index} className="min-w-0 border-b border-ink/10 pb-2">
            <span className="block break-all text-ink">{item.file.name}</span>
            <span className={item.status === "error" ? "text-red-900" : "text-ink/70"}>
              {item.status === "waiting" ? "En espera" : item.status === "uploading" ? "Subiendo y analizando…" : item.message}
            </span>
          </li>)}
        </ul>
        {!busy && uploads.some((item) => item.status === "error") && <button type="button" onClick={() => void uploadFiles(uploads)}
          className="mt-3 min-h-11 rounded-sm border border-ink/20 bg-ivory px-4 py-2 text-base text-ink">Reintentar fallidas</button>}
      </>}
    </CollapsibleSection>
  );
}
