"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import mqtt, { type MqttClient } from "mqtt";
import {
  AlertOctagon,
  Flame,
  LogOut,
  Wifi,
  WifiOff,
  UserCheck,
} from "lucide-react";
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
import { SensorCards, RISK_STYLES } from "@/components/SensorCards";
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

  // Keep relative "X dtk lalu" indicators fresh without re-fetching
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
    <div className="min-h-screen bg-canvas text-slate-100">
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-50">
                PEATGUARD
              </h1>
              <p className="text-xs text-slate-400">
                Monitoring Lahan Gambut · Kelompok 6 ITS
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              title={`${mqttUrl} (${topicPrefix}/+/${topicGroup}/telemetry)`}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                mqttStatus === "connected"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                  : mqttStatus === "connecting"
                    ? "border-amber-500/35 bg-amber-500/10 text-amber-300"
                    : "border-red-500/35 bg-red-500/10 text-red-300"
              }`}
            >
              {mqttStatus === "connected" ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              <span>
                {mqttStatus === "connected"
                  ? "EMQX Terhubung"
                  : mqttStatus === "connecting"
                    ? "Menghubungkan EMQX..."
                    : "EMQX Terputus"}
              </span>
            </div>

            <div className="hidden items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs text-slate-300 sm:inline-flex">
              <UserCheck className="h-3.5 w-3.5 text-slate-400" />
              <span>{username}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-200 disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {topUrgent?.latest && (
          <div
            role="alert"
            className={`flex flex-col gap-3 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
              topUrgent.latest.level === 4
                ? "border-red-500/50 bg-red-500/15 text-red-100"
                : "border-orange-500/45 bg-orange-500/12 text-orange-100"
            }`}
          >
            <div className="flex items-start gap-3">
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">
                  PERINGATAN {RISK_META[topUrgent.latest.level].label.toUpperCase()}{" "}
                  —{" "}
                  {ZONES.find((z) => z.id === topUrgent.zoneId)?.name} menempati
                  Prioritas #1 (Skor {topUrgent.priority?.score}/100)
                </p>
                <p className="text-xs opacity-90">
                  Suhu tanah:{" "}
                  {topUrgent.latest.soilC !== null
                    ? `${topUrgent.latest.soilC.toFixed(1)} °C`
                    : "Err"}{" "}
                  · Gas MQ-2: {topUrgent.latest.gasAdc ?? "Err"} ADC · Muka air:{" "}
                  {topUrgent.latest.waterCm !== null
                    ? `${topUrgent.latest.waterCm.toFixed(1)} cm`
                    : "Err"}
                </p>
              </div>
            </div>
            {selectedZone !== topUrgent.zoneId && (
              <button
                type="button"
                onClick={() => setSelectedZone(topUrgent.zoneId)}
                className="shrink-0 rounded-xl border border-current/30 bg-canvas/40 px-3 py-1.5 text-xs font-semibold hover:bg-canvas/70"
              >
                Lihat Zona
              </button>
            )}
          </div>
        )}

        {/* Zone Selector */}
        <nav
          aria-label="Pilih Zona Pemantauan"
          className="flex flex-wrap items-center gap-2"
        >
          {ZONES.map((z) => {
            const latest = latestByZone[z.id];
            const isSelected = selectedZone === z.id;
            const dotClass = latest
              ? RISK_STYLES[latest.level].dot
              : "bg-slate-600";

            return (
              <button
                key={z.id}
                type="button"
                onClick={() => setSelectedZone(z.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  isSelected
                    ? "border-emerald-500/50 bg-elevated text-slate-50 shadow-sm"
                    : "border-line bg-surface text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                <span>{z.shortName}</span>
                {latest && (
                  <span className="font-mono text-[11px] text-slate-400">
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
