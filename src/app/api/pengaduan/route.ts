import { NextResponse } from "next/server";
import { sql } from "@vercel/postgres";
import { z } from "zod";
import { kirimPengaduan } from "@/lib/email";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const rateLimitStore = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const timestamps = (rateLimitStore.get(key) ?? []).filter(
    (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS,
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitStore.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  rateLimitStore.set(key, timestamps);
  // Prevent unbounded growth on long-lived instances
  if (rateLimitStore.size > 1000) {
    for (const [k, list] of rateLimitStore) {
      if (list.every((t) => now - t >= RATE_LIMIT_WINDOW_MS)) {
        rateLimitStore.delete(k);
      }
    }
  }
  return false;
}

const pengaduanSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama, nomor HP, dan isi pengaduan wajib diisi.")
    .max(120, "Nama terlalu panjang."),
  phone: z
    .string()
    .trim()
    .min(1, "Nama, nomor HP, dan isi pengaduan wajib diisi.")
    .max(30, "Nomor HP terlalu panjang.")
    .transform((value) => value.replace(/\D/g, ""))
    .refine((value) => value.length >= 6 && value.length <= 20, {
      message: "Nomor HP tidak valid.",
    }),
  email: z
    .string()
    .trim()
    .max(254, "Email terlalu panjang.")
    .optional()
    .default("")
    .refine((value) => value === "" || z.string().email().safeParse(value).success, {
      message: "Format email tidak valid.",
    }),
  message: z
    .string()
    .trim()
    .min(1, "Nama, nomor HP, dan isi pengaduan wajib diisi.")
    .max(4000, "Isi pengaduan maksimal 4.000 karakter."),
  website: z.string().optional().default(""),
});

export async function POST(request: Request) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip")?.trim() ||
      "unknown";

    if (isRateLimited(clientIp)) {
      return NextResponse.json(
        { error: "Terlalu banyak pengiriman pengaduan. Silakan coba lagi beberapa menit lagi." },
        { status: 429 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Data pengaduan tidak valid." },
        { status: 400 },
      );
    }

    const parsed = pengaduanSchema.safeParse(body);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message ?? "Data pengaduan tidak valid.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    // Silently accept honeypot-triggered submissions without sending email
    if (parsed.data.website.trim() !== "") {
      return NextResponse.json({ success: true });
    }

    const { website: _honeypot, ...payload } = parsed.data;
    void _honeypot;
    await kirimPengaduan(payload);

    // Best-effort DB save so admin panel can review complaints once migration 008 is applied
    try {
      await sql`
        INSERT INTO complaints (name, phone, email, message, status)
        VALUES (${payload.name}, ${payload.phone}, ${payload.email || ""}, ${payload.message}, 'baru')
      `;
    } catch (dbError) {
      console.error("Complaint DB save skipped:", dbError);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API Pengaduan Error:", error);
    return NextResponse.json(
      { error: "Gagal mengirim pengaduan. Silakan coba lagi nanti." },
      { status: 500 },
    );
  }
}
