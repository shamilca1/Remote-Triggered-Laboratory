// Remote Lab: ESP32 onboard-LED test over MQTT (EMQX Cloud Serverless, TLS).
//
// Website -> Next.js backend -> MQTT broker -> this ESP32 -> GPIO 2 LED.
// Payloads on COMMAND_TOPIC are plain text: "ON" / "OFF".
//
// The LED stands in for a lab output, so it fails safe: it is switched OFF
// whenever Wi-Fi or the broker connection is lost, and stays OFF after a
// reconnect until a new "ON" command arrives.
//
// Credentials live in secrets.h (git-ignored). Copy secrets.example.h to start.

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <time.h>
#include "secrets.h"

// =========================
// MQTT topic
// =========================

const char* COMMAND_TOPIC = "remote-lab/v1/labs/test-lab/commands";

// Presence for the website's lab list: retained "online" on connect, and a
// retained "offline" last-will that the broker publishes if this board drops
// off (no keepalive for ~45 s: power loss, Wi-Fi loss, crash).
const char* STATUS_TOPIC = "remote-lab/v1/labs/test-lab/status";

// =========================
// ESP32
// =========================

const int LED_PIN = 2;

// =========================
// Broker CA certificate
// =========================
// EMQX Cloud Serverless presents a DigiCert certificate chaining to
// DigiCert Global Root G2 (valid until 2038-01-15). This is the
// emqxsl-ca.crt file from the deployment Overview page. The ESP32 refuses
// any broker that cannot prove it holds a certificate from this root.
static const char ROOT_CA[] PROGMEM = R"EOF(
-----BEGIN CERTIFICATE-----
MIIDjjCCAnagAwIBAgIQAzrx5qcRqaC7KGSxHQn65TANBgkqhkiG9w0BAQsFADBh
MQswCQYDVQQGEwJVUzEVMBMGA1UEChMMRGlnaUNlcnQgSW5jMRkwFwYDVQQLExB3
d3cuZGlnaWNlcnQuY29tMSAwHgYDVQQDExdEaWdpQ2VydCBHbG9iYWwgUm9vdCBH
MjAeFw0xMzA4MDExMjAwMDBaFw0zODAxMTUxMjAwMDBaMGExCzAJBgNVBAYTAlVT
MRUwEwYDVQQKEwxEaWdpQ2VydCBJbmMxGTAXBgNVBAsTEHd3dy5kaWdpY2VydC5j
b20xIDAeBgNVBAMTF0RpZ2lDZXJ0IEdsb2JhbCBSb290IEcyMIIBIjANBgkqhkiG
9w0BAQEFAAOCAQ8AMIIBCgKCAQEAuzfNNNx7a8myaJCtSnX/RrohCgiN9RlUyfuI
2/Ou8jqJkTx65qsGGmvPrC3oXgkkRLpimn7Wo6h+4FR1IAWsULecYxpsMNzaHxmx
1x7e/dfgy5SDN67sH0NO3Xss0r0upS/kqbitOtSZpLYl6ZtrAGCSYP9PIUkY92eQ
q2EGnI/yuum06ZIya7XzV+hdG82MHauVBJVJ8zUtluNJbd134/tJS7SsVQepj5Wz
tCO7TG1F8PapspUwtP1MVYwnSlcUfIKdzXOS0xZKBgyMUNGPHgm+F6HmIcr9g+UQ
vIOlCsRnKPZzFBQ9RnbDhxSJITRNrw9FDKZJobq7nMWxM4MphQIDAQABo0IwQDAP
BgNVHRMBAf8EBTADAQH/MA4GA1UdDwEB/wQEAwIBhjAdBgNVHQ4EFgQUTiJUIBiV
5uNu5g/6+rkS7QYXjzkwDQYJKoZIhvcNAQELBQADggEBAGBnKJRvDkhj6zHd6mcY
1Yl9PMWLSn/pvtsrF9+wX3N3KjITOYFnQoQj8kVnNeyIv/iPsGEMNKSuIEyExtv4
NeF22d+mQrvHRAiGfzZ0JFrabA0UWTW98kndth/Jsw1HKj2ZL7tcu7XUIOGZX1NG
Fdtom/DzMNU+MeKNhJ7jitralj41E6Vf8PlwUHBHQRFXGU7Aj64GxJUTFy8bJZ91
8rGOmaFvE7FBcf6IKshPECBV1/MUReXgRPTqh5Uykw7+U0b6LJ3/iyK5S9kJRaTe
pLiaWN0bfVKfjllDiIGknibVb63dDcY3fe0Dkhvld1927jyNxF1WW6LZZm6zNTfl
MrY=
-----END CERTIFICATE-----
)EOF";

