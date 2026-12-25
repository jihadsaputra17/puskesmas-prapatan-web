import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { requireAdmin, toAuthorizationResponse } from "@/lib/admin-auth";

const ALLOWED_MIME_TO_EXT = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel serverless body limit safe)

function isUploadFile(value: FormDataEntryValue | null): value is File {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    "size" in value &&
    typeof value.type === "string" &&
    typeof value.size === "number" &&
    typeof (value as Blob).arrayBuffer === "function"
  );
}

export async function POST(request: Request) {
  try {
    try {
      await requireAdmin();
    } catch (error) {
      const response = toAuthorizationResponse(error);
      if (response) return response;
      throw error;
    }

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json(
        {
          error: "Vercel Blob belum dikonfigurasi (BLOB_READ_WRITE_TOKEN tidak ditemukan).",
          code: "BLOB_NOT_CONFIGURED",
        },
        { status: 503 },
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Format upload tidak valid." },
        { status: 400 },
      );
    }

    const file = formData.get("file");
    if (!isUploadFile(file)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 },
      );
    }

    const ext = ALLOWED_MIME_TO_EXT.get(file.type);
    if (!ext) {
      return NextResponse.json(
        { error: "Format gambar harus JPG, PNG, WebP, atau GIF." },
        { status: 400 },
      );
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 4 MB." },
        { status: 400 },
      );
    }

    const folderRaw = formData.get("folder");
    const folder =
      typeof folderRaw === "string" && /^[a-z0-9-]+$/i.test(folderRaw)
        ? folderRaw.toLowerCase()
        : "uploads";

    const pathname = `${folder}/${Date.now()}-${randomUUID()}.${ext}`;
    const blob = await put(pathname, file, {
      access: "public",
      contentType: file.type,
      addRandomSuffix: false,
    });

    return NextResponse.json({ url: blob.url, pathname: blob.pathname });
  } catch (error) {
    console.error("API Upload Error:", error);
    return NextResponse.json(
      { error: "Gagal mengunggah gambar ke penyimpanan." },
      { status: 500 },
    );
  }
}
