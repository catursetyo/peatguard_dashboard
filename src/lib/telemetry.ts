export type ZoneId = "zona_a" | "zona_b" | "zona_c";
export type RiskLevel = 1 | 2 | 3 | 4;

export interface SensorReadings {
  waterCm: number | null;
  soilC: number | null;
  gasAdc: number | null;
  airC: number | null;
  rh: number | null;
}

export interface TelemetryPoint extends SensorReadings {
  node: ZoneId;
  level: RiskLevel;
  timestamp: number; // Unix epoch ms
  source: "mqtt" | "thingspeak";
}

export interface PriorityBreakdown {
  water: number;
  soil: number;
  air: number;
  gas: number;
}

export interface PriorityResult {
  score: number; // 0..100
  breakdown: PriorityBreakdown;
  overridden: boolean;
}

export interface ZoneMeta {
  id: ZoneId;
  name: string;
  shortName: string;
  kind: "fisik" | "virtual";
  location: string;
}

export const ZONES: readonly ZoneMeta[] = [
  {
    id: "zona_a",
    name: "Zona A",
    shortName: "Zona A · Fisik",
    kind: "fisik",
    location: "Diorama Gambut (ESP32)",
  },
  {
    id: "zona_b",
    name: "Zona B",
    shortName: "Zona B · Virtual",
    kind: "virtual",
    location: "Sektor Kanal Utara (Simulasi)",
  },
  {
    id: "zona_c",
    name: "Zona C",
    shortName: "Zona C · Virtual",
    kind: "virtual",
    location: "Sektor Lahan Selatan (Simulasi)",
  },
] as const;

export const RISK_META: Record<
  RiskLevel,
  { label: string; summary: string; ledHint: string }
> = {
  1: {
    label: "Aman",
    summary: "Kondisi gambut basah dan stabil.",
    ledHint: "LED Hijau aktif, buzzer mati",
  },
  2: {
    label: "Waspada",
    summary: "Muka air mulai turun atau udara mengering.",
    ledHint: "LED Kuning aktif, pemantauan intensif",
  },
  3: {
    label: "Siaga",
    summary: "Kekeringan tinggi — rawan penyalaan api.",
    ledHint: "LED Merah berkedip & buzzer intermiten",
  },
  4: {
    label: "Api Aktif",
    summary: "Indikasi smoldering/asap terdeteksi — prioritas utama!",
    ledHint: "LED Merah & buzzer menyala kontinu",
  },
};

// Revised ESP32 firmware thresholds (kept in one place for parity with C++ loop)
export const FIRMWARE_THRESHOLDS = {
  waterWaspadaMinCm: 25,
  waterSiagaGtCm: 40,
  soilAmanLtC: 25,
  soilApiMinC: 45,
  gasApiMinAdc: 220,
  airSiagaMinC: 35,
  rhSiagaMaxPct: 40,
  rhWaspadaMaxPct: 50,
} as const;

export const SIMULATOR_PRESETS: Record<
  RiskLevel,
  { name: string; readings: Required<{ [K in keyof SensorReadings]: number }> }
> = {
  1: {
    name: "Aman",
    readings: { waterCm: 14.5, soilC: 23.2, gasAdc: 65, airC: 28.4, rh: 72 },
  },
  2: {
    name: "Waspada",
    readings: { waterCm: 31.0, soilC: 29.8, gasAdc: 115, airC: 31.6, rh: 48 },
  },
  3: {
    name: "Siaga",
    readings: { waterCm: 45.5, soilC: 37.4, gasAdc: 175, airC: 36.2, rh: 36 },
  },
  4: {
    name: "Api Aktif",
    readings: { waterCm: 48.0, soilC: 49.6, gasAdc: 340, airC: 38.5, rh: 32 },
  },
};

const VALID_ZONES = new Set<string>(["zona_a", "zona_b", "zona_c"]);

