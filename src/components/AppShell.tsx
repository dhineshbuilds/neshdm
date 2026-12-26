"use client";

import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";

const PUBLIC_PATHS = ["/", "/login"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublic = PUBLIC_PATHS.includes(pathname);

  if (isPublic) {
    return <div className="min-h-screen bg-zinc-950 text-zinc-100">{children}</div>;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <Sidebar />
      <main className="flex-1 p-5 md:p-8 max-w-6xl w-full mx-auto">{children}</main>
    </div>
  );
}
