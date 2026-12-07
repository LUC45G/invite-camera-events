export const MAX_ADMIN_PHOTO_BYTES = 10 * 1024 * 1024;
export const ADMIN_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function adminPhotoError(file: Pick<File, "size" | "type">): string | null {
  if (!ADMIN_PHOTO_TYPES.includes(file.type)) return "Usá una imagen JPEG, PNG o WebP.";
  if (!file.size) return "El archivo está vacío.";
  if (file.size > MAX_ADMIN_PHOTO_BYTES) return "La imagen supera el límite de 10 MB.";
  return null;
}
