import Link from "next/link";
import {
  ArrowRight,
  MessageSquareHeart,
  Send,
  Sparkles,
  ShieldCheck,
  Zap,
  Globe,
} from "lucide-react";

const FEATURES = [
  {
    icon: Send,
    title: "Multi-Platform Autoposting",
    desc: "Upload a cover image, preview your post live, and publish straight to Instagram — built to expand to Facebook, Threads, LinkedIn & YouTube.",
    color: "text-pink-400 bg-pink-500/10",
  },
  {
    icon: MessageSquareHeart,
    title: "Instant Auto-DM & Replies",
    desc: "Trigger automatic DMs and public comment replies the second someone comments a keyword like LINK — running 24/7 on Vercel.",
    color: "text-fuchsia-400 bg-fuchsia-500/10",
  },
  {
    icon: Sparkles,
    title: "3-Tier AI Caption Fallback",
    desc: "Never hit a rate limit. Automatic failover across Gemini Flash → GroqCloud → OpenRouter keeps caption generation fast and free.",
    color: "text-amber-400 bg-amber-500/10",
  },
  {
    icon: ShieldCheck,
    title: "Protected Private Access",
    desc: "Signed HttpOnly session cookies guard your dashboard, AI endpoints, and publish actions while keeping Meta webhooks live.",
    color: "text-emerald-400 bg-emerald-500/10",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/neshdm-icon.png"
              alt="NeshDM"
              className="h-8 w-8 rounded-lg shadow-lg shadow-pink-500/20"
            />
            <span className="font-bold tracking-tight text-zinc-100">NeshDM</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 px-4 py-2 text-sm font-semibold transition"
            >
              Sign In
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="flex-1 flex flex-col justify-center relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(236,72,153,0.16),_transparent_60%)]" />
        <div className="relative max-w-5xl mx-auto px-5 py-20 md:py-28 text-center space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3.5 py-1.5 text-xs text-zinc-300">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            24/7 Serverless • Powered by Vercel & Meta Graph API
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08]">
            Turn every comment into a{" "}
            <span className="bg-gradient-to-r from-fuchsia-400 via-pink-400 to-amber-300 bg-clip-text text-transparent">
              conversation & post
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-zinc-400 text-base md:text-lg leading-relaxed">
            <strong className="text-zinc-200">NeshDM</strong> is your private social automation studio for{" "}
            Instagram autoposting, keyword Auto-DM triggers, and free 3-tier AI captions — online even when your laptop is off.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 hover:opacity-95 text-white font-semibold px-7 py-3.5 text-sm shadow-lg shadow-pink-500/20 transition"
            >
              Open NeshDM Studio
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-800 hover:bg-zinc-900 text-zinc-200 font-medium px-7 py-3.5 text-sm transition"
            >
              <Globe className="h-4 w-4 text-zinc-400" />
              See Features
            </a>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-5 pb-20 w-full">
        <div className="grid sm:grid-cols-2 gap-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-3"
              >
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${f.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-semibold text-zinc-100">{f.title}</h2>
                <p className="text-sm text-zinc-400 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800/80 py-6 text-center text-xs text-zinc-500">
        NeshDM • Built for Dhinesh.builds • Secured with signed HttpOnly sessions
      </footer>
    </div>
  );
}
