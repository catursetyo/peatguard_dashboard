"use client";

import { useEffect, useState, type CSSProperties } from "react";
import {
  classifyRiskLevel,
  computePriorityScore,
  deriveAutoPumpState,
  FIRMWARE_THRESHOLDS,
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

function getSliderFillColor(field: keyof DraftReadings, value: number): string {
  switch (field) {
    case "waterCm":
      if (value > FIRMWARE_THRESHOLDS.waterApiGtCm) return "#DE3522";
      if (value > FIRMWARE_THRESHOLDS.waterSiagaGtCm) return "#F25C2A";
      if (value >= FIRMWARE_THRESHOLDS.waterWaspadaMinCm) return "#FFB33B";
      return "#1B6B93";
    case "soilC":
      if (value >= FIRMWARE_THRESHOLDS.soilApiMinC) return "#DE3522";
      if (value >= 32) return "#F25C2A";
      if (value >= FIRMWARE_THRESHOLDS.soilAmanLtC) return "#FFB33B";
      return "#1B6B93";
    case "gasAdc":
      if (value >= FIRMWARE_THRESHOLDS.gasApiMinAdc) return "#DE3522";
      if (value >= 1000) return "#F25C2A";
      if (value >= 600) return "#FFB33B";
      return "#1B6B93";
    case "airC":
      if (value >= FIRMWARE_THRESHOLDS.airSiagaMinC) return "#DE3522";
      if (value >= 31) return "#F25C2A";
      return "#1B6B93";
    case "rh":
      if (value <= FIRMWARE_THRESHOLDS.rhSiagaMaxPct) return "#DE3522";
      if (value <= FIRMWARE_THRESHOLDS.rhWaspadaMaxPct) return "#F25C2A";
      return "#1B6B93";
  }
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
  const latestTargetPump =
    rankedZones.find((r) => r.zoneId === targetZone)?.latest?.pumpOn ?? false;
  const previewPumpOn = deriveAutoPumpState(
    activeDraft.waterCm,
    previewLevel,
    latestTargetPump
  );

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
      {/* Left: 3-Zone Priority Ranking (Figma 4:2 card-priority-ranking) */}
      <div className="paper-sheet rounded-[18px] p-5 sm:p-6 lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[17px] font-extrabold tracking-tight text-ink">
            Peringkat Prioritas Penanganan
          </h2>
          <span className="text-[12px] text-ink-muted">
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
                className={`w-full rounded-[14px] p-4 text-left transition ${
                  isSelected
                    ? "border-2 border-[#104F73] bg-[#FFF8EC] shadow-[0_4px_12px_rgba(16,79,115,0.12)]"
                    : "paper-well hover:border-[#1B6B93]/55"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] font-mono text-[13.5px] font-extrabold ${
                        idx === 0 && item.latest && item.latest.level >= 3
                          ? "bg-vermilion text-[#FFF5E4] shadow-xs"
                          : "bg-[#104F73] text-[#FFF5E4]"
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-extrabold text-ink">
                        {meta.name}
                        <span className="ml-1.5 font-normal text-ink-muted">
                          · {meta.location}
                        </span>
                      </div>
                      <p
                        className={`text-[12px] ${
                          item.priority?.overridden
                            ? "font-bold text-crimson"
                            : "text-ink-muted"
                        }`}
                      >
                        {formatRelativeAge(item.latest?.timestamp ?? null, nowMs)}
                        {item.priority?.overridden
                          ? " · Prioritas darurat Api Aktif"
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-3">
                    <span
                      className={`text-[13px] font-bold ${
                        palette ? palette.text : "text-ink-muted"
                      }`}
                    >
                      {item.latest
                        ? `Level ${item.latest.level} · ${RISK_META[item.latest.level].label}`
                        : "Menunggu"}
                    </span>
                    <span className="w-10 text-right font-mono text-[22px] font-extrabold leading-none tabular-nums text-ink">
                      {item.priority ? score : "—"}
                    </span>
                  </div>
                </div>

                <div className="mt-3 h-[10px] w-full overflow-hidden rounded-full bg-[#E5D2B1]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      palette ? palette.bar : "bg-edge"
                    }`}
                    style={{ width: `${item.priority ? score : 0}%` }}
                  />
                </div>

                {item.latest && (
                  <p className="mt-2 font-mono text-[11.5px] tabular-nums text-ink-muted">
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
                    {item.latest.pumpOn !== null
                      ? ` · Pompa ${item.latest.pumpOn ? "ON" : "OFF"}`
                      : ""}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Virtual MQTT Simulator (Figma 4:2 card-virtual-simulator) */}
      <div className="paper-sheet rounded-[18px] p-5 sm:p-6 lg:col-span-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[17px] font-extrabold tracking-tight text-ink">
            Simulator Virtual
          </h2>
          <span className="text-[12px] text-ink-muted">
            Publish MQTT · Zona B &amp; C
          </span>
        </div>

        <div className="paper-well mb-4 grid grid-cols-2 gap-1.5 rounded-[12px] p-1">
          {(["zona_b", "zona_c"] as const).map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setTargetZone(z)}
              className={`flex items-center justify-center gap-2 rounded-[9px] py-2 text-[12.5px] font-bold transition ${
                targetZone === z
                  ? "bg-[#104F73] text-[#FDF6E9] shadow-xs"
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
          <p className="mb-2 text-[12px] font-bold text-ink-muted">
            Skenario Cepat
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {([1, 2, 3, 4] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => applyPreset(lvl)}
                className={`paper-btn rounded-[11px] border-b-[3px] px-2 py-2 text-[12px] font-bold shadow-xs ${RISK_PALETTE[lvl].btn}`}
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
                min: 2,
                max: 45,
                step: 0.5,
                unit: "cm",
                format: (v: number) => v.toFixed(1),
              },
              {
                key: "soilC",
                label: "Suhu Tanah",
                min: 18,
                max: 60,
                step: 0.5,
                unit: "°C",
                format: (v: number) => v.toFixed(1),
              },
              {
                key: "gasAdc",
                label: "Gas MQ-2",
                min: 0,
                max: 4095,
                step: 25,
                unit: "ADC",
                format: (v: number) => String(Math.round(v)),
              },
              {
                key: "airC",
                label: "Suhu Udara",
                min: 22,
                max: 45,
                step: 0.5,
                unit: "°C",
                format: (v: number) => v.toFixed(1),
              },
              {
                key: "rh",
                label: "Kelembapan",
                min: 15,
                max: 95,
                step: 1,
                unit: "%",
                format: (v: number) => String(Math.round(v)),
              },
            ] as const
          ).map((ctrl) => {
            const val = activeDraft[ctrl.key];
            const pct = Math.max(
              0,
              Math.min(100, ((val - ctrl.min) / (ctrl.max - ctrl.min)) * 100)
            );
            const fillColor = getSliderFillColor(ctrl.key, val);

            return (
              <div key={ctrl.key}>
                <div className="mb-1 flex items-center justify-between text-[12px]">
                  <label
                    htmlFor={`sim-${ctrl.key}`}
                    className="font-bold text-ink"
                  >
                    {ctrl.label}
                  </label>
                  <span className="font-mono font-bold tabular-nums text-ink">
                    {ctrl.format(val)} {ctrl.unit}
                  </span>
                </div>
                <input
                  id={`sim-${ctrl.key}`}
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  step={ctrl.step}
                  value={val}
                  onChange={(e) => updateField(ctrl.key, Number(e.target.value))}
                  style={
                    {
                      "--range-pct": `${pct}%`,
                      "--range-fill": fillColor,
                    } as CSSProperties
                  }
                  className="paper-range w-full"
                />
              </div>
            );
          })}
        </div>

        <div className="paper-well mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] px-3.5 py-2.5 text-[12.5px]">
          <span className="font-bold text-ink-muted">Klasifikasi:</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-bold">
            <span className={previewPalette.text}>
              Level {previewLevel} · {RISK_META[previewLevel].label}
            </span>
            <span className="font-mono text-ink">
              ({previewPriority.score}/100)
            </span>
            <span className="text-ink-muted">·</span>
            <span
              className={`font-mono text-[12px] ${
                previewPumpOn ? "text-ocean" : "text-ink-muted"
              }`}
            >
              Pompa {previewPumpOn ? "ON" : "OFF"}
            </span>
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!mqttConnected}
            onClick={() => onPublishVirtual(targetZone, activeDraft)}
            className="paper-btn flex-1 rounded-[12px] border-b-[4px] border-[#07273B] bg-gradient-to-b from-[#176188] to-[#104F73] px-4 py-2.5 text-[13px] font-bold text-[#FDF6E9] shadow-[0_4px_10px_rgba(7,39,59,0.22)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Kirim ke {targetZone === "zona_b" ? "Zona B" : "Zona C"}
          </button>

          <label className="paper-well inline-flex cursor-pointer items-center gap-2 rounded-[12px] px-3.5 py-2.5 text-[12px] font-bold text-ink">
            <input
              type="checkbox"
              checked={autoPublish[targetZone]}
              onChange={(e) =>
                setAutoPublish((prev) => ({
                  ...prev,
                  [targetZone]: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded accent-[#DE3522]"
            />
            <span>Auto 3 dtk</span>
          </label>
        </div>
      </div>
    </section>
  );
}
