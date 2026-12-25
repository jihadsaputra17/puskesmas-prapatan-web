import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { sql } from "@vercel/postgres";
import { z } from "zod";
import { requireAdmin, toAuthorizationResponse } from "@/lib/admin-auth";

const uuidSchema =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const statusSchema = z.object({
  status: z.enum(["baru", "diproses", "selesai"]),
}).strict();

async function authorize() {
  try {
    await requireAdmin();
  } catch (error) {
    const response = toAuthorizationResponse(error);
    if (response) return response;
    throw error;
  }
  return null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const denied = await authorize();
    if (denied) return denied;

    const { id } = await params;
    if (!uuidSchema.test(id)) {
      return NextResponse.json({ error: "ID pengaduan tidak valid." }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }

    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Status pengaduan tidak valid." }, { status: 400 });
    }

    await sql`
      UPDATE complaints
      SET status = ${parsed.data.status}
      WHERE id = ${id}::uuid
    `;
    revalidatePath("/admin/pengaduan");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API Update Complaint Error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status pengaduan." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const denied = await authorize();
    if (denied) return denied;

    const { id } = await params;
    if (!uuidSchema.test(id)) {
      return NextResponse.json({ error: "ID pengaduan tidak valid." }, { status: 400 });
    }

    await sql`DELETE FROM complaints WHERE id = ${id}::uuid`;
    revalidatePath("/admin/pengaduan");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("API Delete Complaint Error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus pengaduan." },
      { status: 500 },
    );
  }
}
