import { NextRequest, NextResponse } from "next/server";
import { normalizeImageUrl } from "@/lib/drive";

const GRAPH_VERSION = "v27.0";

async function waitForContainerReady(
  creationId: string,
  accessToken: string,
  maxAttempts: number
): Promise<void> {
  for (let i = 0; i < maxAttempts; i++) {
    const statusRes = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${creationId}?fields=status_code,status&access_token=${encodeURIComponent(accessToken)}`
    );
    if (statusRes.ok) {
      const statusData = await statusRes.json();
      const code = statusData?.status_code;
      if (code === "FINISHED") return;
      if (code === "ERROR" || code === "EXPIRED") {
        throw new Error(
          statusData?.status || `Instagram media processing failed (${code}).`
        );
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mediaType = body.mediaType === "REELS" ? "REELS" : "IMAGE";
    const mediaUrl = normalizeImageUrl(String(body.imageUrl || body.mediaUrl || ""));
    const coverUrl = normalizeImageUrl(String(body.coverUrl || ""));
    const caption = String(body.caption || "").trim();
    const hashtags = String(body.hashtags || "").trim();
    const pin = String(body.pin || "").trim();

    const expectedPin = process.env.ADMIN_PIN;
    if (expectedPin && pin !== expectedPin) {
      return NextResponse.json({ error: "Invalid Admin PIN." }, { status: 401 });
    }

    if (!mediaUrl || !/^https:\/\/.+/i.test(mediaUrl)) {
      return NextResponse.json(
        { error: "Instagram requires a public HTTPS Drive or media URL." },
        { status: 400 }
      );
    }

    const igUserId = process.env.IG_USER_ID;
    const accessToken = process.env.META_ACCESS_TOKEN;

    if (!igUserId || !accessToken) {
      return NextResponse.json(
        { error: "Missing IG_USER_ID or META_ACCESS_TOKEN environment variables." },
        { status: 500 }
      );
    }

    const finalCaption = hashtags ? `${caption}\n\n${hashtags}` : caption;

    // Step 1: Create media container
    const createParams = new URLSearchParams({
      caption: finalCaption,
      access_token: accessToken,
    });

    if (mediaType === "REELS") {
      createParams.set("media_type", "REELS");
      createParams.set("video_url", mediaUrl);
      createParams.set("share_to_feed", "true");
      if (coverUrl && /^https:\/\/.+/i.test(coverUrl)) {
        createParams.set("cover_url", coverUrl);
      }
    } else {
      createParams.set("image_url", mediaUrl);
    }

    const createRes = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${igUserId}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: createParams.toString(),
      }
    );

    const createData = await createRes.json();
    if (!createRes.ok || !createData?.id) {
      return NextResponse.json(
        { error: createData?.error?.message || "Failed to create IG media container.", details: createData },
        { status: 502 }
      );
    }

    const creationId = String(createData.id);

    // Wait / poll until Meta finishes processing the image or video
    if (mediaType === "REELS") {
      await waitForContainerReady(creationId, accessToken, 15); // up to ~45s
    } else {
      await waitForContainerReady(creationId, accessToken, 5); // up to ~15s
    }

    // Step 2: Publish container
    const publishParams = new URLSearchParams({
      creation_id: creationId,
      access_token: accessToken,
    });

    const publishRes = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${igUserId}/media_publish`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: publishParams.toString(),
      }
    );

    const publishData = await publishRes.json();
    if (!publishRes.ok || !publishData?.id) {
      return NextResponse.json(
        { error: publishData?.error?.message || "Failed to publish IG media.", details: publishData },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      mediaType,
      creationId,
      mediaId: publishData.id,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected publish error." },
      { status: 500 }
    );
  }
}