export function isZoneId(value: unknown): value is ZoneId {
  return typeof value === "string" && VALID_ZONES.has(value);
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizeReadings(raw: {
  waterCm: number | null;
  soilC: number | null;
  gasAdc: number | null;
  airC: number | null;
  rh: number | null;
}): SensorReadings {
  // Firmware uses -1.0f sentinel for sonar/DS18B20 failure and (0, 0) for DHT22 failure
  const waterCm = raw.waterCm !== null && raw.waterCm >= 0 ? round1(raw.waterCm) : null;
  const soilC = raw.soilC !== null && raw.soilC >= 0 ? round1(raw.soilC) : null;
  const gasAdc =
    raw.gasAdc !== null && raw.gasAdc >= 0
      ? Math.min(4095, Math.round(raw.gasAdc))
      : null;

  const dhtFailed = raw.airC === 0 && raw.rh === 0;
  const airC = !dhtFailed && raw.airC !== null ? round1(raw.airC) : null;
  const rh =
    !dhtFailed && raw.rh !== null && raw.rh >= 0 && raw.rh <= 100
      ? Math.round(raw.rh)
      : null;

  return { waterCm, soilC, gasAdc, airC, rh };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function normalizeRange(value: number, low: number, high: number): number {
  if (high === low) return 0;
  return clamp01((value - low) / (high - low));
}

/**
 * Exact mirror of the revised ESP32 firmware classification logic in loop().
 */
export function classifyRiskLevel(r: SensorReadings): RiskLevel {
  const waterValid = r.waterCm !== null && r.waterCm >= 0;
  const soilValid = r.soilC !== null;
  const airValid = r.airC !== null;
  const rhValid = r.rh !== null;
  const gasValid = r.gasAdc !== null;

  const apiAktif =
    (soilValid && r.soilC! >= FIRMWARE_THRESHOLDS.soilApiMinC) ||
    (gasValid && r.gasAdc! >= FIRMWARE_THRESHOLDS.gasApiMinAdc);

  if (apiAktif) return 4;

  const siaga =
    (waterValid && r.waterCm! > FIRMWARE_THRESHOLDS.waterSiagaGtCm) ||
    (airValid && r.airC! >= FIRMWARE_THRESHOLDS.airSiagaMinC) ||
    (rhValid && r.rh! <= FIRMWARE_THRESHOLDS.rhSiagaMaxPct);

  if (siaga) return 3;

  const waspada =
    (waterValid &&
      r.waterCm! >= FIRMWARE_THRESHOLDS.waterWaspadaMinCm &&
      r.waterCm! <= FIRMWARE_THRESHOLDS.waterSiagaGtCm) ||
    (rhValid && r.rh! <= FIRMWARE_THRESHOLDS.rhWaspadaMaxPct);

  if (waspada) return 2;

  const aman =
    waterValid &&
    r.waterCm! < FIRMWARE_THRESHOLDS.waterWaspadaMinCm &&
    rhValid &&
    r.rh! > FIRMWARE_THRESHOLDS.rhWaspadaMaxPct &&
    soilValid &&
    r.soilC! < FIRMWARE_THRESHOLDS.soilAmanLtC;

  return aman ? 1 : 2;
}

/**
 * Proposal §4.4 composite priority score (0..100):
 * 40% water drop + 30% soil heat + 15% air dryness + 15% gas spike,
 * calibrated to revised ESP32 thresholds, with Level 4 override to 95..100.
 */
export function computePriorityScore(
  r: SensorReadings,
  level: RiskLevel
): PriorityResult {
  const waterNorm = r.waterCm !== null ? normalizeRange(r.waterCm, 10, 50) : 0;
  const soilNorm = r.soilC !== null ? normalizeRange(r.soilC, 25, 45) : 0;
  const gasNorm = r.gasAdc !== null ? normalizeRange(r.gasAdc, 80, 220) : 0;

  const airParts: number[] = [];
  if (r.rh !== null) airParts.push(normalizeRange(75 - r.rh, 0, 45)); // 75% -> 0, 30% -> 1
  if (r.airC !== null) airParts.push(normalizeRange(r.airC, 27, 38));
  const airNorm =
    airParts.length > 0
      ? airParts.reduce((sum, n) => sum + n, 0) / airParts.length
      : 0;

  const breakdown: PriorityBreakdown = {
    water: Math.round(waterNorm * 40),
    soil: Math.round(soilNorm * 30),
    air: Math.round(airNorm * 15),
    gas: Math.round(gasNorm * 15),
  };

  if (level === 4) {
    const soilExcess =
      r.soilC !== null ? normalizeRange(r.soilC, 45, 65) : 0;
    const gasExcess =
      r.gasAdc !== null ? normalizeRange(r.gasAdc, 220, 1000) : 0;
    const severity = Math.max(soilExcess, gasExcess);
    return {
      score: Math.min(100, Math.round(95 + severity * 5)),
      breakdown,
      overridden: true,
    };
  }

  // Cap non-fire zones at 94 so any Level 4 zone always ranks #1
  const rawTotal =
    breakdown.water + breakdown.soil + breakdown.air + breakdown.gas;
  return {
    score: Math.min(94, Math.max(0, rawTotal)),
    breakdown,
    overridden: false,
  };
}

export function extractZoneFromTopic(topic: string): ZoneId | null {
  const parts = topic.split("/");
  const candidate = parts[1];
  return isZoneId(candidate) ? candidate : null;
}

export function buildTelemetryTopic(
  zone: ZoneId,
  prefix = "peatguard",
  group = "k_6"
): string {
  return `${prefix}/${zone}/${group}/telemetry`;
}

export function buildFirmwarePayload(
  zone: ZoneId,
  readings: SensorReadings
): {
  node: ZoneId;
  water_cm: number;
  soil_c: number;
  gas_adc: number;
  air_c: number;
  rh: number;
  level: RiskLevel;
} {
  const level = classifyRiskLevel(readings);
  return {
    node: zone,
    water_cm: readings.waterCm ?? -1,
    soil_c: readings.soilC ?? -1,
    gas_adc: readings.gasAdc ?? 0,
    air_c: readings.airC ?? 0,
    rh: readings.rh ?? 0,
    level,
  };
}

export function parseMqttTelemetry(
  topic: string,
  rawPayload: string,
  now = Date.now()
): TelemetryPoint | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawPayload);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  const node = isZoneId(record.node)
    ? record.node
    : extractZoneFromTopic(topic);
  if (!node) return null;

  const readings = normalizeReadings({
    waterCm: toFiniteNumber(record.water_cm),
    soilC: toFiniteNumber(record.soil_c),
    gasAdc: toFiniteNumber(record.gas_adc),
    airC: toFiniteNumber(record.air_c),
    rh: toFiniteNumber(record.rh),
  });

  const rawLevel = toFiniteNumber(record.level);
  const level: RiskLevel =
    rawLevel === 1 || rawLevel === 2 || rawLevel === 3 || rawLevel === 4
      ? rawLevel
      : classifyRiskLevel(readings);

  return {
    node,
    ...readings,
    level,
    timestamp: now,
    source: "mqtt",
  };
}

