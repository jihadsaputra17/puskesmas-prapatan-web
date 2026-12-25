import { z } from "zod";
import { isValidArticleImageField, isValidSingleImageUrl } from "@/lib/article-images";
import { isValidPpidFileUrlField } from "@/lib/ppid-files";

const httpUrl = z.string().url().refine(
  (value) => {
    try {
      const protocol = new URL(value).protocol;
      return protocol === "https:" || protocol === "http:";
    } catch {
      return false;
    }
  },
  { message: "URL must use HTTP or HTTPS" },
);

/** Cover: empty | single or multiple http(s) URLs / compressed data:image uploads. */
const optionalNewsImage = z
  .string()
  .optional()
  .transform((value) => value?.trim() ?? "")
  .refine((value) => isValidArticleImageField(value), {
    message: "Gambar harus URL HTTP(S) atau unggahan gambar (maks 12 foto, @ ~1.5MB terkompres)",
  });

const optionalHttpUrl = z.union([httpUrl, z.literal("")]).optional();
const requiredText = z.string().trim().min(1, "Required");

/** Quill often submits <p><br></p> / &nbsp; — normalize before store. */
const newsContent = z
  .string()
  .transform((value) => {
    const normalized = value
      .replace(/&nbsp;/gi, " ")
      .replace(/&#160;/gi, " ")
      .replace(/&#x0*a0;/gi, " ")
      .replace(/ /g, " ")
      .trim();
    const plain = normalized
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return plain ? normalized : "";
  })
  .pipe(requiredText);

const newsExcerpt = z
  .string()
  .transform((value) =>
    value
      .replace(/&nbsp;/gi, " ")
      .replace(/&#160;/gi, " ")
      .replace(/&#x0*a0;/gi, " ")
      .replace(/ /g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  )
  .pipe(requiredText);

export const newsSchema = z.object({
  title: requiredText,
  slug: z.string().trim().min(1).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug"),
  excerpt: newsExcerpt,
  content: newsContent,
  image_url: optionalNewsImage,
  template: z.enum(["standard", "hero-overlay", "minimalist"]),
  author_name: z.string().trim().max(120).optional().default(""),
  author_role: z.string().trim().max(120).optional().default(""),
}).strict();

export const PPID_CATEGORIES = [
  "berkala",
  "setiap-saat",
  "pelayanan-informasi",
  "sarana-prasarana",
  "digitalisasi-medsos",
  "komitmen",
] as const;

export type PpidCategory = (typeof PPID_CATEGORIES)[number];

export const ppidSchema = z.object({
  title: requiredText,
  slug: z.string().trim().min(1).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug"),
  category: z.enum(PPID_CATEGORIES),
  excerpt: newsExcerpt,
  content: newsContent,
  image_url: optionalNewsImage,
  file_url: z
    .string()
    .optional()
    .transform((value) => value?.trim() ?? "")
    .refine(isValidPpidFileUrlField, {
      message: "Semua tautan dokumen harus berupa URL HTTP atau HTTPS yang valid",
    }),
}).strict();

export const STANDAR_PELAYANAN_CATEGORIES = [
  "standar-pelayanan",
  "maklumat-pelayanan",
  "sop-alur",
  "tarif-biaya",
  "survei-kepuasan",
  "kompensasi-pengaduan",
] as const;

export type StandarPelayananCategory = (typeof STANDAR_PELAYANAN_CATEGORIES)[number];

export const standarPelayananSchema = z.object({
  title: requiredText,
  slug: z.string().trim().min(1).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug"),
  category: z.enum(STANDAR_PELAYANAN_CATEGORIES),
  excerpt: newsExcerpt,
  content: newsContent,
  image_url: optionalNewsImage,
  file_url: z
    .string()
    .optional()
    .transform((value) => value?.trim() ?? "")
    .refine(isValidPpidFileUrlField, {
      message: "Semua tautan dokumen harus berupa URL HTTP atau HTTPS yang valid",
    }),
}).strict();

export const serviceSchema = z.object({
  nama_poli: requiredText,
  deskripsi: requiredText,
  icon: z.string().trim().max(100).optional(),
}).strict();

export const scheduleSchema = z.object({
  nama_dokter: requiredText,
  jenis_tenaga_medis: z.string().trim().min(1).optional().default("Dokter"),
  poli: requiredText,
  hari: z.array(requiredText).min(1),
  jam_mulai: requiredText,
  jam_selesai: requiredText,
}).strict();

/** Single photo rule for dokter profile photos. */
export const optionalCmsImage = z
  .string()
  .optional()
  .transform((value) => value?.trim() ?? "")
  .refine((value) => !value || isValidSingleImageUrl(value), {
    message: "Gambar harus URL HTTP(S) atau unggahan gambar (max ~1.5MB terkompres)",
  });

export const dokterSchema = z
  .object({
    nama: requiredText,
    poli: requiredText,
    foto_url: optionalCmsImage,
    urutan: z.coerce.number().int().min(0).optional().default(0),
    aktif: z
      .union([
        z.boolean(),
        z.literal("true"),
        z.literal("false"),
        z.literal("on"),
        z.literal(""),
      ])
      .optional()
      .transform((value) => {
        if (value === undefined || value === "") return true;
        if (value === true || value === "true" || value === "on") return true;
        if (value === false || value === "false") return false;
        return true;
      }),
  })
  .strict();

export const settingsSchema = z.object({
  site_name: z.string().trim().min(1).optional(),
  phone: z.string().trim().min(1).optional(),
  email: z.union([z.string().trim().email(), z.literal("")]).optional(),
  address: z.string().trim().min(1).optional(),
  instagram: optionalHttpUrl,
  facebook: optionalHttpUrl,
  youtube: optionalHttpUrl,
  tiktok: optionalHttpUrl,
  threads: optionalHttpUrl,
  whatsapp: z.string().trim().optional(),
  hero_title: z.string().trim().min(1).optional(),
  hero_subtitle: z.string().trim().min(1).optional(),
  hero_images: z
    .string()
    .optional()
    .transform((value) => (value === undefined ? undefined : value.trim()))
    .refine((value) => value === undefined || isValidArticleImageField(value), {
      message: "Gambar harus URL HTTP(S) atau unggahan gambar (maks 12 foto, @ ~1.5MB terkompres)",
    }),
}).strict();

const userIdSchema = z.string().trim().uuid();
const userDetailsSchema = z.object({
  name: requiredText,
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  role: z.enum(["admin", "superadmin"]),
}).strict();

export const userSchema = userDetailsSchema.extend({
  password: z.string().min(8),
}).strict();

export const userUpdateSchema = userDetailsSchema;
export const userIdParamSchema = z.object({ id: userIdSchema }).strict();

export const passwordResetSchema = z.object({
  id: userIdSchema,
  password: z.string().min(8),
}).strict();

export function formatFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};

  for (const issue of error.issues) {
    const field = issue.path.join(".") || "form";
    fieldErrors[field] ??= issue.message;
  }

  return fieldErrors;
}
