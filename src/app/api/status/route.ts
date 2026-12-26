import { connection, NextResponse } from "next/server";

export async function GET() {
  await connection();
  return NextResponse.json({
    meta: {
      igUserIdSet: Boolean(process.env.IG_USER_ID),
      accessTokenSet: Boolean(process.env.META_ACCESS_TOKEN),
      webhookVerifyTokenSet: Boolean(process.env.META_WEBHOOK_VERIFY_TOKEN),
    },
    drive: {
      apiKeySet: Boolean(process.env.GOOGLE_DRIVE_API_KEY),
      folderIdSet: Boolean(process.env.GOOGLE_DRIVE_FOLDER_ID),
      uploadReady: Boolean(
        process.env.GOOGLE_CLIENT_ID &&
          process.env.GOOGLE_CLIENT_SECRET &&
          process.env.GOOGLE_REFRESH_TOKEN
      ),
    },
    database: {
      neonSet: Boolean(process.env.DATABASE_URL),
    },
  });
}
