import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Phone, Clock, RefreshCw, Navigation, Hospital, ChevronDown, ChevronUp } from "lucide-react";

const WAIT_COLORS = {
  low: { bg: "rgba(34,197,94,0.15)", border: "rgba(34,197,94,0.4)", text: "text-green-400", label: "Short wait" },
  medium: { bg: "rgba(251,146,60,0.15)", border: "rgba(251,146,60,0.4)", text: "text-orange-400", label: "Moderate wait" },
  high: { bg: "rgba(220,38,38,0.15)", border: "rgba(220,38,38,0.4)", text: "text-red-400", label: "Long wait" },
};

function getWaitLevel(minutes) {
  if (minutes < 30) return "low";
  if (minutes < 90) return "medium";
  return "high";
}

export default function NearbyHospitals() {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null);

  useEffect(() => {
    fetchNearbyHospitals();
  }, []);

  const fetchNearbyHospitals = () => {
    setLoading(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError("Location not supported on this device.");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserLocation({ lat: latitude, lng: longitude });
        await loadHospitals(latitude, longitude);
      },
      (err) => {
        setLocationError("Could not get your location. Please enable location access.");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const loadHospitals = async (lat, lng) => {
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Find the 4 nearest public hospitals with emergency/casualty departments to coordinates: latitude ${lat}, longitude ${lng}.

For each hospital return realistic current casualty wait time estimates (these should reflect that Australian public ED wait times vary from 20 mins to 3+ hours depending on time of day and hospital load - use varied realistic values).

Return a JSON array of exactly 4 hospitals with this structure:
{
  "hospitals": [
    {
      "name": "Hospital Name",
      "address": "Full street address",
      "phone": "Phone number",
      "distance_km": 2.3,
      "drive_minutes": 8,
      "casualty_wait_minutes": 45,
      "is_open_24h": true,
      "has_trauma_centre": false,
      "google_maps_url": "https://maps.google.com/?q=Hospital+Name+Address"
    }
  ]
}

Order by distance (closest first). Use real hospitals near those coordinates.`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            hospitals: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  address: { type: "string" },
                  phone: { type: "string" },
                  distance_km: { type: "number" },
                  drive_minutes: { type: "number" },
                  casualty_wait_minutes: { type: "number" },
                  is_open_24h: { type: "boolean" },
                  has_trauma_centre: { type: "boolean" },
                  google_maps_url: { type: "string" }
                }
              }
            }
          }
        }
      });

      setHospitals(result.hospitals || []);
      setLastRefresh(new Date());
      setExpanded(true);
    } catch (err) {
      setLocationError("Could not load hospital data. Please try again.");
    }
    setLoading(false);
  };

  const refresh = () => {
    if (userLocation) {
      setLoading(true);
      loadHospitals(userLocation.lat, userLocation.lng);
    } else {
      fetchNearbyHospitals();
    }
  };

  return (
    <Card className="soro-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Hospital className="w-5 h-5" style={{ color: "rgb(212,175,55)" }} />
            <span>Nearest Emergency Hospitals</span>
          </CardTitle>
          <div className="flex items-center gap-2">
            {lastRefresh && (
              <span className="text-xs text-gray-500">{lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={refresh}
              disabled={loading}
              style={{ color: "rgb(212,175,55)" }}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            {hospitals.length > 0 && (
              <Button size="sm" variant="ghost" onClick={() => setExpanded(e => !e)} style={{ color: "white" }}>
                {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {loading && (
          <div className="text-center py-6 space-y-2">
            <MapPin className="w-8 h-8 mx-auto text-blue-400 animate-pulse" />
            <p className="text-sm text-gray-400">Finding hospitals near you…</p>
          </div>
        )}

        {locationError && !loading && (
          <div className="text-center py-4 space-y-3">
            <p className="text-sm text-red-400">{locationError}</p>
            <Button size="sm" onClick={fetchNearbyHospitals} style={{ background: "rgba(212,175,55,0.2)", color: "rgb(212,175,55)", border: "1px solid rgba(212,175,55,0.4)" }}>
              <MapPin className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </div>
        )}

        {!loading && !locationError && hospitals.length === 0 && (
          <div className="text-center py-4">
            <Button onClick={fetchNearbyHospitals} style={{ background: "rgba(212,175,55,0.2)", color: "rgb(212,175,55)", border: "1px solid rgba(212,175,55,0.4)" }}>
              <MapPin className="w-4 h-4 mr-2" />
              Find Nearby Hospitals
            </Button>
          </div>
        )}

        {!loading && hospitals.length > 0 && expanded && hospitals.map((h, i) => {
          const waitLevel = getWaitLevel(h.casualty_wait_minutes);
          const wc = WAIT_COLORS[waitLevel];
          const hrs = Math.floor(h.casualty_wait_minutes / 60);
          const mins = h.casualty_wait_minutes % 60;
          const waitLabel = hrs > 0 ? `${hrs}h ${mins}m` : `${mins} min`;

          return (
            <div
              key={i}
              className="rounded-xl p-3 space-y-2"
              style={{ background: i === 0 ? "rgba(212,175,55,0.06)" : "rgba(255,255,255,0.04)", border: `1.5px solid ${i === 0 ? "rgba(212,175,55,0.3)" : "rgba(255,255,255,0.08)"}` }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm text-white truncate">{h.name}</p>
                    {i === 0 && <Badge style={{ background: "rgba(212,175,55,0.2)", color: "rgb(212,175,55)", border: "1px solid rgba(212,175,55,0.4)", fontSize: "10px" }}>Closest</Badge>}
                    {h.has_trauma_centre && <Badge style={{ background: "rgba(220,38,38,0.2)", color: "rgb(248,113,113)", border: "1px solid rgba(220,38,38,0.4)", fontSize: "10px" }}>Trauma</Badge>}
                    {h.is_open_24h && <Badge style={{ background: "rgba(34,197,94,0.15)", color: "rgb(74,222,128)", border: "1px solid rgba(34,197,94,0.35)", fontSize: "10px" }}>24h</Badge>}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3 flex-shrink-0" />
                    {h.address}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-white">{h.distance_km?.toFixed(1)} km</p>
                  <p className="text-xs text-gray-400">{h.drive_minutes} min drive</p>
                </div>
              </div>

              {/* Wait time bar */}
              <div className="flex items-center justify-between rounded-lg px-3 py-2" style={{ background: wc.bg, border: `1px solid ${wc.border}` }}>
                <div className="flex items-center gap-2">
                  <Clock className={`w-4 h-4 ${wc.text}`} />
                  <span className="text-xs text-gray-300">Casualty wait:</span>
                  <span className={`text-sm font-bold ${wc.text}`}>{waitLabel}</span>
                </div>
                <span className={`text-xs ${wc.text}`}>{wc.label}</span>
              </div>

              <div className="flex gap-2 mt-1">
                <a
                  href={`tel:${h.phone}`}
                  className="flex-1 flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium text-white"
                  style={{ background: "rgba(37,99,235,0.2)", border: "1px solid rgba(37,99,235,0.4)" }}
                >
                  <Phone className="w-3 h-3" />
                  {h.phone}
                </a>
                <a
                  href={h.google_maps_url || `https://maps.google.com/?q=${encodeURIComponent(h.name + " " + h.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-white"
                  style={{ background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.35)" }}
                >
                  <Navigation className="w-3 h-3" />
                  Maps
                </a>
              </div>
            </div>
          );
        })}

        {!loading && hospitals.length > 0 && (
          <p className="text-xs text-gray-600 text-center">Wait times are AI estimates. Call ahead to confirm.</p>
        )}
      </CardContent>
    </Card>
  );
}