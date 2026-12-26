"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  X,
  Search,
  RefreshCw,
  Loader2,
  Film,
  Image as ImageIcon,
  FolderOpen,
  ExternalLink,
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

interface DrivePickerModalProps {
  open: boolean;
  defaultFilter?: "all" | "video" | "image";
  title?: string;
  onClose: () => void;
  onSelect: (file: DriveMediaFile) => void;
}

export function DrivePickerModal({
  open,
  defaultFilter = "all",
  title = "Select from Google Drive",
  onClose,
  onSelect,
}: DrivePickerModalProps) {
  const [files, setFiles] = useState<DriveMediaFile[]>([]);
  const [folderUrl, setFolderUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [filter, setFilter] = useState<"all" | "video" | "image">(defaultFilter);
  const [search, setSearch] = useState("");
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setFilter(defaultFilter);
  }, [defaultFilter, open]);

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
    if (open) {
      void loadFiles();
    }
  }, [open, loadFiles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      if (filter !== "all" && f.kind !== filter) return false;
      if (q && !f.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [files, filter, search]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[85vh] rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-pink-500/15 border border-pink-500/30 flex items-center justify-center">
              <FolderOpen className="h-4 w-4 text-pink-400" />
            </div>
            <div>
              <h2 className="font-semibold text-sm text-zinc-100">{title}</h2>
              <p className="text-xs text-zinc-500">Click any image or video to use it in your post</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {folderUrl && (
              <a
                href={folderUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 hover:bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 transition"
              >
                Open Folder
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={loadFiles}
              disabled={loading}
              className="inline-flex items-center justify-center rounded-lg border border-zinc-800 hover:bg-zinc-900 p-2 text-zinc-300 transition disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-lg border border-zinc-800 hover:bg-zinc-900 p-2 text-zinc-300 transition"
              title="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-zinc-800/80 bg-zinc-900/30">
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
            {(["all", "video", "image"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-md font-medium capitalize transition ${
                  filter === tab
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tab === "all" ? "All" : tab === "video" ? "Videos" : "Images"}
              </button>
            ))}
          </div>

          <div className="relative flex-1 max-w-xs">
            <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search filename..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-pink-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-zinc-400 text-sm">
              <Loader2 className="h-6 w-6 animate-spin text-pink-400" />
              <span>Loading files from Google Drive...</span>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-2 text-sm text-amber-200">
              <div className="flex items-center gap-2 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
              {missing.length > 0 && (
                <p className="text-xs text-amber-200/80 leading-relaxed">
                  Add <code className="px-1 py-0.5 rounded bg-black/30">{missing.join(" and ")}</code> to{" "}
                  <code className="px-1 py-0.5 rounded bg-black/30">.env.local</code> and your Vercel Environment Variables, and make sure the Drive folder is shared as{" "}
                  <strong>Anyone with the link → Viewer</strong>.
                </p>
              )}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-zinc-500 text-sm space-y-1">
              <p className="font-medium text-zinc-400">No matching files found</p>
              <p className="text-xs">Upload images or videos to your linked Google Drive folder and hit Refresh.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filtered.map((file) => (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => {
                    onSelect(file);
                    onClose();
                  }}
                  className="group text-left rounded-xl border border-zinc-800 hover:border-pink-500/60 bg-zinc-900/50 overflow-hidden transition flex flex-col"
                >
                  <div className="aspect-[4/5] w-full bg-zinc-950 relative overflow-hidden flex items-center justify-center">
                    {failedThumbs[file.id] ? (
                      <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 flex flex-col items-center justify-center gap-2 p-3 text-center">
                        <div className="h-10 w-10 rounded-xl bg-zinc-800/80 border border-zinc-700/60 flex items-center justify-center">
                          {file.kind === "video" ? (
                            <Film className="h-5 w-5 text-pink-400" />
                          ) : (
                            <ImageIcon className="h-5 w-5 text-zinc-400" />
                          )}
                        </div>
                        <span className="text-[10px] text-zinc-500">Preview unavailable</span>
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={file.thumbnailUrl}
                        alt={file.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => setFailedThumbs((prev) => ({ ...prev, [file.id]: true }))}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    )}
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 border border-white/15 px-2 py-0.5 text-[10px] font-medium text-white">
                      {file.kind === "video" ? <Film className="h-2.5 w-2.5" /> : <ImageIcon className="h-2.5 w-2.5" />}
                      {file.kind === "video" ? "VIDEO" : "IMAGE"}
                    </span>
                    {file.durationMillis ? (
                      <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-zinc-100">
                        {formatDuration(file.durationMillis)}
                      </span>
                    ) : null}
                  </div>
                  <div className="p-2.5 space-y-0.5">
                    <p className="text-xs font-medium text-zinc-200 truncate" title={file.name}>
                      {file.name}
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      {[
                        formatBytes(file.size),
                        file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString() : "",
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
