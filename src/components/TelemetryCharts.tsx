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
import { RefreshCw } from "lucide-react";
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

function PaperTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  return (
    <div className="paper-sheet rounded-xl px-3.5 py-2.5 text-xs">
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-edge pb-1">
        <span className="font-mono font-semibold text-ink">
          {row?.fullTime}
        </span>
        <span className="text-[11px] text-ink-muted">{row?.source}</span>
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={entry.name}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-ink-muted">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-bold tabular-nums text-ink">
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-cream">
            Grafik Telemetri · {zone.name}
          </h2>
          <p className="text-xs text-mist/85">
            {supportsHistory
              ? `Stream real-time EMQX dan histori ThingSpeak Channel ${channelId}`
              : "Stream real-time EMQX dari simulator virtual"}
          </p>
        </div>

        {supportsHistory && (
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Mode sumber grafik"
              className="inline-flex rounded-xl border border-mist/25 bg-ocean p-1 text-xs shadow-sm"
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
                  className={`rounded-lg px-3 py-1 font-semibold transition ${
                    activeMode === tab.id
                      ? "bg-cream text-ink shadow-sm"
                      : "text-cream/80 hover:text-cream"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onRefreshHistory}
              disabled={historyLoading}
              className="paper-btn inline-flex items-center gap-1.5 rounded-xl border-b-2 border-ocean-deep bg-cerulean px-3 py-1.5 text-xs font-semibold text-cream hover:bg-sky-cut disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${historyLoading ? "animate-spin" : ""}`}
              />
              <span>Muat Ulang</span>
            </button>
          </div>
        )}
      </div>

      {supportsHistory && historyError && (
        <div className="rounded-xl border-l-4 border-marigold bg-cream/95 px-4 py-2.5 text-xs font-medium text-ink shadow-md">
          {historyError}
        </div>
      )}

      {chartData.length === 0 ? (
        <div className="paper-sheet flex h-60 flex-col items-center justify-center rounded-2xl px-6 text-center">
          <p className="text-sm font-bold text-ink">
            Belum ada data grafik untuk {zone.name}
          </p>
          <p className="mt-1 max-w-md text-xs text-ink-muted">
            {zone.kind === "fisik"
              ? "Nyalakan ESP32 Zona A untuk melihat grafik real-time, atau lengkapi Read API Key ThingSpeak untuk memuat histori."
              : "Kirim data uji dari panel Simulator Virtual di bawah untuk memunculkan grafik."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="paper-sheet rounded-2xl p-5">
            <div className="mb-3">
              <h3 className="text-sm font-bold text-ink">
                Muka Air &amp; Suhu Bawah Tanah
              </h3>
              <p className="text-xs text-ink-muted">
                Garis batas: Siaga 40 cm · Api Aktif 45 °C
              </p>
            </div>

            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid stroke="#E5D1B0" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="timeLabel"
                    stroke="#4B6475"
                    fontSize={11}
                    minTickGap={28}
                  />
                  <YAxis
                    yAxisId="water"
                    stroke="#104F73"
                    fontSize={11}
                    unit=" cm"
                  />
                  <YAxis
                    yAxisId="soil"
                    orientation="right"
                    stroke="#DE3522"
                    fontSize={11}
                    unit="°C"
                  />
                  <Tooltip content={<PaperTooltip />} />
                  <Legend wrapperStyle={{ fontSize: "12px", color: "#0B2D42" }} />
                  <ReferenceLine
                    yAxisId="water"
                    y={FIRMWARE_THRESHOLDS.waterSiagaGtCm}
                    stroke="#1B6B93"
                    strokeOpacity={0.55}
                    strokeDasharray="4 4"
                  />
                  <ReferenceLine
                    yAxisId="soil"
                    y={FIRMWARE_THRESHOLDS.soilApiMinC}
                    stroke="#DE3522"
                    strokeOpacity={0.6}
                    strokeDasharray="4 4"
                  />
                  <Line
                    yAxisId="water"
                    type="monotone"
                    dataKey="waterCm"
                    name="Muka Air (cm)"
                    stroke="#104F73"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                  <Line
                    yAxisId="soil"
                    type="monotone"
                    dataKey="soilC"
                    name="Suhu Tanah (°C)"
                    stroke="#DE3522"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="paper-sheet rounded-2xl p-5">
            <div className="mb-3">
              <h3 className="text-sm font-bold text-ink">
                Gas/Asap &amp; Kondisi Atmosfer
              </h3>
              <p className="text-xs text-ink-muted">
                Garis batas: Api Aktif 220 ADC
              </p>
            </div>

            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid stroke="#E5D1B0" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="timeLabel"
                    stroke="#4B6475"
                    fontSize={11}
                    minTickGap={28}
                  />
                  <YAxis yAxisId="gas" stroke="#B82019" fontSize={11} />
                  <YAxis
                    yAxisId="atmo"
                    orientation="right"
                    stroke="#1B6B93"
                    fontSize={11}
                    domain={[0, 100]}
                  />
                  <Tooltip content={<PaperTooltip />} />
                  <Legend wrapperStyle={{ fontSize: "12px", color: "#0B2D42" }} />
                  <ReferenceLine
                    yAxisId="gas"
                    y={FIRMWARE_THRESHOLDS.gasApiMinAdc}
                    stroke="#B82019"
                    strokeOpacity={0.6}
                    strokeDasharray="4 4"
                  />
                  <Line
                    yAxisId="gas"
                    type="monotone"
                    dataKey="gasAdc"
                    name="Gas MQ-2 (ADC)"
                    stroke="#B82019"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                  <Line
                    yAxisId="atmo"
                    type="monotone"
                    dataKey="rh"
                    name="Kelembapan (%RH)"
                    stroke="#1B6B93"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                  <Line
                    yAxisId="atmo"
                    type="monotone"
                    dataKey="airC"
                    name="Suhu Udara (°C)"
                    stroke="#F25C2A"
                    strokeWidth={2.5}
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
