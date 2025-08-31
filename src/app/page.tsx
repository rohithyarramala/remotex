"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { getMqttClient } from "../lib/mqttClient";
import type { MqttClient } from "mqtt";

interface Device {
  id: number;
  name: string;
  description: string;
  topic: string;
}

type StatusMap = { [key: string]: string };

export default function Home() {
  const [devices, setDevices] = useState<Device[]>([
    {
      id: 1,
      name: "Smart Lamp",
      description: "Control your lamp from anywhere.",
      topic: "remotex/device1",
    },
    {
      id: 2,
      name: "Garage Door",
      description: "Open/close your garage remotely.",
      topic: "remotex/device2",
    },
    {
      id: 3,
      name: "Garden Sprinkler",
      description: "Water your garden with a tap.",
      topic: "remotex/device3",
    },
  ]);
  // Ref to always have latest devices in MQTT handler
  const devicesRef = useRef<Device[]>(devices);
  useEffect(() => {
    devicesRef.current = devices;
  }, [devices]);
  const [status, setStatus] = useState<StatusMap>({
    "1": "OFF",
    "2": "OFF",
    "3": "OFF",
  });
  const [client, setClient] = useState<MqttClient | null>(null);
  const [esp32Status, setEsp32Status] = useState<"ACTIVE" | "UNACTIVE">(
    "UNACTIVE"
  );
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [currentDevice, setCurrentDevice] = useState<Device | null>(null);
  const [activeTab, setActiveTab] = useState<"mission" | "vision" | "why">(
    "mission"
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsLoggedIn(localStorage.getItem("remotex_logged_in") === "true");
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    const mqttClient = getMqttClient();
    setClient(mqttClient);
    // Monitor ESP32 status on 'remotex/esp32/status' topic
    mqttClient.subscribe("remotex/esp32/status");
    devicesRef.current.forEach((device) => {
      mqttClient.subscribe(`${device.topic}/state`);
    });
    const handler = (t: string, message: Buffer) => {
      // ESP32 status from 'remotex/esp32/status' topic
      if (t === "remotex/esp32/status") {
        setEsp32Status(message.toString() === "ACTIVE" ? "ACTIVE" : "UNACTIVE");
      }
      devicesRef.current.forEach((device) => {
        if (t === `${device.topic}/state`) {
          setStatus((prev) => ({
            ...prev,
            [String(device.id)]: message.toString(),
          }));
        }
      });
    };
    mqttClient.on("message", handler);
    return () => {
      mqttClient.off("message", handler);
      mqttClient.end();
    };
  }, [isLoggedIn]);

  const toggleRelay = (device: Device) => {
    if (!client) return;
    const newStatus = status[String(device.id)] === "ON" ? "OFF" : "ON";
    // Optimistically update UI
    setStatus((prev) => ({
      ...prev,
      [String(device.id)]: newStatus,
    }));
    client.publish(device.topic, newStatus);
  };

  const openEditModal = (device: Device) => {
    setCurrentDevice(device);
    setIsEditModalOpen(true);
  };

  const handleEditDevice = () => {
    if (currentDevice) {
      setDevices((prev) =>
        prev.map((d) =>
          d.id === currentDevice.id
            ? {
                ...d,
                name: currentDevice.name,
                description: currentDevice.description,
              }
            : d
        )
      );
      setIsEditModalOpen(false);
      setCurrentDevice(null);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 font-sans">
      <style jsx global>{`
        @keyframes fadeSlideIn {
          0% {
            opacity: 0;
            transform: translateY(20px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
        }
      `}</style>

      {/* Navigation */}
      <nav className="flex justify-between items-center p-6 bg-white shadow-lg sticky top-0 z-50">
        <div className="flex items-center gap-6">
          <span className="text-3xl font-extrabold text-gray-800 tracking-tight">
            remoteX
          </span>
          {/* ESP32 status for first device only */}
          {isLoggedIn ? (
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span
                  className={
                    esp32Status === "ACTIVE"
                      ? "inline-block w-3 h-3 rounded-full bg-green-500"
                    : "inline-block w-3 h-3 rounded-full bg-gray-400"
                }
              ></span>
              ESP32: {esp32Status === "ACTIVE" ? "Active" : "Inactive"}
            </span>
          ) : (
            <></>
          )}
        </div>
        {isLoggedIn ? (
          <button
            onClick={() => {
              localStorage.removeItem("remotex_logged_in");
              setIsLoggedIn(false);
            }}
            className="text-red-500 font-medium text-lg hover:text-red-600 transition-colors duration-200"
          >
            Logout
          </button>
        ) : (
          <Link
            href="/login"
            className="text-blue-600 font-medium text-lg hover:text-blue-700 transition-colors duration-200"
          >
            Login
          </Link>
        )}
      </nav>

      {!isLoggedIn ? (
        <>
          {/* Hero Section */}
          <section className="min-h-[80vh] bg-gradient-to-r from-blue-600 to-purple-600 text-white flex flex-col justify-center items-center px-4 py-16">
            <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight mb-6 animate-[fadeSlideIn_1s_ease-out] text-center">
              remoteX: Make Anything Remote
            </h1>
            <p className="text-xl md:text-2xl max-w-3xl text-center mb-8 leading-relaxed animate-[fadeSlideIn_1.2s_ease-out]">
              Transform your old devices into smart ones. From vintage fans to
              water pumps, remoteX upgrades your world without waste.
            </p>
            <Link href="/login">
              <button className="bg-white text-blue-600 font-bold text-lg py-3 px-8 rounded-full shadow-xl hover:bg-gray-100 transition-all duration-300 animate-[scaleIn_1s_ease-out]">
                Get Started
              </button>
            </Link>
          </section>

          {/* Tabs Section */}
          <section className="py-16 px-4 max-w-5xl mx-auto">
            <div className="flex justify-center mb-8">
              <div className="flex space-x-4 bg-gray-100 p-1 rounded-full">
                <button
                  onClick={() => setActiveTab("mission")}
                  className={`px-6 py-2 rounded-full font-medium text-sm transition-colors duration-200 ${
                    activeTab === "mission"
                      ? "bg-blue-600 text-white"
                      : "text-gray-600 hover:text-gray-800"
                  }`}
                >
                  Our Mission
                </button>
                <button
                  onClick={() => setActiveTab("vision")}
                  className={`px-6 py-2 rounded-full font-medium text-sm transition-colors duration-200 ${
                    activeTab === "vision"
                      ? "bg-blue-600 text-white"
                      : "text-gray-600 hover:text-gray-800"
                  }`}
                >
                  Our Vision
                </button>
                <button
                  onClick={() => setActiveTab("why")}
                  className={`px-6 py-2 rounded-full font-medium text-sm transition-colors duration-200 ${
                    activeTab === "why"
                      ? "bg-blue-600 text-white"
                      : "text-gray-600 hover:text-gray-800"
                  }`}
                >
                  Why remoteX
                </button>
              </div>
            </div>
            <div className="animate-[fadeSlideIn_1s_ease-out]">
              {activeTab === "mission" && (
                <div className="text-center">
                  <h2 className="text-3xl font-bold mb-4">Our Mission</h2>
                  <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                    We empower everyone to modernize their devices, making smart
                    technology accessible without replacing what you already
                    own.
                  </p>
                </div>
              )}
              {activeTab === "vision" && (
                <div className="text-center">
                  <h2 className="text-3xl font-bold mb-4">Our Vision</h2>
                  <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                    A world where every device, old or new, can be seamlessly
                    connected and controlled, creating a sustainable smart
                    future.
                  </p>
                </div>
              )}
              {activeTab === "why" && (
                <div className="text-center">
                  <h2 className="text-3xl font-bold mb-4">
                    Why remoteX Exists
                  </h2>
                  <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                    Most “smart” devices force you to buy new, leaving billions
                    of old devices obsolete. remoteX gives them a second life,
                    smarter than ever.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Features Cards */}
          <section className="py-16 px-4 bg-blue-50">
            <h2 className="text-4xl font-bold text-center mb-12 animate-[fadeSlideIn_1s_ease-out]">
              Why Choose remoteX
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
              <div className="bg-white rounded-2xl shadow-lg p-8 text-center hover:shadow-xl transition-all duration-300 animate-[scaleIn_1.2s_ease-out]">
                <h3 className="text-xl font-semibold mb-3 text-gray-800">
                  Retrofit Any Device
                </h3>
                <p className="text-gray-500">
                  Upgrade your existing devices without replacing them, saving
                  money and reducing waste.
                </p>
              </div>
              <div className="bg-white rounded-2xl shadow-lg p-8 text-center hover:shadow-xl transition-all duration-300 animate-[scaleIn_1.3s_ease-out]">
                <h3 className="text-xl font-semibold mb-3 text-gray-800">
                  Seamless Integration
                </h3>
                <p className="text-gray-500">
                  Easily integrate with switchboards, homes, offices, and
                  factories for effortless control.
                </p>
              </div>
              <div className="bg-white rounded-2xl shadow-lg p-8 text-center hover:shadow-xl transition-all duration-300 animate-[scaleIn_1.4s_ease-out]">
                <h3 className="text-xl font-semibold mb-3 text-gray-800">
                  AI-Driven Automation
                </h3>
                <p className="text-gray-500">
                  Experience predictive automation that adapts to your needs
                  intelligently.
                </p>
              </div>
            </div>
          </section>

          {/* Use Cases Grid */}
          <section className="py-16 px-4 max-w-6xl mx-auto">
            <h2 className="text-4xl font-bold text-center mb-12 animate-[fadeSlideIn_1s_ease-out]">
              Use Cases
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  title: "Home Automation",
                  desc: "Control lights, fans, and appliances from anywhere.",
                },
                {
                  title: "Office Efficiency",
                  desc: "Manage office devices remotely for energy savings.",
                },
                {
                  title: "Industrial Control",
                  desc: "Upgrade factory equipment with smart controls.",
                },
                {
                  title: "Garden Management",
                  desc: "Automate sprinklers for effortless gardening.",
                },
              ].map((useCase, index) => (
                <div
                  key={index}
                  className="bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl p-6 text-center hover:scale-105 transition-transform duration-300 animate-[scaleIn_1.${2 + index}s_ease-out]"
                >
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">
                    {useCase.title}
                  </h3>
                  <p className="text-gray-600 text-sm">{useCase.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        <section className="flex justify-center gap-8 flex-wrap my-12 max-w-5xl mx-auto">
          {devices.map((device) => (
            <div
              key={device.id}
              className="bg-white rounded-2xl shadow-xl p-8 w-80 text-center hover:shadow-2xl transition-all duration-300 animate-[fadeSlideIn_1.2s_ease-out]"
            >
              <h2 className="text-2xl font-bold mb-3 text-gray-800">
                {device.name}
              </h2>
              <p className="text-gray-500 mb-6 text-sm">{device.description}</p>
              <div className="flex justify-center gap-4">
                <button
                  onClick={() => toggleRelay(device)}
                  className={`${
                    status[String(device.id)] === "ON"
                      ? "bg-red-500 hover:bg-red-600"
                      : "bg-blue-600 hover:bg-blue-700"
                  } text-white font-semibold py-2 px-6 rounded-lg shadow-md transition-all duration-200`}
                >
                  {status[String(device.id)] === "ON" ? "Turn OFF" : "Turn ON"}
                </button>
                <button
                  onClick={() => openEditModal(device)}
                  className="bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-gray-300 transition-all duration-200"
                >
                  Edit
                </button>
              </div>
              <div
                className={`mt-4 text-sm font-medium ${
                  status[String(device.id)] === "ON"
                    ? "text-green-500"
                    : "text-gray-500"
                }`}
              >
                Status: {status[String(device.id)]}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Edit Device Modal */}
      {isEditModalOpen && currentDevice && (
        <div className="modal-overlay">
          <div className="bg-white rounded-2xl p-8 w-96 animate-[scaleIn_0.3s_ease-out]">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">
              Edit Device
            </h2>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name
              </label>
              <input
                type="text"
                value={currentDevice.name}
                onChange={(e) =>
                  setCurrentDevice({ ...currentDevice, name: e.target.value })
                }
                className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <input
                type="text"
                value={currentDevice.description}
                onChange={(e) =>
                  setCurrentDevice({
                    ...currentDevice,
                    description: e.target.value,
                  })
                }
                className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex justify-end gap-4">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-gray-600 font-medium py-2 px-4 rounded-lg hover:bg-gray-100 transition-all duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleEditDevice}
                className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 transition-all duration-200"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="text-center text-gray-500 text-sm py-6">
        &copy; {new Date().getFullYear()} remoteX. Make anything remote.
      </footer>
    </main>
  );
}
