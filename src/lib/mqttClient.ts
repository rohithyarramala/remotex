// lib/mqttClient.ts
import mqtt from "mqtt";

let client: mqtt.MqttClient | null = null;

export function getMqttClient(): mqtt.MqttClient {
  if (typeof window === "undefined") {
    throw new Error("MQTT client can only be used in the browser.");
  }

  if (client && client.connected) return client;

  client = mqtt.connect("wss://59ba118273ac411c90c6124b21597e1a.s1.eu.hivemq.cloud:8884/mqtt", {
      username: "rohith",
      password: "Rohith121",
      clean: true,
      reconnectPeriod: 1000,
      connectTimeout: 30 * 1000,
    });

  client.on("reconnect", () => console.info("MQTT reconnecting..."));
  client.on("error", (err) => console.error("MQTT error:", err));
  client.on("close", () => console.warn("MQTT connection closed"));

  return client;
}
