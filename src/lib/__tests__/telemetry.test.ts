import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildFirmwarePayload,
  classifyRiskLevel,
  computePriorityScore,
  mapThingSpeakFeeds,
  mergeTelemetrySeries,
  parseMqttTelemetry,
  SIMULATOR_PRESETS,
} from "../telemetry.ts";

describe("classifyRiskLevel (ESP32 firmware parity)", () => {
  it("classifies Level 1 (Aman) only when water < 25, rh > 50, and soil < 25", () => {
    assert.equal(
      classifyRiskLevel({
        waterCm: 15,
        soilC: 24.9,
        gasAdc: 90,
        airC: 30,
        rh: 55,
      }),
      1
    );
    // Soil >= 25 fails Aman and falls back to default Level 2 (Waspada)
    assert.equal(
      classifyRiskLevel({
        waterCm: 15,
        soilC: 26,
        gasAdc: 90,
        airC: 30,
        rh: 55,
      }),
      2
    );
  });

  it("classifies Level 2 (Waspada) on water 25..40 or rh <= 50", () => {
    assert.equal(
      classifyRiskLevel({
        waterCm: 30,
        soilC: 24,
        gasAdc: 100,
        airC: 31,
        rh: 60,
      }),
      2
    );
    assert.equal(
      classifyRiskLevel({
        waterCm: 10,
        soilC: 22,
        gasAdc: 80,
        airC: 30,
        rh: 50,
      }),
      2
    );
  });

  it("classifies Level 3 (Siaga) on water > 40, air >= 35, or rh <= 40", () => {
    assert.equal(
      classifyRiskLevel({
        waterCm: 40.1,
        soilC: 24,
        gasAdc: 80,
        airC: 30,
        rh: 65,
      }),
      3
    );
    assert.equal(
      classifyRiskLevel({
        waterCm: 15,
        soilC: 24,
        gasAdc: 80,
        airC: 35,
        rh: 65,
      }),
      3
    );
    assert.equal(
      classifyRiskLevel({
        waterCm: 15,
        soilC: 24,
        gasAdc: 80,
        airC: 30,
        rh: 40,
      }),
      3
    );
  });

  it("classifies Level 4 (Api Aktif) on soil >= 45 or gas >= 220", () => {
    assert.equal(
      classifyRiskLevel({
        waterCm: 10,
        soilC: 45,
        gasAdc: 50,
        airC: 28,
        rh: 70,
      }),
      4
    );
    assert.equal(
      classifyRiskLevel({
        waterCm: 10,
        soilC: 22,
        gasAdc: 220,
        airC: 28,
        rh: 70,
      }),
      4
    );
  });

  it("keeps all simulator presets aligned with their declared level", () => {
    for (const lvl of [1, 2, 3, 4] as const) {
      assert.equal(classifyRiskLevel(SIMULATOR_PRESETS[lvl].readings), lvl);
    }
  });
});

describe("computePriorityScore", () => {
  it("overrides Level 4 (Api Aktif) score to 95..100 so it always ranks #1", () => {
    const siaga = computePriorityScore(
      { waterCm: 50, soilC: 44.5, gasAdc: 215, airC: 39, rh: 28 },
      3
    );
    const api = computePriorityScore(
      { waterCm: 12, soilC: 46, gasAdc: 240, airC: 29, rh: 68 },
      4
    );
    assert.ok(siaga.score <= 94);
    assert.ok(api.score >= 95 && api.score <= 100);
    assert.equal(api.overridden, true);
    assert.ok(api.score > siaga.score);
  });

  it("handles null sensor readings without returning NaN or negative scores", () => {
    const res = computePriorityScore(
      { waterCm: null, soilC: null, gasAdc: null, airC: null, rh: null },
      2
    );
    assert.equal(res.score, 0);
    assert.equal(res.overridden, false);
  });
});

describe("parseMqttTelemetry", () => {
  it("parses valid ESP32 payload and normalizes -1 / DHT(0,0) sentinels to null", () => {
    const point = parseMqttTelemetry(
      "peatguard/zona_a/k_6/telemetry",
      JSON.stringify({
        node: "zona_a",
        water_cm: -1.0,
        soil_c: -1.0,
        gas_adc: 185,
        air_c: 0.0,
        rh: 0,
        level: 2,
      }),
      1700000000000
    );

    assert.ok(point);
    assert.equal(point.node, "zona_a");
    assert.equal(point.waterCm, null);
    assert.equal(point.soilC, null);
    assert.equal(point.airC, null);
    assert.equal(point.rh, null);
    assert.equal(point.gasAdc, 185);
    assert.equal(point.level, 2);
  });

  it("rejects malformed JSON and unknown zones", () => {
    assert.equal(parseMqttTelemetry("peatguard/zona_a/k_6/telemetry", "{bad"), null);
    assert.equal(
      parseMqttTelemetry("peatguard/unknown/k_6/telemetry", '{"water_cm":12}'),
      null
    );
  });

  it("round-trips simulator firmware payloads cleanly", () => {
    const payload = buildFirmwarePayload("zona_b", SIMULATOR_PRESETS[3].readings);
    const parsed = parseMqttTelemetry(
      "peatguard/zona_b/k_6/telemetry",
      JSON.stringify(payload),
      1700000005000
    );
    assert.ok(parsed);
    assert.equal(parsed.node, "zona_b");
    assert.equal(parsed.level, 3);
    assert.equal(parsed.waterCm, 45.5);
  });
});

describe("ThingSpeak mapping & series merging", () => {
  it("maps ThingSpeak field1..field6 according to ESP32 publishTelemetryDual", () => {
    const points = mapThingSpeakFeeds([
      {
        created_at: "2026-12-08T15:00:00Z",
        field1: "64", // rh
        field2: "31.4", // air_c
        field3: "28.9", // soil_c
        field4: "18.2", // water_cm
        field5: "130", // gas_adc
        field6: "2", // level
      },
    ]);

    assert.equal(points.length, 1);
    assert.equal(points[0].rh, 64);
    assert.equal(points[0].airC, 31.4);
    assert.equal(points[0].soilC, 28.9);
    assert.equal(points[0].waterCm, 18.2);
    assert.equal(points[0].gasAdc, 130);
    assert.equal(points[0].level, 2);
    assert.equal(points[0].source, "thingspeak");
  });

  it("caps merged series length and prefers live MQTT within 1s window", () => {
    const tsPoint = {
      node: "zona_a" as const,
      waterCm: 20,
      soilC: 26,
      gasAdc: 100,
      airC: 30,
      rh: 60,
      level: 2 as const,
      timestamp: 10_000,
      source: "thingspeak" as const,
    };
    const mqttPoint = { ...tsPoint, waterCm: 21, timestamp: 10_400, source: "mqtt" as const };
    const merged = mergeTelemetrySeries([tsPoint], [mqttPoint], 50);
    assert.equal(merged.length, 1);
    assert.equal(merged[0].source, "mqtt");
    assert.equal(merged[0].waterCm, 21);
  });
});
