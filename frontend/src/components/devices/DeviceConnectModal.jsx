import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, CheckCircle2, RefreshCw, ExternalLink } from "lucide-react";
import { METRIC_ICONS } from "./DeviceCatalog";

export default function DeviceConnectModal({ device, onConnect, onClose }) {
  const [step, setStep] = useState("info"); // info | saving | success | error
  const [errorMsg, setErrorMsg] = useState(null);

  const handleConnect = async () => {
    setStep("saving");
    setErrorMsg(null);
    try {
      const saved = await base44.entities.DeviceConnection.create({
        device_name: device.name,
        device_type: device.type,
        status: "connected",
        battery_level: null,
        last_sync: new Date().toISOString(),
        features: device.metrics,
        firmware_version: "—",
        auto_sync_enabled: true,
        notifications_enabled: true,
      });
      setStep("success");
      setTimeout(() => onConnect(saved), 1000);
    } catch (e) {
      console.error(e);
      setErrorMsg(e.message || "Failed to save device. Please try again.");
      setStep("error");
    }
  };

  const colorMap = {
    gray: "border-gray-400/30 bg-gray-500/10",
    teal: "border-teal-400/30 bg-teal-500/10",
    cyan: "border-cyan-400/30 bg-cyan-500/10",
    blue: "border-blue-400/30 bg-blue-500/10",
    purple: "border-purple-400/30 bg-purple-500/10",
    green: "border-green-400/30 bg-green-500/10",
    red: "border-red-400/30 bg-red-500/10",
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-[rgb(13,18,48)] rounded-2xl max-w-md w-full border border-[rgba(212,175,55,0.2)] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[rgba(255,255,255,0.08)]">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{device.icon}</span>
            <div>
              <h2 className="font-bold text-white text-lg">{device.name}</h2>
              <p className="text-gray-400 text-sm">{device.subtitle}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {step === "info" && (
            <>
              <p className="text-gray-300 text-sm">{device.description}</p>

              {/* Metrics */}
              <div>
                <p className="text-xs font-semibold text-[rgb(197,158,80)] uppercase tracking-wide mb-2">
                  Health metrics that will be imported
                </p>
                <div className="flex flex-wrap gap-2">
                  {device.metrics.map(m => (
                    <span
                      key={m}
                      className="text-xs px-2 py-1 rounded-full bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-gray-200"
                    >
                      {METRIC_ICONS[m] || "•"} {m}
                    </span>
                  ))}
                </div>
              </div>

              {/* Steps */}
              <div className={`rounded-xl p-4 border ${colorMap[device.color] || colorMap.blue}`}>
                <p className="text-xs font-semibold text-[rgb(197,158,80)] mb-3 uppercase tracking-wide">
                  How to connect
                </p>
                <ol className="space-y-2">
                  {device.instructions.map((step, i) => (
                    <li key={i} className="flex gap-2 text-sm text-gray-300">
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[rgba(197,158,80,0.2)] text-[rgb(197,158,80)] text-xs flex items-center justify-center font-bold">
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              {device.note && (
                <p className="text-xs text-gray-500 italic">{device.note}</p>
              )}

              <div className="space-y-3">
                <div className="rounded-xl p-4 border border-green-400/30 bg-green-500/10 text-sm space-y-2">
                  <p className="font-semibold text-green-300">✅ Your watch is already syncing to your phone</p>
                  <p className="text-gray-300 text-xs">SORO now needs permission to <strong className="text-white">read</strong> that data from {device.name}. Open this page on your phone's browser and tap Connect — it will redirect you to {device.brand}'s login to grant access.</p>
                </div>

                <Button
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    alert('Link copied! Paste it in your phone browser to connect.');
                  }}
                  className="w-full"
                  style={{ background: 'rgb(197,158,80)', color: 'rgb(10,14,39)', fontWeight: 700 }}
                >
                  📋 Copy Link to Open in Browser
                </Button>
              </div>
            </>
          )}

          {step === "saving" && (
            <div className="py-8 flex flex-col items-center gap-3">
              <RefreshCw className="w-8 h-8 text-[rgb(197,158,80)] animate-spin" />
              <p className="text-white font-semibold">Saving device connection…</p>
            </div>
          )}

          {step === "error" && (
            <div className="py-4 space-y-4">
              <p className="text-red-400 text-sm">{errorMsg}</p>
              <Button onClick={() => setStep("info")} variant="outline" className="w-full">Try Again</Button>
            </div>
          )}

          {step === "success" && (
            <div className="py-6 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9 text-green-400" />
              </div>
              <h3 className="text-white font-bold text-lg">{device.name} Connected!</h3>
              <p className="text-gray-400 text-sm">
                {device.metrics.length} health metrics are now being imported automatically.
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-2">
                {device.metrics.map(m => (
                  <Badge key={m} className="bg-green-500/10 text-green-300 border-green-500/20 text-xs">
                    {METRIC_ICONS[m] || "✓"} {m}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}