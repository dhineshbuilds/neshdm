import { NextRequest, NextResponse } from "next/server";
import { extractDriveFolderId } from "@/lib/drive";

async function getGoogleAccessToken(
  clientId: string,
  clientSecret: string,
  refreshToken: string
): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  const data = await res.json();
  if (!res.ok || !data?.access_token) {
    throw new Error(
      data?.error_description || data?.error || "Failed to refresh Google OAuth token."
    );
  }
  return String(data.access_token);
}

/**
 * Initiates a direct browser-to-Google-Drive resumable upload session
 * so large videos bypass Vercel's 4.5 MB request body limit.
 */
export async function POST(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN?.trim();
  const folderId = extractDriveFolderId(process.env.GOOGLE_DRIVE_FOLDER_ID || "");

  const missing = [
    !clientId ? "GOOGLE_CLIENT_ID" : null,
    !clientSecret ? "GOOGLE_CLIENT_SECRET" : null,
    !refreshToken ? "GOOGLE_REFRESH_TOKEN" : null,
    !folderId ? "GOOGLE_DRIVE_FOLDER_ID" : null,
  ].filter(Boolean);

  if (missing.length > 0) {
    return NextResponse.json(
      {
        error: "Direct Drive upload is not configured yet.",
        missing,
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const mimeType = String(body.mimeType || "application/octet-stream").trim();
    const size = Number(body.size || 0);

    if (!name) {
      return NextResponse.json({ error: "File name is required." }, { status: 400 });
    }
    if (!mimeType.startsWith("image/") && !mimeType.startsWith("video/")) {
      return NextResponse.json(
        { error: "Only image and video files are allowed." },
        { status: 400 }
      );
    }

    const accessToken = await getGoogleAccessToken(clientId!, clientSecret!, refreshToken!);
    const origin = req.headers.get("origin");

    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": mimeType,
    };
    if (size > 0 && Number.isFinite(size)) {
      headers["X-Upload-Content-Length"] = String(size);
    }
    if (origin) {
      headers.Origin = origin;
    }

    const initRes = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType",
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          name,
          mimeType,
          parents: [folderId],
        }),
      }
    );

    if (!initRes.ok) {
      const errText = await initRes.text();
      return NextResponse.json(
        { error: `Drive upload init failed (HTTP ${initRes.status}): ${errText}` },
        { status: 502 }
      );
    }

    const uploadUrl = initRes.headers.get("location");
    if (!uploadUrl) {
      return NextResponse.json(
        { error: "Google Drive did not return a resumable upload URL." },
        { status: 502 }
      );
    }

    return NextResponse.json({ uploadUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to start Drive upload." },
      { status: 502 }
    );
  }
}
