"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Send, MessageSquareHeart, Sparkles } from "lucide-react";

const navItems = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/post", label: "Post Creator", icon: Send },
  { href: "/autodm", label: "Auto-DM Rules", icon: MessageSquareHeart },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-zinc-800 bg-zinc-950/80 p-4 flex flex-col gap-6">
      <div className="flex items-center gap-2.5 px-2 pt-1">
        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-fuchsia-500 via-pink-500 to-amber-400 flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <p className="font-semibold text-sm text-zinc-100 leading-tight">AutoDM Studio</p>
          <p className="text-xs text-zinc-400">Dhinesh.builds</p>
        </div>
      </div>

      <nav className="flex md:flex-col gap-1 overflow-x-auto">
        {navItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap ${
                active
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="hidden md:block mt-auto rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-xs text-zinc-400">
        <p className="font-medium text-zinc-200 mb-1">24/7 Vercel Mode</p>
        <p>Works even when your laptop is shut down. AI fallback: Gemini → Groq → OpenRouter.</p>
      </div>
    </aside>
  );
}
