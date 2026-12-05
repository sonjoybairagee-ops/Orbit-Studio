import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { FullExtensionDemo } from "@/components/FullExtensionDemo";
import { StoryGraphVisual } from "@/components/StoryGraphVisual";
import { LayerExploder3D } from "@/components/LayerExploder3D";
import { PremiereShowcase } from "@/components/PremiereShowcase";
import { DiscountCampaignBanner } from "@/components/DiscountCampaignBanner";
import { GiveawayClaimSection } from "@/components/GiveawayClaimSection";
import { OrbitFlowClaimSection } from "@/components/OrbitFlowClaimSection";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const WORKSPACES = [
  {
    no: "01",
    code: "TL",
    title: "Tools",
    copy: "Align, anchor, flip, reverse keyframes, trim timelines and auto-organize project assets from one docked production command bar.",
    items: ["9-point align & anchor", "Reverse keyframes", "Trim before & after", "Project auto-organize"],
  },
  {
    no: "02",
    code: "ST",
    title: "Studio",
    copy: "Turn transcripts into word-by-word animated captions, import SRT subtitle timing, explode text into layers, and link dynamic number counters.",
    items: ["Word-by-word captions", "SRT subtitle import", "Text Exploder", "Number counters"],
  },
  {
    no: "03",
    code: "MO",
    title: "Motion Lab",
    copy: "Fine-tune easing with mouse-draggable cubic Bezier handles, speed curve graphs, path Super Morph, and native 3D camera rigs.",
    items: ["Visual Curve Lab", "Super Morph", "Interactive Bezier handles", "Easing templates"],
  },
  {
    no: "04",
    code: "CL",
    title: "Colors",
    copy: "Build multi-stop linear gradients, sample colors with live eyedroppers, generate harmonies, and access 31+ SaaS brand palettes.",
    items: ["2/3/4-Stop Gradient Builder", "31 SaaS brand palettes", "Eyedropper tool", "Color harmony engine"],
  },
  {
    no: "05",
    code: "SFX",
    title: "Sound Designer",
    copy: "Browse, audition on hover, and insert indexed SFX with live dual-channel waveform spectrum visualization, reverse playback, and pitch controls.",
    items: ["Waveform spectrum preview", "Hover-to-audition", "Format & metadata", "One-click timeline insert"],
  },
  {
    no: "06",
    code: "MG",
    title: "MOGRT Library",
    copy: "Search, filter, and inspect motion graphics templates with instant video previews on hover, viral typography styles, and bundled FFX presets.",
    items: ["Video hover preview", "Torsten MOGRT collection", "Viral text presets", "After Effects FFX library"],
  },
  {
    no: "07",
    code: "CS",
    title: "Comp Saver",
    copy: "Snapshot active composition versions, build procedural animated arrows, generate 3D/2D carousel ribbons, and purge RAM caches.",
    items: ["Comp version snapshots", "Procedural arrow creator", "3D carousel ribbons", "RAM cache purge"],
  },
];