#if MQTT_USE_TLS
WiFiClientSecure netClient;
#else
WiFiClient netClient;
#endif
PubSubClient mqttClient(netClient);

String clientId;
unsigned long lastMqttAttempt = 0;
const unsigned long MQTT_RETRY_MS = 5000;


// =========================
// Safe state
// =========================

void ledOffSafe(const char* reason) {
  if (digitalRead(LED_PIN) == HIGH) {
    Serial.print("LED OFF (safe state): ");
    Serial.println(reason);
  }
  digitalWrite(LED_PIN, LOW);
}


// =========================
// Wi-Fi connection
// =========================

// Why the last attempt failed, from the Wi-Fi driver (e.g. AUTH_FAIL,
// NO_AP_FOUND, HANDSHAKE_TIMEOUT). Printed while the board keeps retrying.
volatile int lastWiFiDisconnectReason = 0;

void onWiFiEvent(WiFiEvent_t event, WiFiEventInfo_t info) {
  if (event == ARDUINO_EVENT_WIFI_STA_DISCONNECTED) {
    lastWiFiDisconnectReason = info.wifi_sta_disconnected.reason;
  }
}

// Lists the networks the board can see and whether ours is among them.
// The ESP32 only sees 2.4 GHz networks; a 5 GHz-only hotspot never appears.
void scanForNetwork() {
  Serial.println("Scanning for Wi-Fi networks...");
  int n = WiFi.scanNetworks();
  bool found = false;
  for (int i = 0; i < n; i++) {
    bool match = WiFi.SSID(i) == WIFI_SSID;
    found = found || match;
    Serial.printf("  %s %-32s ch %2d  %4d dBm  %s\n", match ? ">>" : "  ",
                  WiFi.SSID(i).c_str(), WiFi.channel(i), WiFi.RSSI(i),
                  WiFi.encryptionType(i) == WIFI_AUTH_WPA3_PSK ? "WPA3-only" : "");
  }
  WiFi.scanDelete();
  if (n <= 0) Serial.println("  (no networks found)");
  if (!found) {
    Serial.println("  Your SSID is NOT visible. Check the name (case-sensitive) and that the");
    Serial.println("  hotspot uses 2.4 GHz (Android: AP band 2.4 GHz; iPhone: Maximise Compatibility).");
  }
}

void connectWiFi() {
  ledOffSafe("Wi-Fi not connected");

  WiFi.mode(WIFI_STA);
  WiFi.disconnect();
  delay(100);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to Wi-Fi");

  unsigned long attemptStart = millis();
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
    if (millis() - attemptStart >= 20000) {
      Serial.println();
      Serial.print("Wi-Fi not connected after 20 s. Last reason: ");
      Serial.print(lastWiFiDisconnectReason);
      Serial.print(" ");
      Serial.println(WiFi.disconnectReasonName((wifi_err_reason_t)lastWiFiDisconnectReason));
      Serial.println("  (AUTH_FAIL / 4WAY_HANDSHAKE_TIMEOUT = wrong password; NO_AP_FOUND = SSID not seen)");
      WiFi.disconnect();
      delay(100);
      scanForNetwork();
      WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
      Serial.print("Retrying");
      attemptStart = millis();
    }
  }

  Serial.println();
  Serial.println("Wi-Fi connected");
  Serial.print("ESP32 IP address: ");
  Serial.println(WiFi.localIP());
  // Campus networks that need a login page can whitelist the board by MAC.
  Serial.print("ESP32 Wi-Fi MAC: ");
  Serial.println(WiFi.macAddress());
}


// =========================
// Clock (best effort)
// =========================
// The arduino-esp32 TLS stack is built without certificate date checks
// (CONFIG_MBEDTLS_HAVE_TIME_DATE is off), so the broker connection does not
// need the time. The chain is still verified against ROOT_CA. NTP is tried
// briefly for log timestamps only; some networks (e.g. campus Wi-Fi) block it.

