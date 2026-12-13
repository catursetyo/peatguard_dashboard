/* eslint-disable @next/next/no-img-element -- static vector SVG brand & alert icons bypass Next image optimization */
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
import {
  DashboardFooterDiorama,
  DashboardHeaderDiorama,
} from "@/components/PaperDiorama";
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
  const lastPumpByZoneRef = useRef<Record<ZoneId, boolean>>({
    zona_a: false,
    zona_b: false,
    zona_c: false,
  });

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

      if (point.pumpOn !== null) {
        lastPumpByZoneRef.current[point.node] = point.pumpOn;
      }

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
      const payload = buildFirmwarePayload(
        zone,
        readings,
        lastPumpByZoneRef.current[zone]
      );
      lastPumpByZoneRef.current[zone] = payload.pump === "ON";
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
    <div className="paper-canvas paper-grain flex min-h-screen flex-col overflow-x-clip text-ink">
      {/* Panoramic paper-cut sunset-to-ocean header diorama (Figma 4:2) */}
      <header className="relative min-h-[208px] w-full overflow-hidden sm:min-h-[232px]">
        <DashboardHeaderDiorama />

        <div className="relative z-10 mx-auto flex max-w-[1280px] flex-col items-stretch justify-between gap-3 px-4 pb-14 pt-4 sm:flex-row sm:items-start sm:px-6 sm:pb-16 sm:pt-8 lg:px-8">
          {/* Floating cream cut-paper brand pill */}
          <div className="inline-flex items-center gap-3 self-start rounded-[16px] border border-[#E6CEA6] border-b-[4px] border-b-[#D5B585] bg-[#FFF8EC]/96 px-4 py-2.5 shadow-[0_8px_18px_rgba(92,52,20,0.14)] backdrop-blur-[2px] sm:gap-3.5 sm:px-5 sm:py-3">
            <img
              src="/images/login/logomark.svg"
              alt="Logo PEATGUARD"
              width={456}
              height={604}
              className="h-10 w-auto shrink-0 drop-shadow-[0_3px_5px_rgba(74,24,12,0.16)] sm:h-[46px]"
            />
            <div>
              <h1 className="text-[24px] font-extrabold leading-none tracking-tight text-[#0B354E] sm:text-[29px]">
                PEAT<span className="text-[#DE3522]">GUARD</span>
              </h1>
              <p className="mt-1 text-[11.5px] font-medium leading-none text-[#556B7A] sm:text-[12.5px]">
                Monitoring Lahan Gambut
              </p>
            </div>
          </div>

          {/* Deep ocean cut-paper status & operator control pill */}
          <div className="flex w-full flex-wrap items-center justify-between gap-2.5 self-start rounded-[16px] border border-[#3895BA]/30 border-b-[4px] border-b-[#072436] bg-[#0C3B57]/95 px-3.5 py-2 text-xs text-[#FDF6E9] shadow-[0_10px_22px_rgba(6,28,43,0.28)] sm:mt-3 sm:w-auto sm:justify-end sm:gap-3.5 sm:px-4 sm:py-2.5">
            <span
              title={`${mqttUrl} (${topicPrefix}/+/${topicGroup}/telemetry)`}
              className="inline-flex items-center gap-2 font-bold"
            >
              <span
                className={`relative flex h-3 w-3 items-center justify-center rounded-full ${
                  mqttStatus === "connected"
                    ? "bg-sky-cut/30"
                    : mqttStatus === "connecting"
                      ? "bg-marigold/30"
                      : "bg-vermilion/30"
                }`}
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
              </span>
              <span>
                {mqttStatus === "connected"
                  ? "EMQX Terhubung"
                  : mqttStatus === "connecting"
                    ? "Menghubungkan..."
                    : "EMQX Terputus"}
              </span>
            </span>

            <span className="h-4 w-px bg-[#7EC4DC]/30" aria-hidden="true" />
            <span className="max-w-[110px] truncate text-[#CFE6F0]">
              {username}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="paper-btn rounded-[10px] border-b-[3px] border-[#961A12] bg-gradient-to-b from-[#EB432E] to-[#DE3522] px-3.5 py-1.5 text-[12.5px] font-bold text-[#FFF5E4] shadow-[0_3px_6px_rgba(60,10,6,0.28)] hover:brightness-105 disabled:opacity-60"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[1280px] flex-1 space-y-5 px-4 pt-1 sm:space-y-6 sm:px-6 lg:px-8">
        {topUrgent?.latest && (
          <div
            role="alert"
            className={`flex flex-col gap-3.5 rounded-[18px] border-b-[5px] px-4 py-3.5 text-[#FFF5E4] shadow-[0_10px_22px_rgba(142,23,16,0.22)] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4 ${
              topUrgent.latest.level === 4
                ? "border-[#8E1710] bg-gradient-to-r from-[#C8221A] via-[#DE3522] to-[#C8231A]"
                : "border-[#A8360D] bg-gradient-to-r from-[#DA4B19] via-[#F25C2A] to-[#DC4D1B]"
            }`}
          >
            <div className="flex items-start gap-3.5 sm:items-center sm:gap-4">
              <img
                src="/images/dashboard/alert-flame.svg"
                alt=""
                aria-hidden="true"
                width={46}
                height={50}
                className="h-10 w-auto shrink-0 sm:h-11"
              />
              <div className="min-w-0">
                <p className="text-[14.5px] font-extrabold leading-snug tracking-tight sm:text-[15.5px]">
                  PERINGATAN{" "}
                  {RISK_META[topUrgent.latest.level].label.toUpperCase()} —{" "}
                  {ZONES.find((z) => z.id === topUrgent.zoneId)?.name} menempati
                  Prioritas #1 (Skor {topUrgent.priority?.score}/100)
                </p>
                <p className="mt-0.5 text-[12.5px] leading-snug text-[#FFE0CF]">
                  Suhu tanah{" "}
                  {topUrgent.latest.soilC !== null
                    ? `${topUrgent.latest.soilC.toFixed(1)} °C`
                    : "Err"}{" "}
                  · Gas MQ-2 {topUrgent.latest.gasAdc ?? "Err"} ADC · Muka air{" "}
                  {topUrgent.latest.waterCm !== null
                    ? `${topUrgent.latest.waterCm.toFixed(1)} cm`
                    : "Err"}
                  {topUrgent.latest.pumpOn !== null
                    ? ` · Pompa ${topUrgent.latest.pumpOn ? "ON" : "OFF"}`
                    : ""}{" "}
                  · {RISK_META[topUrgent.latest.level].ledHint}
                </p>
              </div>
            </div>

            {selectedZone !== topUrgent.zoneId ? (
              <button
                type="button"
                onClick={() => setSelectedZone(topUrgent.zoneId)}
                className="paper-btn inline-flex shrink-0 items-center gap-2 self-start rounded-[12px] border-b-[3px] border-[#DFC59B] bg-[#FFF8EC] px-4 py-2 text-[12.5px] font-extrabold tracking-wide text-[#B82019] shadow-sm hover:bg-[#F7E9D2] sm:self-center"
              >
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-vermilion" />
                <span>Lihat Zona →</span>
              </button>
            ) : (
              <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-[12px] border-b-[3px] border-[#DFC59B] bg-[#FFF8EC] px-4 py-2 text-[12px] font-extrabold tracking-wide text-[#B82019] shadow-sm sm:self-center">
                <span
                  className={`h-2.5 w-2.5 animate-pulse rounded-full ${
                    topUrgent.latest.level === 4
                      ? "bg-vermilion"
                      : "bg-tangerine"
                  }`}
                />
                <span>
                  LEVEL {topUrgent.latest.level} ·{" "}
                  {topUrgent.latest.level === 4 ? "DARURAT" : "SIAGA"}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Cut-paper folder tabs + live broker/channel metadata */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <nav
            aria-label="Pilih Zona Pemantauan"
            className="flex flex-wrap items-center gap-2.5 sm:gap-3"
          >
            {ZONES.map((z) => {
              const latest = latestByZone[z.id];
              const isSelected = selectedZone === z.id;
              const dotClass = latest
                ? RISK_PALETTE[latest.level].dot
                : "bg-mist/60";
              const inactiveLevelColor =
                latest?.level === 4
                  ? "text-[#FFB3A7]"
                  : latest?.level === 3
                    ? "text-[#FFBE9D]"
                    : latest?.level === 2
                      ? "text-[#FFE48A]"
                      : "text-[#7EC4DC]";

              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedZone(z.id)}
                  className={`paper-btn inline-flex items-center gap-2.5 rounded-[14px] border border-b-[4px] px-4 py-2.5 text-[13px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3895BA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FCF4E4] ${
                    isSelected
                      ? "border-[#E5CCA4] border-b-[#D5B585] bg-[#FFF8EC] text-[#0B354E] shadow-[0_5px_12px_rgba(92,62,28,0.12)]"
                      : "border-[#1B6B93]/40 border-b-[#08293D] bg-[#104F73] text-[#FDF6E9] shadow-[0_5px_12px_rgba(8,41,61,0.18)] hover:bg-[#165E85]"
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
                  <span>{z.shortName}</span>
                  {latest && (
                    <span
                      className={`ml-1 font-mono text-[12px] font-bold ${
                        isSelected
                          ? RISK_PALETTE[latest.level].text
                          : inactiveLevelColor
                      }`}
                    >
                      L{latest.level}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11.5px] text-[#556B7A] lg:justify-end">
            <span className="whitespace-nowrap">
              EMQX: {topicPrefix}/+/{topicGroup}/telemetry
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">ThingSpeak #{channelId}</span>
          </p>
        </div>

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

      <DashboardFooterDiorama />
    </div>
  );
}
