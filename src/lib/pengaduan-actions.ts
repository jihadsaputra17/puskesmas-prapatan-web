import { sql } from "@vercel/postgres";

export type ComplaintStatus = "baru" | "diproses" | "selesai";

export type ComplaintItem = {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  status: ComplaintStatus;
  created_at: string;
};

export async function getComplaints(): Promise<{
  items: ComplaintItem[];
  tableReady: boolean;
}> {
  try {
    const { rows } = await sql`
      SELECT id, name, phone, email, message, status, created_at
      FROM complaints
      ORDER BY created_at DESC
      LIMIT 200
    `;
    return {
      items: rows.map((row) => ({
        id: String(row.id),
        name: String(row.name),
        phone: String(row.phone),
        email: String(row.email || ""),
        message: String(row.message),
        status:
          row.status === "diproses" || row.status === "selesai"
            ? row.status
            : "baru",
        created_at: new Date(row.created_at as string | Date).toISOString(),
      })),
      tableReady: true,
    };
  } catch (error) {
    console.error("Database Error - getComplaints:", error);
    return { items: [], tableReady: false };
  }
}
