import { neon } from "@neondatabase/serverless";

export function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return neon(url);
}

const g = globalThis as typeof globalThis & { __neshdmSchemaReady?: Promise<void> };

/**
 * Ensures the auto_dm_rules table and index exist in Neon Postgres.
 * Cached per serverless instance so it runs only once per cold start.
 */
export function ensureRulesTable(): Promise<void> {
  if (!g.__neshdmSchemaReady) {
    const sql = getSql();
    g.__neshdmSchemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS auto_dm_rules (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          keyword TEXT NOT NULL,
          media_id TEXT,
          media_caption TEXT,
          media_thumbnail TEXT,
          media_type TEXT,
          opener_enabled BOOLEAN NOT NULL DEFAULT FALSE,
          opener_message TEXT NOT NULL DEFAULT '',
          opener_button_label TEXT NOT NULL DEFAULT '',
          follow_gate_enabled BOOLEAN NOT NULL DEFAULT FALSE,
          follow_gate_message TEXT NOT NULL DEFAULT '',
          follow_gate_profile_url TEXT NOT NULL DEFAULT '',
          follow_gate_confirm_label TEXT NOT NULL DEFAULT '',
          dm_message TEXT NOT NULL,
          cta_buttons JSONB NOT NULL DEFAULT '[]'::jsonb,
          public_reply TEXT NOT NULL DEFAULT '',
          enabled BOOLEAN NOT NULL DEFAULT TRUE,
          triggers_count INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_auto_dm_rules_enabled_media
        ON auto_dm_rules (enabled, media_id)
      `;
    })().catch((err) => {
      g.__neshdmSchemaReady = undefined;
      throw err;
    });
  }
  return g.__neshdmSchemaReady;
}
