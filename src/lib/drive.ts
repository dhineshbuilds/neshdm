/**
 * Converts a Google Drive share link into a direct HTTPS download URL
 * that Meta's Instagram Graph API can fetch.
 * Leaves non-Drive HTTPS URLs unchanged.
 */
export function normalizeImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  // Match https://drive.google.com/file/d/<FILE_ID>/...
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${fileMatch[1]}`;
  }

  // Match https://drive.google.com/open?id=<FILE_ID> or uc?id=<FILE_ID>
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
