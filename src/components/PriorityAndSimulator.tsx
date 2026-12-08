"use client";

import { useEffect, useState } from "react";
import {
  classifyRiskLevel,
  computePriorityScore,
  RISK_META,
  SIMULATOR_PRESETS,
  ZONES,
  type PriorityResult,
  type RiskLevel,
  type TelemetryPoint,
  type ZoneId,
} from "@/lib/telemetry";
import { formatRelativeAge, RISK_PALETTE } from "@/components/SensorCards";

export interface RankedZone {
  zoneId: ZoneId;
  latest: TelemetryPoint | null;
  priority: PriorityResult | null;
}

type VirtualZoneId = "zona_b" | "zona_c";

interface DraftReadings {
  waterCm: number;
  soilC: number;
  gasAdc: number;
  airC: number;
  rh: number;
}

interface PriorityAndSimulatorProps {
  rankedZones: RankedZone[];
  selectedZone: ZoneId;
  onSelectZone: (zone: ZoneId) => void;
  mqttConnected: boolean;
  onPublishVirtual: (zone: VirtualZoneId, readings: DraftReadings) => void;
  nowMs: number;
}

export function PriorityAndSimulator({
  rankedZones,
  selectedZone,
  onSelectZone,
  mqttConnected,
  onPublishVirtual,
  nowMs,
}: PriorityAndSimulatorProps) {
  const [targetZone, setTargetZone] = useState<VirtualZoneId>("zona_b");
  const [drafts, setDrafts] = useState<Record<VirtualZoneId, DraftReadings>>({
    zona_b: { ...SIMULATOR_PRESETS[2].readings },
    zona_c: { ...SIMULATOR_PRESETS[1].readings },
  });
  const [autoPublish, setAutoPublish] = useState<
    Record<VirtualZoneId, boolean>
  >({
    zona_b: false,
    zona_c: false,
  });

  const activeDraft = drafts[targetZone];
  const previewLevel = classifyRiskLevel(activeDraft);
  const previewPriority = computePriorityScore(activeDraft, previewLevel);
  const previewPalette = RISK_PALETTE[previewLevel];

  useEffect(() => {
    if (!mqttConnected) return;
    const activeTargets = (["zona_b", "zona_c"] as const).filter(
      (z) => autoPublish[z]
    );
    if (activeTargets.length === 0) return;

    const timer = setInterval(() => {
      for (const z of activeTargets) {
        onPublishVirtual(z, drafts[z]);
      }
    }, 3000);

    return () => clearInterval(timer);
  }, [autoPublish, drafts, mqttConnected, onPublishVirtual]);

  function updateField(field: keyof DraftReadings, value: number) {
    setDrafts((prev) => ({
      ...prev,
      [targetZone]: { ...prev[targetZone], [field]: value },
    }));
  }

  function applyPreset(level: RiskLevel) {
    const preset = { ...SIMULATOR_PRESETS[level].readings };
    setDrafts((prev) => ({ ...prev, [targetZone]: preset }));
    if (mqttConnected) {
      onPublishVirtual(targetZone, preset);
    }
  }

  return (
    <section
      aria-label="Peringkat Prioritas dan Simulator Virtual"
      className="grid grid-cols-1 gap-5 lg:grid-cols-12"
    >
      {/* Left: 3-Zone Priority Ranking */}
      <div className="paper-sheet rounded-2xl p-5 sm:p-6 lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-extrabold tracking-tight text-ink">
            Peringkat Prioritas Penanganan
          </h2>
          <span className="text-xs text-ink-muted">
            Air 40% · Tanah 30% · Udara 15% · Gas 15%
          </span>
        </div>

        <div className="space-y-3">
          {rankedZones.map((item, idx) => {
            const meta = ZONES.find((z) => z.id === item.zoneId)!;
            const isSelected = selectedZone === item.zoneId;
            const palette = item.latest ? RISK_PALETTE[item.latest.level] : null;
            const score = item.priority?.score ?? 0;

            return (
              <button
                key={item.zoneId}
                type="button"
                onClick={() => onSelectZone(item.zoneId)}
                className={`w-full rounded-xl p-4 text-left transition ${
                  isSelected
                    ? "border-2 border-ocean bg-cream shadow-md"
                    : "paper-well hover:border-cerulean/50"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-extrabold ${
                        idx === 0 && item.latest && item.latest.level >= 3
                          ? "bg-vermilion text-cream shadow-sm"
                          : "bg-ocean text-cream"
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-ink">
                        {meta.name}
                        <span className="ml-1.5 font-normal text-ink-muted">
                          · {meta.location}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted">
                        {formatRelativeAge(item.latest?.timestamp ?? null, nowMs)}
                        {item.priority?.overridden
                          ? " · Prioritas darurat Api Aktif"
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-3">
                    <span
                      className={`text-xs font-bold ${
                        palette ? palette.text : "text-ink-muted"
                      }`}
                    >
                      {item.latest
                        ? `Level ${item.latest.level} · ${RISK_META[item.latest.level].label}`
                        : "Menunggu"}
                    </span>
                    <span className="w-10 text-right font-mono text-lg font-extrabold tabular-nums text-ink">
                      {item.priority ? score : "—"}
                    </span>
                  </div>
                </div>

                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-edge/65">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      palette ? palette.bar : "bg-edge"
                    }`}
                    style={{ width: `${item.priority ? score : 0}%` }}
                  />
                </div>

                {item.latest && (
                  <p className="mt-2 font-mono text-[11px] tabular-nums text-ink-muted">
                    Air{" "}
                    {item.latest.waterCm !== null
                      ? `${item.latest.waterCm.toFixed(1)} cm`
                      : "Err"}{" "}
                    · Tanah{" "}
                    {item.latest.soilC !== null
                      ? `${item.latest.soilC.toFixed(1)} °C`
                      : "Err"}{" "}
                    · Gas {item.latest.gasAdc ?? "Err"} · RH{" "}
                    {item.latest.rh !== null ? `${item.latest.rh}%` : "Err"}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Virtual MQTT Simulator (Zona B & C) */}
      <div className="paper-sheet rounded-2xl p-5 sm:p-6 lg:col-span-5">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="text-base font-extrabold tracking-tight text-ink">
            Simulator Virtual
          </h2>
          <span className="text-xs text-ink-muted">
            Publish MQTT · Zona B &amp; C
          </span>
        </div>

        <div className="paper-well mb-4 grid grid-cols-2 gap-1.5 rounded-xl p-1">
          {(["zona_b", "zona_c"] as const).map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setTargetZone(z)}
              className={`flex items-center justify-center gap-2 rounded-lg py-1.5 text-xs font-bold transition ${
                targetZone === z
                  ? "bg-ocean text-cream shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <span>{z === "zona_b" ? "Zona B" : "Zona C"}</span>
              {autoPublish[z] && (
                <span className="h-2 w-2 animate-pulse rounded-full bg-marigold" />
              )}
            </button>
          ))}
        </div>

        <div className="mb-4">
          <p className="mb-2 text-xs font-semibold text-ink-muted">
            Skenario Cepat
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {([1, 2, 3, 4] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => applyPreset(lvl)}
                className={`paper-btn rounded-xl border-b-[3px] px-2 py-2 text-xs font-bold shadow-sm ${RISK_PALETTE[lvl].btn}`}
              >
                {SIMULATOR_PRESETS[lvl].name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {(
            [
              {
                key: "waterCm",
                label: "Muka Air",
                min: 0,
                max: 60,
                step: 0.5,
                unit: "cm",
              },
              {
                key: "soilC",
                label: "Suhu Tanah",
                min: 18,
                max: 65,
                step: 0.5,
                unit: "°C",
              },
              {
                key: "gasAdc",
                label: "Gas MQ-2",
                min: 20,
                max: 600,
                step: 5,
                unit: "ADC",
              },
              {
                key: "airC",
                label: "Suhu Udara",
                min: 22,
                max: 45,
                step: 0.5,
                unit: "°C",
              },
              {
                key: "rh",
                label: "Kelembapan",
                min: 15,
                max: 95,
                step: 1,
                unit: "%",
              },
            ] as const
          ).map((ctrl) => (
            <div key={ctrl.key}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label
                  htmlFor={`sim-${ctrl.key}`}
                  className="font-medium text-ink"
                >
                  {ctrl.label}
                </label>
                <span className="font-mono font-bold tabular-nums text-ink">
                  {activeDraft[ctrl.key]} {ctrl.unit}
                </span>
              </div>
              <input
                id={`sim-${ctrl.key}`}
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step}
                value={activeDraft[ctrl.key]}
                onChange={(e) => updateField(ctrl.key, Number(e.target.value))}
                className="paper-range w-full"
              />
            </div>
          ))}
        </div>

        <div className="paper-well mt-4 flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs">
          <span className="text-ink-muted">Klasifikasi:</span>
          <span className={`font-bold ${previewPalette.text}`}>
            Level {previewLevel} · {RISK_META[previewLevel].label}{" "}
            <span className="font-mono text-ink">
              ({previewPriority.score}/100)
            </span>
          </span>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!mqttConnected}
            onClick={() => onPublishVirtual(targetZone, activeDraft)}
            className="paper-btn flex-1 rounded-xl border-b-[3px] border-ocean-deep bg-ocean px-4 py-2.5 text-xs font-bold text-cream shadow-sm hover:bg-cerulean disabled:cursor-not-allowed disabled:opacity-50"
          >
            Kirim ke {targetZone === "zona_b" ? "Zona B" : "Zona C"}
          </button>

          <label className="paper-well inline-flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-ink">
            <input
              type="checkbox"
              checked={autoPublish[targetZone]}
              onChange={(e) =>
                setAutoPublish((prev) => ({
                  ...prev,
                  [targetZone]: e.target.checked,
                }))
              }
              className="h-3.5 w-3.5 rounded accent-vermilion"
            />
            <span>Auto 3 dtk</span>
          </label>
        </div>
      </div>
    </section>
  );
}