export default async function Home() {
  const supabase = await createClient();
  const { data: plans } = await supabase
    .from("plans")
    .select("id,slug,price,currency,unit_price_bdt")
    .eq("is_public", true)
    .eq("is_active", true);

  const bundlePlan = plans?.find((p) => p.slug === "orbit-bundle");
  const comboPrice = bundlePlan?.price ?? 4;
  const comboBdt = bundlePlan?.unit_price_bdt ?? 480;
  const checkoutHref = bundlePlan ? `/checkout/${bundlePlan.slug}` : "/checkout/orbit-bundle";

  // Real-time discount campaign quota (using admin client to bypass RLS for public campaign quota counters)
  const adminClient = createAdminClient();
  const [{ count: approvedDiscountCount }, { count: pendingDiscountCount }] = await Promise.all([
    adminClient
      .from("orders")
      .select("id", { count: "exact", head: true })
      .ilike("provider_transaction_id", "%Orbit100%")
      .eq("status", "approved"),
    adminClient
      .from("orders")
      .select("id", { count: "exact", head: true })
      .ilike("provider_transaction_id", "%Orbit100%")
      .eq("status", "pending"),
  ]);

  return (
    <div className="studio-landing">
      <DiscountCampaignBanner
        checkoutHref={checkoutHref}
        initialApprovedCount={approvedDiscountCount ?? 0}
        initialPendingCount={pendingDiscountCount ?? 0}
        comboBdt={comboBdt}
      />
      <section className="home-hero">
        <div className="home-hero__grid" aria-hidden="true" />
        <div className="shell home-hero__inner">
          <div className="home-hero__copy">
            <div className="home-hero__kicker">
              <span><i /> Orbit Studio 3.0.0</span>
              <span>After Effects + Premiere Pro</span>
              {/* Temporarily hidden per user request */}
              {/* <a
                href="#giveaway"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#102a16] px-2.5 py-0.5 text-[11px] font-bold text-[#3cff5f] border border-[#2a5234] hover:bg-[#16381e] hover:border-[#3cff5f] transition-all cursor-pointer shadow-sm"
              >
                <span>🎉 50 Free Licenses Giveaway</span>
              </a> */}
              {/* <a
                href="#claim-flow"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#081f2c] px-2.5 py-0.5 text-[11px] font-bold text-[#38bdf8] border border-[#0ea5e9]/40 hover:bg-[#0c2a3b] hover:border-[#38bdf8] transition-all cursor-pointer shadow-sm"
              >
                <span>⚡ Claim Free Orbit Flow</span>
              </a> */}
            </div>
            <h1>
              Stay in flow.<br />
              <span className="text-gradient">Create in Orbit.</span>
            </h1>
            <p>
              Your tools, motion and assets. Right where you create. Seven focused workspaces, docked inside After Effects and Premiere Pro.
            </p>

            <div className="home-hero__actions">
              <Link href={`${checkoutHref}${checkoutHref.includes("?") ? "&" : "?"}coupon=Orbit100`} className="btn-primary home-hero__primary">
                Get lifetime access · ${comboPrice} <span>→</span>
              </Link>
              <a href="https://discord.gg/cY8Gyd5Xz" target="_blank" rel="noopener noreferrer" className="btn-secondary home-hero__secondary flex items-center gap-2">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.0777.0777 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
                </svg>
                Join discord
              </a>
              <a
                href="https://chat.whatsapp.com/Fzpmh27mRBo2QODckm2uuc"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary home-hero__secondary flex items-center gap-2 hover:border-[#25D366]/60 hover:text-[#25D366] transition-all"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-[#25D366]" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.455 5.711 1.456h.005c6.554 0 11.89-5.336 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                </svg>
                Join WhatsApp
              </a>
            </div>
            <div className="home-hero__trust">
              <span><b>7</b> focused workspaces</span>
              <span><b>60+</b> workflow actions</span>
              <span><b>1</b> key for both apps</span>
            </div>
          </div>
          <div id="product-tour" className="home-hero__demo scroll-mt-28">
            <div className="studio-preview-label"><span><i /> ORBIT STUDIO / CONTROL CENTER</span><span>INTERACTIVE PREVIEW ↙</span></div>
            <FullExtensionDemo />
          </div>
        </div>
      </section>

      <section className="orbit-marquee" aria-label="Product capabilities">
        <div>
          <span>ALIGN + ANCHOR</span><i />
          <span>WORD CAPTIONS</span><i />
          <span>SUPER MORPH</span><i />
          <span>COLOR PLATES</span><i />
          <span>FOCUS TRACKER</span><i />
          <span>UNIVERSAL LIBRARY</span>
        </div>
      </section>

      {/* ── 50 Free Extension Licenses 30-Day Giveaway Campaign (Temporarily disabled) ── */}
      {/* <GiveawayClaimSection id="giveaway" /> */}

      {/* ── Orbit Flow Lifetime License Claim Section (Campaign ended) ── */}
      {/* <OrbitFlowClaimSection id="claim-flow" /> */}

      <section id="features" className="shell workspace-section scroll-mt-24">
        <div className="section-heading section-heading--split">
          <div>
            <p className="eyebrow">Explore the control center</p>
            <h2>Seven workspaces.<br />One creative flow.</h2>
          </div>
          <p>
            Orbit groups tools by the job you are doing—not by a long,
            searchable command list. Switch context without switching panels.
          </p>
        </div>

        <div className="workspace-grid">
          {WORKSPACES.map((item) => (
            <article className={`workspace-card workspace-card--${item.code.toLowerCase()}`} key={item.title}>
              <div className="workspace-card__top">
                <span>{item.no}</span>
                <b>{item.code}</b>
              </div>
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
              <ul>
                {item.items.map((feature) => <li key={feature}>{feature}</li>)}
              </ul>
            </article>
          ))}
          <a href="#product-tour" className="workspace-card workspace-card--tour">
            <span className="eyebrow">Built to stay docked</span>
            <h3>Find your<br />next shortcut.</h3>
            <p>Explore the workspaces in the interactive panel above.</p>
            <span className="studio-tour-link">Take a look inside <span aria-hidden="true">↗</span></span>
          </a>
        </div>
      </section>

      <section className="shell product-story">
        <div className="product-story__visual">
          <StoryGraphVisual />
          <div className="product-story__metric">
            <span>MO</span>
            <p><b>Visual Motion Graph Curve Lab.</b><small>Mouse-draggable Bezier handles & real-time cubic curve preview.</small></p>
          </div>
        </div>
        <div className="product-story__copy">
          <p className="eyebrow">Built around real editing friction</p>
          <h2>Less hunting.<br />More finishing.</h2>
          <p>
            Align layers, shape a curve and move straight into your next idea. Orbit keeps everyday actions together, so you can spend more time on the details that make the edit yours.
          </p>
          <div className="product-story__list">
            {[
              ["01", "Keep everyday tools close", "Align, anchor and organize layers from a single docked workspace."],
              ["02", "Give every move your touch", "Fine-tune easing with visual curves and draggable Bezier handles."],
              ["03", "Move between your Adobe apps", "After Effects and Premiere share one licence and one device seat."],
            ].map(([no, title, copy]) => (
              <div key={no}>
                <span>{no}</span>
                <p><b>{title}</b><small>{copy}</small></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Unique 3D Layer Exploder Feature Section ── */}
      <section className="shell py-12">
        <LayerExploder3D />
      </section>

      {/* ── Dedicated Orbit Premiere Interactive Showcase Section ── */}
      <section className="shell py-8" id="premiere-showcase">
        <PremiereShowcase />
      </section>

      <section className="shell bundle-section">
        <div className="bundle-section__copy">
          <p className="eyebrow">One Orbit bundle</p>
          <h2>Two Adobe hosts.<br />One activation.</h2>
          <p>
            Run Orbit in After Effects and Premiere Pro on the same computer
            without consuming two seats. Your licence follows the device.
          </p>
          <Link href="/pricing" className="btn-primary">Compare licence options <span>→</span></Link>
        </div>
        <div className="bundle-diagram">
          <div className="adobe-host-card">
            <span className="adobe-icon-badge ae-badge">Ae</span>
            <p><b>Orbit Studio</b><small>After Effects · Motion + creation</small></p>
          </div>
          <i className="adobe-plus-sign">+</i>
          <div className="adobe-host-card">
            <span className="adobe-icon-badge pr-badge">Pr</span>
            <p><b>Orbit Premiere</b><small>Premiere Pro · Editing workflow</small></p>
          </div>
          <strong>1 shared seat</strong>
        </div>
      </section>

      <section className="shell final-cta">
        <div className="final-cta__grid" aria-hidden="true" />
        <p className="eyebrow">Ready when your timeline is</p>
        <h2>Keep the tools close.<br /><span className="text-gradient">Keep the ideas moving.</span></h2>
        <p>Lifetime access starts from $2 (Premiere), $3 (Studio), or $4 (Combo Bundle). No subscriptions.</p>
        <div>
          <Link href={checkoutHref} className="btn-primary">Get CompX Orbit · ${comboPrice} <span>→</span></Link>
          <Link href="/pricing" className="btn-secondary">View pricing</Link>
        </div>
      </section>
    </div>
  );
}
