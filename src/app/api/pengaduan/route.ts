import { NextResponse } from "next/server";
import { z } from "zod";
import { kirimPengaduan } from "@/lib/email";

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
});

export async function POST(request: Request) {
  try {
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

    await kirimPengaduan(parsed.data);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API Pengaduan Error:", error);
    return NextResponse.json(
      { error: "Gagal mengirim pengaduan. Silakan coba lagi nanti." },
      { status: 500 },
    );
  }
}
