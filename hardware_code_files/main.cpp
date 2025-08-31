#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>

// WiFi credentials
const char *ssid = "rohith";
const char *password = "rohith121";

// HiveMQ Cloud
const char *mqtt_server = "59ba118273ac411c90c6124b21597e1a.s1.eu.hivemq.cloud";
const int mqtt_port = 8883;
const char *mqtt_user = "rohith";
const char *mqtt_pass = "Rohith121";

// Track last heartbeat
unsigned long lastHeartbeat = 0;
const unsigned long heartbeatInterval = 30000; // 30s

// Topics for 3 devices
const char *controlTopics[] = {
    "remotex/device1", // LED
    "remotex/device2", // Relay 1
    "remotex/device3"  // Relay 2
};
const char *stateTopics[] = {
    "remotex/device1/state",
    "remotex/device2/state",
    "remotex/device3/state"};

const char *esp32StatusTopic = "remotex/esp32/status";

// Hardware pins
const int devicePins[] = {2, 4, 5}; // LED=2, Relay1=4, Relay2=5
const int numDevices = 3;

// TLS client
WiFiClientSecure espClient;
PubSubClient client(espClient);

void publishEsp32Status(const char *status)
{
  client.publish(esp32StatusTopic, status, true); // retain status
  Serial.printf("📡 ESP32 status: %s\n", status);
}

void publishState(int device, const char *state)
{
  client.publish(stateTopics[device], state, true); // retain state
  Serial.printf("📤 Device %d state updated: %s\n", device + 1, state);
}

// Handle messages
void callback(char *topic, byte *payload, unsigned int length)
{
  String msg;
  for (unsigned int i = 0; i < length; i++)
  {
    msg += (char)payload[i];
  }

  Serial.printf("📩 [%s] %s\n", topic, msg.c_str());

  for (int i = 0; i < numDevices; i++)
  {
    if (String(topic) == controlTopics[i])
    {
      if (msg == "ON")
      {
        digitalWrite(devicePins[i], HIGH);
        publishState(i, "ON");
      }
      else if (msg == "OFF")
      {
        digitalWrite(devicePins[i], LOW);
        publishState(i, "OFF");
      }
    }
  }
}

// Reconnect MQTT
void reconnect()
{
  while (!client.connected())
  {
    Serial.print("🔄 Attempting MQTT connection...");
    if (client.connect("ESP32Client", mqtt_user, mqtt_pass,esp32StatusTopic, 0, true, "UNACTIVE"))
    {
      Serial.println("✅ connected");
      // Subscribe to all control topics
      for (int i = 0; i < numDevices; i++)
      {
        client.subscribe(controlTopics[i]);
        publishState(i, "OFF"); // initial state
        // Mark ESP32 as active
        publishEsp32Status("ACTIVE");
      }
    }
    else
    {
      Serial.print("❌ failed, rc=");
      Serial.print(client.state());
      Serial.println(" retrying in 5s");
      publishEsp32Status("UNACTIVE");
      delay(5000);
    }
  }
}

void setup()
{
  Serial.begin(115200);

  // Setup pins
  for (int i = 0; i < numDevices; i++)
  {
    pinMode(devicePins[i], OUTPUT);
    digitalWrite(devicePins[i], LOW);
  }

  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED)
  {
    delay(1000);
    Serial.println("🔌 Connecting to WiFi...");
  }
  Serial.println("✅ WiFi connected!");

  // TLS (skip certs for now)
  espClient.setInsecure();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void loop()
{
  if (!client.connected())
  {
    reconnect();
  }
  client.loop();
  unsigned long now = millis();
  if (now - lastHeartbeat > heartbeatInterval) {
    lastHeartbeat = now;
    publishEsp32Status("ACTIVE");
  }
}
