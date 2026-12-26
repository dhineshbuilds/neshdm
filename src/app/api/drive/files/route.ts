import { connection, NextResponse } from "next/server";
import { extractDriveFolderId, type DriveMediaFile } from "@/lib/drive";

interface RawDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
  videoMediaMetadata?: {
    durationMillis?: string;
  };
}

export async function GET() {
  await connection();

  const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();
  const folderId = extractDriveFolderId(process.env.GOOGLE_DRIVE_FOLDER_ID || "");

  if (!apiKey || !folderId) {
    return NextResponse.json(
      {
        error: "Google Drive Media Library is not configured yet.",
        missing: [
          !apiKey ? "GOOGLE_DRIVE_API_KEY" : null,
          !folderId ? "GOOGLE_DRIVE_FOLDER_ID" : null,
        ].filter(Boolean),
      },
      { status: 503 }
    );
  }

  try {
    const query = [
      `'${folderId}' in parents`,
      "trashed = false",
      "(mimeType contains 'image/' or mimeType contains 'video/')",
    ].join(" and ");

    const params = new URLSearchParams({
      q: query,
      fields: "files(id,name,mimeType,size,modifiedTime,thumbnailLink,videoMediaMetadata)",
      orderBy: "modifiedTime desc",
      pageSize: "100",
      supportsAllDrives: "true",
      includeItemsFromAllDrives: "true",
      key: apiKey,
    });

    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
      { cache: "no-store" }
    );

    const data = await res.json();
    if (!res.ok) {
      const msg = data?.error?.message || `Google Drive API error (HTTP ${res.status})`;
      return NextResponse.json({ error: msg }, { status: res.status === 404 ? 404 : 502 });
    }

    const rawFiles: RawDriveFile[] = Array.isArray(data?.files) ? data.files : [];
    const files: DriveMediaFile[] = rawFiles.map((f) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      kind: f.mimeType.startsWith("video/") ? "video" : "image",
      size: f.size ? Number(f.size) : null,
      modifiedTime: f.modifiedTime || null,
      shareUrl: `https://drive.google.com/file/d/${f.id}/view?usp=sharing`,
      thumbnailUrl: f.thumbnailLink || `https://drive.google.com/thumbnail?id=${f.id}&sz=w720`,
      durationMillis: f.videoMediaMetadata?.durationMillis
        ? Number(f.videoMediaMetadata.durationMillis)
        : null,
    }));

    return NextResponse.json({
      files,
      folderUrl: `https://drive.google.com/drive/folders/${folderId}`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load Google Drive files." },
      { status: 502 }
    );
  }
}
