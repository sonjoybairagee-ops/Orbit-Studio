import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const applySchema = z.object({
  // 1. Basic Info
  fullName: z.string().trim().min(2, "Full name is required"),
  country: z.string().trim().min(2, "Country is required"),
  city: z.string().trim().min(2, "City is required"),
  timezone: z.string().trim().min(2, "Timezone is required"),
  discordUsername: z.string().trim().min(2, "Discord username is required"),
  email: z.string().trim().email("Valid email address is required"),
  is18Plus: z.literal(true, {
    errorMap: () => ({ message: "You must be 18 or older to apply." }),
  }),

  // 2. Work Proof
  sampleLinks: z
    .array(z.string().trim().url("Each sample must be a valid URL (https://...)"))
    .min(2, "Please provide at least 2 gaming Shorts sample links")
    .max(3),
  workedGamingChannel: z.boolean(),
  previousChannelLink: z.string().trim().optional(),
  playsRobloxFortnite: z.string().trim().min(1, "Please select what you play"),
  gamingDuration: z.string().trim().min(1, "Please specify how long you have played"),

  // 3. Skills
  software: z.array(z.string().trim()).min(1, "Select at least one editing software"),
  canRecordGameplay: z.boolean(),
  canWriteHooks: z.boolean(),
  canDoVoiceover: z.boolean(),

  // 4. Availability
  shortsPerDay: z.string().trim().min(1, "Select daily capacity"),
  turnaroundTime: z.string().trim().min(1, "Select turnaround time"),
  daysPerWeek: z.string().trim().min(1, "Select weekly availability"),
  startAvailability: z.string().trim().min(1, "Specify when you can start"),

  // 5. Pay
  ratePerShort: z.string().trim().min(1, "Enter your rate per Short"),
  monthlyPackageRate: z.string().trim().optional(),
  paymentMethod: z.enum(["PayPal", "Wise", "Bank Transfer"]),
  openToPaidTest: z.boolean(),
  extraNotes: z.string().trim().max(1500).optional(),
});

