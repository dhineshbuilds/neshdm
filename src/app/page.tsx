"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  XCircle,
  Send,
  MessageSquareHeart,
  ArrowRight,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

interface StatusData {
  meta: {
    igUserIdSet: boolean;
    accessTokenSet: boolean;
    webhookVerifyTokenSet: boolean;
  };
  ai: {
    geminiSet: boolean;
    groqSet: boolean;
    openrouterSet: boolean;
  };
  security: {
    adminPinSet: boolean;
  };
}

function StatusPill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/60 px-3.5 py-2.5 text-sm">
      <span className="text-zinc-300">{label}</span>
      {ok ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
          <CheckCircle2 className="h-4 w-4" /> Ready
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
          <XCircle className="h-4 w-4" /> Not set
        </span>
      )}
    </div>
  );
}

export default function HomePage() {
  const [status, setStatus] = useState<StatusData | null>(null);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => null);
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Welcome to AutoDM Studio</h1>
        <p className="text-zinc-400 mt-1 text-sm md:text-base">
          Your 24/7 Vercel-ready hub for Instagram autoposting, Auto-DM keyword rules, and AI captions.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Link
          href="/post"
          className="group rounded-2xl border border-zinc-800 bg-zinc-900/60 hover:border-pink-500/50 p-6 transition"
        >
          <div className="h-10 w-10 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center mb-4">
            <Send className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            Create & Publish Post
            <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:translate-x-1 transition" />
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Add your cover image, generate captions with Gemini → Groq → OpenRouter, and publish directly to Instagram.
          </p>
        </Link>

        <Link
          href="/autodm"
          className="group rounded-2xl border border-zinc-800 bg-zinc-900/60 hover:border-fuchsia-500/50 p-6 transition"
        >
          <div className="h-10 w-10 rounded-xl bg-fuchsia-500/10 text-fuchsia-400 flex items-center justify-center mb-4">
            <MessageSquareHeart className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            Manage Auto-DM Rules
            <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:translate-x-1 transition" />
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Trigger instant DMs and public replies whenever someone comments a keyword like <code className="text-zinc-200">LINK</code>.
          </p>
        </Link>
      </div>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h2 className="font-semibold">Environment Status</h2>
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          <StatusPill ok={Boolean(status?.meta.igUserIdSet)} label="Instagram User ID (IG_USER_ID)" />
          <StatusPill ok={Boolean(status?.meta.accessTokenSet)} label="Meta Access Token (META_ACCESS_TOKEN)" />
          <StatusPill ok={Boolean(status?.meta.webhookVerifyTokenSet)} label="Webhook Verify Token" />
          <StatusPill ok={Boolean(status?.security.adminPinSet)} label="Admin Publish PIN (ADMIN_PIN)" />
        </div>

        <div className="pt-2">
          <div className="flex items-center gap-2 mb-3 text-sm text-zinc-300 font-medium">
            <Sparkles className="h-4 w-4 text-amber-400" />
            AI Fallback Chain
          </div>
          <div className="grid md:grid-cols-3 gap-3">
            <StatusPill ok={Boolean(status?.ai.geminiSet)} label="1. Gemini Flash" />
            <StatusPill ok={Boolean(status?.ai.groqSet)} label="2. GroqCloud" />
            <StatusPill ok={Boolean(status?.ai.openrouterSet)} label="3. OpenRouter :free" />
          </div>
        </div>
      </section>
    </div>
  );
}
