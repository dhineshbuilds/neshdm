"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FolderOpen,
  RefreshCw,
  Search,
  ExternalLink,
  Loader2,
  Film,
  Image as ImageIcon,
  Send,
  AlertCircle,
} from "lucide-react";
import type { DriveMediaFile } from "@/lib/drive";

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(ms: number | null): string {
  if (!ms || ms <= 0) return "";
  const totalSec = Math.round(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function MediaLibraryPage() {
  const router = useRouter();
  const [files, setFiles] = useState<DriveMediaFile[]>([]);
  const [folderUrl, setFolderUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [filter, setFilter] = useState<"all" | "video" | "image">("all");
  const [search, setSearch] = useState("");

  const loadFiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    setMissing([]);
    try {
      const res = await fetch("/api/drive/files", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load Google Drive files.");
        if (Array.isArray(data.missing)) setMissing(data.missing);
        setFiles([]);
        return;
      }
      setFiles(Array.isArray(data.files) ? data.files : []);
      setFolderUrl(data.folderUrl || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error loading Drive files.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      if (filter !== "all" && f.kind !== filter) return false;
      if (q && !f.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [files, filter, search]);

  function handleUseInPost(file: DriveMediaFile) {
    const params = new URLSearchParams({
      type: file.kind === "video" ? "REELS" : "IMAGE",
      media: file.shareUrl,
    });
    router.push(`/post?${params.toString()}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Media Library</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Browse your linked Google Drive folder and send any video or image straight to Post Creator.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {folderUrl && (
            <a
              href={folderUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition"
            >
              <FolderOpen className="h-4 w-4 text-pink-400" />
              Open Drive Folder
              <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
            </a>
          )}
          <button
            type="button"
            onClick={loadFiles}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-xs">
          {(["all", "video", "image"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg font-medium capitalize transition ${
                filter === tab
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab === "all" ? "All" : tab === "video" ? "Videos" : "Images"}
            </button>
          ))}
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search files..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-9 pr-3.5 py-2 text-sm outline-none focus:border-pink-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 py-20 flex flex-col items-center justify-center gap-3 text-zinc-400 text-sm">
          <Loader2 className="h-6 w-6 animate-spin text-pink-400" />
          <span>Loading files from Google Drive...</span>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 space-y-3 text-sm text-amber-200">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
          {missing.length > 0 && (
            <div className="text-xs text-amber-200/85 space-y-1.5 leading-relaxed">
              <p>Quick 3-step setup:</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Create a dedicated Google Drive folder and share it as <strong>Anyone with the link → Viewer</strong>.</li>
                <li>Create a free Google Drive API key in Google Cloud Console (enable <strong>Google Drive API</strong>).</li>
                <li>Add <code className="px-1 py-0.5 rounded bg-black/30">GOOGLE_DRIVE_API_KEY</code> and <code className="px-1 py-0.5 rounded bg-black/30">GOOGLE_DRIVE_FOLDER_ID</code> to <code className="px-1 py-0.5 rounded bg-black/30">.env.local</code> and Vercel.</li>
              </ol>
            </div>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 py-20 text-center text-zinc-500 text-sm space-y-2">
          <FolderOpen className="h-8 w-8 mx-auto text-zinc-600" />
          <p className="font-medium text-zinc-300">No media files found</p>
          <p className="text-xs">Upload images or videos to your linked Google Drive folder and click Refresh.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((file) => (
            <div
              key={file.id}
              className="group rounded-2xl border border-zinc-800 bg-zinc-900/50 overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/5] w-full bg-zinc-950 relative overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={file.thumbnailUrl}
                  alt={file.name}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/70 border border-white/15 px-2.5 py-0.5 text-[10px] font-medium text-white">
                  {file.kind === "video" ? <Film className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
                  {file.kind === "video" ? "VIDEO" : "IMAGE"}
                </span>
                {file.durationMillis ? (
                  <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-zinc-100">
                    {formatDuration(file.durationMillis)}
                  </span>
                ) : null}
              </div>

              <div className="p-3 flex flex-col gap-2.5 flex-1">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-zinc-100 truncate" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {[
                      formatBytes(file.size),
                      file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString() : "",
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleUseInPost(file)}
                  className="mt-auto w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-pink-500/15 hover:bg-pink-500/25 text-pink-300 border border-pink-500/30 py-2 text-xs font-medium transition"
                >
                  <Send className="h-3.5 w-3.5" />
                  Use in Post
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
