const COOKIE_NAME = "neshdm_session";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days

function getSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    process.env.ADMIN_PIN ||
    "neshdm-dev-fallback-secret-change-in-env"
  );
}

const g = globalThis as typeof globalThis & { __neshdmPasswordOverride?: string };

export function getAdminSecret(): string {
  return g.__neshdmPasswordOverride || process.env.ADMIN_PASSWORD || process.env.ADMIN_PIN || "1234";
}

export function setRuntimePassword(newPassword: string): void {
  g.__neshdmPasswordOverride = newPassword;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(str.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function hmacSign(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return toBase64Url(new Uint8Array(sig));
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyPassword(input: string): Promise<boolean> {
  const expected = getAdminSecret();
  return timingSafeEqualStr(input, expected);
}

export async function createSessionToken(email: string): Promise<string> {
  const payload = JSON.stringify({
    sub: email || "admin",
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC,
  });
  const encodedPayload = toBase64Url(new TextEncoder().encode(payload));
  const signature = await hmacSign(encodedPayload, getSecret());
  return `${encodedPayload}.${signature}`;
}

export async function verifySessionToken(token: string | undefined): Promise<{ sub: string } | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, signature] = parts;
  const expectedSig = await hmacSign(encodedPayload, getSecret());
  if (!timingSafeEqualStr(signature, expectedSig)) return null;

  try {
    const json = new TextDecoder().decode(fromBase64Url(encodedPayload));
    const parsed = JSON.parse(json) as { sub?: string; exp?: number };
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { sub: parsed.sub || "admin" };
  } catch {
    return null;
  }
}

export { COOKIE_NAME, SESSION_MAX_AGE_SEC };
