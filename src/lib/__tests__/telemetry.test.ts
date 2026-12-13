import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildFirmwarePayload,
  classifyRiskLevel,
  computePriorityScore,
  deriveAutoPumpState,
  mapThingSpeakFeeds,
  mergeTelemetrySeries,
  parseMqttTelemetry,
  SIMULATOR_PRESETS,
} from "../telemetry.ts";

describe("classifyRiskLevel (ESP32 firmware parity)", () => {
  it("classifies Level 1 (Aman) only when water 2..<23, rh > 50, and soil < 25", () => {
    assert.equal(
      classifyRiskLevel({
        waterCm: 15,
        soilC: 24.9,
        gasAdc: 250,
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
        gasAdc: 250,
        airC: 30,
        rh: 55,
      }),
      2
    );
    // Sonar < 2.0 cm is out of range (invalid) -> fails Aman, falls back to Level 2
    assert.equal(
      classifyRiskLevel({
        waterCm: 1.5,
        soilC: 22,
        gasAdc: 200,
        airC: 29,
        rh: 65,
      }),
      2
    );
  });

  it("classifies Level 2 (Waspada) on water 23..27 or rh <= 50", () => {
    assert.equal(
      classifyRiskLevel({
        waterCm: 25,
        soilC: 24,
        gasAdc: 300,
        airC: 31,
        rh: 60,
      }),
      2
    );
    assert.equal(
      classifyRiskLevel({
        waterCm: 16,
        soilC: 22,
        gasAdc: 250,
        airC: 30,
        rh: 50,
      }),
      2
    );
  });

  it("classifies Level 3 (Siaga) on water > 27..30, air >= 35, or rh <= 40", () => {
    assert.equal(
      classifyRiskLevel({
        waterCm: 27.1,
        soilC: 24,
        gasAdc: 300,
        airC: 30,
        rh: 65,
      }),
      3
    );
    assert.equal(
      classifyRiskLevel({
        waterCm: 16,
        soilC: 24,
        gasAdc: 300,
        airC: 35,
        rh: 65,
      }),
      3
    );
    assert.equal(
      classifyRiskLevel({
        waterCm: 16,
        soilC: 24,
        gasAdc: 300,
        airC: 30,
        rh: 40,
      }),
      3
    );
  });

  it("classifies Level 4 (Api Aktif) on water > 30, soil >= 40, or gas >= 1500", () => {
    assert.equal(
      classifyRiskLevel({
        waterCm: 30.1,
        soilC: 24,
        gasAdc: 200,
        airC: 28,
        rh: 70,
      }),
      4
    );
    assert.equal(
      classifyRiskLevel({
        waterCm: 16,
        soilC: 40,
        gasAdc: 200,
        airC: 28,
        rh: 70,
      }),
      4
    );
    assert.equal(
      classifyRiskLevel({
        waterCm: 16,
        soilC: 22,
        gasAdc: 1500,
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

describe("deriveAutoPumpState (ESP32 CTRL_AUTO hysteresis)", () => {
  it("forces pump OFF at Level 1, invalid sonar, or water <= 25 cm and turns ON at > 26 cm", () => {
    assert.equal(deriveAutoPumpState(28, 1, true), false);
    assert.equal(deriveAutoPumpState(1.5, 3, true), false);
    assert.equal(deriveAutoPumpState(25.0, 2, true), false);
    assert.equal(deriveAutoPumpState(26.1, 2, false), true);
    // Hysteresis deadband 25.0 < water <= 26.0 retains previous state
    assert.equal(deriveAutoPumpState(25.5, 2, true), true);
    assert.equal(deriveAutoPumpState(25.5, 2, false), false);
  });
});

describe("computePriorityScore", () => {
  it("overrides Level 4 (Api Aktif) score to 95..100 so it always ranks #1", () => {
    const siaga = computePriorityScore(
      { waterCm: 29.5, soilC: 39.5, gasAdc: 1450, airC: 39, rh: 28 },
      3
    );
    const apiByWater = computePriorityScore(
      { waterCm: 31, soilC: 25, gasAdc: 300, airC: 29, rh: 68 },
      4
    );
    const apiByGas = computePriorityScore(
      { waterCm: 16, soilC: 25, gasAdc: 2000, airC: 29, rh: 68 },
      4
    );
    assert.ok(siaga.score <= 94);
    assert.ok(apiByWater.score >= 95 && apiByWater.score <= 100);
    assert.ok(apiByGas.score >= 95 && apiByGas.score <= 100);
    assert.equal(apiByWater.overridden, true);
    assert.ok(apiByWater.score > siaga.score);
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
  it("parses valid ESP32 payload with pump field and normalizes sentinels to null", () => {
    const point = parseMqttTelemetry(
      "peatguard/zona_a/k_6/telemetry",
      JSON.stringify({
        node: "zona_a",
        water_cm: -1.0,
        soil_c: -1.0,
        gas_adc: 1850,
        air_c: 0.0,
        rh: 0,
        level: 4,
        pump: "OFF",
      }),
      1700000000000
    );

    assert.ok(point);
    assert.equal(point.node, "zona_a");
    assert.equal(point.waterCm, null);
    assert.equal(point.soilC, null);
    assert.equal(point.airC, null);
    assert.equal(point.rh, null);
    assert.equal(point.gasAdc, 1850);
    assert.equal(point.level, 4);
    assert.equal(point.pumpOn, false);
  });

  it("normalizes sonar readings outside 2..450 cm to null", () => {
    const tooClose = parseMqttTelemetry(
      "peatguard/zona_a/k_6/telemetry",
      JSON.stringify({ node: "zona_a", water_cm: 1.2, soil_c: 24, gas_adc: 200, air_c: 29, rh: 65, level: 2, pump: "OFF" })
    );
    const tooFar = parseMqttTelemetry(
      "peatguard/zona_a/k_6/telemetry",
      JSON.stringify({ node: "zona_a", water_cm: 460, soil_c: 24, gas_adc: 200, air_c: 29, rh: 65, level: 2, pump: "OFF" })
    );
    assert.equal(tooClose?.waterCm, null);
    assert.equal(tooFar?.waterCm, null);
  });

  it("rejects malformed JSON and unknown zones", () => {
    assert.equal(parseMqttTelemetry("peatguard/zona_a/k_6/telemetry", "{bad"), null);
    assert.equal(
      parseMqttTelemetry("peatguard/unknown/k_6/telemetry", '{"water_cm":12}'),
      null
    );
  });

  it("round-trips simulator firmware payloads including pump state cleanly", () => {
    const payload = buildFirmwarePayload("zona_b", SIMULATOR_PRESETS[3].readings);
    assert.equal(payload.pump, "ON");
    const parsed = parseMqttTelemetry(
      "peatguard/zona_b/k_6/telemetry",
      JSON.stringify(payload),
      1700000005000
    );
    assert.ok(parsed);
    assert.equal(parsed.node, "zona_b");
    assert.equal(parsed.level, 3);
    assert.equal(parsed.waterCm, 28.5);
    assert.equal(parsed.pumpOn, true);
  });
});

describe("ThingSpeak mapping & series merging", () => {
  it("maps ThingSpeak field1..field6 according to ESP32 publishTelemetryDual with pumpOn null", () => {
    const points = mapThingSpeakFeeds([
      {
        created_at: "2026-12-08T15:00:00Z",
        field1: "64", // rh
        field2: "31.4", // air_c
        field3: "28.9", // soil_c
        field4: "18.2", // water_cm
        field5: "430", // gas_adc
        field6: "2", // level
      },
    ]);

    assert.equal(points.length, 1);
    assert.equal(points[0].rh, 64);
    assert.equal(points[0].airC, 31.4);
    assert.equal(points[0].soilC, 28.9);
    assert.equal(points[0].waterCm, 18.2);
    assert.equal(points[0].gasAdc, 430);
    assert.equal(points[0].level, 2);
    assert.equal(points[0].pumpOn, null);
    assert.equal(points[0].source, "thingspeak");
  });

  it("caps merged series length and prefers live MQTT within 1s window", () => {
    const tsPoint = {
      node: "zona_a" as const,
      waterCm: 20,
      soilC: 26,
      gasAdc: 300,
      airC: 30,
      rh: 60,
      level: 2 as const,
      pumpOn: null,
      timestamp: 10_000,
      source: "thingspeak" as const,
    };
    const mqttPoint = {
      ...tsPoint,
      waterCm: 21,
      pumpOn: false,
      timestamp: 10_400,
      source: "mqtt" as const,
    };
    const merged = mergeTelemetrySeries([tsPoint], [mqttPoint], 50);
    assert.equal(merged.length, 1);
    assert.equal(merged[0].source, "mqtt");
    assert.equal(merged[0].waterCm, 21);
    assert.equal(merged[0].pumpOn, false);
  });
});
