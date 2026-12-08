"use client";

import {
  FIRMWARE_THRESHOLDS,
  RISK_META,
  type PriorityResult,
  type RiskLevel,
  type TelemetryPoint,
  type ZoneMeta,
} from "@/lib/telemetry";

export const RISK_PALETTE: Record<
  RiskLevel,
  {
    strip: string;
    dot: string;
    bar: string;
    text: string;
    btn: string;
  }
> = {
  1: {
    strip: "bg-cerulean",
    dot: "bg-cerulean",
    bar: "bg-cerulean",
    text: "text-ocean",
    btn: "bg-cerulean text-cream border-ocean-deep hover:bg-ocean",
  },
  2: {
    strip: "bg-marigold",
    dot: "bg-marigold",
    bar: "bg-marigold",
    text: "text-[#9A5D00]",
    btn: "bg-marigold text-ink border-[#C98114] hover:brightness-105",
  },
  3: {
    strip: "bg-tangerine",
    dot: "bg-tangerine",
    bar: "bg-tangerine",
    text: "text-[#B53A10]",
    btn: "bg-tangerine text-cream border-[#B53A10] hover:brightness-105",
  },
  4: {
    strip: "bg-vermilion",
    dot: "bg-vermilion",
    bar: "bg-vermilion",
    text: "text-crimson",
    btn: "bg-vermilion text-cream border-crimson hover:bg-crimson",
  },
};

export function formatRelativeAge(
  timestamp: number | null,
  nowMs: number
): string {
  if (!timestamp) return "Menunggu data";
  const diffSec = Math.max(0, Math.floor((nowMs - timestamp) / 1000));
  if (diffSec < 5) return "Baru saja";
  if (diffSec < 60) return `${diffSec} dtk lalu`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  return `${diffHour} jam lalu`;
}

function getMetricAccent(
  value: number | null,
  check: { critical?: boolean; warning?: boolean }
): string {
  if (value === null) return "bg-edge";
  if (check.critical) return "bg-vermilion";
  if (check.warning) return "bg-marigold";
  return "bg-cerulean";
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
  const palette = level ? RISK_PALETTE[level] : null;
  const riskInfo = level ? RISK_META[level] : null;

  const cards = [
    {
      key: "water",
      label: "Tinggi Muka Air",
      value: latest?.waterCm ?? null,
      display:
        latest?.waterCm !== null && latest ? latest.waterCm.toFixed(1) : null,
      unit: "cm",
      hint: `<${FIRMWARE_THRESHOLDS.waterWaspadaMinCm} Aman · >${FIRMWARE_THRESHOLDS.waterSiagaGtCm} Siaga`,
      accent: getMetricAccent(latest?.waterCm ?? null, {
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
      value: latest?.soilC ?? null,
      display:
        latest?.soilC !== null && latest ? latest.soilC.toFixed(1) : null,
      unit: "°C",
      hint: `<${FIRMWARE_THRESHOLDS.soilAmanLtC} Aman · ≥${FIRMWARE_THRESHOLDS.soilApiMinC} Api Aktif`,
      accent: getMetricAccent(latest?.soilC ?? null, {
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
      value: latest?.gasAdc ?? null,
      display:
        latest?.gasAdc !== null && latest ? String(latest.gasAdc) : null,
      unit: "ADC",
      hint: `≥${FIRMWARE_THRESHOLDS.gasApiMinAdc} Api Aktif`,
      accent: getMetricAccent(latest?.gasAdc ?? null, {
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
      value: latest?.airC ?? null,
      display: latest?.airC !== null && latest ? latest.airC.toFixed(1) : null,
      unit: "°C",
      hint: `≥${FIRMWARE_THRESHOLDS.airSiagaMinC}°C Siaga`,
      accent: getMetricAccent(latest?.airC ?? null, {
        critical:
          latest?.airC !== null &&
          latest !== null &&
          latest.airC >= FIRMWARE_THRESHOLDS.airSiagaMinC,
        warning: latest?.airC !== null && latest !== null && latest.airC >= 32,
      }),
    },
    {
      key: "rh",
      label: "Kelembapan Udara",
      value: latest?.rh ?? null,
      display: latest?.rh !== null && latest ? String(latest.rh) : null,
      unit: "%RH",
      hint: `≤${FIRMWARE_THRESHOLDS.rhWaspadaMaxPct}% Waspada · ≤${FIRMWARE_THRESHOLDS.rhSiagaMaxPct}% Siaga`,
      accent: getMetricAccent(latest?.rh ?? null, {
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
      <div className="paper-sheet overflow-hidden rounded-2xl">
        <div className={`h-2 w-full ${palette ? palette.strip : "bg-edge"}`} />
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-ink">
              {zone.name}
              <span className="ml-2 text-sm font-medium text-ink-muted">
                · {zone.location}
              </span>
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {riskInfo ? riskInfo.summary : "Belum ada telemetri yang diterima."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 border-t border-edge/80 pt-3 sm:border-t-0 sm:pt-0">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Status Risiko
              </div>
              {level && palette && riskInfo ? (
                <div
                  className={`mt-0.5 flex items-center gap-2 text-sm font-bold ${palette.text}`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${palette.dot} ${
                      level >= 3 ? "animate-pulse" : ""
                    }`}
                  />
                  <span>
                    Level {level} · {riskInfo.label}
                  </span>
                </div>
              ) : (
                <div className="mt-0.5 text-sm font-semibold text-ink-muted">
                  Menunggu sinyal
                </div>
              )}
            </div>

            <div className="border-l border-edge pl-5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Prioritas
              </div>
              <div className="mt-0.5 font-mono text-lg font-extrabold tabular-nums text-ink">
                {priority ? priority.score : "—"}
                <span className="text-xs font-medium text-ink-muted">/100</span>
              </div>
            </div>

            <div className="border-l border-edge pl-5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Pembaruan
              </div>
              <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink">
                {formatRelativeAge(latest?.timestamp ?? null, nowMs)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const isSensorError = latest !== null && card.value === null;
          return (
            <article
              key={card.key}
              className="paper-sheet overflow-hidden rounded-2xl"
            >
              <div className={`h-1.5 w-full ${card.accent}`} />
              <div className="flex h-full flex-col justify-between p-4">
                <p className="text-xs font-semibold text-ink-muted">
                  {card.label}
                </p>

                <div className="my-3">
                  {isSensorError ? (
                    <span className="text-sm font-bold text-crimson">
                      Sensor Error
                    </span>
                  ) : card.display !== null ? (
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-3xl font-extrabold tracking-tight tabular-nums text-ink">
                        {card.display}
                      </span>
                      <span className="text-xs font-semibold text-ink-muted">
                        {card.unit}
                      </span>
                    </div>
                  ) : (
                    <span className="font-mono text-3xl font-bold text-edge">
                      —
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-ink-muted">{card.hint}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
