"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import mqtt, { type MqttClient } from "mqtt";
import {
  buildFirmwarePayload,
  buildTelemetryTopic,
  computePriorityScore,
  parseMqttTelemetry,
  RISK_META,
  ZONES,
  type TelemetryPoint,
  type ZoneId,
} from "@/lib/telemetry";
import { PaperHorizonBanner } from "@/components/PaperDiorama";
import { SensorCards, RISK_PALETTE } from "@/components/SensorCards";
import { TelemetryCharts } from "@/components/TelemetryCharts";
import {
  PriorityAndSimulator,
  type RankedZone,
} from "@/components/PriorityAndSimulator";

type MqttStatus = "connecting" | "connected" | "disconnected";

const MAX_LIVE_POINTS = 120;

async function fetchThingSpeakHistory(signal?: AbortSignal): Promise<{
  points?: TelemetryPoint[];
  error?: string;
  unauthorized?: boolean;
}> {
  try {
    const res = await fetch("/api/history?results=60", {
      cache: "no-store",
      signal,
    });
    if (res.status === 401) return { unauthorized: true };
    const data = (await res.json()) as {
      points?: TelemetryPoint[];
      error?: string;
    };
    if (!res.ok) {
      return { error: data.error ?? "Gagal memuat histori dari ThingSpeak." };
    }
    return { points: Array.isArray(data.points) ? data.points : [] };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return {};
    }
    return {
      error: "Tidak dapat mengambil histori ThingSpeak. Stream EMQX tetap aktif.",
    };
  }
}

interface DashboardClientProps {
  username: string;
  mqttUrl: string;
  topicPrefix: string;
  topicGroup: string;
  channelId: string;
}

