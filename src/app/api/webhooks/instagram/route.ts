import { NextRequest, NextResponse } from "next/server";
import { findMatchingRule, getRuleById, incrementRuleTriggers, type AutoDmRule } from "@/lib/store";

const GRAPH_VERSION = "v27.0";

type Recipient = { comment_id: string } | { id: string };

interface TemplateButton {
  type: "web_url" | "postback";
  title: string;
  url?: string;
  payload?: string;
}

async function sendIgMessage(
  igUserId: string,
  accessToken: string,
  recipient: Recipient,
  message: Record<string, unknown>
): Promise<Response> {
  return fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${igUserId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ recipient, message }),
  });
}

function buildButtonTemplate(text: string, buttons: TemplateButton[]) {
  return {
    attachment: {
      type: "template",
      payload: {
        template_type: "button",
        text: text.slice(0, 640),
        buttons: buttons.slice(0, 3),
      },
    },
  };
}

async function checkIsFollowing(
  userId: string,
  accessToken: string
): Promise<boolean | null> {
  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(userId)}?fields=is_user_follow_business&access_token=${encodeURIComponent(accessToken)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.is_user_follow_business === "boolean"
      ? data.is_user_follow_business
      : null;
  } catch {
    return null;
  }
}

function buildOpenerMessage(rule: AutoDmRule) {
  return buildButtonTemplate(rule.openerMessage, [
    {
      type: "postback",
      title: (rule.openerButtonLabel || "Send me the link").slice(0, 20),
      payload: `OPENER:${rule.id}`,
    },
  ]);
}

function buildFollowGateMessage(rule: AutoDmRule) {
  const buttons: TemplateButton[] = [];
  if (rule.followGateProfileUrl && /^https?:\/\//i.test(rule.followGateProfileUrl)) {
    buttons.push({
      type: "web_url",
      title: "Visit Profile",
      url: rule.followGateProfileUrl,
    });
  }
  buttons.push({
    type: "postback",
    title: (rule.followGateConfirmLabel || "I'm following ✅").slice(0, 20),
    payload: `FOLLOW_CHECK:${rule.id}`,
  });
  return buildButtonTemplate(rule.followGateMessage, buttons);
}

function buildFinalDeliveryMessage(rule: AutoDmRule) {
  if (rule.ctaButtons && rule.ctaButtons.length > 0) {
    const buttons: TemplateButton[] = rule.ctaButtons.slice(0, 3).map((b) => ({
      type: "web_url",
      title: b.label.slice(0, 20),
      url: b.url,
    }));
    return buildButtonTemplate(rule.dmMessage, buttons);
  }
  return { text: rule.dmMessage };
}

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

// Meta Comment & DM Postback Webhook Events (POST)
export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const accessToken = process.env.META_ACCESS_TOKEN;
    const igUserId = process.env.IG_USER_ID;

    if (!accessToken || !igUserId) {
      return NextResponse.json({ received: true, skipped: "Missing Meta credentials." });
    }

    const entries = Array.isArray(payload?.entry) ? payload.entry : [];
    const actions: Array<{ source: string; rule: string; status: string }> = [];

    for (const entry of entries) {
      // 1. Comment events (trigger new Auto-DM flow)
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        if (change?.field !== "comments") continue;
        const commentId = change?.value?.id;
        const mediaId = change?.value?.media?.id ? String(change.value.media.id) : null;
        const text = String(change?.value?.text || "");
        const fromId = String(change?.value?.from?.id || "");

        // Ignore our own replies
        if (!commentId || fromId === igUserId) continue;

        const rule = await findMatchingRule(text, mediaId);
        if (!rule) continue;

        let messagePayload: Record<string, unknown>;
        if (rule.openerEnabled) {
          messagePayload = buildOpenerMessage(rule);
        } else if (rule.followGateEnabled) {
          const isFollowing = fromId ? await checkIsFollowing(fromId, accessToken) : false;
          messagePayload =
            isFollowing === true
              ? buildFinalDeliveryMessage(rule)
              : buildFollowGateMessage(rule);
        } else {
          messagePayload = buildFinalDeliveryMessage(rule);
        }

        const dmRes = await sendIgMessage(
          igUserId,
          accessToken,
          { comment_id: commentId },
          messagePayload
        );

        // Optional public comment reply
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

        await incrementRuleTriggers(rule.id);
        actions.push({
          source: `comment:${commentId}`,
          rule: rule.name,
          status: dmRes.ok ? "dm_sent" : `dm_error_${dmRes.status}`,
        });
      }

      // 2. DM Button Postback / Quick Reply events (Opener tap & Follow Gate check)
      const messaging = Array.isArray(entry?.messaging) ? entry.messaging : [];
      for (const event of messaging) {
        const senderId = String(event?.sender?.id || "");
        if (!senderId || senderId === igUserId) continue;

        const postbackPayload = String(
          event?.postback?.payload || event?.message?.quick_reply?.payload || ""
        );
        if (!postbackPayload) continue;

        if (postbackPayload.startsWith("OPENER:")) {
          const ruleId = postbackPayload.slice("OPENER:".length);
          const rule = await getRuleById(ruleId);
          if (!rule || !rule.enabled) continue;

          let messagePayload: Record<string, unknown>;
          if (rule.followGateEnabled) {
            const isFollowing = await checkIsFollowing(senderId, accessToken);
            messagePayload =
              isFollowing === true
                ? buildFinalDeliveryMessage(rule)
                : buildFollowGateMessage(rule);
          } else {
            messagePayload = buildFinalDeliveryMessage(rule);
          }

          const dmRes = await sendIgMessage(
            igUserId,
            accessToken,
            { id: senderId },
            messagePayload
          );
          actions.push({
            source: `postback:opener:${senderId}`,
            rule: rule.name,
            status: dmRes.ok ? "next_step_sent" : `dm_error_${dmRes.status}`,
          });
        } else if (postbackPayload.startsWith("FOLLOW_CHECK:")) {
          const ruleId = postbackPayload.slice("FOLLOW_CHECK:".length);
          const rule = await getRuleById(ruleId);
          if (!rule || !rule.enabled) continue;

          const isFollowing = await checkIsFollowing(senderId, accessToken);
          // Deliver the link if confirmed following (or if API doesn't expose the field so users aren't stuck)
          const messagePayload =
            isFollowing === false
              ? buildFollowGateMessage(rule)
              : buildFinalDeliveryMessage(rule);

          const dmRes = await sendIgMessage(
            igUserId,
            accessToken,
            { id: senderId },
            messagePayload
          );
          actions.push({
            source: `postback:follow_check:${senderId}`,
            rule: rule.name,
            status: dmRes.ok
              ? isFollowing === false
                ? "follow_gate_resent"
                : "final_link_sent"
              : `dm_error_${dmRes.status}`,
          });
        }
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
