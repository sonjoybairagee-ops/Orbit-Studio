import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { CareerStatusSelect } from "@/components/admin/CareerStatusSelect";

export const dynamic = "force-dynamic";

export default async function AdminCareersPage() {
  await requireAdmin();
  const svc = createAdminClient();

  const { data: applications, error } = await svc
    .from("job_applications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Hiring &amp; Talent</p>
        <h1 className="mt-2 text-3xl font-black">Job Applications</h1>
        <p className="muted mt-2">
          Review Roblox &amp; Fortnite Shorts Editor applicants, sample links, rates, and availability.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          Note: Run migration <code className="text-white">supabase/migrations/20261212000000_create_job_applications.sql</code> in Supabase SQL Editor to store applications in the database. Until then, all applications are emailed directly to <code className="text-white">support@compxorbit.com</code>.
        </div>
      )}

      <div className="space-y-4">
        {(applications ?? []).map((app: any) => (
          <div
            key={app.id}
            className="rounded-2xl border border-white/10 bg-[#0c100e] p-5 shadow-xl space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-black text-white">{app.full_name}</h2>
                  <span className="badge badge-green text-[10px]">{app.country}</span>
                  <span className="badge bg-white/5 border border-white/10 text-[10px]">
                    {app.city} · {app.timezone}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#aab0bd]">
                  Discord: <b className="text-[#45c66d]">{app.discord_username}</b> · Email:{" "}
                  <a href={`mailto:${app.email}`} className="text-sky-400 hover:underline">
                    {app.email}
                  </a>{" "}
                  · Submitted {new Date(app.created_at).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="badge bg-[#45c66d]/15 text-[#45c66d] border border-[#45c66d]/30 font-mono font-bold">
                  {app.rate_per_short}/Short · {app.payment_method}
                </span>
                <CareerStatusSelect id={app.id} currentStatus={app.status} />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 text-xs">
              <div className="space-y-2">
                <p className="font-bold uppercase tracking-wider text-[#8c97a8]">
                  Gaming Shorts Samples
                </p>
                <ul className="space-y-1">
                  {(Array.isArray(app.sample_links) ? app.sample_links : []).map(
                    (link: string, idx: number) => (
                      <li key={idx}>
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-400 hover:underline break-all"
                        >
                          Sample #{idx + 1}: {link} ↗
                        </a>
                      </li>
                    )
                  )}
                </ul>
                {app.worked_gaming_channel && (
                  <p className="text-[#cbd5e1]">
                    <b>Previous Channel:</b>{" "}
                    {app.previous_channel_link ? (
                      <a
                        href={app.previous_channel_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#45c66d] hover:underline"
                      >
                        {app.previous_channel_link} ↗
                      </a>
                    ) : (
                      "Yes (no link)"
                    )}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 text-[#cbd5e1]">
                <p>
                  <b>Plays:</b> {app.plays_roblox_fortnite} ({app.gaming_duration})
                </p>
                <p>
                  <b>Software:</b>{" "}
                  {(Array.isArray(app.software) ? app.software : []).join(", ")}
                </p>
                <p>
                  <b>Bonus Skills:</b>{" "}
                  {[
                    app.can_record_gameplay && "Records Gameplay",
                    app.can_write_hooks && "Writes Hooks/Scripts",
                    app.can_do_voiceover && "Voiceover",
                  ]
                    .filter(Boolean)
                    .join(" · ") || "None listed"}
                </p>
                <p>
                  <b>Availability:</b> {app.shorts_per_day} · {app.turnaround_time} ·{" "}
                  {app.days_per_week} · Start: {app.start_availability}
                </p>
                <p>
                  <b>Paid Test Edit:</b> {app.open_to_paid_test ? "Yes" : "No"}
                  {app.monthly_package_rate ? ` · Monthly: ${app.monthly_package_rate}` : ""}
                </p>
                {app.extra_notes && (
                  <p className="text-[#94a3b8] italic">"{app.extra_notes}"</p>
                )}
              </div>
            </div>
          </div>
        ))}

        {(!applications || applications.length === 0) && !error && (
          <div className="card grid min-h-48 place-items-center text-center">
            <div>
              <p className="font-bold text-white">No applications yet</p>
              <p className="muted mt-1 text-xs">
                Applications submitted on /careers will appear here.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
