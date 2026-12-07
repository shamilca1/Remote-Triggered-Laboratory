// Template for secrets.h. Copy this file to secrets.h and fill in real values.
// secrets.h is git-ignored; this example file is the one that gets committed.
#pragma once

// Wi-Fi (2.4 GHz only)
#define WIFI_SSID     "your-wifi-name"
#define WIFI_PASSWORD "your-wifi-password"

// EMQX Cloud: deployment Overview -> connection address (host only, no mqtts:// and no port)
#define MQTT_HOST     "xxxxxxxx.ala.asia-southeast1.emqxsl.com"
#define MQTT_PORT     8883
#define MQTT_USE_TLS  1

// EMQX Cloud: Access Control -> Authentication -> the ESP32 login
#define MQTT_USERNAME "esp32-test-lab"
#define MQTT_PASSWORD "your-esp32-mqtt-password"

// Local Mosquitto instead: your PC's LAN IP, port 1883, MQTT_USE_TLS 0,
// and empty strings for MQTT_USERNAME / MQTT_PASSWORD.
