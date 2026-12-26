import { NextRequest, NextResponse } from "next/server";
import { addRule, deleteRule, listRules, toggleRule, type CtaButton } from "@/lib/store";

export async function GET() {
  try {
    return NextResponse.json({ rules: await listRules() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load rules." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const keyword = String(body.keyword || "").trim();
    const dmMessage = String(body.dmMessage || "").trim();
    const publicReply = String(body.publicReply || "").trim();

    if (!name || !keyword || !dmMessage) {
      return NextResponse.json(
        { error: "Name, keyword, and final DM message are required." },
        { status: 400 }
      );
    }

    const rawButtons = Array.isArray(body.ctaButtons) ? body.ctaButtons : [];
    const ctaButtons: CtaButton[] = rawButtons
      .slice(0, 3)
      .map((b: Record<string, unknown>) => ({
        label: String(b?.label || "").trim().slice(0, 20),
        url: String(b?.url || "").trim(),
      }))
      .filter((b: CtaButton) => b.label && /^https?:\/\//i.test(b.url));

    const rule = await addRule({
      name,
      keyword,
      mediaId: body.mediaId ? String(body.mediaId).trim() : null,
      mediaCaption: body.mediaCaption ? String(body.mediaCaption).trim() : undefined,
      mediaThumbnail: body.mediaThumbnail ? String(body.mediaThumbnail).trim() : undefined,
      mediaType: body.mediaType ? String(body.mediaType).trim() : undefined,
      openerEnabled: Boolean(body.openerEnabled),
      openerMessage:
        String(body.openerMessage || "").trim() ||
        "Hey there! I'm so happy you're here, thanks so much for your interest 😊\n\nClick below and I'll send you the link in just a sec ✨",
      openerButtonLabel: String(body.openerButtonLabel || "Send me the link").trim().slice(0, 20),
      followGateEnabled: Boolean(body.followGateEnabled),
      followGateMessage:
        String(body.followGateMessage || "").trim() ||
        "Hey! It seems you haven't followed me yet 😊\n\nHit the follow button on my profile, then tap 'I'm following' below to get your link 💫",
      followGateProfileUrl: String(body.followGateProfileUrl || "").trim(),
      followGateConfirmLabel: String(body.followGateConfirmLabel || "I'm following ✅")
        .trim()
        .slice(0, 20),
      dmMessage,
      ctaButtons,
      publicReply,
      enabled: true,
    });

    return NextResponse.json({ rule }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create rule." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    const updated = await toggleRule(id);
    if (!updated) {
      return NextResponse.json({ error: "Rule not found." }, { status: 404 });
    }
    return NextResponse.json({ rule: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to toggle rule." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id") || "";
    if (!id || !(await deleteRule(id))) {
      return NextResponse.json({ error: "Rule not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete rule." },
      { status: 500 }
    );
  }
}
