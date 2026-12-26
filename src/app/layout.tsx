import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AutoDM Studio — Instagram Autoposter & Auto-DM",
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
        <div className="min-h-screen flex flex-col md:flex-row">
          <Sidebar />
          <main className="flex-1 p-5 md:p-8 max-w-6xl w-full mx-auto">{children}</main>
        </div>
      </body>
    </html>
  );
}
