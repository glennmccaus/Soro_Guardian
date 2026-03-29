/**
 * useEmergencyGPS — sends patient GPS location to backend during active emergencies.
 * Runs automatically when emergency is active. Stops when emergency ends.
 * Location shared only with backend — family sees it via family/view endpoint.
 */
import { useEffect, useRef, useCallback } from 'react';

const API = process.env.REACT_APP_BACKEND_URL;
const UPDATE_INTERVAL_MS = 20000; // every 20 seconds

export default function useEmergencyGPS(emergencyActive) {
  const watchRef = useRef(null);
  const intervalRef = useRef(null);
  const lastPos = useRef(null);

  const sendLocation = useCallback(async (position) => {
    try {
      await fetch(`${API}/api/emergency/location`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed: position.coords.speed,
        }),
      });
    } catch (e) {
      // Silent — GPS errors must never interrupt emergency workflow
    }
  }, []);

  useEffect(() => {
    if (!emergencyActive) {
      // Clear any existing watchers
      if (watchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    if (!navigator.geolocation) return;

    // Start watching position
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        lastPos.current = pos;
        sendLocation(pos);
      },
      (err) => console.warn('GPS error during emergency:', err.message),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );

    // Also send on interval in case watchPosition stalls
    intervalRef.current = setInterval(() => {
      if (lastPos.current) sendLocation(lastPos.current);
    }, UPDATE_INTERVAL_MS);

    return () => {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [emergencyActive, sendLocation]);
}
