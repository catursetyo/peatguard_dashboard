import { NextResponse } from "next/server";
import {
  createSessionToken,
  getAuthConfig,
  isHttpsRequest,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  verifyCredentials,
} from "@/lib/auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const record =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const username =
    typeof record.username === "string" ? record.username.trim() : "";
  const password = typeof record.password === "string" ? record.password : "";

  if (!username || !password) {
    return NextResponse.json(
      { error: "Username dan password wajib diisi." },
      { status: 400 }
    );
  }

  if (!getAuthConfig()) {
    return NextResponse.json(
      { error: "Konfigurasi autentikasi server belum lengkap." },
      { status: 503 }
    );
  }

  const ok = await verifyCredentials(username, password);
  if (!ok) {
    return NextResponse.json(
      { error: "Username atau password salah." },
      { status: 401 }
    );
  }

  const token = await createSessionToken(username);
  const response = NextResponse.json({ ok: true, username });
  response.cookies.set(
    SESSION_COOKIE_NAME,
    token,
    sessionCookieOptions(undefined, isHttpsRequest(request))
  );
  return response;
}
