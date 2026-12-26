import { NextRequest, NextResponse } from "next/server";
import { setRuntimePassword, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Current password and new password are required." },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const ok = await verifyPassword(currentPassword);
    if (!ok) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    setRuntimePassword(newPassword);

    return NextResponse.json({
      ok: true,
      vercelNotice: Boolean(process.env.VERCEL),
      message: process.env.VERCEL
        ? "Password updated for this active instance. To keep it permanently across Vercel redeploys, also update ADMIN_PASSWORD in Vercel → Settings → Environment Variables."
        : "Password updated for this session! To keep it after restarting the server, also update ADMIN_PASSWORD in .env.local.",
    });
  } catch {
    return NextResponse.json({ error: "Failed to update password." }, { status: 500 });
  }
}
