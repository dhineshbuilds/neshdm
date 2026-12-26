"use client";

import { useEffect, useState } from "react";
import {
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Film,
  FolderOpen,
  ArrowRight,
  ArrowLeft,
  Check,
  Pencil,
} from "lucide-react";
import { getDriveVideoPreviewUrl, getPreviewImageUrl, type DriveMediaFile } from "@/lib/drive";
import { DrivePickerModal } from "@/components/DrivePickerModal";
import { PlatformIcon, PlatformSelect, type PlatformId } from "@/components/PlatformSelect";

type StepId = 1 | 2 | 3;

const PLATFORM_CONFIG: Record<
  PlatformId,
  {
    label: string;
    captionLimit: number;
    imageLabel: string;
    videoLabel: string;
    supportsHashtags: boolean;
  }
> = {
  instagram: {
    label: "Instagram",
    captionLimit: 2200,
    imageLabel: "Image Post",
    videoLabel: "Reel (Video)",
    supportsHashtags: true,
  },
  facebook: {
    label: "Facebook",
    captionLimit: 63206,
    imageLabel: "Image Post",
    videoLabel: "Reel / Video",
    supportsHashtags: true,
  },
  threads: {
    label: "Threads",
    captionLimit: 500,
    imageLabel: "Image Post",
    videoLabel: "Video Post",
    supportsHashtags: true,
  },
  linkedin: {
    label: "LinkedIn",
    captionLimit: 3000,
    imageLabel: "Image Post",
    videoLabel: "Video Post",
    supportsHashtags: true,
  },
  youtube: {
    label: "YouTube",
    captionLimit: 5000,
    imageLabel: "Thumbnail",
    videoLabel: "Short / Video",
    supportsHashtags: true,
  },
};

const STEPS: { id: StepId; label: string }[] = [
  { id: 1, label: "Media" },
  { id: 2, label: "Details" },
  { id: 3, label: "Publish" },
];

