# PEATGUARD Dashboard

Real-time IoT monitoring dashboard for **PEATGUARD** (*Sistem Peringatan Dini dan Penanganan Awal Kebakaran Lahan Gambut Berbasis IoT*), Kelompok 6 — Program Studi Teknologi Informasi, ITS.

Built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **MQTT.js (EMQX WSS)**, and **Recharts**, aligned with the revised ESP32 dual-publish firmware (EMQX + ThingSpeak).

## Key Features

- **Operator Login & Signed Session Cookie**: Zero-database authentication backed by `.env` credentials and HMAC-SHA256 `HttpOnly` cookies (`src/proxy.ts` + server checks).
- **Hybrid Real-Time + Historical Telemetry**:
  - Live 3-second stream via **EMQX WebSocket Secure** (`wss://broker.emqx.io:8084/mqtt`, subscribing to `peatguard/+/k_6/telemetry`).
  - Historical feed proxy (`/api/history`) pulling from **ThingSpeak Channel `3612059`** (`field1` RH, `field2` Air °C, `field3` Soil °C, `field4` Water cm, `field5` Gas ADC, `field6` Risk Level).
- **Interactive Telemetry Charts**: Dual responsive charts with ESP32 threshold reference lines (`27 cm` Siaga, `30 cm` / `40 °C` / `1500 ADC` Api Aktif), live pump status (`ON`/`OFF`, auto `>26 cm` / off `≤25 cm` or Level 1), and safe gaps for invalid sensor sentinels (`-1` / sonar outside `2–450 cm` / DHT error).
- **3-Zone Priority Ranking (0–100) + Virtual Simulator**:
  - Composite score weighted per proposal §4.4 (40% water depth, 30% soil heat, 15% air dryness, 15% gas spike) calibrated to the revised ESP32 thresholds, with automatic **95–100 override** on **Level 4 (Api Aktif)**.
  - Built-in **Zona B & Zona C** virtual simulator publishing ESP32-format JSON directly to EMQX (`peatguard/zona_b/k_6/telemetry` and `peatguard/zona_c/k_6/telemetry`) with quick presets and 3-second auto-publish mode.

## Local Setup

1. Install dependencies (Node.js 20+ recommended; Node 26 runs tests natively):
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure your credentials:
   ```bash
   cp .env.example .env.local
   ```
   Key variables:
   - `AUTH_USERNAME` / `AUTH_PASSWORD`: Operator login credentials.
   - `AUTH_SECRET`: Random secret (minimum 16 characters; 32+ recommended) for signing session cookies.
   - `THINGSPEAK_CHANNEL_ID`: Defaults to `3612059`.
   - `THINGSPEAK_READ_API_KEY`: Required if your ThingSpeak channel is **Private**; leave blank if **Public**.
   - `NEXT_PUBLIC_MQTT_URL`: Defaults to `wss://broker.emqx.io:8084/mqtt`.
3. Run development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` (unauthenticated visitors are redirected to `/login`).

## Scripts

- `npm run dev` — Start local dev server
- `npm test` — Run unit tests (`telemetry.ts` firmware parity + `auth.ts` session security)
- `npm run lint` — Run ESLint
- `npm run build` — Build production bundle
- `npm run start` — Serve production build

## Deploy to Vercel

1. Push this repository to GitHub and import it in [Vercel](https://vercel.com).
2. Add the environment variables from `.env.example` in **Project Settings → Environment Variables** (`AUTH_USERNAME`, `AUTH_PASSWORD`, `AUTH_SECRET`, `THINGSPEAK_CHANNEL_ID`, and `THINGSPEAK_READ_API_KEY` if private).
3. Deploy — HTTPS is enabled automatically, so browser WebSocket connections to `wss://broker.emqx.io:8084/mqtt` and `Secure` session cookies work out of the box.
