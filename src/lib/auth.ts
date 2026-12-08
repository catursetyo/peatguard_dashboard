// shortcut: single env-based operator account, upgrade to DB/RBAC if multi-user registration is needed

export const SESSION_COOKIE_NAME = "peatguard_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export interface SessionPayload {
  sub: string;
  exp: number; // Unix epoch seconds
}

type AuthEnv = Record<string, string | undefined>;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function getAuthConfig(env: AuthEnv = process.env): {
  username: string;
  password: string;
  secret: string;
} | null {
  const username = env.AUTH_USERNAME?.trim() ?? "";
  const password = env.AUTH_PASSWORD ?? "";
  const secret = env.AUTH_SECRET ?? "";
  if (!username || !password || secret.length < 16) return null;
  return { username, password, secret };
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) return null;
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const base64 = mod === 0 ? padded : padded + "=".repeat(4 - mod);
  try {
    const binary = atob(base64);
    const buffer = new ArrayBuffer(binary.length);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function constantTimeEqual(
  a: string,
  b: string,
  key: CryptoKey
): Promise<boolean> {
  const [macA, macB] = await Promise.all([
    crypto.subtle.sign("HMAC", key, encoder.encode(a)),
    crypto.subtle.sign("HMAC", key, encoder.encode(b)),
  ]);
  const bytesA = new Uint8Array(macA);
  const bytesB = new Uint8Array(macB);
  let diff = bytesA.length ^ bytesB.length;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export async function verifyCredentials(
  username: string,
  password: string,
  env: AuthEnv = process.env
): Promise<boolean> {
  const config = getAuthConfig(env);
  if (!config) return false;

  const key = await importHmacKey(config.secret);
  const [userOk, passOk] = await Promise.all([
    constantTimeEqual(username.trim(), config.username, key),
    constantTimeEqual(password, config.password, key),
  ]);
  return userOk && passOk;
}

export async function createSessionToken(
  username: string,
  env: AuthEnv = process.env,
  nowMs = Date.now()
): Promise<string> {
  const config = getAuthConfig(env);
  if (!config) {
    throw new Error("Auth environment variables are not configured.");
  }

  const payload: SessionPayload = {
    sub: username,
    exp: Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS,
  };
  const encodedPayload = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(config.secret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(encodedPayload)
  );
  return `${encodedPayload}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifySessionToken(
  token: string | undefined,
  env: AuthEnv = process.env,
  nowMs = Date.now()
): Promise<SessionPayload | null> {
  if (!token) return null;
  const config = getAuthConfig(env);
  if (!config) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, encodedSig] = parts;
  const sigBytes = fromBase64Url(encodedSig);
  const payloadBytes = fromBase64Url(encodedPayload);
  if (!sigBytes || !payloadBytes) return null;

  const key = await importHmacKey(config.secret);
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes,
    encoder.encode(encodedPayload)
  );
  if (!valid) return null;

  try {
    const parsed = JSON.parse(decoder.decode(payloadBytes)) as Partial<SessionPayload>;
    if (
      typeof parsed.sub !== "string" ||
      !parsed.sub ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Math.floor(nowMs / 1000)
    ) {
      return null;
    }
    return { sub: parsed.sub, exp: parsed.exp };
  } catch {
    return null;
  }
}

export function isHttpsRequest(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwarded) return forwarded === "https";
  return new URL(request.url).protocol === "https:";
}

export function sessionCookieOptions(maxAge = SESSION_TTL_SECONDS, secure = true) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure,
    maxAge,
  };
}
