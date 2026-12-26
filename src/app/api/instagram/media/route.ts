import { connection, NextResponse } from "next/server";

const GRAPH_VERSION = "v27.0";

export interface InstagramMediaItem {
  id: string;
  caption: string;
  mediaType: string;
  mediaProductType: string;
  thumbnailUrl: string;
  permalink: string;
  timestamp: string;
}

export async function GET() {
  await connection();

  const igUserId = process.env.IG_USER_ID?.trim();
  const accessToken = process.env.META_ACCESS_TOKEN?.trim();

  if (!igUserId || !accessToken) {
    return NextResponse.json(
      { error: "IG_USER_ID and META_ACCESS_TOKEN must be configured in environment variables." },
      { status: 503 }
    );
  }

  try {
    const [mediaRes, profileRes] = await Promise.all([
      fetch(
        `https://graph.facebook.com/${GRAPH_VERSION}/${igUserId}/media?fields=id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp&limit=50&access_token=${encodeURIComponent(accessToken)}`,
        { cache: "no-store" }
      ),
      fetch(
        `https://graph.facebook.com/${GRAPH_VERSION}/${igUserId}?fields=username&access_token=${encodeURIComponent(accessToken)}`,
        { cache: "no-store" }
      ),
    ]);

    const mediaData = await mediaRes.json();
    if (!mediaRes.ok) {
      const msg = mediaData?.error?.message || `Instagram API error (HTTP ${mediaRes.status})`;
      return NextResponse.json({ error: msg }, { status: 502 });
    }

    const profileData = profileRes.ok ? await profileRes.json() : null;
    const username = profileData?.username ? String(profileData.username) : "";

    const rawItems = Array.isArray(mediaData?.data) ? mediaData.data : [];
    const items: InstagramMediaItem[] = rawItems.map(
      (item: Record<string, unknown>) => ({
        id: String(item.id || ""),
        caption: String(item.caption || ""),
        mediaType: String(item.media_type || "IMAGE"),
        mediaProductType: String(item.media_product_type || "FEED"),
        thumbnailUrl: String(item.thumbnail_url || item.media_url || ""),
        permalink: String(item.permalink || ""),
        timestamp: String(item.timestamp || ""),
      })
    );

    return NextResponse.json({
      items,
      username,
      profileUrl: username ? `https://instagram.com/${username}` : "",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load Instagram media." },
      { status: 502 }
    );
  }
}
