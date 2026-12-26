import { NextRequest, NextResponse } from "next/server";
import { normalizeImageUrl } from "@/lib/drive";

const GRAPH_VERSION = "v27.0";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const imageUrl = normalizeImageUrl(String(body.imageUrl || ""));
    const caption = String(body.caption || "").trim();
    const hashtags = String(body.hashtags || "").trim();
    const pin = String(body.pin || "").trim();

    const expectedPin = process.env.ADMIN_PIN;
    if (expectedPin && pin !== expectedPin) {
      return NextResponse.json({ error: "Invalid Admin PIN." }, { status: 401 });
    }

    if (!imageUrl || !/^https:\/\/.+/i.test(imageUrl)) {
      return NextResponse.json(
        { error: "Instagram requires a public HTTPS image URL." },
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
      image_url: imageUrl,
      caption: finalCaption,
      access_token: accessToken,
    });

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

    // Wait briefly so Meta finishes fetching the image
    await new Promise((resolve) => setTimeout(resolve, 4000));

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
