"use client";

import React, { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Loader2 } from "lucide-react";

const COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "Other",
];

const SOFTWARE_LIST = [
  "Premiere Pro",
  "After Effects",
  "CapCut",
  "DaVinci Resolve",
  "Final Cut Pro",
];

const REDIRECT_URL = "https://asiafilm.org/4/30fb44040e3f1125e8b227ef1e8d8098";

export function CareersApplyWizard() {
  const [step, setStep] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);

  // Step 1: Basic Info
  const [fullName, setFullName] = useState("");
  const [country, setCountry] = useState("United States");
  const [city, setCity] = useState("");
  const [timezone, setTimezone] = useState("");
  const [discordUsername, setDiscordUsername] = useState("");
  const [email, setEmail] = useState("");
  const [is18Plus, setIs18Plus] = useState(false);

  // Step 2: Work Proof & Skills
  const [sample1, setSample1] = useState("");
  const [sample2, setSample2] = useState("");
  const [sample3, setSample3] = useState("");
  const [workedGamingChannel, setWorkedGamingChannel] = useState<boolean>(false);
  const [previousChannelLink, setPreviousChannelLink] = useState("");
  const [playsRobloxFortnite, setPlaysRobloxFortnite] = useState("Both Roblox & Fortnite");
  const [gamingDuration, setGamingDuration] = useState("");
  const [software, setSoftware] = useState<string[]>(["Premiere Pro"]);
  const [canRecordGameplay, setCanRecordGameplay] = useState<boolean>(false);
  const [canWriteHooks, setCanWriteHooks] = useState<boolean>(true);
  const [canDoVoiceover, setCanDoVoiceover] = useState<boolean>(false);

  // Step 3: Availability & Pay
  const [shortsPerDay, setShortsPerDay] = useState("1–2 Shorts / day");
  const [turnaroundTime, setTurnaroundTime] = useState("Within 24 hours");
  const [daysPerWeek, setDaysPerWeek] = useState("6 days / week");
  const [startAvailability, setStartAvailability] = useState("Immediately");
  const [ratePerShort, setRatePerShort] = useState("$25");
  const [monthlyPackageRate, setMonthlyPackageRate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"PayPal" | "Wise" | "Bank Transfer">("PayPal");
  const [openToPaidTest, setOpenToPaidTest] = useState<boolean>(true);
  const [extraNotes, setExtraNotes] = useState("");

  function toggleSoftware(sw: string) {
    setSoftware((prev) =>
      prev.includes(sw) ? prev.filter((item) => item !== sw) : [...prev, sw]
    );
  }

  function isValidUrl(val: string) {
    try {
      const u = new URL(val.trim());
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }

  function validateStep(currentStep: number): string | null {
    if (currentStep === 1) {
      if (fullName.trim().length < 2) return "Please enter your full name.";
      if (!country.trim()) return "Please select your country.";
      if (city.trim().length < 2) return "Please enter your city.";
      if (timezone.trim().length < 2) return "Please enter your timezone (e.g. EST, PST, GMT, AEST).";
      if (discordUsername.trim().length < 2) return "Please enter your Discord username.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Please enter a valid email address.";
      if (!is18Plus) return "You must confirm that you are 18+ years old to apply.";
    }

    if (currentStep === 2) {
      if (!isValidUrl(sample1)) return "Please provide a valid URL for Sample #1 (must start with https://).";
      if (!isValidUrl(sample2)) return "Please provide a valid URL for Sample #2 (must start with https://).";
      if (sample3.trim() && !isValidUrl(sample3)) {
        return "Sample #3 URL is invalid (leave blank or start with https://).";
      }
      if (workedGamingChannel && previousChannelLink.trim() && !isValidUrl(previousChannelLink)) {
        return "Previous gaming channel link must be a valid URL (https://...).";
      }
      if (gamingDuration.trim().length < 1) {
        return "Please tell us how long you have played Roblox / Fortnite.";
      }
      if (software.length === 0) return "Please select at least one editing software you use.";
    }

    if (currentStep === 3) {
      if (!shortsPerDay.trim() || !turnaroundTime.trim() || !daysPerWeek.trim() || !startAvailability.trim()) {
        return "Please complete all availability fields.";
      }
      if (!ratePerShort.trim()) return "Please enter your rate per Short (e.g. $25).";
    }

    return null;
  }

  function handleNext() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(3, s + 1));
  }

  function handleBack() {
    setError(null);
    setStep((s) => Math.max(1, s - 1));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") {
      if (step < 3) {
        e.preventDefault();
        handleNext();
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validateStep(3);
    if (err) {
      setError(err);
      return;
    }

    // Open redirect link in a new tab immediately on manual submit click
    window.open(REDIRECT_URL, "_blank", "noopener,noreferrer");

    setError(null);
    setSubmitting(true);
    try {
      const sampleLinks = [sample1.trim(), sample2.trim()];
      if (sample3.trim()) sampleLinks.push(sample3.trim());

      const res = await fetch("/api/careers/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          country: country.trim(),
          city: city.trim(),
          timezone: timezone.trim(),
          discordUsername: discordUsername.trim(),
          email: email.trim(),
          is18Plus,
          sampleLinks,
          workedGamingChannel,
          previousChannelLink: previousChannelLink.trim() || undefined,
          playsRobloxFortnite,
          gamingDuration: gamingDuration.trim(),
          software,
          canRecordGameplay,
          canWriteHooks,
          canDoVoiceover,
          shortsPerDay,
          turnaroundTime,
          daysPerWeek,
          startAvailability,
          ratePerShort: ratePerShort.trim(),
          monthlyPackageRate: monthlyPackageRate.trim() || undefined,
          paymentMethod,
          openToPaidTest,
          extraNotes: extraNotes.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data?.error || "Failed to submit application.");
      }

      setSubmitted(true);
    } catch (submitErr: any) {
      setError(submitErr?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const underlineInput =
    "w-full border-b border-white/15 bg-transparent py-2.5 text-sm text-white placeholder-[#4b5563] outline-none transition-colors focus:border-[#45c66d]";
  const underlineSelect =
    "w-full border-b border-white/15 bg-[#090b0a] py-2.5 text-sm text-white outline-none transition-colors focus:border-[#45c66d]";

  if (submitted) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#090b0a] p-10 text-center shadow-2xl">
        <div className="absolute left-0 top-0 h-[2px] w-full bg-[#45c66d]" />
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#45c66d]/15 text-[#45c66d]">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h3 className="mt-5 text-2xl font-bold text-white">Application Submitted</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#8c97a8]">
          Thank you, <span className="text-white">{fullName}</span>. We received your samples and will reach out via Discord (<span className="text-[#45c66d]">{discordUsername}</span>) or email if shortlisted.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setStep(1);
          }}
          className="mt-7 rounded-lg bg-white px-5 py-2.5 text-xs font-bold text-black transition hover:bg-white/90"
        >
          Submit another response
        </button>
      </div>
    );
  }

  const progressWidth = step === 1 ? "33.33%" : step === 2 ? "66.66%" : "100%";

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#090b0a] shadow-2xl">
      {/* Top minimal progress bar */}
      <div className="h-[2px] w-full bg-white/5">
        <div
          className="h-full bg-[#a3e635] transition-all duration-300"
          style={{ width: progressWidth }}
        />
      </div>

      <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="p-7 sm:p-10">
        {error && (
          <div className="mb-6 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-300">
            {error}
          </div>
        )}

        {/* ── STEP 1: BASIC INFO ── */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Basic Info <span className="text-[#a3e635]">*</span>
              </h2>
              <p className="mt-1 text-xs text-[#6b7280]">
                Tell us who you are and how to reach you on Discord.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alexandre Dumont"
                  className={underlineInput}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Country (US, UK, Canada, Australia) *
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className={underlineSelect}
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  City *
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Austin / London / Toronto"
                  className={underlineInput}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Timezone *
                </label>
                <input
                  type="text"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  placeholder="EST (UTC-5)"
                  className={underlineInput}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Discord Username *
                </label>
                <input
                  type="text"
                  value={discordUsername}
                  onChange={(e) => setDiscordUsername(e.target.value)}
                  placeholder="@username"
                  className={underlineInput}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={underlineInput}
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-3 pt-1 text-xs text-[#9ca3af]">
              <input
                type="checkbox"
                checked={is18Plus}
                onChange={(e) => setIs18Plus(e.target.checked)}
                className="h-4 w-4 accent-[#a3e635]"
              />
              <span>I confirm I am 18 years of age or older *</span>
            </label>
          </div>
        )}

        {/* ── STEP 2: WORK PROOF & SKILLS ── */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Work Proof &amp; Skills <span className="text-[#a3e635]">*</span>
              </h2>
              <p className="mt-1 text-xs text-[#6b7280]">
                No samples = no reply. Share 2–3 gaming Shorts you edited and your software.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Gaming Short Sample #1 *
                </label>
                <input
                  type="url"
                  value={sample1}
                  onChange={(e) => setSample1(e.target.value)}
                  placeholder="https://youtube.com/shorts/..."
                  className={underlineInput}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Gaming Short Sample #2 *
                </label>
                <input
                  type="url"
                  value={sample2}
                  onChange={(e) => setSample2(e.target.value)}
                  placeholder="https://youtube.com/shorts/..."
                  className={underlineInput}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Gaming Short Sample #3 (Optional)
                </label>
                <input
                  type="url"
                  value={sample3}
                  onChange={(e) => setSample3(e.target.value)}
                  placeholder="https://..."
                  className={underlineInput}
                />
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Do you play Roblox / Fortnite? *
                </label>
                <select
                  value={playsRobloxFortnite}
                  onChange={(e) => setPlaysRobloxFortnite(e.target.value)}
                  className={underlineSelect}
                >
                  <option value="Both Roblox & Fortnite">Both Roblox &amp; Fortnite</option>
                  <option value="Roblox only">Roblox only</option>
                  <option value="Fortnite only">Fortnite only</option>
                  <option value="Watch content / familiar with both">Watch &amp; understand both</option>
                  <option value="Neither">Neither</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  How long have you played? *
                </label>
                <input
                  type="text"
                  value={gamingDuration}
                  onChange={(e) => setGamingDuration(e.target.value)}
                  placeholder="e.g. 3 years"
                  className={underlineInput}
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#9ca3af]">
                <input
                  type="checkbox"
                  checked={workedGamingChannel}
                  onChange={(e) => setWorkedGamingChannel(e.target.checked)}
                  className="h-4 w-4 accent-[#a3e635]"
                />
                <span>Worked for a gaming channel before</span>
              </label>

              {workedGamingChannel && (
                <input
                  type="url"
                  value={previousChannelLink}
                  onChange={(e) => setPreviousChannelLink(e.target.value)}
                  placeholder="Previous channel link (https://youtube.com/@...)"
                  className={underlineInput}
                />
              )}
            </div>

            <div>
              <label className="mb-2.5 block text-[11px] font-medium text-[#6b7280]">
                Editing Software *
              </label>
              <div className="flex flex-wrap gap-2">
                {SOFTWARE_LIST.map((sw) => {
                  const selected = software.includes(sw);
                  return (
                    <button
                      key={sw}
                      type="button"
                      onClick={() => toggleSoftware(sw)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                        selected
                          ? "border-[#a3e635] bg-[#a3e635]/10 text-[#a3e635]"
                          : "border-white/10 text-[#6b7280] hover:border-white/25 hover:text-white"
                      }`}
                    >
                      {sw}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-1 text-xs text-[#9ca3af]">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={canRecordGameplay}
                  onChange={(e) => setCanRecordGameplay(e.target.checked)}
                  className="h-4 w-4 accent-[#a3e635]"
                />
                <span>Record gameplay</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={canWriteHooks}
                  onChange={(e) => setCanWriteHooks(e.target.checked)}
                  className="h-4 w-4 accent-[#a3e635]"
                />
                <span>Write hooks/scripts</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={canDoVoiceover}
                  onChange={(e) => setCanDoVoiceover(e.target.checked)}
                  className="h-4 w-4 accent-[#a3e635]"
                />
                <span>English voiceover</span>
              </label>
            </div>
          </div>
        )}

        {/* ── STEP 3: AVAILABILITY & PAY ── */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Availability &amp; Pay <span className="text-[#a3e635]">*</span>
              </h2>
              <p className="mt-1 text-xs text-[#6b7280]">
                Confirm your daily output, turnaround, and rate per Short.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Shorts Per Day *
                </label>
                <select
                  value={shortsPerDay}
                  onChange={(e) => setShortsPerDay(e.target.value)}
                  className={underlineSelect}
                >
                  <option value="1 Short / day">1 Short / day</option>
                  <option value="1–2 Shorts / day">1–2 Shorts / day</option>
                  <option value="2–3 Shorts / day">2–3 Shorts / day</option>
                  <option value="3+ Shorts / day">3+ Shorts / day</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Turnaround Time *
                </label>
                <select
                  value={turnaroundTime}
                  onChange={(e) => setTurnaroundTime(e.target.value)}
                  className={underlineSelect}
                >
                  <option value="Under 12 hours">Under 12 hours</option>
                  <option value="Within 24 hours">Within 24 hours</option>
                  <option value="24–48 hours">24–48 hours</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Days Available / Week *
                </label>
                <select
                  value={daysPerWeek}
                  onChange={(e) => setDaysPerWeek(e.target.value)}
                  className={underlineSelect}
                >
                  <option value="5 days / week">5 days / week</option>
                  <option value="6 days / week">6 days / week</option>
                  <option value="7 days / week">7 days / week</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Start Availability *
                </label>
                <select
                  value={startAvailability}
                  onChange={(e) => setStartAvailability(e.target.value)}
                  className={underlineSelect}
                >
                  <option value="Immediately">Immediately</option>
                  <option value="Within 2–3 days">Within 2–3 days</option>
                  <option value="Next week">Next week</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Rate Per Short ($20–$30) *
                </label>
                <input
                  type="text"
                  value={ratePerShort}
                  onChange={(e) => setRatePerShort(e.target.value)}
                  placeholder="$25"
                  className={underlineInput}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#6b7280]">
                  Monthly Package Rate (Optional)
                </label>
                <input
                  type="text"
                  value={monthlyPackageRate}
                  onChange={(e) => setMonthlyPackageRate(e.target.value)}
                  placeholder="$1,100/mo"
                  className={underlineInput}
                />
              </div>
            </div>

            <div>
              <label className="mb-2.5 block text-[11px] font-medium text-[#6b7280]">
                Payment Method *
              </label>
              <div className="flex flex-wrap gap-2">
                {(["PayPal", "Wise", "Bank Transfer"] as const).map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`rounded-lg border px-4 py-2 text-xs font-semibold transition-all ${
                      paymentMethod === pm
                        ? "border-[#a3e635] bg-[#a3e635]/10 text-[#a3e635]"
                        : "border-white/10 text-[#6b7280] hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#9ca3af]">
              <input
                type="checkbox"
                checked={openToPaidTest}
                onChange={(e) => setOpenToPaidTest(e.target.checked)}
                className="h-4 w-4 accent-[#a3e635]"
              />
              <span>Open to a paid test edit</span>
            </label>

            <div>
              <label className="block text-[11px] font-medium text-[#6b7280]">
                Extra Notes (Optional)
              </label>
              <input
                type="text"
                value={extraNotes}
                onChange={(e) => setExtraNotes(e.target.value)}
                placeholder="Anything else you'd like to share..."
                className={underlineInput}
              />
            </div>
          </div>
        )}

        {/* Primary Action Button (Clean white pill like reference) */}
        <div className="mt-8">
          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2.5 rounded-lg bg-white px-5 py-2.5 text-xs font-bold text-black transition hover:bg-white/90"
            >
              <span>Next</span>
              <span className="font-normal text-black/50">press Enter ↵</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-2.5 text-xs font-bold text-black transition hover:bg-white/90 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Submit Application</span>
              )}
            </button>
          )}
        </div>

        {/* Minimal Footer: Step X of 3 + Up/Down Arrows */}
        <div className="mt-10 flex items-center justify-between border-t border-white/[0.06] pt-5">
          <span className="font-mono text-xs text-[#6b7280]">
            Step {step} of 3
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1}
              aria-label="Previous step"
              className="grid h-8 w-8 place-items-center rounded-md border border-white/10 bg-white/[0.02] text-[#9ca3af] transition hover:bg-white/10 hover:text-white disabled:opacity-30"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={step === 3}
              aria-label="Next step"
              className="grid h-8 w-8 place-items-center rounded-md border border-white/10 bg-white/[0.02] text-[#9ca3af] transition hover:bg-white/10 hover:text-white disabled:opacity-30"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
