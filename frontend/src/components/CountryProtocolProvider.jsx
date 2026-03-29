import React, { createContext, useContext, useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";

const CountryProtocolContext = createContext(null);

export const useCountryProtocol = () => {
  const context = useContext(CountryProtocolContext);
  if (!context) {
    // Return default Australia protocol if not loaded yet
    return {
      protocol: {
        country_code: 'AU',
        country_name: 'Australia',
        emergency_number: '000',
        date_format: 'DD/MM/YYYY',
        time_format: '12h',
        measurement_system: 'metric',
        temperature_unit: 'celsius',
        currency: { code: 'AUD', symbol: '$' },
        medical_terminology: {
          doctor_title: 'GP',
          pharmacy_term: 'Chemist',
          ambulance_term: 'Ambulance',
          hospital_er_term: 'Emergency Department'
        },
        emergency_voice_commands: [{
          language: 'en-AU',
          commands: ['Hey Soro get help', 'Hey Soro emergency', 'Hey Soro call emergency']
        }]
      },
      isLoading: true,
      detectionMethod: 'default'
    };
  }
  return context;
};

export default function CountryProtocolProvider({ children }) {
  const [protocol, setProtocol] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [detectionMethod, setDetectionMethod] = useState('default');

  useEffect(() => {
    detectAndLoadProtocol();
  }, []);

  const detectAndLoadProtocol = async () => {
    try {
      // Try to get GPS location
      let latitude = null;
      let longitude = null;

      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false,
            timeout: 5000,
            maximumAge: 300000 // Cache for 5 minutes
          });
        });
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      } catch (gpsError) {
        console.log('GPS not available, will use IP detection');
      }

      // Call country detection function
      const response = await base44.functions.invoke('determineCountryProtocol', {
        action: 'detect_country',
        latitude,
        longitude
      });

      if (response.data.success) {
        setProtocol(response.data.protocol);
        setDetectionMethod(response.data.detection_method);
        
        // Store in localStorage for offline use
        localStorage.setItem('soro_country_protocol', JSON.stringify(response.data.protocol));
        localStorage.setItem('soro_detection_method', response.data.detection_method);
      }
    } catch (error) {
      console.error('Error detecting country:', error);
      
      // Try to load from localStorage
      const cachedProtocol = localStorage.getItem('soro_country_protocol');
      const cachedMethod = localStorage.getItem('soro_detection_method');
      
      if (cachedProtocol) {
        setProtocol(JSON.parse(cachedProtocol));
        setDetectionMethod(cachedMethod || 'cached');
      } else {
        // Load default Australia protocol from database
        const defaultProtocol = await base44.entities.GlobalProtocol.filter({
          country_code: 'AU',
          is_active: true
        });
        
        if (defaultProtocol.length > 0) {
          const auProtocol = defaultProtocol[0];
          setProtocol({
            country_code: auProtocol.country_code,
            country_name: auProtocol.country_name,
            emergency_number: auProtocol.emergency_number,
            poison_control_number: auProtocol.poison_control_number,
            mental_health_crisis_number: auProtocol.mental_health_crisis_number,
            healthcare_system: auProtocol.healthcare_system,
            medication_database: auProtocol.medication_database,
            date_format: auProtocol.date_format,
            time_format: auProtocol.time_format,
            measurement_system: auProtocol.measurement_system,
            temperature_unit: auProtocol.temperature_unit,
            currency: auProtocol.currency,
            primary_language: auProtocol.primary_language,
            supported_languages: auProtocol.supported_languages,
            privacy_regulations: auProtocol.privacy_regulations,
            medical_terminology: auProtocol.medical_terminology,
            health_service_finder_apis: auProtocol.health_service_finder_apis,
            cultural_considerations: auProtocol.cultural_considerations,
            emergency_voice_commands: auProtocol.emergency_voice_commands
          });
          setDetectionMethod('default');
        }
      }
    }
    
    setIsLoading(false);
  };

  const value = {
    protocol,
    isLoading,
    detectionMethod,
    refreshProtocol: detectAndLoadProtocol
  };

  return (
    <CountryProtocolContext.Provider value={value}>
      {children}
    </CountryProtocolContext.Provider>
  );
}