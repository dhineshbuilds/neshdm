import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NeshDM — Instagram Autoposter & Auto-DM",
  description: "24/7 Vercel-hosted dashboard for Instagram autoposting and Auto-DM rules.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://drive.google.com" />
        <link rel="dns-prefetch" href="https://drive.google.com" />
      </head>
      <body className={`${inter.className} min-h-screen antialiased bg-zinc-950 text-zinc-100`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
