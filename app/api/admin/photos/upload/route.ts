import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { isAdmin } from "@/lib/admin-auth";
import { getAdminEvent } from "@/lib/event-context";
import { sql } from "@/lib/db";
import { cloudinary, thumbnailUrl, verifyUploadedImage, classifyUploadedImage } from "@/lib/cloudinary";
import { uploadFolder } from "@/lib/upload-resource";
import { deleteResourcesConfirmed } from "@/lib/resource-deletion";
import { broadcastPhotoAdded } from "@/lib/sse";
import { adminPhotoError, MAX_ADMIN_PHOTO_BYTES } from "@/lib/admin-upload";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: "No autorizado" }, { status: 401 });
  const event = await getAdminEvent();
  if (!event) return Response.json({ error: "El evento no está disponible para cargar fotos." }, { status: 404 });

  // Bound the multipart body even when Content-Length is absent or untrusted.
  const bodyLimit = MAX_ADMIN_PHOTO_BYTES + 64 * 1024;
  if (Number(request.headers.get("content-length")) > bodyLimit) {
    return Response.json({ error: "La imagen supera el límite de 10 MB." }, { status: 413 });
  }
  let file: File;
  let buffer: Buffer;
  try {
    const reader = request.body?.getReader();
    if (!reader) throw new Error("Missing body");
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        size += part.value.byteLength;
        if (size > bodyLimit) {
          await reader.cancel();
          return Response.json({ error: "La imagen supera el límite de 10 MB." }, { status: 413 });
        }
        chunks.push(part.value);
      }
    } finally { reader.releaseLock(); }
    const form = await new Response(Buffer.concat(chunks), { headers: { "content-type": request.headers.get("content-type") ?? "" } }).formData();
    const files = form.getAll("file");
    if (files.length !== 1 || !(files[0] instanceof File)) throw new Error("Missing image");
    file = files[0];
    const error = adminPhotoError(file);
    if (error) return Response.json({ error }, { status: file.size > MAX_ADMIN_PHOTO_BYTES ? 413 : 400 });
    buffer = Buffer.from(await file.arrayBuffer());
    const metadata = await sharp(buffer, { limitInputPixels: 40_000_000 }).metadata();
    if (!metadata.format || !["jpeg", "png", "webp"].includes(metadata.format) || !metadata.width || !metadata.height) throw new Error("Invalid image");
  } catch {
    return Response.json({ error: "No se pudo leer la imagen. Usá un archivo JPEG, PNG o WebP válido." }, { status: 400 });
  }

  const folder = uploadFolder(event);
  const publicId = `upload-${randomUUID()}`;
  const fullId = `${folder}/${publicId}`;
  let photo: { id: string };
  let thumb: string;
  let score: number | null;
  try {
    await new Promise<void>((resolve, reject) => {
      cloudinary.uploader.upload_stream({ folder, public_id: publicId, resource_type: "image", overwrite: false, timeout: 60000 }, (error, result) => {
        if (error || !result || result.public_id !== fullId) reject(error ?? new Error("Upload not confirmed"));
        else resolve();
      }).on("error", reject).end(buffer);
    });
    const resource = await verifyUploadedImage(fullId);
    score = await classifyUploadedImage(fullId, resource.version);
    thumb = thumbnailUrl(fullId);
    const rows = await sql`
      INSERT INTO photos (event_id, cloudinary_public_id, cloudinary_url, thumbnail_url,
        original_width, original_height, mime_type, size_kb, nsfw_score, status)
      SELECT id, ${fullId}, ${thumb.replace(/w_480/, "w_1920")}, ${thumb},
        ${resource.width}, ${resource.height}, ${resource.mime}, ${resource.sizeKb}, ${score}, 'approved'
      FROM events WHERE id = ${event.id} AND setup_complete = true AND deletion_pending = false
      RETURNING id`;
    if (!rows.length) throw new Error("Event no longer available");
    photo = rows[0] as { id: string };
  } catch {
    try {
      await deleteResourcesConfirmed((ids) => cloudinary.api.delete_resources(ids, { resource_type: "image", type: "upload", invalidate: true }), [fullId]);
    } catch {
      console.error("Admin photo cleanup failed; resource needs recovery:", fullId);
    }
    return Response.json({ error: "No se pudo guardar la foto. Reintentá la carga." }, { status: 502 });
  }
  broadcastPhotoAdded({ id: photo.id, url: thumb });
  return Response.json({ ok: true, id: photo.id, nsfwScore: score });
}
