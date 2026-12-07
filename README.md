# Remote Triggered Laboratory Controller

Web frontend for remotely operating Electrical Machines Laboratory experiments. Students reserve a physical lab setup, drive it through interlocked control switches, watch live instrument readings, record observations, and generate a results report — all from the browser. Hardware sits behind an ESP32 + MQTT layer that is fully mocked here, isolated behind a narrow seam so the real protocol can be dropped in later without touching the UI.

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in the broker URL and login
npm run dev
```

Open http://localhost:3000

**Demo credentials**

| Field | Value |
|---|---|
| Email | `demo@remotelab.local` |
| Password | `demo1234` |

More seeded accounts exist in `src/data/students.ts` (same password). Accounts created with Sign up live in server memory and disappear when the server restarts.

## ESP32 test rig (real hardware)

The laboratory list includes **ESP32 test rig (HW-T1)**, tagged *Real ESP32*. It is a test bench only: Main Supply switches the ESP32 onboard LED (GPIO 2). It does **not** switch laboratory power. Every other setup is simulated.

- Path: browser → Next.js API (server-side MQTT, TLS + login) → EMQX Cloud → ESP32. Broker credentials never reach the browser.
- The rig shows *Available* only while the ESP32 is connected. It announces `online` on `remote-lab/v1/labs/test-lab/status`, and its last will makes the broker publish `offline` if the board drops off (within about 45 s).
- Firmware: `espscript/remotelab/remotelab.ino`. Copy `secrets.example.h` to `secrets.h` (git-ignored) and fill in Wi-Fi (2.4 GHz) and the MQTT login.

## Deploy (Render)

The server keeps a persistent MQTT connection, so it needs an always-running Node process, not serverless functions.

1. Render dashboard → **New → Blueprint** → select this repository (`render.yaml`).
2. Enter `MQTT_BROKER_URL`, `MQTT_USERNAME`, `MQTT_PASSWORD` when asked. `SESSION_SECRET` is generated.
3. Wait for the deploy, then open the `onrender.com` URL.

The free plan sleeps after about 15 minutes idle. The first visit after that takes a minute while it wakes. Logins survive this, but running sessions and sign-ups do not.

## Student journey

Login → Dashboard → Experiment library → Experiment details → Choose laboratory (live availability) → Setup initialization (simulated hardware handshake, ~12% wiring-check failure with retry) → Ongoing experiment (interlocked switches, live measurements with LIVE / STALE / DISCONNECTED quality, observation table, characteristic curves, session timer) → End experiment → Final results (calculated results, readings, graphs, CSV download, printable report) → History on dashboard/profile.

## Architecture

```
UI (app router pages + components)
        │  calls only
        ▼
src/services/*          ← the seam. UI never talks to fetch/MQTT/storage directly
        │
        ├── authService        mock credential check + rtl_student cookie
        ├── experimentService  static catalogue behind async signatures
        ├── laboratoryService  availability — always fetched from the server
        ├── sessionService     lifecycle + local mirror of the active session
        └── mqttService        command path → POST /api/sessions/:id/commands
                                      │
                                      ▼
src/app/api/*            route handlers (validation, ownership checks)
        │
        ▼
src/server/store.ts      in-memory server truth: lab statuses + sessions
                         (atomic reserve, 409 on conflict, release on end)
```

**Layers and rules**

- **Server-authoritative availability.** Lab status lives in `src/server/store.ts` (an in-memory `globalThis` store standing in for PostgreSQL). Reservation is atomic: two students racing for the same lab — one gets the session, the other gets a 409 and a refreshed list. The client never decides availability.
- **One command path.** Every switch toggle goes UI → `sessionService`/`mqttService` → `POST /api/sessions/:id/commands` → mock MQTT client → mock device. Ownership is checked server-side (cookie vs session student).
- **Client mirror, not client truth.** The browser keeps `rtl.active-session` in localStorage (switch positions, readings, setup progress) so a refresh mid-experiment recovers cleanly. With a real DB this becomes a cache only.
- **Data-driven experiments.** Everything an experiment needs — controls, interlocks, measurands, chart specs, procedure, safety notes — is declared in `src/data/experiments.ts`. Adding an experiment is adding one object; no page code changes.

## Where real hardware plugs in

The MQTT protocol is still being finalized, so every protocol-shaped detail is quarantined in four files:

| File | Today | Later |
|---|---|---|
| `src/types/mqtt.ts` | Command/telemetry/status message shapes, topic builder | Adjust to the agreed protocol; compiler surfaces every affected site |
| `src/services/mqttService.ts` | Posts commands to the API, runs an in-browser telemetry simulator | Replace simulator with a WebSocket/SSE bridge to the broker |
| `src/services/mockDevice.ts` | Fake ESP32: ack/reject, ramping physics per measurand | Delete |
| `src/app/api/sessions/[sessionId]/commands/route.ts` | Forwards to the mock client | Publish to the real broker server-side |

The telemetry simulator ramps values toward per-experiment targets (load switches change speed/current/torque targets), adds noise, and drops to zero when the supply is off — so quality states, stale detection, and charts are exercised realistically.

## What is real vs mock

**Real (keep):** routing + middleware auth guard, service seam, atomic reservation semantics, session lifecycle, interlock cascade logic, readings/results/CSV/print pipeline, all UI.

**Mock (replace):** credential check (`authService`), in-memory store (`server/store.ts` → PostgreSQL/Supabase), MQTT client + device simulator, seeded history (`data/history.ts`).

## Assumptions

- One active session per student, one student per lab — enforced in the store.
- Session ids follow `EM-2026-XXXXXX`; readings are snapshots of live values at click time.
- Cancelled sessions preserve readings but skip result computation.
- Setup wiring check fails ~12% of the time to exercise the retry path; switch commands are randomly rejected ~4% of the time to exercise toast errors.
- Auth cookie is HTTP-only and HMAC-signed with `SESSION_SECRET` (7-day expiry); accounts are still in memory, standing in for a database.

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Recharts · Lucide. IBM Plex Sans/Mono. No component library — the UI kit in `src/components/ui` is hand-rolled and small.