function escapeHtml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = applySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid application data." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      null;
    const userAgent = req.headers.get("user-agent") || null;

    let dbSaved = false;
    try {
      const svc = createAdminClient();
      const { error: dbErr } = await svc.from("job_applications").insert({
        role_title: "Roblox & Fortnite Shorts Editor",
        status: "pending",
        full_name: d.fullName,
        country: d.country,
        city: d.city,
        timezone: d.timezone,
        discord_username: d.discordUsername,
        email: d.email,
        is_18_plus: d.is18Plus,
        sample_links: d.sampleLinks,
        worked_gaming_channel: d.workedGamingChannel,
        previous_channel_link: d.previousChannelLink || null,
        plays_roblox_fortnite: d.playsRobloxFortnite,
        gaming_duration: d.gamingDuration,
        software: d.software,
        can_record_gameplay: d.canRecordGameplay,
        can_write_hooks: d.canWriteHooks,
        can_do_voiceover: d.canDoVoiceover,
        shorts_per_day: d.shortsPerDay,
        turnaround_time: d.turnaroundTime,
        days_per_week: d.daysPerWeek,
        start_availability: d.startAvailability,
        rate_per_short: d.ratePerShort,
        monthly_package_rate: d.monthlyPackageRate || null,
        payment_method: d.paymentMethod,
        open_to_paid_test: d.openToPaidTest,
        extra_notes: d.extraNotes || null,
        ip_address: ipAddress,
        user_agent: userAgent,
      });

      if (dbErr) {
        console.warn("job_applications insert warning:", dbErr.message);
      } else {
        dbSaved = true;
      }
    } catch (err) {
      console.warn("Supabase job_applications save skipped:", err);
    }

    // Send email notification to admin + confirmation to applicant
    if (resend) {
      const samplesHtml = d.sampleLinks
        .map(
          (url, i) =>
            `<li><a href="${escapeHtml(url)}" style="color:#45c66d">${i + 1}. ${escapeHtml(url)}</a></li>`
        )
        .join("");

      try {
        await resend.emails.send({
          from: "CompX Orbit Careers <noreply@compxorbit.com>",
          to: ["support@compxorbit.com"],
          replyTo: d.email,
          subject: `[Hiring] New Editor Application: ${d.fullName} (${d.country} · ${d.ratePerShort})`,
          html: `
            <div style="font-family:system-ui,sans-serif;max-width:640px;margin:0 auto;background:#080a0f;color:#f7f8fb;padding:28px;border-radius:16px;border:1px solid rgba(69,198,109,.25)">
              <h2 style="margin:0 0 6px;color:#45c66d">🎮 New Roblox &amp; Fortnite Shorts Editor Application</h2>
              <p style="margin:0 0 20px;color:#9198a8;font-size:13px">Submitted via CompX Orbit Careers</p>

              <h3 style="color:#fff;font-size:14px;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:6px">1. Basic Info</h3>
              <p style="font-size:13px;line-height:1.7">
                <b>Name:</b> ${escapeHtml(d.fullName)} (18+ Verified)<br/>
                <b>Location:</b> ${escapeHtml(d.city)}, ${escapeHtml(d.country)}<br/>
                <b>Timezone:</b> ${escapeHtml(d.timezone)}<br/>
                <b>Discord:</b> ${escapeHtml(d.discordUsername)}<br/>
                <b>Email:</b> ${escapeHtml(d.email)}
              </p>

              <h3 style="color:#fff;font-size:14px;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:6px">2. Work Proof</h3>
              <ul style="font-size:13px;line-height:1.7;padding-left:18px">${samplesHtml}</ul>
              <p style="font-size:13px;line-height:1.7">
                <b>Previous Gaming Channel:</b> ${d.workedGamingChannel ? `Yes (${escapeHtml(d.previousChannelLink || "No link")})` : "No"}<br/>
                <b>Plays Roblox/Fortnite:</b> ${escapeHtml(d.playsRobloxFortnite)} (${escapeHtml(d.gamingDuration)})
              </p>

              <h3 style="color:#fff;font-size:14px;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:6px">3. Skills</h3>
              <p style="font-size:13px;line-height:1.7">
                <b>Software:</b> ${escapeHtml(d.software.join(", "))}<br/>
                <b>Record Gameplay:</b> ${d.canRecordGameplay ? "Yes" : "No"} ·
                <b>Write Hooks/Scripts:</b> ${d.canWriteHooks ? "Yes" : "No"} ·
                <b>Voiceover:</b> ${d.canDoVoiceover ? "Yes" : "No"}
              </p>

              <h3 style="color:#fff;font-size:14px;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:6px">4. Availability</h3>
              <p style="font-size:13px;line-height:1.7">
                <b>Capacity:</b> ${escapeHtml(d.shortsPerDay)} · <b>Turnaround:</b> ${escapeHtml(d.turnaroundTime)}<br/>
                <b>Days/Week:</b> ${escapeHtml(d.daysPerWeek)} · <b>Can Start:</b> ${escapeHtml(d.startAvailability)}
              </p>

              <h3 style="color:#fff;font-size:14px;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:6px">5. Pay &amp; Test Edit</h3>
              <p style="font-size:13px;line-height:1.7">
                <b>Rate / Short:</b> ${escapeHtml(d.ratePerShort)}<br/>
                <b>Monthly Package:</b> ${escapeHtml(d.monthlyPackageRate || "N/A")}<br/>
                <b>Payment Method:</b> ${escapeHtml(d.paymentMethod)}<br/>
                <b>Paid Test Edit:</b> ${d.openToPaidTest ? "Yes" : "No"}
              </p>
              ${d.extraNotes ? `<p style="font-size:13px"><b>Notes:</b> ${escapeHtml(d.extraNotes)}</p>` : ""}
            </div>
          `,
        });

        await resend.emails.send({
          from: "CompX Orbit Careers <noreply@compxorbit.com>",
          to: [d.email],
          subject: "Application Received — Roblox & Fortnite Shorts Editor",
          html: `
            <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;background:#080a0f;color:#f7f8fb;padding:28px;border-radius:16px;border:1px solid rgba(69,198,109,.25)">
              <h2 style="margin:0 0 8px;color:#45c66d">Application Received ✅</h2>
              <p style="color:#cfd8d2;font-size:14px;line-height:1.6">
                Hi ${escapeHtml(d.fullName)},<br/><br/>
                Thanks for applying for the <b>Roblox &amp; Fortnite Shorts Editor</b> role! We are reviewing your sample edits right now. If shortlisted, we will reach out to you directly on Discord (<b>${escapeHtml(d.discordUsername)}</b>) or via email.
              </p>
              <p style="color:#9198a8;font-size:12px;margin-top:20px">— CompX Orbit Hiring Team</p>
            </div>
          `,
        });
      } catch (emailErr) {
        console.warn("Resend email warning:", emailErr);
      }
    }

    return NextResponse.json({
      ok: true,
      dbSaved,
      message: "Application submitted successfully!",
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to submit application." },
      { status: 500 }
    );
  }
}
