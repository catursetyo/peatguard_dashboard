"use client";

import {
  Droplets,
  Flame,
  Gauge,
  Thermometer,
  Wind,
  AlertTriangle,
} from "lucide-react";
import {
  FIRMWARE_THRESHOLDS,
  RISK_META,
  type PriorityResult,
  type RiskLevel,
  type TelemetryPoint,
  type ZoneMeta,
} from "@/lib/telemetry";

export const RISK_STYLES: Record<
  RiskLevel,
  {
    badge: string;
    dot: string;
    bar: string;
    panel: string;
    text: string;
  }
> = {
  1: {
    badge: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    dot: "bg-emerald-400",
    bar: "bg-emerald-400",
    panel: "border-emerald-500/25 bg-emerald-500/5",
    text: "text-emerald-300",
  },
  2: {
    badge: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    dot: "bg-amber-400",
    bar: "bg-amber-400",
    panel: "border-amber-500/25 bg-amber-500/5",
    text: "text-amber-300",
  },
  3: {
    badge: "border-orange-500/45 bg-orange-500/15 text-orange-300",
    dot: "bg-orange-400",
    bar: "bg-orange-400",
    panel: "border-orange-500/35 bg-orange-500/10",
    text: "text-orange-300",
  },
  4: {
    badge: "border-red-500/55 bg-red-500/20 text-red-200",
    dot: "bg-red-500",
    bar: "bg-red-500",
    panel: "border-red-500/45 bg-red-500/12",
    text: "text-red-300",
  },
};

export function formatRelativeAge(
  timestamp: number | null,
  nowMs: number
): string {
  if (!timestamp) return "Menunggu data...";
  const diffSec = Math.max(0, Math.floor((nowMs - timestamp) / 1000));
  if (diffSec < 5) return "Baru saja";
  if (diffSec < 60) return `${diffSec} dtk lalu`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  return `${diffHour} jam lalu`;
}

function getMetricTone(
  value: number | null,
  check: { critical?: boolean; warning?: boolean }
): string {
  if (value === null) return "border-slate-700/80 bg-surface";
  if (check.critical) return "border-red-500/45 bg-red-500/8";
  if (check.warning) return "border-amber-500/40 bg-amber-500/8";
  return "border-line bg-surface";
}

interface SensorCardsProps {
  zone: ZoneMeta;
  latest: TelemetryPoint | null;
  priority: PriorityResult | null;
  nowMs: number;
}

