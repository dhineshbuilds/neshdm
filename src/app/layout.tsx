import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NeshDM — Instagram Autoposter & Auto-DM",
  description: "24/7 Vercel-hosted dashboard for Instagram autoposting, Auto-DM rules, and AI caption fallback.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} min-h-screen antialiased bg-zinc-950 text-zinc-100`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
