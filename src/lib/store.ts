import { ensureRulesTable, getSql } from "./db";

export interface CtaButton {
  label: string;
  url: string;
}

export interface AutoDmRule {
  id: string;
  name: string;
  keyword: string;
  mediaId: string | null;
  mediaCaption?: string;
  mediaThumbnail?: string;
  mediaType?: string;
  openerEnabled: boolean;
  openerMessage: string;
  openerButtonLabel: string;
  followGateEnabled: boolean;
  followGateMessage: string;
  followGateProfileUrl: string;
  followGateConfirmLabel: string;
  dmMessage: string;
  ctaButtons: CtaButton[];
  publicReply: string;
  enabled: boolean;
  triggersCount: number;
  createdAt: string;
}

interface RuleRow {
  id: string;
  name: string;
  keyword: string;
  media_id: string | null;
  media_caption: string | null;
  media_thumbnail: string | null;
  media_type: string | null;
  opener_enabled: boolean;
  opener_message: string;
  opener_button_label: string;
  follow_gate_enabled: boolean;
  follow_gate_message: string;
  follow_gate_profile_url: string;
  follow_gate_confirm_label: string;
  dm_message: string;
  cta_buttons: CtaButton[] | string | null;
  public_reply: string;
  enabled: boolean;
  triggers_count: number;
  created_at: string | Date;
}

function mapRow(row: RuleRow): AutoDmRule {
  let buttons: CtaButton[] = [];
  if (Array.isArray(row.cta_buttons)) {
    buttons = row.cta_buttons;
  } else if (typeof row.cta_buttons === "string") {
    try {
      const parsed = JSON.parse(row.cta_buttons);
      if (Array.isArray(parsed)) buttons = parsed;
    } catch {
      buttons = [];
    }
  }

  return {
    id: row.id,
    name: row.name,
    keyword: row.keyword,
    mediaId: row.media_id,
    mediaCaption: row.media_caption ?? undefined,
    mediaThumbnail: row.media_thumbnail ?? undefined,
    mediaType: row.media_type ?? undefined,
    openerEnabled: Boolean(row.opener_enabled),
    openerMessage: row.opener_message ?? "",
    openerButtonLabel: row.opener_button_label ?? "",
    followGateEnabled: Boolean(row.follow_gate_enabled),
    followGateMessage: row.follow_gate_message ?? "",
    followGateProfileUrl: row.follow_gate_profile_url ?? "",
    followGateConfirmLabel: row.follow_gate_confirm_label ?? "",
    dmMessage: row.dm_message,
    ctaButtons: buttons,
    publicReply: row.public_reply ?? "",
    enabled: Boolean(row.enabled),
    triggersCount: Number(row.triggers_count ?? 0),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function listRules(): Promise<AutoDmRule[]> {
  await ensureRulesTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM auto_dm_rules
    ORDER BY created_at DESC
  `) as RuleRow[];
  return rows.map(mapRow);
}

export async function getRuleById(id: string): Promise<AutoDmRule | null> {
  await ensureRulesTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM auto_dm_rules
    WHERE id = ${id}
    LIMIT 1
  `) as RuleRow[];
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function addRule(
  input: Omit<AutoDmRule, "id" | "triggersCount" | "createdAt">
): Promise<AutoDmRule> {
  await ensureRulesTable();
  const sql = getSql();
  const id = `rule-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const keyword = input.keyword.trim().toUpperCase();
  const ctaButtonsJson = JSON.stringify(input.ctaButtons ?? []);

  const rows = (await sql`
    INSERT INTO auto_dm_rules (
      id, name, keyword, media_id, media_caption, media_thumbnail, media_type,
      opener_enabled, opener_message, opener_button_label,
      follow_gate_enabled, follow_gate_message, follow_gate_profile_url, follow_gate_confirm_label,
      dm_message, cta_buttons, public_reply, enabled, triggers_count
    ) VALUES (
      ${id}, ${input.name}, ${keyword}, ${input.mediaId}, ${input.mediaCaption ?? null},
      ${input.mediaThumbnail ?? null}, ${input.mediaType ?? null},
      ${Boolean(input.openerEnabled)}, ${input.openerMessage}, ${input.openerButtonLabel},
      ${Boolean(input.followGateEnabled)}, ${input.followGateMessage}, ${input.followGateProfileUrl},
      ${input.followGateConfirmLabel}, ${input.dmMessage}, ${ctaButtonsJson}::jsonb,
      ${input.publicReply}, ${Boolean(input.enabled)}, 0
    )
    RETURNING *
  `) as RuleRow[];

  return mapRow(rows[0]);
}

export async function toggleRule(id: string): Promise<AutoDmRule | null> {
  await ensureRulesTable();
  const sql = getSql();
  const rows = (await sql`
    UPDATE auto_dm_rules
    SET enabled = NOT enabled
    WHERE id = ${id}
    RETURNING *
  `) as RuleRow[];
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function deleteRule(id: string): Promise<boolean> {
  await ensureRulesTable();
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM auto_dm_rules
    WHERE id = ${id}
    RETURNING id
  `) as Array<{ id: string }>;
  return rows.length > 0;
}

export async function incrementRuleTriggers(id: string): Promise<void> {
  await ensureRulesTable();
  const sql = getSql();
  await sql`
    UPDATE auto_dm_rules
    SET triggers_count = triggers_count + 1
    WHERE id = ${id}
  `;
}

/**
 * Finds the best matching active rule for a comment.
 * Prefers a rule scoped to the exact mediaId before falling back to global (Any Post) rules.
 */
export async function findMatchingRule(
  text: string,
  mediaId?: string | null
): Promise<AutoDmRule | null> {
  const normalized = text.trim().toUpperCase();
  if (!normalized) return null;

  await ensureRulesTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM auto_dm_rules
    WHERE enabled = TRUE
      AND (media_id IS NULL OR media_id = ${mediaId ?? null})
    ORDER BY (CASE WHEN media_id = ${mediaId ?? null} THEN 0 ELSE 1 END), created_at DESC
  `) as RuleRow[];

  const match = rows.find(
    (r) => r.keyword.length > 0 && normalized.includes(r.keyword.toUpperCase())
  );
  return match ? mapRow(match) : null;
}