export interface ThingSpeakFeedRaw {
  created_at?: string;
  field1?: string | number | null; // rh
  field2?: string | number | null; // air_c
  field3?: string | number | null; // soil_c
  field4?: string | number | null; // water_cm
  field5?: string | number | null; // gas_adc
  field6?: string | number | null; // level
}

export function mapThingSpeakFeeds(
  feeds: readonly ThingSpeakFeedRaw[],
  node: ZoneId = "zona_a"
): TelemetryPoint[] {
  const points: TelemetryPoint[] = [];

  for (const feed of feeds) {
    if (!feed || typeof feed !== "object") continue;
    const timestamp = feed.created_at ? Date.parse(feed.created_at) : NaN;
    if (!Number.isFinite(timestamp)) continue;

    const readings = normalizeReadings({
      rh: toFiniteNumber(feed.field1),
      airC: toFiniteNumber(feed.field2),
      soilC: toFiniteNumber(feed.field3),
      waterCm: toFiniteNumber(feed.field4),
      gasAdc: toFiniteNumber(feed.field5),
    });

    const rawLevel = toFiniteNumber(feed.field6);
    const level: RiskLevel =
      rawLevel === 1 || rawLevel === 2 || rawLevel === 3 || rawLevel === 4
        ? rawLevel
        : classifyRiskLevel(readings);

    points.push({
      node,
      ...readings,
      level,
      timestamp,
      source: "thingspeak",
    });
  }

  return points.sort((a, b) => a.timestamp - b.timestamp);
}

export function mergeTelemetrySeries(
  history: readonly TelemetryPoint[],
  live: readonly TelemetryPoint[],
  maxPoints = 120
): TelemetryPoint[] {
  const combined = [...history, ...live].sort(
    (a, b) => a.timestamp - b.timestamp
  );
  const deduped: TelemetryPoint[] = [];

  for (const point of combined) {
    const prev = deduped[deduped.length - 1];
    if (prev && Math.abs(point.timestamp - prev.timestamp) < 1000) {
      // Prefer real-time MQTT packet over ThingSpeak if within 1 second
      if (point.source === "mqtt") deduped[deduped.length - 1] = point;
      continue;
    }
    deduped.push(point);
  }

  return deduped.length > maxPoints ? deduped.slice(-maxPoints) : deduped;
}
