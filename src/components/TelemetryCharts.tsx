"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RefreshCw, AlertCircle, Activity } from "lucide-react";
import {
  FIRMWARE_THRESHOLDS,
  mergeTelemetrySeries,
  type TelemetryPoint,
  type ZoneMeta,
} from "@/lib/telemetry";

type ChartMode = "combined" | "live" | "history";

interface ChartDatum {
  timeLabel: string;
  fullTime: string;
  source: string;
  waterCm: number | null;
  soilC: number | null;
  gasAdc: number | null;
  airC: number | null;
  rh: number | null;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number | null;
  color?: string;
  payload?: ChartDatum;
}

function DarkTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-line bg-canvas/95 px-3.5 py-2.5 text-xs shadow-xl">
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-line pb-1">
        <span className="font-mono text-slate-200">{row?.fullTime}</span>
        <span className="text-[10px] uppercase tracking-wider text-slate-500">
          {row?.source}
        </span>
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={entry.name}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold tabular-nums text-slate-100">
              {entry.value === null || entry.value === undefined
                ? "Error"
                : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatTimeShort(ts: number): string {
  return new Date(ts).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

interface TelemetryChartsProps {
  zone: ZoneMeta;
  liveSeries: TelemetryPoint[];
  historySeries: TelemetryPoint[];
  historyLoading: boolean;
  historyError: string | null;
  onRefreshHistory: () => void;
  channelId: string;
}

export function TelemetryCharts({
  zone,
  liveSeries,
  historySeries,
  historyLoading,
  historyError,
  onRefreshHistory,
  channelId,
}: TelemetryChartsProps) {
  const [mode, setMode] = useState<ChartMode>("combined");
  const supportsHistory = zone.id === "zona_a";
  const activeMode: ChartMode = supportsHistory ? mode : "live";

  const chartData = useMemo<ChartDatum[]>(() => {
    const selected: TelemetryPoint[] =
      activeMode === "history"
        ? historySeries
        : activeMode === "live"
          ? liveSeries
          : mergeTelemetrySeries(historySeries, liveSeries, 120);

    return selected.map((pt) => ({
      timeLabel: formatTimeShort(pt.timestamp),
      fullTime: new Date(pt.timestamp).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      source: pt.source === "mqtt" ? "EMQX Live" : "ThingSpeak",
      waterCm: pt.waterCm,
      soilC: pt.soilC,
      gasAdc: pt.gasAdc,
      airC: pt.airC,
      rh: pt.rh,
    }));
  }, [activeMode, historySeries, liveSeries]);

  return (
    <section aria-label="Grafik Telemetri Sensor" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Grafik Telemetri · {zone.name}
          </h2>
          <p className="text-xs text-slate-400">
            {supportsHistory
              ? `Gabungan stream real-time EMQX (3 dtk) dan histori ThingSpeak Channel ${channelId}`
              : "Stream real-time EMQX dari simulator virtual"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {supportsHistory && (
            <div
              role="group"
              aria-label="Mode sumber grafik"
              className="inline-flex rounded-xl border border-line bg-surface p-1 text-xs"
            >
              {(
                [
                  { id: "combined", label: "Gabungan" },
                  { id: "live", label: "Live EMQX" },
                  { id: "history", label: "ThingSpeak" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    activeMode === tab.id
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {supportsHistory && (
            <button
              type="button"
              onClick={onRefreshHistory}
              disabled={historyLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-elevated disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${historyLoading ? "animate-spin" : ""}`}
              />
              <span>Muat Histori</span>
            </button>
          )}
        </div>
      </div>

      {supportsHistory && historyError && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{historyError}</span>
        </div>
      )}

      {chartData.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/50 px-6 text-center">
          <Activity className="mb-3 h-7 w-7 text-slate-600" />
          <p className="text-sm font-medium text-slate-300">
            Belum ada titik data untuk {zone.name}
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            {zone.kind === "fisik"
              ? "Nyalakan ESP32 Zona A untuk melihat grafik real-time, atau klik Muat Histori untuk mengambil catatan ThingSpeak."
              : "Gunakan panel Simulator Virtual di bawah untuk mengirim data uji ke EMQX."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Muka Air &amp; Suhu Bawah Tanah
                </h3>
                <p className="text-[11px] text-slate-500">
                  Garis putus: batas Siaga (40 cm) &amp; Api Aktif (45 °C)
                </p>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                {chartData.length} titik
              </span>
            </div>

            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="timeLabel"
                    stroke="#64748b"
                    fontSize={11}
                    minTickGap={28}
                  />
                  <YAxis
                    yAxisId="water"
                    stroke="#38bdf8"
                    fontSize={11}
                    unit=" cm"
                  />
                  <YAxis
                    yAxisId="soil"
                    orientation="right"
                    stroke="#fb923c"
                    fontSize={11}
                    unit="°C"
                  />
                  <Tooltip content={<DarkTooltip />} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <ReferenceLine
                    yAxisId="water"
                    y={FIRMWARE_THRESHOLDS.waterSiagaGtCm}
                    stroke="#38bdf8"
                    strokeOpacity={0.45}
                    strokeDasharray="4 4"
                  />
                  <ReferenceLine
                    yAxisId="soil"
                    y={FIRMWARE_THRESHOLDS.soilApiMinC}
                    stroke="#ef4444"
                    strokeOpacity={0.55}
                    strokeDasharray="4 4"
                  />
                  <Line
                    yAxisId="water"
                    type="monotone"
                    dataKey="waterCm"
                    name="Muka Air (cm)"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                  <Line
                    yAxisId="soil"
                    type="monotone"
                    dataKey="soilC"
                    name="Suhu Tanah (°C)"
                    stroke="#fb923c"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Gas/Asap &amp; Kondisi Atmosfer
                </h3>
                <p className="text-[11px] text-slate-500">
                  Garis putus: ambang asap Api Aktif (220 ADC)
                </p>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                {chartData.length} titik
              </span>
            </div>

            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="timeLabel"
                    stroke="#64748b"
                    fontSize={11}
                    minTickGap={28}
                  />
                  <YAxis yAxisId="gas" stroke="#f43f5e" fontSize={11} />
                  <YAxis
                    yAxisId="atmo"
                    orientation="right"
                    stroke="#34d399"
                    fontSize={11}
                    domain={[0, 100]}
                  />
                  <Tooltip content={<DarkTooltip />} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <ReferenceLine
                    yAxisId="gas"
                    y={FIRMWARE_THRESHOLDS.gasApiMinAdc}
                    stroke="#f43f5e"
                    strokeOpacity={0.55}
                    strokeDasharray="4 4"
                  />
                  <Line
                    yAxisId="gas"
                    type="monotone"
                    dataKey="gasAdc"
                    name="Gas MQ-2 (ADC)"
                    stroke="#f43f5e"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                  <Line
                    yAxisId="atmo"
                    type="monotone"
                    dataKey="rh"
                    name="Kelembapan (%RH)"
                    stroke="#34d399"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                  <Line
                    yAxisId="atmo"
                    type="monotone"
                    dataKey="airC"
                    name="Suhu Udara (°C)"
                    stroke="#facc15"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
