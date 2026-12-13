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
    btn: "bg-cerulean text-cream border-[#0B3D57] hover:brightness-105",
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
    btn: "bg-vermilion text-cream border-[#941A12] hover:bg-crimson",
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

function clampPct(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getMetricAccent(
  value: number | null,
  check: { critical?: boolean; high?: boolean; warning?: boolean }
): string {
  if (value === null) return "bg-edge";
  if (check.critical) return "bg-vermilion";
  if (check.high) return "bg-tangerine";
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

  const water = latest?.waterCm ?? null;
  const soil = latest?.soilC ?? null;
  const gas = latest?.gasAdc ?? null;
  const air = latest?.airC ?? null;
  const rh = latest?.rh ?? null;

  const cards = [
    {
      key: "water",
      label: "Tinggi Muka Air",
      value: water,
      display: water !== null ? water.toFixed(1) : null,
      unit: "cm",
      barPct: water !== null ? clampPct((water / 40) * 100) : 0,
      hint: `<${FIRMWARE_THRESHOLDS.waterWaspadaMinCm} Aman · >${FIRMWARE_THRESHOLDS.waterSiagaGtCm} Siaga · >${FIRMWARE_THRESHOLDS.waterApiGtCm} Api`,
      accent: getMetricAccent(water, {
        critical: water !== null && water > FIRMWARE_THRESHOLDS.waterApiGtCm,
        high: water !== null && water > FIRMWARE_THRESHOLDS.waterSiagaGtCm,
        warning:
          water !== null && water >= FIRMWARE_THRESHOLDS.waterWaspadaMinCm,
      }),
    },
    {
      key: "soil",
      label: "Suhu Bawah Tanah",
      value: soil,
      display: soil !== null ? soil.toFixed(1) : null,
      unit: "°C",
      barPct: soil !== null ? clampPct((soil / 55) * 100) : 0,
      hint: `<${FIRMWARE_THRESHOLDS.soilAmanLtC} Aman · ≥${FIRMWARE_THRESHOLDS.soilApiMinC} Api Aktif`,
      accent: getMetricAccent(soil, {
        critical: soil !== null && soil >= FIRMWARE_THRESHOLDS.soilApiMinC,
        high: soil !== null && soil >= 32,
        warning: soil !== null && soil >= FIRMWARE_THRESHOLDS.soilAmanLtC,
      }),
    },
    {
      key: "gas",
      label: "Gas & Asap",
      value: gas,
      display: gas !== null ? String(gas) : null,
      unit: "ADC",
      barPct: gas !== null ? clampPct((gas / 3000) * 100) : 0,
      hint: `≥${FIRMWARE_THRESHOLDS.gasApiMinAdc} Api Aktif (0–${FIRMWARE_THRESHOLDS.gasMaxAdc})`,
      accent: getMetricAccent(gas, {
        critical: gas !== null && gas >= FIRMWARE_THRESHOLDS.gasApiMinAdc,
        high: gas !== null && gas >= 1000,
        warning: gas !== null && gas >= 600,
      }),
    },
    {
      key: "air",
      label: "Suhu Udara",
      value: air,
      display: air !== null ? air.toFixed(1) : null,
      unit: "°C",
      barPct: air !== null ? clampPct((air / 50) * 100) : 0,
      hint: `≥${FIRMWARE_THRESHOLDS.airSiagaMinC}°C Siaga`,
      accent: getMetricAccent(air, {
        high: air !== null && air >= FIRMWARE_THRESHOLDS.airSiagaMinC,
        warning: air !== null && air >= 32,
      }),
    },
    {
      key: "rh",
      label: "Kelembapan Udara",
      value: rh,
      display: rh !== null ? String(rh) : null,
      unit: "%RH",
      barPct: rh !== null ? clampPct(rh) : 0,
      hint: `≤${FIRMWARE_THRESHOLDS.rhWaspadaMaxPct}% Waspada · ≤${FIRMWARE_THRESHOLDS.rhSiagaMaxPct}% Siaga`,
      accent: getMetricAccent(rh, {
        high: rh !== null && rh <= FIRMWARE_THRESHOLDS.rhSiagaMaxPct,
        warning: rh !== null && rh <= FIRMWARE_THRESHOLDS.rhWaspadaMaxPct,
      }),
    },
  ];

  return (
    <section aria-label="Ringkasan Sensor Real-Time" className="space-y-4">
      {/* Active zone summary sheet (Figma 4:2 layer-zone-summary) */}
      <div className="paper-sheet overflow-hidden rounded-[18px]">
        <div className={`h-2 w-full ${palette ? palette.strip : "bg-edge"}`} />
        <div className="flex flex-col gap-4 px-5 py-4 sm:px-7 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[20px] font-extrabold leading-tight tracking-tight text-ink sm:text-[22px]">
              {zone.name}
              <span className="ml-1.5 text-[14px] font-semibold text-ink-muted">
                · {zone.location}
              </span>
            </h2>
            <p className="mt-1 text-[13.5px] text-ink-muted">
              {riskInfo ? riskInfo.summary : "Belum ada telemetri yang diterima."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-[#E6D1AE] pt-3.5 sm:flex sm:flex-wrap sm:items-center sm:gap-0 lg:border-t-0 lg:pt-0">
            <div className="sm:pr-5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#637887]">
                Status Risiko
              </div>
              {level && palette && riskInfo ? (
                <div
                  className={`mt-1 flex items-center gap-2 text-[14.5px] font-extrabold sm:text-[15px] ${palette.text}`}
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${palette.dot} ${
                      level >= 3 ? "animate-pulse" : ""
                    }`}
                  />
                  <span>
                    Level {level} · {riskInfo.label}
                  </span>
                </div>
              ) : (
                <div className="mt-1 text-sm font-semibold text-ink-muted">
                  Menunggu sinyal
                </div>
              )}
            </div>

            <div className="border-l border-[#E6D1AE] pl-3 sm:px-5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#637887]">
                Prioritas
              </div>
              <div className="mt-0.5 font-mono text-[20px] font-extrabold leading-tight tabular-nums text-ink sm:text-[22px]">
                {priority ? priority.score : "—"}
                <span className="text-[12.5px] font-semibold text-ink-muted sm:text-[13px]">
                  /100
                </span>
              </div>
            </div>

            <div
              title={`Auto pompa: ON >${FIRMWARE_THRESHOLDS.pumpOnGtCm} cm (siklus 2 dtk / jeda 1 dtk) · OFF ≤${FIRMWARE_THRESHOLDS.pumpOffLteCm} cm atau Level 1`}
              className="border-t border-[#E6D1AE] pt-2.5 sm:border-l sm:border-t-0 sm:px-5 sm:pt-0"
            >
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#637887]">
                Pompa Air
              </div>
              {latest?.pumpOn === true ? (
                <div className="mt-1 flex items-center gap-1.5 text-[14.5px] font-extrabold text-ocean sm:text-[15px]">
                  <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-sky-cut" />
                  <span>ON · Aktif</span>
                </div>
              ) : latest?.pumpOn === false ? (
                <div className="mt-1 flex items-center gap-1.5 text-[14.5px] font-bold text-ink-muted sm:text-[15px]">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-edge" />
                  <span>OFF · Siaga</span>
                </div>
              ) : (
                <div className="mt-1 font-mono text-[15px] font-bold text-ink-muted">
                  —
                </div>
              )}
            </div>

            <div className="border-l border-t border-[#E6D1AE] pl-3 pt-2.5 sm:border-t-0 sm:pl-5 sm:pt-0">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#637887]">
                Pembaruan
              </div>
              <div className="mt-1 font-mono text-[14.5px] font-bold leading-tight tabular-nums text-ink sm:text-[15px]">
                {formatRelativeAge(latest?.timestamp ?? null, nowMs)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Sensor KPI Cards with mini severity progress gauges (Figma 4:2 layer-sensor-cards) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const isSensorError = latest !== null && card.value === null;
          return (
            <article
              key={card.key}
              className="paper-sheet overflow-hidden rounded-[16px]"
            >
              <div className={`h-[7px] w-full ${card.accent}`} />
              <div className="flex h-full flex-col justify-between px-4 pb-4 pt-3.5">
                <p className="text-[12.5px] font-bold text-ink-muted">
                  {card.label}
                </p>

                <div className="my-3">
                  {isSensorError ? (
                    <span className="text-sm font-bold text-crimson">
                      Sensor Error
                    </span>
                  ) : card.display !== null ? (
                    <div className="flex items-baseline gap-1">
                      <span className="font-mono text-[30px] font-extrabold leading-none tracking-tight tabular-nums text-ink xl:text-[33px]">
                        {card.display}
                      </span>
                      <span className="text-[13px] font-bold text-ink-muted">
                        {card.unit}
                      </span>
                    </div>
                  ) : (
                    <span className="font-mono text-[30px] font-bold leading-none text-edge xl:text-[33px]">
                      —
                    </span>
                  )}
                </div>

                <div>
                  <div className="mb-2.5 h-[6px] w-full overflow-hidden rounded-full bg-[#E5D2B1]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${card.accent}`}
                      style={{ width: `${isSensorError ? 0 : card.barPct}%` }}
                    />
                  </div>
                  <p className="text-[11.5px] leading-snug text-ink-muted">
                    {card.hint}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
