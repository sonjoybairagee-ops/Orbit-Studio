import type { Metadata } from "next";
import { CareersApplyWizard } from "@/components/CareersApplyWizard";

export const metadata: Metadata = {
  title: "Careers — Hiring Roblox & Fortnite Shorts Editor | CompX Orbit",
  description:
    "Remote Roblox & Fortnite YouTube Shorts Video Editor position ($20-$30 per Short, US/UK/Canada/Australia). Apply step-by-step with your gaming Shorts samples.",
};

export default function CareersPage() {
  return (
    <div className="shell py-12 sm:py-16">
      {/* Header */}
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#45c66d]/30 bg-[#45c66d]/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#45c66d]">
          ● Open Position · Hiring Immediately
        </span>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-5xl">
          🎮 HIRING: Roblox &amp; Fortnite Shorts Editor
        </h1>
        <p className="mt-3 text-base text-[#a6b5ac]">
          Remote — US, UK, Canada, Australia Only · Long-term, consistent daily Shorts editing for a fast-growing gaming YouTube Shorts channel.
        </p>
      </div>

      {/* Main 2-Column Layout: Job Post Details + Step-by-Step Application */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Left Column: Job Post */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-white/10 bg-[#0b1014] p-6 space-y-5">
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8c97a8]">
                  📍 Location
                </p>
                <p className="mt-1 text-sm font-bold text-white">
                  Remote — US, UK, Canada, or Australia Only
                </p>
              </div>
              <div className="rounded-xl border border-[#45c66d]/30 bg-[#45c66d]/10 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#45c66d]">
                  💰 Pay Rate
                </p>
                <p className="mt-1 text-sm font-black text-white">
                  $20–$30 per Short — Long-term, consistent work
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8c97a8]">
                  🕐 Volume
                </p>
                <p className="mt-1 text-sm font-bold text-white">
                  1–2 Shorts per day, 30–60 seconds each
                </p>
              </div>
            </div>

            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-[#45c66d]">
                What You&apos;ll Do
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-[#cbd5e1]">
                <li>• Edit fast-paced vertical Shorts (1080×1920) from Roblox &amp; Fortnite gameplay</li>
                <li>• Strong hooks in the first 2 seconds — no boring intros</li>
                <li>• Animated captions, zooms, sound effects, memes, and trending sounds</li>
                <li>• Keep up with gaming trends, updates, and viral formats</li>
                <li>• Deliver within 24 hours</li>
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-[#45c66d]">
                Requirements
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-[#cbd5e1]">
                <li>• You actually play/understand Roblox and Fortnite culture</li>
                <li>• Experience editing gaming Shorts/TikToks (samples required!)</li>
                <li>• Premiere Pro, After Effects, or CapCut — any is fine</li>
                <li>• Fluent English, fast communication, reliable with deadlines</li>
              </ul>
              <p className="mt-3 rounded-xl border border-sky-500/25 bg-sky-500/10 p-3 text-xs font-semibold text-sky-200">
                ✨ Bonus if you can also record gameplay or write hooks/scripts yourself.
              </p>
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs font-bold text-amber-200">
              📩 No samples = no reply. Looking to start immediately.
            </div>
          </div>
        </div>

        {/* Right Column: Step-by-Step Application Wizard */}
        <div className="lg:col-span-7">
          <CareersApplyWizard />
        </div>
      </div>
    </div>
  );
}
