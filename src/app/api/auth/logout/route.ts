import { NextResponse } from "next/server";
import {
  isHttpsRequest,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/lib/auth";

export async function POST(request: Request) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(
    SESSION_COOKIE_NAME,
    "",
    sessionCookieOptions(0, isHttpsRequest(request))
  );
  return response;
}
