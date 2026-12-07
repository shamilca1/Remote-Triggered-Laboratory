import { randomBytes } from "crypto";
import mqtt, { type IClientOptions, type MqttClient } from "mqtt";

/**
 * Server-side MQTT bridge. The browser never sees broker access; every
 * command reaches the broker through the API routes.
 *
 * Local Mosquitto:   MQTT_BROKER_URL=mqtt://localhost:1883
 * EMQX Cloud (TLS):  MQTT_BROKER_URL=mqtts://<deployment>.ala.asia-southeast1.emqxsl.com:8883
 *                    MQTT_USERNAME / MQTT_PASSWORD from Access Control -> Authentication
 *
 * mqtts:// verifies the broker certificate against the system CA store
 * (EMQX uses DigiCert Global Root G2, which Node trusts) and sends SNI.
 */
const commandTopic =
  process.env.MQTT_MAIN_SUPPLY_TOPIC || "remote-lab/v1/labs/test-lab/commands";
// The ESP32 publishes a retained "online" here when it connects and the broker
// publishes its retained "offline" last-will when the connection is lost
// (keepalive 30 s, so within about 45 s of the board losing power or Wi-Fi).
const statusTopic =
  process.env.MQTT_TEST_STATUS_TOPIC || "remote-lab/v1/labs/test-lab/status";
const DEBUG_TOPIC = "test";

/** The laboratory entry that is wired to the real ESP32. */
export function hardwareLabId(): string {
  return process.env.MQTT_TEST_LAB_ID || "esp32-test-rig";
}

export interface HardwarePresence {
  online: boolean;
  /** When the current state was reported, or null if nothing was heard yet. */
  since: string | null;
}

interface MqttBridge {
  brokerUrl: string;
  client: MqttClient;
  listeners: Set<(message: string) => void>;
  presence: { online: boolean; since: string } | null;
}

// instrumentation.ts and the route handlers are bundled separately and dev
// hot reloads re-run this module, so the connection lives on globalThis to
// keep exactly one broker session per server process.
const globalRef = globalThis as typeof globalThis & { __rtlMqtt?: MqttBridge };

function resolveBrokerUrl(): string | null {
  const configured = process.env.MQTT_BROKER_URL?.trim();
  if (configured) return configured;
  // A hosted server has no local broker, so never fall back silently there.
  return process.env.NODE_ENV === "production" ? null : "mqtt://localhost:1883";
}

/** protocol://host:port only, so credentials in the URL never reach the logs. */
function describeBroker(brokerUrl: string): string {
  try {
    const url = new URL(brokerUrl);
    return `${url.protocol}//${url.host}`;
  } catch {
    return "(invalid MQTT_BROKER_URL)";
  }
}

function isLocalBroker(brokerUrl: string): boolean {
  try {
    const { hostname } = new URL(brokerUrl);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    return false;
  }
}

