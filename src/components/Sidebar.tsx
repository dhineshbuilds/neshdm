"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Send, FolderOpen, MessageSquareHeart, Settings, LogOut } from "lucide-react";

const navItems = [
  { href: "/post", label: "Post Creator", icon: Send },
  { href: "/media", label: "Media Library", icon: FolderOpen },
  { href: "/autodm", label: "Auto-DM Rules", icon: MessageSquareHeart },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-zinc-800 bg-zinc-950/80 p-4 flex flex-col gap-6">
      <Link href="/post" className="flex items-center gap-2.5 px-2 pt-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/neshdm-icon.png"
          alt="NeshDM icon"
          className="h-9 w-9 rounded-xl shadow-lg shadow-pink-500/20 object-cover"
        />
        <div>
          <p className="font-semibold text-sm text-zinc-100 leading-tight">NeshDM</p>
          <p className="text-xs text-zinc-400">Dhinesh.builds</p>
        </div>
      </Link>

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

      <div className="hidden md:flex flex-col gap-3 mt-auto">
        <button
          onClick={handleLogout}
          className="flex items-center justify-center gap-2 rounded-lg border border-zinc-800 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 px-3 py-2 text-xs font-medium text-zinc-400 transition"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
