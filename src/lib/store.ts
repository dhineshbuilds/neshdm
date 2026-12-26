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

// Note: On Vercel serverless, in-memory state resets on cold starts.
// Connect Neon Postgres or Supabase Free later for permanent 24/7 persistence.
const g = globalThis as typeof globalThis & { __autoDmRules?: AutoDmRule[] };

if (!g.__autoDmRules) {
  g.__autoDmRules = [];
}

export function listRules(): AutoDmRule[] {
  return g.__autoDmRules ?? [];
}

export function getRuleById(id: string): AutoDmRule | null {
  return (g.__autoDmRules ?? []).find((r) => r.id === id) ?? null;
}

export function addRule(input: Omit<AutoDmRule, "id" | "triggersCount" | "createdAt">): AutoDmRule {
  const rule: AutoDmRule = {
    ...input,
    id: `rule-${Date.now()}`,
    keyword: input.keyword.trim().toUpperCase(),
    triggersCount: 0,
    createdAt: new Date().toISOString(),
  };
  g.__autoDmRules = [rule, ...(g.__autoDmRules ?? [])];
  return rule;
}

export function toggleRule(id: string): AutoDmRule | null {
  const rules = g.__autoDmRules ?? [];
  const target = rules.find((r) => r.id === id);
  if (!target) return null;
  target.enabled = !target.enabled;
  return target;
}

export function deleteRule(id: string): boolean {
  const rules = g.__autoDmRules ?? [];
  const next = rules.filter((r) => r.id !== id);
  const changed = next.length !== rules.length;
  g.__autoDmRules = next;
  return changed;
}

/**
 * Finds the best matching active rule for a comment.
 * Prefers a rule scoped to the exact mediaId before falling back to global (Any Post) rules.
 */
export function findMatchingRule(text: string, mediaId?: string | null): AutoDmRule | null {
  const normalized = text.trim().toUpperCase();
  if (!normalized) return null;
  const rules = g.__autoDmRules ?? [];

  if (mediaId) {
    const exactMatch = rules.find(
      (r) =>
        r.enabled &&
        r.mediaId === mediaId &&
        r.keyword.length > 0 &&
        normalized.includes(r.keyword.toUpperCase())
    );
    if (exactMatch) return exactMatch;
  }

  return (
    rules.find(
      (r) =>
        r.enabled &&
        !r.mediaId &&
        r.keyword.length > 0 &&
        normalized.includes(r.keyword.toUpperCase())
    ) ?? null
  );
}