export function SensorCards({
  zone,
  latest,
  priority,
  nowMs,
}: SensorCardsProps) {
  const level: RiskLevel | null = latest ? latest.level : null;
  const riskStyle = level ? RISK_STYLES[level] : null;
  const riskInfo = level ? RISK_META[level] : null;

  const cards = [
    {
      key: "water",
      label: "Tinggi Muka Air",
      sensor: "SR04M-2",
      value: latest?.waterCm ?? null,
      display: latest?.waterCm !== null && latest ? latest.waterCm.toFixed(1) : null,
      unit: "cm",
      hint: `<${FIRMWARE_THRESHOLDS.waterWaspadaMinCm} Aman · >${FIRMWARE_THRESHOLDS.waterSiagaGtCm} Siaga`,
      icon: Droplets,
      iconColor: "text-sky-400",
      tone: getMetricTone(latest?.waterCm ?? null, {
        critical:
          latest?.waterCm !== null &&
          latest !== null &&
          latest.waterCm > FIRMWARE_THRESHOLDS.waterSiagaGtCm,
        warning:
          latest?.waterCm !== null &&
          latest !== null &&
          latest.waterCm >= FIRMWARE_THRESHOLDS.waterWaspadaMinCm,
      }),
    },
    {
      key: "soil",
      label: "Suhu Bawah Tanah",
      sensor: "DS18B20",
      value: latest?.soilC ?? null,
      display: latest?.soilC !== null && latest ? latest.soilC.toFixed(1) : null,
      unit: "°C",
      hint: `<${FIRMWARE_THRESHOLDS.soilAmanLtC} Aman · ≥${FIRMWARE_THRESHOLDS.soilApiMinC} Api Aktif`,
      icon: Flame,
      iconColor: "text-orange-400",
      tone: getMetricTone(latest?.soilC ?? null, {
        critical:
          latest?.soilC !== null &&
          latest !== null &&
          latest.soilC >= FIRMWARE_THRESHOLDS.soilApiMinC,
        warning:
          latest?.soilC !== null &&
          latest !== null &&
          latest.soilC >= FIRMWARE_THRESHOLDS.soilAmanLtC,
      }),
    },
    {
      key: "gas",
      label: "Gas & Asap",
      sensor: "MQ-2 (12-bit)",
      value: latest?.gasAdc ?? null,
      display: latest?.gasAdc !== null && latest ? String(latest.gasAdc) : null,
      unit: "ADC",
      hint: `0–4095 · ≥${FIRMWARE_THRESHOLDS.gasApiMinAdc} Api Aktif`,
      icon: Gauge,
      iconColor: "text-rose-400",
      tone: getMetricTone(latest?.gasAdc ?? null, {
        critical:
          latest?.gasAdc !== null &&
          latest !== null &&
          latest.gasAdc >= FIRMWARE_THRESHOLDS.gasApiMinAdc,
        warning:
          latest?.gasAdc !== null && latest !== null && latest.gasAdc >= 160,
      }),
    },
    {
      key: "air",
      label: "Suhu Udara",
      sensor: "DHT22",
      value: latest?.airC ?? null,
      display: latest?.airC !== null && latest ? latest.airC.toFixed(1) : null,
      unit: "°C",
      hint: `≥${FIRMWARE_THRESHOLDS.airSiagaMinC}°C Siaga`,
      icon: Thermometer,
      iconColor: "text-amber-400",
      tone: getMetricTone(latest?.airC ?? null, {
        critical:
          latest?.airC !== null &&
          latest !== null &&
          latest.airC >= FIRMWARE_THRESHOLDS.airSiagaMinC,
        warning:
          latest?.airC !== null && latest !== null && latest.airC >= 32,
      }),
    },
    {
      key: "rh",
      label: "Kelembapan Udara",
      sensor: "DHT22",
      value: latest?.rh ?? null,
      display: latest?.rh !== null && latest ? String(latest.rh) : null,
      unit: "%RH",
      hint: `≤${FIRMWARE_THRESHOLDS.rhWaspadaMaxPct}% Waspada · ≤${FIRMWARE_THRESHOLDS.rhSiagaMaxPct}% Siaga`,
      icon: Wind,
      iconColor: "text-emerald-400",
      tone: getMetricTone(latest?.rh ?? null, {
        critical:
          latest?.rh !== null &&
          latest !== null &&
          latest.rh <= FIRMWARE_THRESHOLDS.rhSiagaMaxPct,
        warning:
          latest?.rh !== null &&
          latest !== null &&
          latest.rh <= FIRMWARE_THRESHOLDS.rhWaspadaMaxPct,
      }),
    },
  ];

  return (
    <section aria-label="Ringkasan Sensor Real-Time" className="space-y-4">
      <div
        className={`flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${
          riskStyle ? riskStyle.panel : "border-line bg-surface"
        }`}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-50">{zone.name}</h2>
            <span className="rounded-md border border-line bg-elevated px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-slate-300">
              {zone.kind === "fisik" ? "Node Fisik" : "Node Virtual"}
            </span>
            {latest && (
              <span className="rounded-md border border-line bg-canvas/70 px-2 py-0.5 text-[11px] text-slate-400">
                {latest.source === "mqtt" ? "Live EMQX" : "Histori ThingSpeak"}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400">
            {zone.location}
            {riskInfo ? ` — ${riskInfo.summary}` : " — Belum ada telemetri masuk."}
          </p>
          {riskInfo && (
            <p className="text-xs text-slate-500">
              Indikator perangkat: {riskInfo.ledHint}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          {level && riskStyle && riskInfo ? (
            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold ${riskStyle.badge}`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${riskStyle.dot} ${
                  level >= 3 ? "animate-pulse" : ""
                }`}
              />
              <span>
                Level {level} · {riskInfo.label}
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-xl border border-line bg-elevated px-3.5 py-2 text-sm font-medium text-slate-400">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
              <span>Menunggu Sinyal</span>
            </div>
          )}

          <div className="rounded-xl border border-line bg-canvas/80 px-3.5 py-2 text-right">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">
              Skor Prioritas
            </div>
            <div className="font-mono text-lg font-bold tabular-nums text-slate-100">
              {priority ? `${priority.score}` : "—"}
              <span className="text-xs font-normal text-slate-500">/100</span>
            </div>
          </div>

          <div className="text-right text-xs text-slate-400">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">
              Pembaruan
            </div>
            <div className="font-mono tabular-nums text-slate-300">
              {formatRelativeAge(latest?.timestamp ?? null, nowMs)}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          const isSensorError = latest !== null && card.value === null;
          return (
            <article
              key={card.key}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition ${card.tone}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-400">
                    {card.label}
                  </p>
                  <p className="text-[11px] text-slate-500">{card.sensor}</p>
                </div>
                <div className="rounded-lg border border-line bg-canvas/70 p-2">
                  <Icon className={`h-4 w-4 ${card.iconColor}`} />
                </div>
              </div>

              <div className="my-3">
                {isSensorError ? (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Sensor Error</span>
                  </div>
                ) : card.display !== null ? (
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-2xl font-bold tracking-tight tabular-nums text-slate-50">
                      {card.display}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      {card.unit}
                    </span>
                  </div>
                ) : (
                  <span className="font-mono text-2xl font-bold text-slate-600">
                    —
                  </span>
                )}
              </div>

              <p className="text-[11px] text-slate-500">{card.hint}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
