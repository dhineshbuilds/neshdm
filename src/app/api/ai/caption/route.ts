import { NextRequest, NextResponse } from "next/server";
import { generateCaptionWithFallback } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const topic = String(body.topic || "").trim();
    const tone = String(body.tone || "engaging and concise").trim();
    const platform = String(body.platform || "Instagram").trim();

    if (!topic) {
      return NextResponse.json({ error: "Topic or rough notes is required." }, { status: 400 });
    }

    const { result, errors } = await generateCaptionWithFallback(topic, tone, platform);
    return NextResponse.json({ ...result, fallbackErrors: errors });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate caption." },
      { status: 502 }
    );
  }
}