function createBridge(brokerUrl: string): MqttBridge {
  const username = process.env.MQTT_USERNAME || undefined;
  const password = process.env.MQTT_PASSWORD || undefined;
  const broker = describeBroker(brokerUrl);
  const secure = brokerUrl.startsWith("mqtts://") || brokerUrl.startsWith("wss://");

  if (!secure && !isLocalBroker(brokerUrl)) {
    console.warn(
      `[MQTT] ${broker} is not using TLS. Use mqtts:// (port 8883) for any broker outside this computer.`
    );
  }

  const options: IClientOptions = {
    // Brokers drop an older connection that reuses a client id, so each
    // server process gets its own.
    clientId: `remote-lab-server-${randomBytes(4).toString("hex")}`,
    clean: true,
    keepalive: 30,
    reconnectPeriod: 2000,
    connectTimeout: 10_000,
    ...(username ? { username } : {}),
    ...(password ? { password } : {}),
  };

  const client = mqtt.connect(brokerUrl, options);
  const bridge: MqttBridge = { brokerUrl, client, listeners: new Set(), presence: null };

  client.on("connect", () => {
    console.log(`[MQTT] Connected to broker at ${broker}`);
    // Existing SSE/debug feed for the development `test` topic, plus the
    // ESP32 presence topic (its retained state arrives immediately).
    client.subscribe({ [DEBUG_TOPIC]: { qos: 0 }, [statusTopic]: { qos: 1 } }, (err) => {
      if (err) console.error("[MQTT] Subscription failed:", err.message);
      else console.log(`[MQTT] Subscribed to ${DEBUG_TOPIC} and ${statusTopic}`);
    });
  });

  client.on("message", (topic, message) => {
    const text = message.toString().trim();
    if (topic === statusTopic) {
      const online = text === "online";
      if (online || text === "offline") {
        if (bridge.presence?.online !== online) {
          console.log(`[MQTT] ESP32 test rig is ${online ? "ONLINE" : "OFFLINE"}`);
        }
        bridge.presence = { online, since: new Date().toISOString() };
      }
      return;
    }
    console.log(`[MQTT] ${topic}: ${text}`);
    if (topic === DEBUG_TOPIC) {
      for (const listener of bridge.listeners) listener(text);
    }
  });

  client.on("reconnect", () => console.log(`[MQTT] Reconnecting to ${broker}…`));
  client.on("offline", () => console.warn(`[MQTT] Connection to ${broker} is offline`));
  client.on("error", (error) => console.error(`[MQTT] Broker error (${broker}):`, error.message));

  return bridge;
}

// `next build` loads route modules to collect page data; it must not open a
// broker session (the host's build step may already have the real credentials).
const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

function getBridge(): MqttBridge | null {
  if (isBuildPhase) return null;
  const brokerUrl = resolveBrokerUrl();
  if (!brokerUrl) return null;

  const existing = globalRef.__rtlMqtt;
  if (existing?.brokerUrl === brokerUrl) return existing;

  // MQTT_BROKER_URL changed while the dev server was running: replace the
  // old connection but keep the SSE listeners attached.
  const bridge = createBridge(brokerUrl);
  if (existing) {
    for (const listener of existing.listeners) bridge.listeners.add(listener);
    existing.client.end(true);
  }
  globalRef.__rtlMqtt = bridge;
  return bridge;
}

// Connect as soon as the server starts (imported from instrumentation.ts).
if (!isBuildPhase && !getBridge()) {
  console.error(
    "[MQTT] MQTT_BROKER_URL is not set. Hardware commands are disabled until it is configured."
  );
}

export function addClient(client: (message: string) => void) {
  const bridge = getBridge();
  bridge?.listeners.add(client);
  return () => {
    bridge?.listeners.delete(client);
  };
}

/**
 * Whether the ESP32 is reachable. If the server itself is not connected to
 * the broker it cannot know, so it reports offline.
 */
export function getHardwarePresence(): HardwarePresence {
  const bridge = getBridge();
  if (!bridge?.client.connected || !bridge.presence) {
    return { online: false, since: bridge?.presence?.since ?? null };
  }
  return { ...bridge.presence };
}

export function publishMainSupplyCommand(state: boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    const bridge = getBridge();
    if (!bridge) {
      reject(new Error("MQTT is not configured on the server (MQTT_BROKER_URL is missing)."));
      return;
    }
    if (!bridge.client.connected) {
      reject(
        new Error(
          `MQTT broker ${describeBroker(bridge.brokerUrl)} is not connected. Check the broker settings and the server logs.`
        )
      );
      return;
    }

    // The ESP32 test firmware subscribes to this topic and expects plain ON/OFF text.
    bridge.client.publish(commandTopic, state ? "ON" : "OFF", { qos: 1, retain: false }, (error) => {
      if (error) {
        reject(error);
      } else {
        console.log(`[MQTT] Published Main Supply test command: ${state ? "ON" : "OFF"}`);
        resolve();
      }
    });
  });
}
