"use client";

import { useEffect, useState } from "react";
import { Radio, Send, Sliders, Trophy } from "lucide-react";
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
import { formatRelativeAge, RISK_STYLES } from "@/components/SensorCards";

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
  const [autoPublish, setAutoPublish] = useState<Record<VirtualZoneId, boolean>>({
    zona_b: false,
    zona_c: false,
  });

  const activeDraft = drafts[targetZone];
  const previewLevel = classifyRiskLevel(activeDraft);
  const previewPriority = computePriorityScore(activeDraft, previewLevel);
  const previewStyle = RISK_STYLES[previewLevel];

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
      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* Left: 3-Zone Priority Ranking */}
      <div className="rounded-2xl border border-line bg-surface p-5 lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-semibold text-slate-100">
              Peringkat Prioritas Penanganan (0–100)
            </h2>
          </div>
          <span className="text-[11px] text-slate-500">
            Bobot: Air 40% · Tanah 30% · Udara 15% · Gas 15%
          </span>
        </div>

        <div className="space-y-3">
          {rankedZones.map((item, idx) => {
            const meta = ZONES.find((z) => z.id === item.zoneId)!;
            const isSelected = selectedZone === item.zoneId;
            const style = item.latest ? RISK_STYLES[item.latest.level] : null;
            const score = item.priority?.score ?? 0;

            return (
              <button
                key={item.zoneId}
                type="button"
                onClick={() => onSelectZone(item.zoneId)}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  isSelected
                    ? "border-emerald-500/50 bg-elevated"
                    : "border-line bg-canvas/55 hover:border-slate-700 hover:bg-elevated/60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                        idx === 0 && item.latest
                          ? "bg-red-500/20 text-red-300 border border-red-500/40"
                          : "bg-elevated text-slate-300 border border-line"
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-100">
                          {meta.name}
                        </span>
                        <span className="rounded bg-elevated px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          {meta.kind}
                        </span>
                        {item.priority?.overridden && (
                          <span className="rounded border border-red-500/40 bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-red-300">
                            Override Api
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {meta.location} ·{" "}
                        {formatRelativeAge(item.latest?.timestamp ?? null, nowMs)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {item.latest && style ? (
                      <span
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${style.badge}`}
                      >
                        L{item.latest.level} · {RISK_META[item.latest.level].label}
                      </span>
                    ) : (
                      <span className="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-slate-500">
                        Menunggu
                      </span>
                    )}
                    <span className="w-12 text-right font-mono text-base font-bold tabular-nums text-slate-100">
                      {item.priority ? score : "—"}
                    </span>
                  </div>
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      style ? style.bar : "bg-slate-700"
                    }`}
                    style={{ width: `${item.priority ? score : 0}%` }}
                  />
                </div>

                {item.latest && item.priority && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="font-mono tabular-nums">
                      Air:{" "}
                      {item.latest.waterCm !== null
                        ? `${item.latest.waterCm.toFixed(1)} cm`
                        : "Err"}{" "}
                      · Tanah:{" "}
                      {item.latest.soilC !== null
                        ? `${item.latest.soilC.toFixed(1)} °C`
                        : "Err"}{" "}
                      · Gas: {item.latest.gasAdc ?? "Err"} · RH:{" "}
                      {item.latest.rh !== null ? `${item.latest.rh}%` : "Err"}
                    </span>
                    <span className="font-mono text-slate-500">
                      Komponen: {item.priority.breakdown.water}/
                      {item.priority.breakdown.soil}/
                      {item.priority.breakdown.air}/
                      {item.priority.breakdown.gas}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Virtual MQTT Simulator (Zona B & C) */}
      <div className="rounded-2xl border border-line bg-surface p-5 lg:col-span-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-semibold text-slate-100">
              Simulator Virtual (Zona B &amp; C)
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
              mqttConnected
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-slate-800 text-slate-400"
            }`}
          >
            <Radio className="h-3 w-3" />
            {mqttConnected ? "EMQX Siap" : "Menunggu EMQX"}
          </span>
        </div>

        {/* Target selector */}
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl border border-line bg-canvas/70 p-1">
          {(["zona_b", "zona_c"] as const).map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setTargetZone(z)}
              className={`flex items-center justify-center gap-2 rounded-lg py-1.5 text-xs font-semibold transition ${
                targetZone === z
                  ? "bg-elevated text-slate-100 shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>{z === "zona_b" ? "Zona B" : "Zona C"}</span>
              {autoPublish[z] && (
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              )}
            </button>
          ))}
        </div>

        {/* Preset buttons */}
        <div className="mb-4">
          <p className="mb-1.5 text-[11px] uppercase tracking-wider text-slate-500">
            Preset Skenario Cepat (Langsung Kirim)
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {([1, 2, 3, 4] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => applyPreset(lvl)}
                className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition hover:brightness-110 ${RISK_STYLES[lvl].badge}`}
              >
                {SIMULATOR_PRESETS[lvl].name}
              </button>
            ))}
          </div>
        </div>

        {/* Sliders */}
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
                <label htmlFor={`sim-${ctrl.key}`} className="text-slate-300">
                  {ctrl.label}
                </label>
                <span className="font-mono font-semibold tabular-nums text-slate-100">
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
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-emerald-400"
              />
            </div>
          ))}
        </div>

        {/* Live preview + Actions */}
        <div className="mt-4 flex items-center justify-between rounded-xl border border-line bg-canvas/70 px-3 py-2 text-xs">
          <span className="text-slate-400">Prediksi firmware:</span>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-md border px-2 py-0.5 font-semibold ${previewStyle.badge}`}
            >
              L{previewLevel} · {RISK_META[previewLevel].label}
            </span>
            <span className="font-mono font-bold tabular-nums text-slate-200">
              {previewPriority.score}/100
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!mqttConnected}
            onClick={() => onPublishVirtual(targetZone, activeDraft)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>
              Kirim ke {targetZone === "zona_b" ? "Zona B" : "Zona C"}
            </span>
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-canvas/70 px-3 py-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={autoPublish[targetZone]}
              onChange={(e) =>
                setAutoPublish((prev) => ({
                  ...prev,
                  [targetZone]: e.target.checked,
                }))
              }
              className="h-3.5 w-3.5 rounded accent-emerald-500"
            />
            <span>Auto 3 dtk</span>
          </label>
        </div>
      </div>
    </section>
  );
}
