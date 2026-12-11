"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CareerStatusSelect({
  id,
  currentStatus,
}: {
  id: string;
  currentStatus: "pending" | "shortlisted" | "rejected" | "hired";
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [busy, setBusy] = useState(false);

  async function onChange(next: "pending" | "shortlisted" | "rejected" | "hired") {
    setBusy(true);
    setStatus(next);
    try {
      const res = await fetch("/api/admin/careers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: next }),
      });
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <select
      disabled={busy}
      value={status}
      onChange={(e) => onChange(e.target.value as any)}
      className="rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-[#45c66d]"
    >
      <option value="pending">Pending</option>
      <option value="shortlisted">Shortlisted</option>
      <option value="hired">Hired</option>
      <option value="rejected">Rejected</option>
    </select>
  );
}
