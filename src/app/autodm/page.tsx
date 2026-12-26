"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Check,
  Power,
  MessageSquareHeart,
  RefreshCw,
  Loader2,
  Film,
  Image as ImageIcon,
  Globe,
  ArrowRight,
  ArrowLeft,
  UserCheck,
  Sparkles,
  Link2,
  AlertCircle,
  Search,
  MessageCircle,
} from "lucide-react";

interface CtaButton {
  label: string;
  url: string;
}

interface Rule {
  id: string;
  name: string;
  keyword: string;
  mediaId: string | null;
  mediaCaption?: string;
  mediaThumbnail?: string;
  mediaType?: string;
  openerEnabled: boolean;
  openerMessage: string;
  openerButtonLabel: string;
  followGateEnabled: boolean;
  followGateMessage: string;
  followGateProfileUrl: string;
  followGateConfirmLabel: string;
  dmMessage: string;
  ctaButtons: CtaButton[];
  publicReply: string;
  enabled: boolean;
  triggersCount: number;
}

interface IgMedia {
  id: string;
  caption: string;
  mediaType: string;
  mediaProductType: string;
  thumbnailUrl: string;
  permalink: string;
  timestamp: string;
}

type StepId = 1 | 2 | 3;
type PageTab = "create" | "rules";
type MediaFilter = "all" | "reels" | "posts";

