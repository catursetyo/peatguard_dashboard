"use client";

import { useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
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
  pumpLabel: string | null;
  waterCm: number | null;
  soilC: number | null;
  gasAdc: number | null;
  airC: number | null;
  rh: number | null;
}

interface TooltipPayloadItem {
  name?: string;
  dataKey?: string;
  value?: number | null;
  color?: string;
  payload?: ChartDatum;
}

const TOOLTIP_UNITS: Record<string, string> = {
  waterCm: " cm",
  soilC: " °C",
  gasAdc: " ADC",
  rh: "%",
  airC: " °C",
};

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
    <div className="rounded-[12px] border border-[#DFC59B] border-b-[3px] border-b-[#D5B585] bg-[#FFF8EC]/98 px-3.5 py-2.5 text-xs shadow-[0_8px_18px_rgba(92,62,28,0.18)]">
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-[#E7D3B3] pb-1">
        <span className="font-mono text-[11px] font-bold text-ink">
          {row?.fullTime}
        </span>
        <span className="text-[10.5px] font-bold text-ink-muted">
          {row?.source}
          {row?.pumpLabel ? ` · ${row.pumpLabel}` : ""}
        </span>
      </div>
      <div className="space-y-1">
        {payload.map((entry) => {
          const unit = entry.dataKey ? (TOOLTIP_UNITS[entry.dataKey] ?? "") : "";
          const isHot =
            (entry.dataKey === "waterCm" &&
              typeof entry.value === "number" &&
              entry.value > FIRMWARE_THRESHOLDS.waterApiGtCm) ||
            (entry.dataKey === "soilC" &&
              typeof entry.value === "number" &&
              entry.value >= FIRMWARE_THRESHOLDS.soilApiMinC) ||
            (entry.dataKey === "gasAdc" &&
              typeof entry.value === "number" &&
              entry.value >= FIRMWARE_THRESHOLDS.gasApiMinAdc);

          return (
            <div
              key={entry.name}
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 text-[11.5px] text-ink-muted">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}
              </span>
              <span
                className={`font-mono text-[11.5px] font-bold tabular-nums ${
                  isHot ? "text-crimson" : "text-ink"
                }`}
              >
                {entry.value === null || entry.value === undefined
                  ? "Error"
                  : `${entry.value}${unit}`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface PillLabelProps {
  viewBox?: { x?: number; y?: number; width?: number };
  text: string;
  fill: string;
  width: number;
  dx?: number;
  dy?: number;
  align?: "left" | "right";
}

function ThresholdPillLabel({
  viewBox,
  text,
  fill,
  width,
  dx = 6,
  dy = -20,
  align = "left",
}: PillLabelProps) {
  const vx = viewBox?.x ?? 0;
  const vy = viewBox?.y ?? 0;
  const vw = viewBox?.width ?? 0;
  const x = align === "right" ? vx + vw - width - dx : vx + dx;
  const y = vy + dy;

  return (
    <g>
      <rect x={x} y={y} width={width} height={17} rx={5} fill={fill} />
      <text
        x={x + width / 2}
        y={y + 11.5}
        textAnchor="middle"
        fill="#FFF5E4"
        fontSize={9.5}
        fontWeight={700}
      >
        {text}
      </text>
    </g>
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
      pumpLabel:
        pt.pumpOn === null ? null : pt.pumpOn ? "Pompa ON" : "Pompa OFF",
      waterCm: pt.waterCm,
      soilC: pt.soilC,
      gasAdc: pt.gasAdc,
      airC: pt.airC,
      rh: pt.rh,
    }));
  }, [activeMode, historySeries, liveSeries]);

  return (
    <section aria-label="Grafik Telemetri Sensor" className="space-y-4">
      {/* Dark ink header on warm cream canvas (Figma 4:2 charts-header) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[19px] font-extrabold tracking-tight text-ink">
            Grafik Telemetri · {zone.name}
          </h2>
          <p className="text-[12.5px] text-ink-muted">
            {supportsHistory
              ? `Stream real-time EMQX dan histori ThingSpeak Channel ${channelId}`
              : "Stream real-time EMQX dari simulator virtual"}
          </p>
        </div>

        {supportsHistory && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Mode sumber grafik"
              className="inline-flex rounded-[12px] border border-[#1B6B93]/40 bg-[#0C3B57] p-1 text-[12px] shadow-sm"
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
                  className={`rounded-[8px] px-3 py-1 font-bold transition ${
                    activeMode === tab.id
                      ? "bg-[#FFF8EC] text-[#0B354E] shadow-xs"
                      : "text-[#D4EBF4] hover:text-[#FFF8EC]"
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
              className="paper-btn inline-flex items-center gap-1.5 rounded-[12px] border-b-[3px] border-[#0D3C57] bg-gradient-to-b from-[#237BA3] to-[#1B6B93] px-3.5 py-2 text-[12px] font-bold text-[#FDF6E9] shadow-sm hover:brightness-105 disabled:opacity-60"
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
        <div className="rounded-[14px] border border-[#E5CCA4] border-l-4 border-l-marigold bg-[#FFF8EC] px-4 py-2.5 text-xs font-medium text-ink shadow-xs">
          {historyError}
        </div>
      )}

      {chartData.length === 0 ? (
        <div className="paper-sheet flex h-60 flex-col items-center justify-center rounded-[18px] px-6 text-center">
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
          {/* Chart 1: Muka Air & Suhu Bawah Tanah */}
          <div className="paper-sheet rounded-[18px] p-4 sm:p-5">
            <div>
              <h3 className="text-[15px] font-extrabold text-ink">
                Muka Air &amp; Suhu Bawah Tanah
              </h3>
              <p className="mt-0.5 text-[12px] text-ink-muted">
                Garis batas: Siaga {FIRMWARE_THRESHOLDS.waterSiagaGtCm} cm · Api
                Aktif {FIRMWARE_THRESHOLDS.waterApiGtCm} cm /{" "}
                {FIRMWARE_THRESHOLDS.soilApiMinC} °C
              </p>
            </div>

            <div className="paper-well mt-3.5 rounded-[14px] px-1.5 pb-2 pt-3 sm:px-2.5">
              <div className="h-[248px] w-full min-w-0 sm:h-[260px]">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 14, right: 6, left: -4, bottom: 6 }}
                  >
                    <defs>
                      <linearGradient id="pgWaterArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#104F73" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#104F73" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="pgSoilArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#DE3522" stopOpacity={0.2} />
                        <stop offset="100%" stopColor="#DE3522" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="#DFC79F"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="timeLabel"
                      stroke="#556B7A"
                      tick={{
                        fill: "#556B7A",
                        fontSize: 10.5,
                        fontFamily: "var(--font-mono)",
                      }}
                      axisLine={false}
                      tickLine={false}
                      dy={6}
                      minTickGap={28}
                    />
                    <YAxis
                      yAxisId="water"
                      stroke="#104F73"
                      width={46}
                      domain={[
                        0,
                        (dataMax: number) =>
                          Math.max(36, Math.ceil(dataMax * 1.15)),
                      ]}
                      tick={{
                        fill: "#104F73",
                        fontSize: 10.5,
                        fontWeight: 700,
                        fontFamily: "var(--font-mono)",
                      }}
                      axisLine={false}
                      tickLine={false}
                      unit="cm"
                    />
                    <YAxis
                      yAxisId="soil"
                      orientation="right"
                      stroke="#DE3522"
                      width={44}
                      domain={[
                        0,
                        (dataMax: number) =>
                          Math.max(48, Math.ceil(dataMax * 1.15)),
                      ]}
                      tick={{
                        fill: "#DE3522",
                        fontSize: 10.5,
                        fontWeight: 700,
                        fontFamily: "var(--font-mono)",
                      }}
                      axisLine={false}
                      tickLine={false}
                      unit="°C"
                    />
                    <Tooltip content={<PaperTooltip />} />
                    <ReferenceLine
                      yAxisId="water"
                      y={FIRMWARE_THRESHOLDS.waterSiagaGtCm}
                      stroke="#1B6B93"
                      strokeOpacity={0.65}
                      strokeDasharray="4 4"
                      label={
                        <ThresholdPillLabel
                          text={`Siaga ${FIRMWARE_THRESHOLDS.waterSiagaGtCm} cm`}
                          fill="#1B6B93"
                          width={74}
                          dx={6}
                          dy={5}
                        />
                      }
                    />
                    <ReferenceLine
                      yAxisId="water"
                      y={FIRMWARE_THRESHOLDS.waterApiGtCm}
                      stroke="#F25C2A"
                      strokeOpacity={0.7}
                      strokeDasharray="4 4"
                      label={
                        <ThresholdPillLabel
                          text={`Api ${FIRMWARE_THRESHOLDS.waterApiGtCm} cm`}
                          fill="#F25C2A"
                          width={64}
                          dx={6}
                          dy={-20}
                        />
                      }
                    />
                    <ReferenceLine
                      yAxisId="soil"
                      y={FIRMWARE_THRESHOLDS.soilApiMinC}
                      stroke="#DE3522"
                      strokeOpacity={0.7}
                      strokeDasharray="4 4"
                      label={
                        <ThresholdPillLabel
                          text={`Api ${FIRMWARE_THRESHOLDS.soilApiMinC} °C`}
                          fill="#DE3522"
                          width={64}
                          align="right"
                          dx={6}
                          dy={-20}
                        />
                      }
                    />
                    <Area
                      yAxisId="water"
                      type="monotone"
                      dataKey="waterCm"
                      name="Muka Air"
                      stroke="#104F73"
                      strokeWidth={2.5}
                      fill="url(#pgWaterArea)"
                      dot={false}
                      activeDot={{
                        r: 5,
                        fill: "#104F73",
                        stroke: "#FFF8EC",
                        strokeWidth: 2,
                      }}
                      isAnimationActive={false}
                      connectNulls={false}
                    />
                    <Area
                      yAxisId="soil"
                      type="monotone"
                      dataKey="soilC"
                      name="Suhu Tanah"
                      stroke="#DE3522"
                      strokeWidth={2.5}
                      fill="url(#pgSoilArea)"
                      dot={false}
                      activeDot={{
                        r: 5,
                        fill: "#DE3522",
                        stroke: "#FFF8EC",
                        strokeWidth: 2,
                      }}
                      isAnimationActive={false}
                      connectNulls={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[12px] font-bold text-ink">
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#104F73]" />
                Muka Air (cm)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#DE3522]" />
                Suhu Tanah (°C)
              </span>
            </div>
          </div>

          {/* Chart 2: Gas/Asap & Kondisi Atmosfer */}
          <div className="paper-sheet rounded-[18px] p-4 sm:p-5">
            <div>
              <h3 className="text-[15px] font-extrabold text-ink">
                Gas/Asap &amp; Kondisi Atmosfer
              </h3>
              <p className="mt-0.5 text-[12px] text-ink-muted">
                Garis batas: Api Aktif {FIRMWARE_THRESHOLDS.gasApiMinAdc} ADC
              </p>
            </div>

            <div className="paper-well mt-3.5 rounded-[14px] px-1.5 pb-2 pt-3 sm:px-2.5">
              <div className="h-[248px] w-full min-w-0 sm:h-[260px]">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 14, right: 6, left: -6, bottom: 6 }}
                  >
                    <defs>
                      <linearGradient id="pgGasArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#B82019" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#B82019" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="#DFC79F"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="timeLabel"
                      stroke="#556B7A"
                      tick={{
                        fill: "#556B7A",
                        fontSize: 10.5,
                        fontFamily: "var(--font-mono)",
                      }}
                      axisLine={false}
                      tickLine={false}
                      dy={6}
                      minTickGap={28}
                    />
                    <YAxis
                      yAxisId="gas"
                      stroke="#B82019"
                      width={44}
                      domain={[
                        0,
                        (dataMax: number) =>
                          Math.max(1800, Math.ceil(dataMax * 1.15)),
                      ]}
                      tick={{
                        fill: "#B82019",
                        fontSize: 10.5,
                        fontWeight: 700,
                        fontFamily: "var(--font-mono)",
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="atmo"
                      orientation="right"
                      stroke="#1B6B93"
                      width={34}
                      domain={[0, 100]}
                      tick={{
                        fill: "#1B6B93",
                        fontSize: 10.5,
                        fontWeight: 700,
                        fontFamily: "var(--font-mono)",
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<PaperTooltip />} />
                    <ReferenceLine
                      yAxisId="gas"
                      y={FIRMWARE_THRESHOLDS.gasApiMinAdc}
                      stroke="#B82019"
                      strokeOpacity={0.7}
                      strokeDasharray="4 4"
                      label={
                        <ThresholdPillLabel
                          text={`Api Aktif ${FIRMWARE_THRESHOLDS.gasApiMinAdc} ADC`}
                          fill="#B82019"
                          width={112}
                          align="right"
                          dx={6}
                          dy={6}
                        />
                      }
                    />
                    <Area
                      yAxisId="gas"
                      type="monotone"
                      dataKey="gasAdc"
                      name="Gas MQ-2"
                      stroke="#B82019"
                      strokeWidth={2.5}
                      fill="url(#pgGasArea)"
                      dot={false}
                      activeDot={{
                        r: 5,
                        fill: "#B82019",
                        stroke: "#FFF8EC",
                        strokeWidth: 2,
                      }}
                      isAnimationActive={false}
                      connectNulls={false}
                    />
                    <Line
                      yAxisId="atmo"
                      type="monotone"
                      dataKey="rh"
                      name="Kelembapan"
                      stroke="#1B6B93"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{
                        r: 5,
                        fill: "#1B6B93",
                        stroke: "#FFF8EC",
                        strokeWidth: 2,
                      }}
                      isAnimationActive={false}
                      connectNulls={false}
                    />
                    <Line
                      yAxisId="atmo"
                      type="monotone"
                      dataKey="airC"
                      name="Suhu Udara"
                      stroke="#F25C2A"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{
                        r: 5,
                        fill: "#F25C2A",
                        stroke: "#FFF8EC",
                        strokeWidth: 2,
                      }}
                      isAnimationActive={false}
                      connectNulls={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[12px] font-bold text-ink">
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#B82019]" />
                Gas MQ-2 (ADC)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1B6B93]" />
                Kelembapan (%RH)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F25C2A]" />
                Suhu Udara (°C)
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
