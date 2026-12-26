/**
 * Converts a Google Drive share link into a direct HTTPS download URL
 * that Meta's Instagram Graph API can fetch.
 * Leaves non-Drive HTTPS URLs unchanged.
 */
export function normalizeImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${fileMatch[1]}`;
  }

  const queryMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i);
  if (queryMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${queryMatch[1]}`;
  }

  return trimmed;
}

/**
 * Returns a browser-friendly preview URL (Drive thumbnails load reliably in <img> tags).
 */
export function getPreviewImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1080`;
  }

  const queryMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i);
  if (queryMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${queryMatch[1]}&sz=w1080`;
  }

  return trimmed;
}

/**
 * Returns an embeddable player URL for Google Drive videos,
 * or null for non-Drive URLs (which can use a native <video> tag).
 */
export function getDriveVideoPreviewUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch?.[1]) {
    return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  }

  const queryMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i);
  if (queryMatch?.[1]) {
    return `https://drive.google.com/file/d/${queryMatch[1]}/preview`;
  }

  return null;
}

/**
 * Extracts a Google Drive folder ID from either a full folder URL or a raw ID.
 */
export function extractDriveFolderId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const folderMatch = trimmed.match(/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/i);
  if (folderMatch?.[1]) return folderMatch[1];

  const queryMatch = trimmed.match(/drive\.google\.com\/open\?[^#]*\bid=([a-zA-Z0-9_-]+)/i);
  if (queryMatch?.[1]) return queryMatch[1];

  return trimmed;
}

export interface DriveMediaFile {
  id: string;
  name: string;
  mimeType: string;
  kind: "video" | "image";
  size: number | null;
  modifiedTime: string | null;
  shareUrl: string;
  thumbnailUrl: string;
  durationMillis: number | null;
}
