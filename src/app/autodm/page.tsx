"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Copy, Check, Power, MessageSquareHeart } from "lucide-react";

interface Rule {
  id: string;
  name: string;
  keyword: string;
  dmMessage: string;
  publicReply: string;
  enabled: boolean;
  triggersCount: number;
}

export default function AutoDmPage() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [name, setName] = useState("");
  const [keyword, setKeyword] = useState("");
  const [dmMessage, setDmMessage] = useState("");
  const [publicReply, setPublicReply] = useState("Sent it to your DMs!");
  const [copied, setCopied] = useState(false);

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhooks/instagram`
      : "https://your-app.vercel.app/api/webhooks/instagram";

  async function loadRules() {
    const res = await fetch("/api/rules");
    const data = await res.json();
    setRules(data.rules || []);
  }

  useEffect(() => {
    loadRules();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, keyword, dmMessage, publicReply }),
    });
    if (res.ok) {
      setName("");
      setKeyword("");
      setDmMessage("");
      setPublicReply("Sent it to your DMs!");
      loadRules();
    }
  }

  async function handleToggle(id: string) {
    await fetch("/api/rules", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    loadRules();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/rules?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    loadRules();
  }

  function handleCopy() {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Auto-DM & Comment Rules</h1>
        <p className="text-zinc-400 text-sm mt-1">
          When someone comments a matching keyword, your Vercel webhook sends an instant DM + optional public reply.
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-2">
        <p className="text-sm font-medium">Meta Webhook Callback URL</p>
        <div className="flex items-center gap-2">
          <code className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-emerald-400 overflow-x-auto">
            {webhookUrl}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-3 py-2 text-xs font-medium transition"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="text-xs text-zinc-500">
          In Meta Developer Dashboard → Webhooks → Instagram → subscribe to <code className="text-zinc-300">comments</code> using your <code className="text-zinc-300">META_WEBHOOK_VERIFY_TOKEN</code>.
        </p>
      </div>

      <form onSubmit={handleAdd} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4">
        <h2 className="font-semibold flex items-center gap-2 text-sm">
          <Plus className="h-4 w-4 text-fuchsia-400" />
          Add New Keyword Rule
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="Rule name (e.g. Free Guide)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-fuchsia-500"
          />
          <input
            required
            placeholder="Trigger keyword (e.g. GUIDE)"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-fuchsia-500"
          />
        </div>
        <textarea
          required
          rows={2}
          placeholder="Private DM message to send..."
          value={dmMessage}
          onChange={(e) => setDmMessage(e.target.value)}
          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-fuchsia-500"
        />
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            placeholder="Optional public comment reply"
            value={publicReply}
            onChange={(e) => setPublicReply(e.target.value)}
            className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-fuchsia-500"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white px-4 py-2 text-sm font-medium transition"
          >
            <Plus className="h-4 w-4" />
            Save Rule
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {rules.map((r) => (
          <div
            key={r.id}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <MessageSquareHeart className="h-4 w-4 text-fuchsia-400" />
                <span className="font-semibold text-sm">{r.name}</span>
                <span className="rounded-full bg-fuchsia-500/15 border border-fuchsia-500/40 px-2 py-0.5 text-[11px] font-mono text-fuchsia-300">
                  {r.keyword}
                </span>
                {!r.enabled && (
                  <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-400">
                    Paused
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-300">DM: {r.dmMessage}</p>
              {r.publicReply && <p className="text-xs text-zinc-500">Reply: {r.publicReply}</p>}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-zinc-500 mr-2">{r.triggersCount} sent</span>
              <button
                onClick={() => handleToggle(r.id)}
                className="p-2 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-zinc-300 transition"
                title={r.enabled ? "Pause rule" : "Enable rule"}
              >
                <Power className={`h-4 w-4 ${r.enabled ? "text-emerald-400" : "text-zinc-500"}`} />
              </button>
              <button
                onClick={() => handleDelete(r.id)}
                className="p-2 rounded-lg border border-zinc-700 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition"
                title="Delete rule"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
