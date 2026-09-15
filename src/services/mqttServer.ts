import mqtt from "mqtt";

const mqttClient = mqtt.connect("mqtt://localhost:1883");

// Store browser connections
const clients = new Set<(message: string) => void>();

export function addClient(client: (message: string) => void) {
  clients.add(client);

  return () => {
    clients.delete(client);
  };
}

mqttClient.on("connect", () => {
  console.log("✅ Connected to Mosquitto");

  mqttClient.subscribe("test", (err) => {
    if (err) {
      console.error("❌ Subscription failed:", err);
    } else {
      console.log("✅ Subscribed to test");
    }
  });
});

mqttClient.on("message", (topic, message) => {
  const text = message.toString();

  console.log(`📩 ${topic}: ${text}`);

  // Send the message to every connected browser
  for (const client of clients) {
    client(text);
  }
});

mqttClient.on("error", (error) => {
  console.error("❌ MQTT error:", error);
});

export default mqttClient;