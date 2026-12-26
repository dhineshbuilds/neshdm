import { NextRequest, NextResponse } from "next/server";
import { addRule, deleteRule, listRules, toggleRule } from "@/lib/store";

export async function GET() {
  return NextResponse.json({ rules: listRules() });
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
        { error: "Name, keyword, and DM message are required." },
        { status: 400 }
      );
    }

    const rule = addRule({
      name,
      keyword,
      dmMessage,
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
    const updated = toggleRule(id);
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
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id || !deleteRule(id)) {
    return NextResponse.json({ error: "Rule not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
