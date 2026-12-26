import { NextRequest, NextResponse } from "next/server";
import { findMatchingRule } from "@/lib/store";

const GRAPH_VERSION = "v27.0";

// Meta Webhook Verification (GET)
export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("hub.mode");
  const token = req.nextUrl.searchParams.get("hub.verify_token");
  const challenge = req.nextUrl.searchParams.get("hub.challenge");

  const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN;
  if (mode === "subscribe" && expectedToken && token === expectedToken && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ error: "Webhook verification failed." }, { status: 403 });
}

// Meta Comment / DM Webhook Events (POST)
export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const accessToken = process.env.META_ACCESS_TOKEN;
    const igUserId = process.env.IG_USER_ID;

    if (!accessToken || !igUserId) {
      return NextResponse.json({ received: true, skipped: "Missing Meta credentials." });
    }

    const entries = Array.isArray(payload?.entry) ? payload.entry : [];
    const actions: Array<{ commentId: string; rule: string; status: string }> = [];

    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        if (change?.field !== "comments") continue;
        const commentId = change?.value?.id;
        const text = String(change?.value?.text || "");
        const fromId = String(change?.value?.from?.id || "");

        // Ignore our own replies
        if (!commentId || fromId === igUserId) continue;

        const rule = findMatchingRule(text);
        if (!rule) continue;

        // 1. Send Private Reply DM
        const dmRes = await fetch(
          `https://graph.facebook.com/${GRAPH_VERSION}/${igUserId}/messages`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              recipient: { comment_id: commentId },
              message: { text: rule.dmMessage },
            }),
          }
        );

        // 2. Optional public comment reply
        if (rule.publicReply) {
          await fetch(
            `https://graph.facebook.com/${GRAPH_VERSION}/${commentId}/replies`,
            {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: new URLSearchParams({
                message: rule.publicReply,
                access_token: accessToken,
              }).toString(),
            }
          );
        }

        rule.triggersCount += 1;
        actions.push({
          commentId,
          rule: rule.name,
          status: dmRes.ok ? "dm_sent" : `dm_error_${dmRes.status}`,
        });
      }
    }

    return NextResponse.json({ received: true, actions });
  } catch (err) {
    return NextResponse.json(
      { received: false, error: err instanceof Error ? err.message : "Webhook error." },
      { status: 500 }
    );
  }
}
