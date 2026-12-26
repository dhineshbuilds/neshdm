export interface AutoDmRule {
  id: string;
  name: string;
  keyword: string;
  dmMessage: string;
  publicReply: string;
  enabled: boolean;
  triggersCount: number;
  createdAt: string;
}

// Note: On Vercel serverless, in-memory state resets on cold starts.
// Connect Neon Postgres or Supabase Free later for permanent 24/7 persistence.
const g = globalThis as typeof globalThis & { __autoDmRules?: AutoDmRule[] };

if (!g.__autoDmRules) {
  g.__autoDmRules = [
    {
      id: "rule-link-default",
      name: "Send Resource Link",
      keyword: "LINK",
      dmMessage: "Hey! Thanks for commenting. Here's the link you asked for: https://yaazhi.example.com",
      publicReply: "Sent it to your DMs!",
      enabled: true,
      triggersCount: 0,
      createdAt: new Date().toISOString(),
    },
  ];
}

export function listRules(): AutoDmRule[] {
  return g.__autoDmRules ?? [];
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

export function findMatchingRule(text: string): AutoDmRule | null {
  const normalized = text.trim().toUpperCase();
  if (!normalized) return null;
  const rules = g.__autoDmRules ?? [];
  return (
    rules.find(
      (r) =>
        r.enabled &&
        r.keyword.length > 0 &&
        normalized.includes(r.keyword.toUpperCase())
    ) ?? null
  );
}
