import React, { useEffect, useRef } from "react";

// Demo patient coordinates (Melbourne metro area)
const DEMO_COORDS = {
  7821: { lat: -37.810, lon: 144.963 },
  7822: { lat: -37.795, lon: 144.935 },
  7823: { lat: -37.830, lon: 144.980 },
  7824: { lat: -37.850, lon: 144.920 },
  7825: { lat: -37.770, lon: 144.955 },
  7826: { lat: -37.815, lon: 145.010 },
  7827: { lat: -37.800, lon: 144.900 },
  7828: { lat: -37.840, lon: 144.970 },
};

// Assign stable demo coords by index if not in map
function getCoords(c, idx) {
  if (c.lat && c.lon) return { lat: c.lat, lon: c.lon };
  const keys = Object.keys(DEMO_COORDS);
  const key  = keys[idx % keys.length];
  return DEMO_COORDS[key];
}

const STATUS_COLOR = {
  emergency: "#ef4444",
  watch:     "#f59e0b",
  stable:    "#22c55e",
};

export default function PatientMap({ cases }) {
  const mapRef      = useRef(null);
  const leafletRef  = useRef(null);
  const markersRef  = useRef([]);
  const heatRef     = useRef(null);
  const initRef     = useRef(false);

  // Inject Leaflet CSS + JS dynamically once
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    // CSS
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id   = "leaflet-css";
      link.rel  = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    // JS
    const loadLeaflet = () => {
      if (window.L) { initMap(); return; }
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = () => {
        // Load heat layer after Leaflet
        const heat = document.createElement("script");
        heat.src = "https://unpkg.com/leaflet.heat/dist/leaflet-heat.js";
        heat.onload = initMap;
        document.head.appendChild(heat);
      };
      document.head.appendChild(script);
    };

    loadLeaflet();
  }, []);

  function initMap() {
    if (!mapRef.current || leafletRef.current) return;
    const L = window.L;

    const map = L.map(mapRef.current, {
      center: [-37.81, 144.96],
      zoom: 11,
      zoomControl: true,
      attributionControl: false,
    });

    // Dark tile layer
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 18,
    }).addTo(map);

    leafletRef.current = map;

    // Heat layer
    if (window.L.heatLayer) {
      heatRef.current = window.L.heatLayer([], {
        radius: 35, blur: 25, maxZoom: 14,
        gradient: { 0.2: "#22c55e", 0.5: "#f59e0b", 0.8: "#ef4444", 1.0: "#ff0000" },
      }).addTo(map);
    }
  }

  // Update markers & heat whenever cases change
  useEffect(() => {
    const L = window.L;
    if (!L || !leafletRef.current) return;

    // Clear old markers
    markersRef.current.forEach(m => leafletRef.current.removeLayer(m));
    markersRef.current = [];

    const heatPoints = [];

    cases.forEach((c, idx) => {
      const { lat, lon } = getCoords(c, idx);
      const color  = STATUS_COLOR[c.status] || "#22c55e";
      const weight = c.status === "emergency" ? 1 : c.status === "watch" ? 0.6 : 0.2;

      // Custom circle marker
      const icon = L.divIcon({
        className: "",
        html: `<div style="
          width:${c.status === "emergency" ? 18 : 14}px;
          height:${c.status === "emergency" ? 18 : 14}px;
          background:${color};
          border-radius:50%;
          border:2px solid ${c.status === "emergency" ? "#fff" : "rgba(0,0,0,0.4)"};
          box-shadow:0 0 ${c.status === "emergency" ? "12px 4px" : "6px 1px"} ${color};
          ${c.status === "emergency" ? "animation:cr-pulse 1s infinite;" : ""}
        "></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      const marker = L.marker([lat, lon], { icon })
        .addTo(leafletRef.current)
        .bindPopup(`
          <div style="background:#111827;color:#e6edf3;padding:8px 12px;border-radius:8px;min-width:140px;font-family:Arial;">
            <b style="color:${color}">${c.name}</b><br/>
            <span style="font-size:12px">♥ HR: <b>${c.hr} bpm</b></span><br/>
            ${c.spo2 ? `<span style="font-size:12px">O₂: <b>${c.spo2}%</b></span><br/>` : ""}
            <span style="font-size:11px;color:${color};text-transform:uppercase;font-weight:700">${c.status}</span>
          </div>
        `, { className: "soro-popup" });

      markersRef.current.push(marker);
      heatPoints.push([lat, lon, weight]);
    });

    if (heatRef.current) {
      heatRef.current.setLatLngs(heatPoints);
    }
  }, [cases]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (leafletRef.current) {
        leafletRef.current.remove();
        leafletRef.current = null;
      }
    };
  }, []);

  const emergencies = cases.filter(c => c.status === "emergency").length;
  const watching    = cases.filter(c => c.status === "watch").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", position: "relative" }}>
      {/* Header */}
      <div style={{
        position: "absolute", top: 8, left: 8, zIndex: 1000,
        background: "rgba(11,15,20,0.85)", borderRadius: 8,
        padding: "5px 10px", backdropFilter: "blur(8px)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}>
        <div style={{ fontSize: 8, fontWeight: 700, color: "#4b5563", letterSpacing: "0.1em", marginBottom: 3 }}>PATIENT MAP</div>
        <div style={{ display: "flex", gap: 8 }}>
          {[
            { label: "EMERG", val: emergencies, color: "#ef4444" },
            { label: "WATCH", val: watching,    color: "#f59e0b" },
            { label: "TOTAL", val: cases.length, color: "#60a5fa" },
          ].map(t => (
            <div key={t.label} style={{ textAlign: "center" }}>
              <div style={{ color: t.color, fontSize: 14, fontWeight: 900, lineHeight: 1 }}>{t.val}</div>
              <div style={{ color: "#374151", fontSize: 7, letterSpacing: "0.06em" }}>{t.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div style={{
        position: "absolute", bottom: 8, left: 8, zIndex: 1000,
        background: "rgba(11,15,20,0.85)", borderRadius: 8,
        padding: "6px 10px", backdropFilter: "blur(8px)",
        border: "1px solid rgba(255,255,255,0.08)",
        display: "flex", flexDirection: "column", gap: 4,
      }}>
        {[
          { color: "#ef4444", label: "Emergency" },
          { color: "#f59e0b", label: "Watch"     },
          { color: "#22c55e", label: "Stable"    },
        ].map(l => (
          <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: l.color, boxShadow: `0 0 4px ${l.color}` }} />
            <span style={{ color: "#9ca3af", fontSize: 9 }}>{l.label}</span>
          </div>
        ))}
        <div style={{ marginTop: 2, borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 4 }}>
          <span style={{ color: "#374151", fontSize: 8 }}>Heatmap = risk density</span>
        </div>
      </div>

      {/* Map container */}
      <div ref={mapRef} style={{ flex: 1, width: "100%" }} />

      <style>{`
        .soro-popup .leaflet-popup-content-wrapper {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .soro-popup .leaflet-popup-tip { background: #111827 !important; }
        .leaflet-container { background: #0b0f14 !important; }
      `}</style>
    </div>
  );
}