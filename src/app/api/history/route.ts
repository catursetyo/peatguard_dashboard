import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import { mapThingSpeakFeeds, type ThingSpeakFeedRaw } from "@/lib/telemetry";

const DEFAULT_CHANNEL_ID = "3612059";

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const session = await verifySessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );
  if (!session) {
    return NextResponse.json(
      { error: "Sesi tidak valid. Silakan login kembali." },
      { status: 401 }
    );
  }

  const rawChannel = process.env.THINGSPEAK_CHANNEL_ID?.trim() || DEFAULT_CHANNEL_ID;
  if (!/^\d+$/.test(rawChannel)) {
    return NextResponse.json(
      { points: [], error: "THINGSPEAK_CHANNEL_ID tidak valid." },
      { status: 500 }
    );
  }

  const requested = Number(request.nextUrl.searchParams.get("results") ?? "60");
  const results = Number.isFinite(requested)
    ? Math.min(200, Math.max(1, Math.round(requested)))
    : 60;

  const url = new URL(
    `https://api.thingspeak.com/channels/${rawChannel}/feeds.json`
  );
  url.searchParams.set("results", String(results));

  const readApiKey = process.env.THINGSPEAK_READ_API_KEY?.trim();
  if (readApiKey) {
    url.searchParams.set("api_key", readApiKey);
  }

  try {
    const upstream = await fetch(url.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!upstream.ok) {
      const hint =
        upstream.status === 400 ||
        upstream.status === 401 ||
        upstream.status === 403 ||
        upstream.status === 404
          ? "Channel ThingSpeak bersifat privat atau Read API Key belum diisi (live MQTT tetap aktif)."
          : `ThingSpeak merespons status ${upstream.status}.`;
      return NextResponse.json(
        { points: [], channelId: rawChannel, error: hint },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = (await upstream.json()) as
      | { feeds?: ThingSpeakFeedRaw[] }
      | string
      | number;

    if (!body || typeof body !== "object" || !Array.isArray(body.feeds)) {
      return NextResponse.json(
        {
          points: [],
          channelId: rawChannel,
          error:
            "Channel ThingSpeak tidak mengembalikan feed (pastikan channel Public atau isi THINGSPEAK_READ_API_KEY).",
        },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const points = mapThingSpeakFeeds(body.feeds, "zona_a");
    return NextResponse.json(
      {
        points,
        channelId: rawChannel,
        fetchedAt: Date.now(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      {
        points: [],
        channelId: rawChannel,
        error: "Gagal terhubung ke ThingSpeak. Mode live MQTT tetap aktif.",
      },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