void syncClock() {
  configTime(0, 0, "pool.ntp.org", "time.google.com", "time.cloudflare.com");
  Serial.print("Syncing time via NTP");
  const unsigned long start = millis();
  time_t now = time(nullptr);
  while (now < 1700000000 && millis() - start < 10000) {  // pre-Nov-2023 = not synced
    delay(500);
    Serial.print(".");
    now = time(nullptr);
  }
  Serial.println();
  if (now < 1700000000) {
    Serial.println("NTP unavailable on this network; continuing without it.");
    return;
  }
  struct tm utc;
  gmtime_r(&now, &utc);
  Serial.print("UTC time: ");
  Serial.print(asctime(&utc));
}


// =========================
// MQTT message callback
// =========================

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String message;
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  message.trim();

  Serial.print("MQTT message on ");
  Serial.print(topic);
  Serial.print(": ");
  Serial.println(message);

  // Accept only the two known commands; ignore everything else.
  if (message == "ON") {
    digitalWrite(LED_PIN, HIGH);
    Serial.println("LED ON");
  } else if (message == "OFF") {
    digitalWrite(LED_PIN, LOW);
    Serial.println("LED OFF");
  } else {
    Serial.println("Ignored: unknown command");
  }
}


// =========================
// MQTT connection
// =========================

// Returns immediately; called from loop() at most every MQTT_RETRY_MS.
void connectMQTT() {
  Serial.print("Connecting to MQTT ");
  Serial.print(MQTT_HOST);
  Serial.print(":");
  Serial.print(MQTT_PORT);
  Serial.print(" as ");
  Serial.print(clientId);
  Serial.print("... ");

  // Last will: QoS 1, retained, "offline".
  bool ok;
  if (strlen(MQTT_USERNAME) > 0) {
    ok = mqttClient.connect(clientId.c_str(), MQTT_USERNAME, MQTT_PASSWORD,
                            STATUS_TOPIC, 1, true, "offline");
  } else {
    ok = mqttClient.connect(clientId.c_str(), STATUS_TOPIC, 1, true, "offline");
  }

  if (ok) {
    Serial.println("connected");
    mqttClient.subscribe(COMMAND_TOPIC, 1);
    Serial.print("Subscribed to: ");
    Serial.println(COMMAND_TOPIC);
    mqttClient.publish(STATUS_TOPIC, "online", true);
    Serial.print("Presence: online -> ");
    Serial.println(STATUS_TOPIC);
    return;
  }

  // rc -2 = network/TLS failure (wrong host, port, certificate or clock),
  // rc 4  = bad username/password, rc 5 = not authorised.
  Serial.print("failed, rc=");
  Serial.print(mqttClient.state());
#if MQTT_USE_TLS
  char tlsError[100];
  int tlsCode = netClient.lastError(tlsError, sizeof(tlsError));
  if (tlsCode != 0) {
    Serial.print(" | TLS: ");
    Serial.print(tlsError);
  }
#endif
  Serial.println(" | retrying in 5 s");
}


// =========================
// Setup
// =========================

void setup() {
  Serial.begin(115200);
  delay(200);

  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  // Unique per board, so two ESP32s never knock each other off the broker.
  uint64_t mac = ESP.getEfuseMac();
  char id[40];
  snprintf(id, sizeof(id), "esp32-test-lab-%04X%08X",
           (uint16_t)(mac >> 32), (uint32_t)mac);
  clientId = id;

  WiFi.onEvent(onWiFiEvent);
  connectWiFi();
  syncClock();

#if MQTT_USE_TLS
  netClient.setCACert(ROOT_CA);
#endif
  mqttClient.setServer(MQTT_HOST, MQTT_PORT);
  mqttClient.setCallback(mqttCallback);
  mqttClient.setKeepAlive(30);
  mqttClient.setSocketTimeout(10);
}


// =========================
// Main loop
// =========================

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  if (!mqttClient.connected()) {
    ledOffSafe("broker connection lost");
    unsigned long now = millis();
    if (lastMqttAttempt == 0 || now - lastMqttAttempt >= MQTT_RETRY_MS) {
      lastMqttAttempt = now;
      connectMQTT();
    }
  }

  mqttClient.loop();
}