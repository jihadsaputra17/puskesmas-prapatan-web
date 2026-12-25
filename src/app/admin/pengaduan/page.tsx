import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getComplaints } from "@/lib/pengaduan-actions";
import ComplaintStatusControls from "./ComplaintStatusControls";

const STATUS_BADGE: Record<string, string> = {
  baru: "bg-amber-100 text-amber-900",
  diproses: "bg-blue-100 text-blue-900",
  selesai: "bg-green-100 text-green-900",
};

export default async function AdminPengaduanPage() {
  const session = await getServerSession(authOptions);
  if (
    !session?.user ||
    (session.user.role !== "admin" && session.user.role !== "superadmin")
  ) {
    redirect("/login");
  }

  const { items, tableReady } = await getComplaints();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Daftar Pengaduan</h1>
        <p className="mt-1 text-sm text-slate-600">
          Tinjau dan kelola pengaduan masyarakat yang masuk melalui formulir publik.
        </p>
      </div>

      {!tableReady ? (
        <div className="rounded-[var(--radius)] border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
          Tabel <code>complaints</code> belum tersedia di database. Jalankan migration{" "}
          <code>db/migrations/008_complaints.sql</code> untuk mulai menyimpan pengaduan.
        </div>
      ) : items.length === 0 ? (
        <div className="panel p-8 text-center text-sm text-slate-600">
          Belum ada pengaduan yang tersimpan.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const dateLabel = new Date(item.created_at).toLocaleString("id-ID", {
              dateStyle: "medium",
              timeStyle: "short",
            });
            return (
              <article key={item.id} className="panel p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-navy">{item.name}</h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          STATUS_BADGE[item.status] || STATUS_BADGE.baru
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {dateLabel} · HP: {item.phone}
                      {item.email ? ` · Email: ${item.email}` : ""}
                    </p>
                  </div>
                  <ComplaintStatusControls id={item.id} initialStatus={item.status} />
                </div>
                <p className="mt-4 whitespace-pre-wrap rounded-[var(--radius-sm)] bg-slate-50 p-3.5 text-sm leading-6 text-slate-800">
                  {item.message}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