export function DashboardClient({
  username,
  mqttUrl,
  topicPrefix,
  topicGroup,
  channelId,
}: DashboardClientProps) {
  const router = useRouter();
  const clientRef = useRef<MqttClient | null>(null);

  const [mqttStatus, setMqttStatus] = useState<MqttStatus>("connecting");
  const [selectedZone, setSelectedZone] = useState<ZoneId>("zona_a");
  const [liveSeries, setLiveSeries] = useState<Record<ZoneId, TelemetryPoint[]>>({
    zona_a: [],
    zona_b: [],
    zona_c: [],
  });
  const [historyZonaA, setHistoryZonaA] = useState<TelemetryPoint[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loggingOut, setLoggingOut] = useState(false);

  const handleRefreshHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    const result = await fetchThingSpeakHistory();
    if (result.unauthorized) {
      router.replace("/login");
      return;
    }
    if (result.error) {
      setHistoryError(result.error);
    } else if (result.points) {
      setHistoryZonaA(result.points);
    }
    setHistoryLoading(false);
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    fetchThingSpeakHistory(controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      if (result.unauthorized) {
        router.replace("/login");
        return;
      }
      if (result.error) {
        setHistoryError(result.error);
      } else if (result.points) {
        setHistoryError(null);
        setHistoryZonaA(result.points);
      }
      setHistoryLoading(false);
    });
    return () => controller.abort();
  }, [router]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const wildcardTopic = `${topicPrefix}/+/${topicGroup}/telemetry`;
    const clientId = `peatguard_web_${Math.random().toString(16).slice(2, 10)}`;

    const client = mqtt.connect(mqttUrl, {
      clientId,
      clean: true,
      reconnectPeriod: 3000,
      connectTimeout: 10000,
    });
    clientRef.current = client;

    client.on("connect", () => {
      setMqttStatus("connected");
      client.subscribe(wildcardTopic);
    });
    client.on("reconnect", () => setMqttStatus("connecting"));
    client.on("offline", () => setMqttStatus("disconnected"));
    client.on("close", () => setMqttStatus("disconnected"));
    client.on("error", () => setMqttStatus("disconnected"));

    client.on("message", (topic, payload) => {
      const point = parseMqttTelemetry(topic, payload.toString());
      if (!point) return;

      setLiveSeries((prev) => {
        const nextList = [...prev[point.node], point];
        const capped =
          nextList.length > MAX_LIVE_POINTS
            ? nextList.slice(-MAX_LIVE_POINTS)
            : nextList;
        return { ...prev, [point.node]: capped };
      });
      setNowMs(Date.now());
    });

    return () => {
      client.end(true);
      clientRef.current = null;
    };
  }, [mqttUrl, topicPrefix, topicGroup]);

  const handlePublishVirtual = useCallback(
    (
      zone: "zona_b" | "zona_c",
      readings: {
        waterCm: number;
        soilC: number;
        gasAdc: number;
        airC: number;
        rh: number;
      }
    ) => {
      const client = clientRef.current;
      if (!client || !client.connected) return;
      const topic = buildTelemetryTopic(zone, topicPrefix, topicGroup);
      const payload = buildFirmwarePayload(zone, readings);
      client.publish(topic, JSON.stringify(payload));
    },
    [topicPrefix, topicGroup]
  );

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const latestByZone = useMemo<Record<ZoneId, TelemetryPoint | null>>(() => {
    const latestLiveA = liveSeries.zona_a[liveSeries.zona_a.length - 1] ?? null;
    const latestHistA = historyZonaA[historyZonaA.length - 1] ?? null;
    const latestA =
      latestLiveA && latestHistA
        ? latestLiveA.timestamp >= latestHistA.timestamp
          ? latestLiveA
          : latestHistA
        : latestLiveA ?? latestHistA;

    return {
      zona_a: latestA,
      zona_b: liveSeries.zona_b[liveSeries.zona_b.length - 1] ?? null,
      zona_c: liveSeries.zona_c[liveSeries.zona_c.length - 1] ?? null,
    };
  }, [liveSeries, historyZonaA]);

  const rankedZones = useMemo<RankedZone[]>(() => {
    const list: RankedZone[] = ZONES.map((z) => {
      const latest = latestByZone[z.id];
      const priority = latest ? computePriorityScore(latest, latest.level) : null;
      return { zoneId: z.id, latest, priority };
    });

    return list.sort((a, b) => {
      const scoreA = a.priority?.score ?? -1;
      const scoreB = b.priority?.score ?? -1;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (b.latest?.level ?? 0) - (a.latest?.level ?? 0);
    });
  }, [latestByZone]);

  const topUrgent = useMemo(() => {
    const first = rankedZones[0];
    if (!first?.latest || first.latest.level < 3) return null;
    return first;
  }, [rankedZones]);

  const activeZoneMeta = ZONES.find((z) => z.id === selectedZone)!;
  const activeLatest = latestByZone[selectedZone];
  const activePriority = activeLatest
    ? computePriorityScore(activeLatest, activeLatest.level)
    : null;

  return (
    <div className="min-h-screen overflow-x-clip bg-ocean-deep pb-12 text-ink">
      {/* Paper-cut sunset-to-ocean horizon header */}
      <header className="relative overflow-hidden">
        <PaperHorizonBanner />
        <div className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 pb-12 pt-6 sm:px-6">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-cream drop-shadow-[0_2px_4px_rgba(58,10,6,0.45)]">
              PEATGUARD
            </h1>
            <p className="text-xs font-medium text-cream/90 drop-shadow-[0_1px_2px_rgba(58,10,6,0.45)]">
              Monitoring Lahan Gambut · Kelompok 6 ITS
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-mist/25 bg-ocean-deep/85 px-4 py-2 text-xs text-cream shadow-lg backdrop-blur-xs">
            <span
              title={`${mqttUrl} (${topicPrefix}/+/${topicGroup}/telemetry)`}
              className="inline-flex items-center gap-2 font-semibold"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  mqttStatus === "connected"
                    ? "bg-sky-cut"
                    : mqttStatus === "connecting"
                      ? "animate-pulse bg-marigold"
                      : "bg-vermilion"
                }`}
              />
              {mqttStatus === "connected"
                ? "EMQX Terhubung"
                : mqttStatus === "connecting"
                  ? "Menghubungkan..."
                  : "EMQX Terputus"}
            </span>

            <span className="h-3.5 w-px bg-mist/25" aria-hidden="true" />
            <span className="hidden text-cream/85 sm:inline">{username}</span>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="paper-btn rounded-lg border-b-2 border-[#941A12] bg-vermilion px-3 py-1 font-bold text-cream hover:bg-crimson disabled:opacity-60"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto -mt-4 max-w-7xl space-y-6 px-4 sm:px-6">
        {topUrgent?.latest && (
          <div
            role="alert"
            className={`flex flex-col gap-3 rounded-2xl border-b-4 px-5 py-4 text-cream shadow-xl sm:flex-row sm:items-center sm:justify-between ${
              topUrgent.latest.level === 4
                ? "border-crimson bg-vermilion"
                : "border-[#B53A10] bg-tangerine"
            }`}
          >
            <div>
              <p className="text-sm font-extrabold tracking-tight">
                PERINGATAN {RISK_META[topUrgent.latest.level].label.toUpperCase()}{" "}
                — {ZONES.find((z) => z.id === topUrgent.zoneId)?.name} menempati
                Prioritas #1 (Skor {topUrgent.priority?.score}/100)
              </p>
              <p className="mt-0.5 text-xs text-cream/90">
                Suhu tanah{" "}
                {topUrgent.latest.soilC !== null
                  ? `${topUrgent.latest.soilC.toFixed(1)} °C`
                  : "Err"}{" "}
                · Gas MQ-2 {topUrgent.latest.gasAdc ?? "Err"} ADC · Muka air{" "}
                {topUrgent.latest.waterCm !== null
                  ? `${topUrgent.latest.waterCm.toFixed(1)} cm`
                  : "Err"}
              </p>
            </div>
            {selectedZone !== topUrgent.zoneId && (
              <button
                type="button"
                onClick={() => setSelectedZone(topUrgent.zoneId)}
                className="paper-btn shrink-0 rounded-xl border-b-2 border-edge bg-cream px-3.5 py-1.5 text-xs font-bold text-ink hover:bg-sand"
              >
                Lihat Zona
              </button>
            )}
          </div>
        )}

        {/* Cut-paper folder tabs for zone switching */}
        <nav
          aria-label="Pilih Zona Pemantauan"
          className="flex flex-wrap items-center gap-2.5"
        >
          {ZONES.map((z) => {
            const latest = latestByZone[z.id];
            const isSelected = selectedZone === z.id;
            const dotClass = latest
              ? RISK_PALETTE[latest.level].dot
              : "bg-mist/50";

            return (
              <button
                key={z.id}
                type="button"
                onClick={() => setSelectedZone(z.id)}
                className={`paper-btn inline-flex items-center gap-2.5 rounded-xl border-b-[3px] px-4 py-2 text-xs font-bold shadow-md ${
                  isSelected
                    ? "border-edge bg-cream text-ink"
                    : "border-[#08293D] bg-ocean text-cream/90 hover:bg-cerulean"
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
                <span>{z.shortName}</span>
                {latest && (
                  <span
                    className={`font-mono text-[11px] ${
                      isSelected ? "text-ink-muted" : "text-mist"
                    }`}
                  >
                    L{latest.level}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <SensorCards
          zone={activeZoneMeta}
          latest={activeLatest}
          priority={activePriority}
          nowMs={nowMs}
        />

        <TelemetryCharts
          zone={activeZoneMeta}
          liveSeries={liveSeries[selectedZone]}
          historySeries={historyZonaA}
          historyLoading={historyLoading}
          historyError={historyError}
          onRefreshHistory={handleRefreshHistory}
          channelId={channelId}
        />

        <PriorityAndSimulator
          rankedZones={rankedZones}
          selectedZone={selectedZone}
          onSelectZone={setSelectedZone}
          mqttConnected={mqttStatus === "connected"}
          onPublishVirtual={handlePublishVirtual}
          nowMs={nowMs}
        />
      </main>
    </div>
  );
}
