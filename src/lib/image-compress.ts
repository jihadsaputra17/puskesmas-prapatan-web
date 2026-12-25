/** Browser-only: compress image file → data URL (WebP, max width, optional aspect crop). */

export async function compressImageFile(
  file: File,
  options?: { maxWidth?: number; quality?: number; cropAspect?: number },
): Promise<string> {
  const maxWidth = options?.maxWidth ?? 1200;
  const quality = options?.quality ?? 0.8;
  const cropAspect = options?.cropAspect;

  const bitmap = await createImageBitmap(file);

  // Crop to aspect ratio BEFORE scaling so stored image is already uniform.
  // Tall images crop from the top (keeps face); wide images crop centered.
  let sx = 0;
  let sy = 0;
  let sw = bitmap.width;
  let sh = bitmap.height;
  if (cropAspect && cropAspect > 0) {
    const current = bitmap.width / bitmap.height;
    if (current > cropAspect) {
      // Too wide → crop width, centered.
      sw = Math.round(bitmap.height * cropAspect);
      sx = Math.round((bitmap.width - sw) / 2);
    } else if (current < cropAspect) {
      // Too tall → crop height from top (keeps face).
      sh = Math.round(bitmap.width / cropAspect);
      sy = 0;
    }
  }

  const scale = sw > maxWidth ? maxWidth / sw : 1;
  const width = Math.max(1, Math.round(sw * scale));
  const height = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Canvas tidak tersedia di browser ini.");
  }
  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, width, height);
  bitmap.close();

  const webp = canvas.toDataURL("image/webp", quality);
  if (webp.startsWith("data:image/webp")) return webp;
  // Fallback browsers without WebP encode
  return canvas.toDataURL("image/jpeg", quality);
}

export function isDataImageUrl(value: string) {
  return /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(value.trim());
}

export function isHttpImageUrl(value: string) {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

export function dataUrlToFile(dataUrl: string, baseName = "image"): File {
  const match = dataUrl.match(/^data:(image\/(?:png|jpe?g|gif|webp));base64,(.+)$/i);
  if (!match) {
    throw new Error("Format data gambar tidak valid.");
  }
  const mime = match[1].toLowerCase();
  const base64 = match[2];
  const ext = mime === "image/jpeg" ? "jpg" : mime.split("/")[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], `${baseName}.${ext}`, { type: mime });
}

/**
 * Upload a compressed data URL to `/api/upload` (Vercel Blob).
 * Falls back to returning the original data URL when Blob is not configured (HTTP 503 BLOB_NOT_CONFIGURED).
 */
export async function uploadImageDataUrl(
  dataUrl: string,
  options?: { folder?: string; baseName?: string },
): Promise<{ url: string; storage: "blob" | "inline-fallback" }> {
  const file = dataUrlToFile(dataUrl, options?.baseName ?? "image");
  const body = new FormData();
  body.append("file", file);
  if (options?.folder) {
    body.append("folder", options.folder);
  }

  const res = await fetch("/api/upload", {
    method: "POST",
    body,
  });

  if (res.status === 503) {
    const payload = (await res.json().catch(() => null)) as { code?: string } | null;
    if (payload?.code === "BLOB_NOT_CONFIGURED") {
      return { url: dataUrl, storage: "inline-fallback" };
    }
  }

  if (!res.ok) {
    const payload = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error || "Gagal mengunggah gambar ke server.");
  }

  const payload = (await res.json()) as { url?: string };
  if (!payload.url || !isHttpImageUrl(payload.url)) {
    throw new Error("Respons server upload tidak valid.");
  }

  return { url: payload.url, storage: "blob" };
}