export default function PostCreatorPage() {
  const [platform, setPlatform] = useState<PlatformId>("instagram");
  const [step, setStep] = useState<StepId>(1);
  const [mediaType, setMediaType] = useState<"IMAGE" | "REELS">("IMAGE");
  const [imageUrl, setImageUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [debouncedImageUrl, setDebouncedImageUrl] = useState("");
  const [debouncedCoverUrl, setDebouncedCoverUrl] = useState("");
  const [reelPreviewTab, setReelPreviewTab] = useState<"video" | "cover">("video");
  const [loadedPreviewKey, setLoadedPreviewKey] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");

  const [publishing, setPublishing] = useState(false);
  const [result, setResult] = useState<{ type: "ok" | "err"; message: string } | null>(null);
  const [pickerTarget, setPickerTarget] = useState<"media" | "cover" | null>(null);

  const meta = PLATFORM_CONFIG[platform];

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("type");
    const m = params.get("media");
    if (t === "REELS" || t === "IMAGE") {
      setMediaType(t);
    }
    if (m) {
      setImageUrl(m);
      setDebouncedImageUrl(m);
    }
  }, []);

  function handleSelectFromDrive(file: DriveMediaFile) {
    if (pickerTarget === "cover") {
      setCoverUrl(file.shareUrl);
      setDebouncedCoverUrl(file.shareUrl);
      setReelPreviewTab("cover");
      return;
    }
    setMediaType(file.kind === "video" ? "REELS" : "IMAGE");
    setImageUrl(file.shareUrl);
    setDebouncedImageUrl(file.shareUrl);
    setReelPreviewTab("video");
  }

  useEffect(() => {
    const trimmed = imageUrl.trim();
    if (!trimmed) {
      const id = setTimeout(() => setDebouncedImageUrl(""), 0);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setDebouncedImageUrl(trimmed), 250);
    return () => clearTimeout(id);
  }, [imageUrl]);

  useEffect(() => {
    const trimmed = coverUrl.trim();
    if (!trimmed) {
      const id = setTimeout(() => setDebouncedCoverUrl(""), 0);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setDebouncedCoverUrl(trimmed), 250);
    return () => clearTimeout(id);
  }, [coverUrl]);

  const isMediaHttps = /^https:\/\/.+/i.test(imageUrl.trim());
  const isStep1Complete = isMediaHttps;
  const isStep2Complete = Boolean(caption.trim()) && caption.length <= meta.captionLimit;

  const isImageValid = Boolean(debouncedImageUrl && /^https?:\/\//i.test(debouncedImageUrl));
  const isCoverValid = Boolean(debouncedCoverUrl && /^https?:\/\//i.test(debouncedCoverUrl));
  const driveVideoPreviewUrl = isImageValid ? getDriveVideoPreviewUrl(debouncedImageUrl) : null;
  const videoBackdropUrl = isCoverValid
    ? getPreviewImageUrl(debouncedCoverUrl)
    : isImageValid && driveVideoPreviewUrl
      ? getPreviewImageUrl(debouncedImageUrl)
      : "";

  const activePreviewKey =
    mediaType === "REELS"
      ? reelPreviewTab === "cover"
        ? isCoverValid
          ? `cover:${debouncedCoverUrl}`
          : ""
        : isImageValid
          ? `video:${debouncedImageUrl}`
          : ""
      : isImageValid
        ? `image:${debouncedImageUrl}`
        : "";
  const isPreviewLoading = Boolean(activePreviewKey) && loadedPreviewKey !== activePreviewKey;

  const hashtagCount = hashtags
    .trim()
    .split(/\s+/)
    .filter((t) => t.startsWith("#") && t.length > 1).length;

  function canAccessStep(target: StepId): boolean {
    if (target === 1) return true;
    if (target === 2) return isStep1Complete;
    return isStep1Complete && isStep2Complete;
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!isStep1Complete) {
      setStep(1);
      return;
    }
    if (!isStep2Complete) {
      setStep(2);
      return;
    }
    setPublishing(true);
    setResult(null);
    try {
      const res = await fetch("/api/instagram/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaType, imageUrl, coverUrl, caption, hashtags }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Publish failed.");
      setResult({
        type: "ok",
        message: `${mediaType === "REELS" ? "Reel" : "Post"} published live to ${meta.label}! Media ID: ${data.mediaId}`,
      });
    } catch (err) {
      setResult({ type: "err", message: err instanceof Error ? err.message : "Publish error." });
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Post Creator</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Follow the 3 steps to prepare and publish straight to {meta.label}.
          </p>
        </div>
        <PlatformSelect value={platform} onChange={setPlatform} />
      </div>

      <div className="grid lg:grid-cols-5 gap-6 items-start">
        {/* Left: Stepper + Focused Step Card */}
        <form onSubmit={handlePublish} className="lg:col-span-3 space-y-4">
          {/* Step Indicator */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-2 grid grid-cols-3 gap-2">
            {STEPS.map((s) => {
              const active = step === s.id;
              const completed =
                (s.id === 1 && isStep1Complete && step > 1) ||
                (s.id === 2 && isStep2Complete && step > 2);
              const unlocked = canAccessStep(s.id);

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
                          ? "bg-pink-500/20 text-pink-300 border border-pink-500/40"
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

          {/* Active Step Card */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 flex flex-col gap-6 min-h-[380px]">
            {step === 1 && (
              <div className="space-y-5 flex-1">
                <div>
                  <h2 className="text-base font-semibold text-zinc-100">Step 1 · Choose Media</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Pick post format and attach your image or video from Google Drive.
                  </p>
                </div>

                <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMediaType("IMAGE");
                      setReelPreviewTab("video");
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium transition ${
                      mediaType === "IMAGE"
                        ? "bg-pink-500/20 text-pink-300 border border-pink-500/40"
                        : "text-zinc-400 hover:text-zinc-200 border border-transparent"
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    {meta.imageLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaType("REELS")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium transition ${
                      mediaType === "REELS"
                        ? "bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40"
                        : "text-zinc-400 hover:text-zinc-200 border border-transparent"
                    }`}
                  >
                    <Film className="h-3.5 w-3.5" />
                    {meta.videoLabel}
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-sm font-medium">
                      {mediaType === "REELS" ? "Video Link (.mp4)" : "Image Link"}
                    </label>
                    <button
                      type="button"
                      onClick={() => setPickerTarget("media")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-pink-500/40 bg-pink-500/10 hover:bg-pink-500/20 text-pink-300 px-3 py-1.5 text-xs font-medium transition"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      Pick from Drive
                    </button>
                  </div>
                  <input
                    type="url"
                    required
                    placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
                  />
                  <p className="text-xs text-zinc-500">
                    Requires a public HTTPS link. Google Drive sharing links convert automatically.
                  </p>
                </div>

                {mediaType === "REELS" && (
                  <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-sm font-medium">
                        Cover Image <span className="text-zinc-500 font-normal">(optional)</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setPickerTarget("cover")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/10 hover:bg-fuchsia-500/20 text-fuchsia-300 px-3 py-1.5 text-xs font-medium transition"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        Pick Cover
                      </button>
                    </div>
                    <input
                      type="url"
                      placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                      value={coverUrl}
                      onChange={(e) => setCoverUrl(e.target.value)}
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-fuchsia-500"
                    />
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5 flex-1">
                <div>
                  <h2 className="text-base font-semibold text-zinc-100">Step 2 · Write Details</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Add your {meta.label} caption and optional hashtags.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-sm font-medium">Caption</label>
                    <span
                      className={`text-xs font-medium ${
                        caption.length > meta.captionLimit
                          ? "text-red-400"
                          : caption.length > meta.captionLimit * 0.9
                            ? "text-amber-400"
                            : "text-zinc-500"
                      }`}
                    >
                      {caption.length.toLocaleString()} / {meta.captionLimit.toLocaleString()}
                    </span>
                  </div>
                  <textarea
                    rows={7}
                    required
                    placeholder={`Write your ${meta.label} caption...`}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-3 text-sm outline-none focus:border-pink-500 resize-y"
                  />
                </div>

                {meta.supportsHashtags && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-sm font-medium">
                        Hashtags <span className="text-zinc-500 font-normal">(optional)</span>
                      </label>
                      {hashtagCount > 0 && (
                        <span className="text-xs text-sky-400">{hashtagCount} tag{hashtagCount === 1 ? "" : "s"}</span>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="#automation #ai #buildinpublic"
                      value={hashtags}
                      onChange={(e) => setHashtags(e.target.value)}
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
                    />
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5 flex-1">
                <div>
                  <h2 className="text-base font-semibold text-zinc-100">Step 3 · Review & Publish</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Double-check everything looks right before going live.
                  </p>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 divide-y divide-zinc-800/80 text-sm">
                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="text-zinc-500 text-xs">Platform</span>
                    <span className="inline-flex items-center gap-2 font-medium text-zinc-100 text-xs">
                      <PlatformIcon id={platform} className="h-4 w-4" />
                      {meta.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="text-zinc-500 text-xs">Format & Media</span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                        {mediaType === "REELS" ? <Film className="h-3.5 w-3.5 text-fuchsia-400" /> : <ImageIcon className="h-3.5 w-3.5 text-pink-400" />}
                        {mediaType === "REELS" ? meta.videoLabel : meta.imageLabel}
                        {mediaType === "REELS" && coverUrl.trim() ? " + Cover" : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex items-center gap-1 text-[11px] text-pink-400 hover:text-pink-300"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                    </div>
                  </div>

                  <div className="px-4 py-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500 text-xs">Caption</span>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-1 text-[11px] text-pink-400 hover:text-pink-300"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                    </div>
                    <p className="text-xs text-zinc-200 line-clamp-3 whitespace-pre-wrap break-words">
                      {caption}
                    </p>
                    {hashtags.trim() && (
                      <p className="text-xs text-sky-400 truncate">{hashtags}</p>
                    )}
                  </div>
                </div>

                {result && (
                  <div
                    className={`flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm ${
                      result.type === "ok"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-red-500/40 bg-red-500/10 text-red-300"
                    }`}
                  >
                    {result.type === "ok" ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    )}
                    <span>{result.message}</span>
                  </div>
                )}
              </div>
            )}

            {/* Consistent Step Footer */}
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-zinc-800/80">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((prev) => (prev > 1 ? ((prev - 1) as StepId) : 1))}
                  disabled={publishing}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 hover:bg-zinc-800 px-4 py-2.5 text-xs font-medium text-zinc-200 transition disabled:opacity-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
              ) : (
                <span />
              )}

              {step < 3 ? (
                <button
                  type="button"
                  disabled={step === 1 ? !isStep1Complete : !isStep2Complete}
                  onClick={() => setStep((prev) => (prev < 3 ? ((prev + 1) as StepId) : 3))}
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-semibold px-5 py-2.5 text-xs transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next: {step === 1 ? "Details" : "Review"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={publishing}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 hover:opacity-95 text-white font-semibold px-6 py-2.5 text-sm transition disabled:opacity-50"
                >
                  {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {publishing
                    ? mediaType === "REELS"
                      ? "Publishing Reel..."
                      : "Publishing..."
                    : mediaType === "REELS"
                      ? `Publish Reel to ${meta.label}`
                      : `Publish Post to ${meta.label}`}
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Right: Sticky Live Preview */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 overflow-hidden sticky top-6">
            <div className="flex items-center justify-between gap-2 p-3.5 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-fuchsia-500 to-amber-400" />
                <div className="text-xs">
                  <p className="font-semibold text-zinc-100 flex items-center gap-1.5">
                    dhinesh.builds
                    <PlatformIcon id={platform} className="h-3.5 w-3.5" />
                  </p>
                  <p className="text-zinc-500">Live Preview</p>
                </div>
              </div>
              {mediaType === "REELS" && coverUrl && (
                <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setReelPreviewTab("video")}
                    className={`px-2 py-1 rounded-md transition ${
                      reelPreviewTab === "video" ? "bg-zinc-800 text-white" : "text-zinc-400"
                    }`}
                  >
                    Video
                  </button>
                  <button
                    type="button"
                    onClick={() => setReelPreviewTab("cover")}
                    className={`px-2 py-1 rounded-md transition ${
                      reelPreviewTab === "cover" ? "bg-zinc-800 text-white" : "text-zinc-400"
                    }`}
                  >
                    Cover
                  </button>
                </div>
              )}
            </div>
            <div
              className={`${
                mediaType === "REELS" ? "aspect-[9/16] max-h-[500px] w-full" : "aspect-square w-full"
              } bg-zinc-950 flex items-center justify-center relative overflow-hidden`}
            >
              {isPreviewLoading && (
                <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-zinc-950/75">
                  {mediaType === "REELS" && reelPreviewTab === "video" && videoBackdropUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={videoBackdropUrl}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover scale-105 blur-sm opacity-45"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 animate-pulse" />
                  )}
                  <div className="relative z-10 flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-black/60 px-4 py-3 backdrop-blur-md">
                    <Loader2 className="h-6 w-6 animate-spin text-pink-400" />
                    <span className="text-xs font-medium text-zinc-200">
                      {mediaType === "REELS" && reelPreviewTab === "video"
                        ? "Loading Reel preview..."
                        : "Loading preview..."}
                    </span>
                  </div>
                </div>
              )}

              {mediaType === "REELS" ? (
                reelPreviewTab === "cover" && isCoverValid ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={activePreviewKey}
                    src={getPreviewImageUrl(debouncedCoverUrl)}
                    alt="Reel cover preview"
                    onLoad={() => setLoadedPreviewKey(activePreviewKey)}
                    onError={() => setLoadedPreviewKey(activePreviewKey)}
                    className={`w-full h-full object-cover transition-opacity duration-300 ${
                      isPreviewLoading ? "opacity-0" : "opacity-100"
                    }`}
                  />
                ) : isImageValid ? (
                  driveVideoPreviewUrl ? (
                    <iframe
                      key={activePreviewKey}
                      src={driveVideoPreviewUrl}
                      title="Reel video preview"
                      onLoad={() => setLoadedPreviewKey(activePreviewKey)}
                      className={`w-full h-full border-0 transition-opacity duration-300 ${
                        isPreviewLoading ? "opacity-0" : "opacity-100"
                      }`}
                      allow="autoplay; fullscreen"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      key={activePreviewKey}
                      src={debouncedImageUrl}
                      controls
                      playsInline
                      preload="metadata"
                      poster={isCoverValid ? getPreviewImageUrl(debouncedCoverUrl) : undefined}
                      onLoadedData={() => setLoadedPreviewKey(activePreviewKey)}
                      onCanPlay={() => setLoadedPreviewKey(activePreviewKey)}
                      onError={() => setLoadedPreviewKey(activePreviewKey)}
                      className={`w-full h-full object-contain bg-black transition-opacity duration-300 ${
                        isPreviewLoading ? "opacity-0" : "opacity-100"
                      }`}
                    />
                  )
                ) : (
                  <div className="text-center text-zinc-600 text-xs flex flex-col items-center gap-2 px-4">
                    <Film className="h-8 w-8" />
                    <span>Select a video in Step 1 to preview Reel</span>
                  </div>
                )
              ) : isImageValid ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={activePreviewKey}
                  src={getPreviewImageUrl(debouncedImageUrl)}
                  alt="Post preview"
                  onLoad={() => setLoadedPreviewKey(activePreviewKey)}
                  onError={() => setLoadedPreviewKey(activePreviewKey)}
                  className={`w-full h-full object-cover transition-opacity duration-300 ${
                    isPreviewLoading ? "opacity-0" : "opacity-100"
                  }`}
                />
              ) : (
                <div className="text-center text-zinc-600 text-xs flex flex-col items-center gap-2 px-4">
                  <ImageIcon className="h-8 w-8" />
                  <span>Select an image in Step 1 to preview</span>
                </div>
              )}
              {mediaType === "REELS" && (
                <span className="pointer-events-none absolute top-2.5 right-2.5 z-20 rounded-full bg-black/70 border border-white/15 px-2.5 py-0.5 text-[10px] font-medium text-white">
                  REEL
                </span>
              )}
            </div>
            <div className="p-3.5 text-sm space-y-1.5">
              <p className="text-zinc-200 whitespace-pre-wrap break-words">
                <span className="font-semibold mr-1.5">dhinesh.builds</span>
                {caption || "Your caption will appear here..."}
              </p>
              {hashtags && <p className="text-sky-400 text-xs break-words">{hashtags}</p>}
            </div>
          </div>
        </div>
      </div>

      <DrivePickerModal
        open={pickerTarget !== null}
        defaultFilter={
          pickerTarget === "cover"
            ? "image"
            : mediaType === "REELS"
              ? "video"
              : "image"
        }
        title={pickerTarget === "cover" ? "Pick Reel Cover from Drive" : "Pick Media from Google Drive"}
        onClose={() => setPickerTarget(null)}
        onSelect={handleSelectFromDrive}
      />
    </div>
  );
}
