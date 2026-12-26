"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";

export type PlatformId = "instagram" | "facebook" | "threads" | "linkedin" | "youtube";

interface PlatformOption {
  id: PlatformId;
  label: string;
  live: boolean;
}

export const PLATFORMS: PlatformOption[] = [
  { id: "instagram", label: "Instagram", live: true },
  { id: "facebook", label: "Facebook", live: false },
  { id: "threads", label: "Threads", live: false },
  { id: "linkedin", label: "LinkedIn", live: false },
  { id: "youtube", label: "YouTube", live: false },
];

export function PlatformIcon({ id, className = "h-4 w-4" }: { id: PlatformId; className?: string }) {
  switch (id) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="35%" stopColor="#DD2A7B" />
              <stop offset="70%" stopColor="#8134AF" />
              <stop offset="100%" stopColor="#515BD4" />
            </linearGradient>
          </defs>
          <rect width="24" height="24" rx="6" fill="url(#ig-grad)" />
          <rect
            x="5.25"
            y="5.25"
            width="13.5"
            height="13.5"
            rx="4"
            fill="none"
            stroke="#fff"
            strokeWidth="1.75"
          />
          <circle cx="12" cy="12" r="3.25" fill="none" stroke="#fff" strokeWidth="1.75" />
          <circle cx="16.2" cy="7.8" r="1" fill="#fff" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#1877F2" />
          <path
            d="M13.3 19.5v-6.7h2.25l.34-2.6H13.3V8.53c0-.76.21-1.27 1.3-1.27H16V4.94a18.6 18.6 0 0 0-2.03-.1c-2.01 0-3.39 1.23-3.39 3.48v1.88H8.3v2.6h2.28v6.7h2.72Z"
            fill="#fff"
          />
        </svg>
      );
    case "threads":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#000" stroke="#3f3f46" strokeWidth="1" />
          <path
            d="M12.186 20c-4.78 0-7.186-2.97-7.186-8 0-5.03 2.406-8 7.186-8 2.845 0 5.016 1.07 6.135 2.98l-1.76 1.04C15.79 6.69 14.23 5.95 12.186 5.95c-3.52 0-5.07 2.13-5.07 6.05s1.55 6.05 5.07 6.05c2.22 0 3.74-.86 3.74-2.43 0-1.15-.79-1.85-2.05-2.16a4.72 4.72 0 0 1-2.04.47c-1.78 0-2.94-.98-2.94-2.42 0-1.56 1.24-2.55 3.16-2.55.98 0 1.8.23 2.39.67-.13-1.08-.83-1.71-2.09-1.71-.95 0-1.66.33-2.11.98l-1.6-.99c.75-1.15 2.02-1.83 3.76-1.83 2.66 0 4.07 1.44 4.07 4.07v.52c1.29.66 2.02 1.77 2.02 3.15 0 2.67-2.41 4.25-6.314 4.25Zm-.11-7.82c.93 0 1.62-.33 1.98-.94-.32-.37-.89-.6-1.65-.6-.95 0-1.48.35-1.48.88 0 .45.43.66 1.15.66Z"
            fill="#fff"
          />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="5" fill="#0A66C2" />
          <path
            d="M8.34 18.2H5.66V9.57h2.68v8.63ZM7 8.4a1.55 1.55 0 1 1 0-3.1 1.55 1.55 0 0 1 0 3.1Zm11.34 9.8h-2.67v-4.2c0-1-.02-2.29-1.4-2.29-1.4 0-1.61 1.09-1.61 2.22v4.27H10V9.57h2.56v1.18h.04a2.8 2.8 0 0 1 2.53-1.39c2.7 0 3.2 1.78 3.2 4.1v4.74Z"
            fill="#fff"
          />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="4.5" width="21" height="15" rx="4.2" fill="#FF0000" />
          <path d="M10 9.1 15.6 12 10 14.9V9.1Z" fill="#fff" />
        </svg>
      );
  }
}

interface PlatformSelectProps {
  value: PlatformId;
  onChange: (value: PlatformId) => void;
}

export function PlatformSelect({ value, onChange }: PlatformSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = PLATFORMS.find((p) => p.id === value) ?? PLATFORMS[0];

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block w-full sm:w-64">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 rounded-xl border border-zinc-800 hover:border-zinc-700 bg-zinc-900/70 px-3.5 py-2.5 text-sm transition"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <PlatformIcon id={selected.id} className="h-5 w-5 shrink-0" />
          <span className="font-medium text-zinc-100 truncate">{selected.label}</span>
          {selected.live && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Live
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-zinc-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 mt-2 z-30 rounded-xl border border-zinc-800 bg-zinc-950/95 backdrop-blur-md p-1.5 shadow-2xl space-y-0.5"
        >
          {PLATFORMS.map((p) => {
            const isSelected = p.id === value;
            return (
              <li key={p.id} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  disabled={!p.live}
                  onClick={() => {
                    if (!p.live) return;
                    onChange(p.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                    p.live
                      ? isSelected
                        ? "bg-zinc-800/80 text-white"
                        : "text-zinc-200 hover:bg-zinc-900"
                      : "text-zinc-500 opacity-60 cursor-not-allowed"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <PlatformIcon id={p.id} className="h-5 w-5 shrink-0" />
                    <span className="font-medium truncate">{p.label}</span>
                  </span>

                  {p.live ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                      Live
                    </span>
                  ) : (
                    <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-500">
                      Soon
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
