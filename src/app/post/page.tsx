"use client";

import { useEffect, useState } from "react";
import { Send, Loader2, CheckCircle2, AlertCircle, Image as ImageIcon, Film, FolderOpen } from "lucide-react";
import { getDriveVideoPreviewUrl, getPreviewImageUrl, type DriveMediaFile } from "@/lib/drive";
import { DrivePickerModal } from "@/components/DrivePickerModal";

const PLATFORMS = [
  { id: "instagram", label: "Instagram", live: true },
  { id: "facebook", label: "Facebook", live: false },
  { id: "threads", label: "Threads", live: false },
  { id: "linkedin", label: "LinkedIn", live: false },
  { id: "youtube", label: "YouTube", live: false },
];

export default function PostCreatorPage() {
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

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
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
        message: `${mediaType === "REELS" ? "Reel" : "Post"} published live to Instagram! Media ID: ${data.mediaId}`,
      });
    } catch (err) {
      setResult({ type: "err", message: err instanceof Error ? err.message : "Publish error." });
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Post Creator</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Write your caption, preview your post live, and publish straight to Instagram.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PLATFORMS.map((p) => (
          <div
            key={p.id}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
              p.live
                ? "border-pink-500/60 bg-pink-500/15 text-pink-300"
                : "border-zinc-800 bg-zinc-900/50 text-zinc-500"
            }`}
          >
            {p.label} {p.live ? "• Live" : "• Soon"}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <form onSubmit={handlePublish} className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4">
            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 gap-1">
              <button
                type="button"
                onClick={() => setMediaType("IMAGE")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                  mediaType === "IMAGE"
                    ? "bg-pink-500/20 text-pink-300 border border-pink-500/40"
                    : "text-zinc-400 hover:text-zinc-200 border border-transparent"
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Image Post
              </button>
              <button
                type="button"
                onClick={() => setMediaType("REELS")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                  mediaType === "REELS"
                    ? "bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40"
                    : "text-zinc-400 hover:text-zinc-200 border border-transparent"
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                Reel (Video)
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-sm font-medium">
                  {mediaType === "REELS" ? "Google Drive Video Link (.mp4)" : "Google Drive Image Link"}
                </label>
                <button
                  type="button"
                  onClick={() => setPickerTarget("media")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-pink-500/40 bg-pink-500/10 hover:bg-pink-500/20 text-pink-300 px-2.5 py-1 text-xs font-medium transition"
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
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
              />
              <p className="text-xs text-zinc-500">
                Set sharing to <strong className="text-zinc-300">Anyone with the link → Viewer</strong>. Drive links convert automatically.
              </p>
            </div>

            {mediaType === "REELS" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-sm font-medium">
                    Reel Cover Image Link <span className="text-zinc-500 font-normal">(optional Google Drive URL)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setPickerTarget("cover")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/10 hover:bg-fuchsia-500/20 text-fuchsia-300 px-2.5 py-1 text-xs font-medium transition"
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
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-fuchsia-500"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1.5">Caption</label>
              <textarea
                rows={4}
                required
                placeholder="Write your Instagram caption..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Hashtags</label>
              <input
                type="text"
                placeholder="#automation #ai #buildinpublic"
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
              />
            </div>

            {result && (
              <div
                className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-sm ${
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

            <button
              type="submit"
              disabled={publishing}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 hover:opacity-95 text-white font-semibold py-3 text-sm transition disabled:opacity-50"
            >
              {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {publishing
                ? mediaType === "REELS"
                  ? "Processing & Publishing Reel..."
                  : "Publishing to Instagram..."
                : mediaType === "REELS"
                  ? "Publish Reel to Instagram"
                  : "Publish Post to Instagram"}
            </button>
          </div>
        </form>

        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 overflow-hidden sticky top-6">
            <div className="flex items-center justify-between gap-2 p-3.5 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-fuchsia-500 to-amber-400" />
                <div className="text-xs">
                  <p className="font-semibold text-zinc-100">dhinesh.builds</p>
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
            <div className={`${mediaType === "REELS" ? "aspect-[9/16] max-h-[520px] w-full" : "aspect-square w-full"} bg-zinc-950 flex items-center justify-center relative overflow-hidden`}>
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
                    className={`w-full h-full object-cover transition-opacity duration-300 ${isPreviewLoading ? "opacity-0" : "opacity-100"}`}
                  />
                ) : isImageValid ? (
                  driveVideoPreviewUrl ? (
                    <iframe
                      key={activePreviewKey}
                      src={driveVideoPreviewUrl}
                      title="Reel video preview"
                      onLoad={() => setLoadedPreviewKey(activePreviewKey)}
                      className={`w-full h-full border-0 transition-opacity duration-300 ${isPreviewLoading ? "opacity-0" : "opacity-100"}`}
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
                      className={`w-full h-full object-contain bg-black transition-opacity duration-300 ${isPreviewLoading ? "opacity-0" : "opacity-100"}`}
                    />
                  )
                ) : (
                  <div className="text-center text-zinc-600 text-xs flex flex-col items-center gap-2">
                    <Film className="h-8 w-8" />
                    <span>Paste a Drive video link to preview Reel</span>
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
                  className={`w-full h-full object-cover transition-opacity duration-300 ${isPreviewLoading ? "opacity-0" : "opacity-100"}`}
                />
              ) : (
                <div className="text-center text-zinc-600 text-xs flex flex-col items-center gap-2">
                  <ImageIcon className="h-8 w-8" />
                  <span>Paste an image link to preview</span>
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