export default function AutoDmPage() {
  const [pageTab, setPageTab] = useState<PageTab>("create");
  const [rules, setRules] = useState<Rule[]>([]);
  const [step, setStep] = useState<StepId>(1);

  // Step 1: Instagram Media Picker
  const [igMedia, setIgMedia] = useState<IgMedia[]>([]);
  const [igUsername, setIgUsername] = useState("");
  const [igProfileUrl, setIgProfileUrl] = useState("");
  const [loadingMedia, setLoadingMedia] = useState(true);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");
  const [mediaSearch, setMediaSearch] = useState("");
  const [selectedMedia, setSelectedMedia] = useState<IgMedia | null>(null);
  const [scopeAll, setScopeAll] = useState(false);

  // Step 2: Trigger (starts completely empty)
  const [name, setName] = useState("");
  const [keyword, setKeyword] = useState("");
  const [publicReply, setPublicReply] = useState("");

  // Step 3: DM Flow (blank canvas — nothing pre-filled or pre-enabled)
  const [openerEnabled, setOpenerEnabled] = useState(false);
  const [openerMessage, setOpenerMessage] = useState("");
  const [openerButtonLabel, setOpenerButtonLabel] = useState("");

  const [followGateEnabled, setFollowGateEnabled] = useState(false);
  const [followGateMessage, setFollowGateMessage] = useState("");
  const [followGateProfileUrl, setFollowGateProfileUrl] = useState("");
  const [followGateConfirmLabel, setFollowGateConfirmLabel] = useState("");

  const [dmMessage, setDmMessage] = useState("");
  const [ctaButtons, setCtaButtons] = useState<CtaButton[]>([]);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const loadRules = useCallback(async () => {
    const res = await fetch("/api/rules");
    const data = await res.json();
    setRules(Array.isArray(data.rules) ? data.rules : []);
  }, []);

  const loadIgMedia = useCallback(async () => {
    setLoadingMedia(true);
    setMediaError(null);
    try {
      const res = await fetch("/api/instagram/media", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setMediaError(data.error || "Could not load Instagram posts.");
        setIgMedia([]);
        return;
      }
      setIgMedia(Array.isArray(data.items) ? data.items : []);
      if (data.username) setIgUsername(data.username);
      if (data.profileUrl) setIgProfileUrl(data.profileUrl);
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : "Network error loading posts.");
    } finally {
      setLoadingMedia(false);
    }
  }, []);

  useEffect(() => {
    void loadRules();
    void loadIgMedia();
  }, [loadRules, loadIgMedia]);

  const filteredMedia = useMemo(() => {
    const q = mediaSearch.trim().toLowerCase();
    return igMedia.filter((item) => {
      const isReel = item.mediaProductType === "REELS" || item.mediaType === "VIDEO";
      if (mediaFilter === "reels" && !isReel) return false;
      if (mediaFilter === "posts" && isReel) return false;
      if (q && !item.caption.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [igMedia, mediaFilter, mediaSearch]);

  const isStep1Complete = scopeAll || selectedMedia !== null;
  const isStep2Complete = Boolean(name.trim() && keyword.trim());

  const hasOpenerPreview = openerEnabled && Boolean(openerMessage.trim() || openerButtonLabel.trim());
  const hasFollowPreview =
    followGateEnabled &&
    Boolean(followGateMessage.trim() || followGateProfileUrl.trim() || followGateConfirmLabel.trim());
  const previewButtons = ctaButtons.filter((b) => b.label.trim());
  const hasFinalPreview = Boolean(dmMessage.trim() || previewButtons.length > 0);
  const hasAnyDmPreview = hasOpenerPreview || hasFollowPreview || hasFinalPreview;

  function addCtaButton() {
    if (ctaButtons.length >= 3) return;
    setCtaButtons((prev) => [...prev, { label: "", url: "" }]);
  }

  function updateCtaButton(idx: number, field: "label" | "url", value: string) {
    setCtaButtons((prev) =>
      prev.map((btn, i) => (i === idx ? { ...btn, [field]: value } : btn))
    );
  }

  function removeCtaButton(idx: number) {
    setCtaButtons((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!isStep1Complete) {
      setStep(1);
      return;
    }
    if (!isStep2Complete) {
      setStep(2);
      return;
    }
    if (!dmMessage.trim()) {
      setSaveError("Write your Final Delivery DM message first.");
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSavedNotice(null);
    try {
      const validButtons = ctaButtons
        .map((b) => ({ label: b.label.trim(), url: b.url.trim() }))
        .filter((b) => b.label && /^https?:\/\//i.test(b.url));

      const res = await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          keyword,
          publicReply,
          mediaId: scopeAll ? null : selectedMedia?.id ?? null,
          mediaCaption: scopeAll ? undefined : selectedMedia?.caption,
          mediaThumbnail: scopeAll ? undefined : selectedMedia?.thumbnailUrl,
          mediaType: scopeAll ? undefined : selectedMedia?.mediaProductType || selectedMedia?.mediaType,
          openerEnabled,
          openerMessage,
          openerButtonLabel,
          followGateEnabled,
          followGateMessage,
          followGateProfileUrl,
          followGateConfirmLabel,
          dmMessage,
          ctaButtons: validButtons,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || "Failed to save rule.");
        return;
      }

      // Reset to clean blank state
      setStep(1);
      setSelectedMedia(null);
      setScopeAll(false);
      setName("");
      setKeyword("");
      setPublicReply("");
      setOpenerEnabled(false);
      setOpenerMessage("");
      setOpenerButtonLabel("");
      setFollowGateEnabled(false);
      setFollowGateMessage("");
      setFollowGateProfileUrl("");
      setFollowGateConfirmLabel("");
      setDmMessage("");
      setCtaButtons([]);
      setSavedNotice("Rule saved! View it anytime in Saved Rules.");
      await loadRules();
      setPageTab("rules");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save rule.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(id: string) {
    await fetch("/api/rules", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    void loadRules();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/rules?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    void loadRules();
  }

  return (
    <div className="space-y-6">
      {/* Header + Page Tab Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Auto-DM Rules</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Select a post, set your trigger keyword, and compose your custom DM flow.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 gap-1">
          <button
            type="button"
            onClick={() => {
              setPageTab("create");
              setSavedNotice(null);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition ${
              pageTab === "create"
                ? "bg-zinc-800 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Create Flow
          </button>
          <button
            type="button"
            onClick={() => setPageTab("rules")}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition ${
              pageTab === "rules"
                ? "bg-zinc-800 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Saved Rules ({rules.length})
          </button>
        </div>
      </div>

      {/* SAVED RULES TAB */}
      {pageTab === "rules" && (
        <div className="space-y-3">
          {savedNotice && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          {rules.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 py-16 text-center space-y-3">
              <MessageSquareHeart className="h-8 w-8 mx-auto text-zinc-600" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-zinc-300">No saved rules yet</p>
                <p className="text-xs text-zinc-500">Create your first Auto-DM flow to start replying automatically.</p>
              </div>
              <button
                type="button"
                onClick={() => setPageTab("create")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-semibold px-4 py-2 text-xs transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Flow
              </button>
            </div>
          ) : (
            rules.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {r.mediaThumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={r.mediaThumbnail}
                      alt=""
                      className="h-14 w-11 rounded-lg object-cover border border-zinc-800 shrink-0"
                    />
                  ) : (
                    <div className="h-14 w-11 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
                      <Globe className="h-4 w-4 text-zinc-500" />
                    </div>
                  )}

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <MessageSquareHeart className="h-4 w-4 text-fuchsia-400 shrink-0" />
                      <span className="font-semibold text-sm">{r.name}</span>
                      <span className="rounded-full bg-fuchsia-500/15 border border-fuchsia-500/40 px-2 py-0.5 text-[11px] font-mono text-fuchsia-300">
                        {r.keyword}
                      </span>
                      {r.openerEnabled && (
                        <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] text-amber-300">
                          Opener
                        </span>
                      )}
                      {r.followGateEnabled && (
                        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] text-emerald-300">
                          Follow Gate
                        </span>
                      )}
                      {r.ctaButtons?.length > 0 && (
                        <span className="rounded-full bg-pink-500/15 border border-pink-500/30 px-2 py-0.5 text-[10px] text-pink-300">
                          {r.ctaButtons.length} button{r.ctaButtons.length === 1 ? "" : "s"}
                        </span>
                      )}
                      {!r.enabled && (
                        <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-400">
                          Paused
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-300 line-clamp-1">DM: {r.dmMessage}</p>
                    <p className="text-[11px] text-zinc-500">
                      {r.mediaId ? "Scoped to 1 selected post/reel" : "Applies to any post or reel"}
                      {r.publicReply ? ` • Reply: ${r.publicReply}` : ""}
                    </p>
                  </div>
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
            ))
          )}
        </div>
      )}

      {/* CREATE FLOW TAB */}
      {pageTab === "create" && (
        <form onSubmit={handleAdd} className="space-y-4">
          {/* Stepper Bar (full width) */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-2 grid grid-cols-3 gap-2">
            {(
              [
                { id: 1, label: "Select Post" },
                { id: 2, label: "Trigger" },
                { id: 3, label: "DM Flow" },
              ] as { id: StepId; label: string }[]
            ).map((s) => {
              const active = step === s.id;
              const completed =
                (s.id === 1 && isStep1Complete && step > 1) ||
                (s.id === 2 && isStep2Complete && step > 2);
              const unlocked =
                s.id === 1 ||
                (s.id === 2 && isStep1Complete) ||
                (s.id === 3 && isStep1Complete && isStep2Complete);
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => setStep(s.id)}
                  className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                    active
                      ? "bg-zinc-800 text-white border border-zinc-700"
                      : completed
                        ? "text-emerald-400 hover:bg-zinc-800/40 border border-transparent"
                        : unlocked
                          ? "text-zinc-300 hover:bg-zinc-800/40 border border-transparent"
                          : "text-zinc-600 cursor-not-allowed border border-transparent"
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 ${
                      completed
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                        : active
                          ? "bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40"
                          : "bg-zinc-950 text-zinc-500 border border-zinc-800"
                    }`}
                  >
                    {completed ? <Check className="h-3 w-3" /> : s.id}
                  </span>
                  <span className="truncate">{s.label}</span>
                </button>
              );
            })}
          </div>

          {/* STEP 1: FULL-WIDTH POST & REEL PICKER (NO DM PREVIEW) */}
          {step === 1 && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-zinc-100">Step 1 · Select Reel or Post</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {scopeAll
                      ? "Selected: Any Post or Reel"
                      : selectedMedia
                        ? `Selected: ${selectedMedia.caption ? selectedMedia.caption.slice(0, 60) : "1 post"}`
                        : "Pick which Instagram post or Reel triggers this rule, or apply it to all posts."}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={loadIgMedia}
                    disabled={loadingMedia}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 px-3 py-2 text-xs text-zinc-300 transition disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingMedia ? "animate-spin" : ""}`} />
                    Refresh
                  </button>
                  <button
                    type="button"
                    disabled={!isStep1Complete}
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-semibold px-4 py-2 text-xs transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next: Trigger
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Filter + Search Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-xs">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "reels", label: "Reels" },
                      { id: "posts", label: "Posts" },
                    ] as { id: MediaFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setMediaFilter(f.id)}
                      className={`px-3.5 py-1.5 rounded-lg font-medium transition ${
                        mediaFilter === f.id
                          ? "bg-zinc-800 text-white"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1 max-w-xs">
                  <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search caption..."
                    value={mediaSearch}
                    onChange={(e) => setMediaSearch(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-8 pr-3 py-2 text-xs outline-none focus:border-fuchsia-500"
                  />
                </div>
              </div>

              {/* Any Post / Reel option */}
              <button
                type="button"
                onClick={() => {
                  setScopeAll(true);
                  setSelectedMedia(null);
                }}
                className={`w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition ${
                  scopeAll
                    ? "border-fuchsia-500/60 bg-fuchsia-500/15 text-fuchsia-200"
                    : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 text-zinc-300"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                    <Globe className="h-4 w-4 text-fuchsia-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Any Post or Reel</p>
                    <p className="text-xs text-zinc-500">Trigger whenever someone comments your keyword on any post</p>
                  </div>
                </div>
                {scopeAll && <Check className="h-4 w-4 text-fuchsia-400 shrink-0" />}
              </button>

              {/* Full-width Posts / Reels Grid */}
              {loadingMedia ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2 text-zinc-400 text-xs">
                  <Loader2 className="h-5 w-5 animate-spin text-fuchsia-400" />
                  <span>Loading your Instagram Posts & Reels...</span>
                </div>
              ) : mediaError ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{mediaError}</span>
                </div>
              ) : filteredMedia.length === 0 ? (
                <div className="py-14 text-center text-xs text-zinc-500">
                  No matching Instagram posts or Reels found.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {filteredMedia.map((item) => {
                    const isSelected = !scopeAll && selectedMedia?.id === item.id;
                    const isReel = item.mediaProductType === "REELS" || item.mediaType === "VIDEO";
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setScopeAll(false);
                          setSelectedMedia(item);
                        }}
                        className={`group text-left rounded-xl border overflow-hidden transition flex flex-col ${
                          isSelected
                            ? "border-fuchsia-500 ring-2 ring-fuchsia-500/30 bg-fuchsia-500/10"
                            : "border-zinc-800 hover:border-zinc-600 bg-zinc-950/60"
                        }`}
                      >
                        <div className="aspect-[4/5] w-full bg-zinc-950 relative overflow-hidden">
                          {item.thumbnailUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.thumbnailUrl}
                              alt={item.caption || "Instagram media"}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-600">
                              {isReel ? <Film className="h-6 w-6" /> : <ImageIcon className="h-6 w-6" />}
                            </div>
                          )}
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 border border-white/15 px-2 py-0.5 text-[10px] font-medium text-white">
                            {isReel ? <Film className="h-2.5 w-2.5" /> : <ImageIcon className="h-2.5 w-2.5" />}
                            {isReel ? "REEL" : "POST"}
                          </span>
                          {isSelected && (
                            <span className="absolute top-2 right-2 h-5 w-5 rounded-full bg-fuchsia-500 flex items-center justify-center text-white">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <p className="p-2.5 text-[11px] text-zinc-300 line-clamp-2 leading-snug">
                          {item.caption || "No caption"}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: TRIGGER & COMMENT REPLY + SELECTED POST PREVIEW */}
          {step === 2 && (
            <div className="grid lg:grid-cols-5 gap-6 items-start">
              <div className="lg:col-span-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-zinc-100">Step 2 · Trigger & Comment Reply</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Type the exact keyword/command that triggers your DM and an optional comment reply.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium">Rule Name</label>
                  <input
                    required
                    placeholder="e.g. Free Guide Funnel"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-fuchsia-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium">Trigger Keyword / Command</label>
                  <input
                    required
                    placeholder="Type keyword (e.g. LINK, GUIDE, PROMPT)"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm font-mono uppercase outline-none focus:border-fuchsia-500"
                  />
                  <p className="text-xs text-zinc-500">Matches case-insensitively anywhere in a comment.</p>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-zinc-800/80">
                  <label className="block text-sm font-medium">
                    Public Comment Reply <span className="text-zinc-500 font-normal">(optional)</span>
                  </label>
                  <input
                    placeholder="Type your reply (e.g. Check your DMs!)"
                    value={publicReply}
                    onChange={(e) => setPublicReply(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-fuchsia-500"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-zinc-800/80">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 hover:bg-zinc-800 px-4 py-2.5 text-xs font-medium text-zinc-200 transition"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!isStep2Complete}
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-semibold px-5 py-2.5 text-xs transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next: DM Flow
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Right: Selected Post + Comment Preview */}
              <div className="lg:col-span-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 overflow-hidden sticky top-6">
                <div className="p-3.5 border-b border-zinc-800 flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">Selected Post</span>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-[11px] text-fuchsia-400 hover:text-fuchsia-300"
                  >
                    Change
                  </button>
                </div>

                <div className="p-4 space-y-4">
                  {scopeAll ? (
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 flex items-center gap-3">
                      <Globe className="h-5 w-5 text-fuchsia-400 shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-zinc-200">Any Post or Reel</p>
                        <p className="text-[11px] text-zinc-500">Global keyword rule</p>
                      </div>
                    </div>
                  ) : selectedMedia ? (
                    <div className="flex items-start gap-3">
                      {selectedMedia.thumbnailUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedMedia.thumbnailUrl}
                          alt=""
                          className="h-20 w-16 rounded-lg object-cover border border-zinc-800 shrink-0"
                        />
                      ) : (
                        <div className="h-20 w-16 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
                          <Film className="h-5 w-5 text-zinc-600" />
                        </div>
                      )}
                      <p className="text-xs text-zinc-300 line-clamp-4 leading-relaxed">
                        {selectedMedia.caption || "No caption"}
                      </p>
                    </div>
                  ) : null}

                  <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center gap-1.5 text-zinc-500">
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Comment trigger preview</span>
                    </div>
                    <p className="text-zinc-300">
                      <span className="font-semibold text-zinc-100 mr-1.5">viewer</span>
                      <span className="font-mono text-fuchsia-300">
                        {keyword.trim().toUpperCase() || "YOUR_KEYWORD"}
                      </span>
                    </p>
                    {publicReply.trim() && (
                      <p className="text-zinc-400 pl-3 border-l border-zinc-800">
                        <span className="font-semibold text-zinc-200 mr-1.5">
                          {igUsername || "you"}
                        </span>
                        {publicReply}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: BLANK CANVAS DM FLOW BUILDER + TRUE LIVE PREVIEW */}
          {step === 3 && (
            <div className="grid lg:grid-cols-5 gap-6 items-start">
              <div className="lg:col-span-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-zinc-100">Step 3 · Build DM Flow</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Nothing is pre-filled — toggle only the steps you want and type your own messages.
                  </p>
                </div>

                {/* Optional Opener DM */}
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                      <Sparkles className="h-4 w-4 text-amber-400" />
                      Opener Button DM <span className="text-xs text-zinc-500 font-normal">(optional)</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={openerEnabled}
                      onChange={(e) => setOpenerEnabled(e.target.checked)}
                      className="h-4 w-4 accent-fuchsia-500"
                    />
                  </label>
                  {openerEnabled && (
                    <div className="space-y-2.5 pt-2 border-t border-zinc-800/80">
                      <textarea
                        rows={3}
                        placeholder="Type your opener message..."
                        value={openerMessage}
                        onChange={(e) => setOpenerMessage(e.target.value)}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs outline-none focus:border-amber-400"
                      />
                      <input
                        placeholder="Button label (max 20 chars, e.g. Send me the link)"
                        maxLength={20}
                        value={openerButtonLabel}
                        onChange={(e) => setOpenerButtonLabel(e.target.value)}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs outline-none focus:border-amber-400"
                      />
                    </div>
                  )}
                </div>

                {/* Optional Follow Gate */}
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                      <UserCheck className="h-4 w-4 text-emerald-400" />
                      Follow Gate <span className="text-xs text-zinc-500 font-normal">(optional)</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={followGateEnabled}
                      onChange={(e) => setFollowGateEnabled(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                  </label>
                  {followGateEnabled && (
                    <div className="space-y-2.5 pt-2 border-t border-zinc-800/80">
                      <textarea
                        rows={3}
                        placeholder="Type your follow request message..."
                        value={followGateMessage}
                        onChange={(e) => setFollowGateMessage(e.target.value)}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs outline-none focus:border-emerald-400"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          placeholder="Profile URL (https://instagram.com/...)"
                          value={followGateProfileUrl}
                          onChange={(e) => setFollowGateProfileUrl(e.target.value)}
                          className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs outline-none focus:border-emerald-400"
                        />
                        {igProfileUrl && (
                          <button
                            type="button"
                            onClick={() => setFollowGateProfileUrl(igProfileUrl)}
                            className="shrink-0 rounded-lg border border-zinc-700 hover:bg-zinc-800 px-2.5 py-2 text-[11px] text-zinc-300 transition"
                          >
                            Use mine
                          </button>
                        )}
                      </div>
                      <input
                        placeholder="Confirm button label (max 20 chars, e.g. I'm following)"
                        maxLength={20}
                        value={followGateConfirmLabel}
                        onChange={(e) => setFollowGateConfirmLabel(e.target.value)}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs outline-none focus:border-emerald-400"
                      />
                    </div>
                  )}
                </div>

                {/* Final Delivery DM */}
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                      <Link2 className="h-4 w-4 text-pink-400" />
                      Final Delivery DM
                    </span>
                    {ctaButtons.length < 3 && (
                      <button
                        type="button"
                        onClick={addCtaButton}
                        className="text-xs font-medium text-pink-400 hover:text-pink-300 inline-flex items-center gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Link Button
                      </button>
                    )}
                  </div>

                  <textarea
                    required
                    rows={3}
                    value={dmMessage}
                    onChange={(e) => setDmMessage(e.target.value)}
                    placeholder="Type the message you want to send..."
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs outline-none focus:border-pink-400"
                  />

                  {ctaButtons.length > 0 && (
                    <div className="space-y-2">
                      {ctaButtons.map((btn, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            placeholder="Button label"
                            maxLength={20}
                            value={btn.label}
                            onChange={(e) => updateCtaButton(idx, "label", e.target.value)}
                            className="w-36 sm:w-40 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-xs outline-none focus:border-pink-400"
                          />
                          <input
                            type="url"
                            placeholder="https://your-link.com"
                            value={btn.url}
                            onChange={(e) => updateCtaButton(idx, "url", e.target.value)}
                            className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-xs outline-none focus:border-pink-400"
                          />
                          <button
                            type="button"
                            onClick={() => removeCtaButton(idx)}
                            className="p-2 rounded-lg border border-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition"
                            title="Remove button"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {saveError && (
                  <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{saveError}</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-zinc-800/80">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 hover:bg-zinc-800 px-4 py-2.5 text-xs font-medium text-zinc-200 transition"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={saving || !dmMessage.trim()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 hover:opacity-95 text-white font-semibold px-5 py-2.5 text-sm transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    {saving ? "Saving..." : "Save Rule"}
                  </button>
                </div>
              </div>

              {/* Right: True Live DM Chat Preview (only shows what you type) */}
              <div className="lg:col-span-2 rounded-2xl border border-zinc-800 bg-black overflow-hidden sticky top-6">
                <div className="flex items-center gap-2.5 px-4 py-3 border-b border-zinc-800/80 bg-zinc-950">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-fuchsia-500 to-amber-400" />
                  <div className="text-xs">
                    <p className="font-semibold text-zinc-100">{igUsername || "dhinesh.builds"}</p>
                    <p className="text-zinc-500">Live DM Preview</p>
                  </div>
                </div>

                <div className="p-4 space-y-3 min-h-[300px] max-h-[540px] overflow-y-auto text-xs">
                  {!hasAnyDmPreview ? (
                    <div className="h-[260px] flex flex-col items-center justify-center text-center text-zinc-600 gap-2 px-4">
                      <MessageSquareHeart className="h-7 w-7 text-zinc-700" />
                      <p>Start typing your DM flow to see the live preview here.</p>
                    </div>
                  ) : (
                    <>
                      <p className="text-center text-[10px] text-zinc-500">
                        Triggered by{" "}
                        <span className="font-mono text-fuchsia-300">
                          {keyword.trim().toUpperCase()}
                        </span>
                      </p>

                      {hasOpenerPreview && (
                        <>
                          <div className="max-w-[88%] rounded-2xl bg-zinc-900 border border-zinc-800 p-3 space-y-2.5">
                            {openerMessage.trim() && (
                              <p className="text-zinc-200 whitespace-pre-wrap leading-relaxed">
                                {openerMessage}
                              </p>
                            )}
                            {openerButtonLabel.trim() && (
                              <div className="rounded-lg bg-zinc-800/90 py-2 px-3 text-center font-medium text-zinc-100">
                                {openerButtonLabel}
                              </div>
                            )}
                          </div>
                          {openerButtonLabel.trim() && (
                            <div className="flex justify-end">
                              <div className="rounded-2xl bg-blue-600 px-3.5 py-2 text-white font-medium">
                                {openerButtonLabel}
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      {hasFollowPreview && (
                        <>
                          <div className="max-w-[88%] rounded-2xl bg-zinc-900 border border-zinc-800 p-3 space-y-2">
                            {followGateMessage.trim() && (
                              <p className="text-zinc-200 whitespace-pre-wrap leading-relaxed">
                                {followGateMessage}
                              </p>
                            )}
                            {followGateProfileUrl.trim() && (
                              <div className="rounded-lg bg-zinc-800/90 py-2 px-3 text-center font-medium text-zinc-100">
                                Visit Profile
                              </div>
                            )}
                            {followGateConfirmLabel.trim() && (
                              <div className="rounded-lg bg-zinc-800/90 py-2 px-3 text-center font-medium text-zinc-100">
                                {followGateConfirmLabel}
                              </div>
                            )}
                          </div>
                          {followGateConfirmLabel.trim() && (
                            <div className="flex justify-end">
                              <div className="rounded-2xl bg-blue-600 px-3.5 py-2 text-white font-medium">
                                {followGateConfirmLabel}
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      {hasFinalPreview && (
                        <div className="max-w-[88%] rounded-2xl bg-zinc-900 border border-zinc-800 p-3 space-y-2">
                          {dmMessage.trim() && (
                            <p className="text-zinc-200 whitespace-pre-wrap leading-relaxed">
                              {dmMessage}
                            </p>
                          )}
                          {previewButtons.map((btn, i) => (
                            <div
                              key={i}
                              className="rounded-lg bg-zinc-800/90 py-2 px-3 text-center font-medium text-zinc-100"
                            >
                              {btn.label}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
