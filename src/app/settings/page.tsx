"use client";

import { useEffect, useState } from "react";
import { Lock, CheckCircle2, AlertCircle, XCircle, Loader2, ShieldCheck, Copy, Check } from "lucide-react";

interface StatusData {
  meta: {
    igUserIdSet: boolean;
    accessTokenSet: boolean;
    webhookVerifyTokenSet: boolean;
  };
  drive: {
    apiKeySet: boolean;
    folderIdSet: boolean;
    uploadReady: boolean;
  };
  database: {
    neonSet: boolean;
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

export default function SettingsPage() {
  const [status, setStatus] = useState<StatusData | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; message: string } | null>(null);
  const [webhookUrl, setWebhookUrl] = useState("/api/webhooks/instagram");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setWebhookUrl(`${window.location.origin}/api/webhooks/instagram`);
  }, []);

  function handleCopyWebhook() {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => null);
  }, []);

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (newPassword !== confirmPassword) {
      setFeedback({ type: "err", message: "New passwords do not match." });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update password.");
      setFeedback({ type: "ok", message: data.message });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setFeedback({
        type: "err",
        message: err instanceof Error ? err.message : "Failed to update password.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Update your admin password and check your connected environment variables.
        </p>
      </div>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-4 max-w-xl">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-pink-400" />
          <h2 className="font-semibold">Update Password</h2>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
            />
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                feedback.type === "ok"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-red-500/40 bg-red-500/10 text-red-300"
              }`}
            >
              {feedback.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 hover:opacity-95 text-white font-semibold px-5 py-2.5 text-sm transition disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {saving ? "Updating..." : "Update Password"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h2 className="font-semibold">Environment Status</h2>
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          <StatusPill ok={Boolean(status?.meta.igUserIdSet)} label="Instagram User ID (IG_USER_ID)" />
          <StatusPill ok={Boolean(status?.meta.accessTokenSet)} label="Meta Access Token (META_ACCESS_TOKEN)" />
          <StatusPill ok={Boolean(status?.meta.webhookVerifyTokenSet)} label="Webhook Verify Token" />
          <StatusPill ok={Boolean(status?.drive.apiKeySet)} label="Drive API Key (GOOGLE_DRIVE_API_KEY)" />
          <StatusPill ok={Boolean(status?.drive.folderIdSet)} label="Drive Folder ID (GOOGLE_DRIVE_FOLDER_ID)" />
          <StatusPill ok={Boolean(status?.drive.uploadReady)} label="Drive Direct Upload (OAuth)" />
          <StatusPill ok={Boolean(status?.database.neonSet)} label="Neon Postgres (DATABASE_URL)" />
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-2.5">
        <h2 className="font-semibold text-sm">Meta Webhook Callback URL</h2>
        <div className="flex items-center gap-2">
          <code className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-emerald-400 overflow-x-auto">
            {webhookUrl}
          </code>
          <button
            type="button"
            onClick={handleCopyWebhook}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-3 py-2 text-xs font-medium transition shrink-0"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="text-xs text-zinc-500">
          In Meta Developer Dashboard → Webhooks → Instagram → subscribe to{" "}
          <code className="text-zinc-300">comments</code> and{" "}
          <code className="text-zinc-300">messages</code> using your{" "}
          <code className="text-zinc-300">META_WEBHOOK_VERIFY_TOKEN</code>.
        </p>
      </section>
    </div>
  );
}
