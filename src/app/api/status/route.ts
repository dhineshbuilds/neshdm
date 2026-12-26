import { connection, NextResponse } from "next/server";

export async function GET() {
  await connection();
  return NextResponse.json({
    meta: {
      igUserIdSet: Boolean(process.env.IG_USER_ID),
      accessTokenSet: Boolean(process.env.META_ACCESS_TOKEN),
      webhookVerifyTokenSet: Boolean(process.env.META_WEBHOOK_VERIFY_TOKEN),
    },
    ai: {
      geminiSet: Boolean(process.env.GEMINI_API_KEY),
      groqSet: Boolean(process.env.GROQ_API_KEY),
      openrouterSet: Boolean(process.env.OPENROUTER_API_KEY),
    },
    security: {
      adminPinSet: Boolean(process.env.ADMIN_PIN),
    },
  });
}
