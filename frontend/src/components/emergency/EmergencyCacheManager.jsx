import { useState, useEffect, useRef } from 'react';
import { base44 } from "@/api/base44Client";

/**
 * EMERGENCY CACHE MANAGER
 * 
 * Runs silently in background 24/7, constantly caching everything needed
 * for instant emergency response. Updates every 30 seconds.
 * 
 * GOAL: When emergency hits, ZERO wait time for data lookups.
 */
export default function EmergencyCacheManager() {
  const [lastUpdate, setLastUpdate] = useState(null);
  const [cacheStatus, setCacheStatus] = useState('initializing');
  const intervalRef = useRef(null);
  const locationWatchId = useRef(null);

  useEffect(() => {
    // Only run if user is authenticated
    base44.auth.isAuthenticated().then(isAuth => {
      if (!isAuth) return;

      // Start immediately
      updateCache();
      
      // Then every 30 seconds
      intervalRef.current = setInterval(updateCache, 30000);

      // Continuous location tracking
      startLocationTracking();
    });

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (locationWatchId.current) navigator.geolocation.clearWatch(locationWatchId.current);
    };
  }, []);

  const startLocationTracking = () => {
    if (!navigator.geolocation) return;

    // Watch position continuously
    locationWatchId.current = navigator.geolocation.watchPosition(
      (position) => {
        const locationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: Date.now()
        };
        
        // Update cache immediately
        localStorage.setItem('soro_emergency_location', JSON.stringify(locationData));
      },
      (error) => console.log('Location tracking:', error),
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const updateCache = async () => {
    try {
      const startTime = Date.now();

      // Fire all lookups in PARALLEL
      const [user, profiles, contacts, medications, vitals] = await Promise.all([
        base44.auth.me().catch(() => null),
        base44.entities.MedicalProfile.list().catch(() => []),
        base44.entities.EmergencyContact.filter({ is_primary: true }).catch(() => []),
        base44.entities.Medication.filter({ is_critical: true }).catch(() => []),
        base44.entities.VitalSign.list('-recorded_at', 1).catch(() => [])
      ]);

      const profile = profiles[0];

      // Pre-compile emergency message
      const emergencyMessage = {
        patient_name: profile?.full_name || user?.full_name || 'Patient',
        blood_type: profile?.blood_type || 'Unknown',
        allergies: profile?.allergies || [],
        cardiac_history: profile?.cardiac_history || {},
        emergency_notes: profile?.emergency_notes || '',
        contacts: contacts.map(c => ({
          id: c.id,
          name: c.name,
          phone: c.phone_number,
          email: c.email,
          relationship: c.relationship
        })),
        medications: medications.map(m => ({
          name: m.medication_name,
          dosage: m.dosage
        })),
        latest_vitals: vitals[0] || null
      };

      // Cache everything
      localStorage.setItem('soro_emergency_profile', JSON.stringify(profile));
      localStorage.setItem('soro_emergency_contacts', JSON.stringify(contacts));
      localStorage.setItem('soro_emergency_message', JSON.stringify(emergencyMessage));
      localStorage.setItem('soro_last_vitals', JSON.stringify(vitals[0]));
      
      const updateTime = Date.now() - startTime;
      setLastUpdate(new Date());
      setCacheStatus(`ready (${updateTime}ms)`);

    } catch (error) {
      console.error('Cache update error:', error);
      setCacheStatus('error');
    }
  };

  // This component renders nothing - it's a background service
  return null;
}

/**
 * HELPER: Get cached emergency data instantly (0ms)
 */
export const getCachedEmergencyData = () => {
  try {
    return {
      location: JSON.parse(localStorage.getItem('soro_emergency_location') || 'null'),
      profile: JSON.parse(localStorage.getItem('soro_emergency_profile') || 'null'),
      contacts: JSON.parse(localStorage.getItem('soro_emergency_contacts') || '[]'),
      message: JSON.parse(localStorage.getItem('soro_emergency_message') || 'null'),
      vitals: JSON.parse(localStorage.getItem('soro_last_vitals') || 'null')
    };
  } catch (e) {
    console.error('Error reading cache:', e);
    return null;
  }
};