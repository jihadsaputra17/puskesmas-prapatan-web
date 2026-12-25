"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ComplaintStatus } from "@/lib/pengaduan-actions";

const STATUS_OPTIONS: { value: ComplaintStatus; label: string }[] = [
  { value: "baru", label: "Baru" },
  { value: "diproses", label: "Diproses" },
  { value: "selesai", label: "Selesai" },
];

export default function ComplaintStatusControls({
  id,
  initialStatus,
}: {
  id: string;
  initialStatus: ComplaintStatus;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<ComplaintStatus>(initialStatus);
  const [busy, setBusy] = useState(false);

  const handleStatusChange = async (nextStatus: ComplaintStatus) => {
    setBusy(true);
    setStatus(nextStatus);
    try {
      const res = await fetch(`/api/pengaduan/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        router.refresh();
      } else {
        setStatus(initialStatus);
      }
    } catch {
      setStatus(initialStatus);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Hapus pengaduan ini secara permanen?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/pengaduan/${id}`, { method: "DELETE" });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={status}
        disabled={busy}
        onChange={(e) => void handleStatusChange(e.target.value as ComplaintStatus)}
        aria-label="Ubah status pengaduan"
        className="rounded-[var(--radius-sm)] border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-[var(--teal)] focus:outline-none focus:ring-2 focus:ring-[var(--teal)]"
      >
        {STATUS_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleDelete()}
        className="rounded-[var(--radius-sm)] border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
      >
        Hapus
      </button>
    </div>
  );
}
