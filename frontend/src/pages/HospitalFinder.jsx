import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Hospital, 
  MapPin, 
  Phone, 
  Navigation, 
  Clock,
  AlertTriangle,
  Loader2,
  ExternalLink
} from "lucide-react";

export default function HospitalFinder() {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [nearbyHospitals, setNearbyHospitals] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const findNearbyHospitals = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Get current location
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000
        });
      });

      const location = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };
      setCurrentLocation(location);

      // Use AI to find hospitals (as we don't have Google Maps API)
      const hospitalsData = await base44.integrations.Core.InvokeLLM({
        prompt: `Find the nearest hospitals and emergency departments to coordinates: ${location.latitude}, ${location.longitude}

Provide a list of the 5 closest hospitals with:
1. Hospital name
2. Address
3. Approximate distance in km
4. Phone number (if known)
5. Type (Public/Private)
6. Has Emergency Department (yes/no)
7. Approximate typical ER wait time (if available, otherwise estimate based on hospital type)

Format as detailed information for each hospital.`,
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
                  distance_km: { type: "number" },
                  phone: { type: "string" },
                  type: { type: "string", enum: ["Public", "Private"] },
                  has_emergency: { type: "boolean" },
                  estimated_wait_time: { type: "string" },
                  notes: { type: "string" }
                }
              }
            }
          }
        }
      });

      setNearbyHospitals(hospitalsData.hospitals || []);

    } catch (err) {
      console.error("Error finding hospitals:", err);
      if (err.code === 1) {
        setError("Location permission denied. Please enable location access in your browser settings.");
      } else {
        setError("Failed to find nearby hospitals. Please try again.");
      }
    }

    setIsLoading(false);
  };

  const getDirections = (address) => {
    const encodedAddress = encodeURIComponent(address);
    if (currentLocation) {
      window.open(`https://www.google.com/maps/dir/?api=1&origin=${currentLocation.latitude},${currentLocation.longitude}&destination=${encodedAddress}`, '_blank');
    } else {
      window.open(`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`, '_blank');
    }
  };

  const getWaitTimeColor = (waitTime) => {
    const minutes = parseInt(waitTime);
    if (minutes < 30) return 'bg-green-100 text-green-800';
    if (minutes < 60) return 'bg-yellow-100 text-yellow-800';
    if (minutes < 120) return 'bg-orange-100 text-orange-800';
    return 'bg-red-100 text-red-800';
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
            🏥 Hospital Finder
          </h1>
          <p className="text-base md:text-lg text-gray-400">
            Find nearest hospitals with estimated wait times
          </p>
        </div>

        {/* Emergency Warning */}
        <Alert className="border-red-500 bg-red-50">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          <AlertDescription className="text-red-900">
            <strong>⚠️ FOR LIFE-THREATENING EMERGENCIES:</strong><br />
            Call <strong>000</strong> immediately for ambulance. Don't drive yourself if experiencing:
            • Chest pain • Stroke symptoms • Severe bleeding • Difficulty breathing
          </AlertDescription>
        </Alert>

        {/* Find Hospitals Button */}
        <Card className="soro-card shadow-lg">
          <CardContent className="p-6">
            <Button
              onClick={findNearbyHospitals}
              disabled={isLoading}
              className="w-full h-20 text-2xl bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-8 h-8 mr-3 animate-spin" />
                  Finding Hospitals...
                </>
              ) : (
                <>
                  <MapPin className="w-8 h-8 mr-3" />
                  Find Nearest Hospitals
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Error */}
        {error && (
          <Alert className="border-orange-500 bg-orange-50">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
            <AlertDescription className="text-orange-900">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {/* Hospitals List */}
        {nearbyHospitals.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold soro-gold-text">
              Nearest Emergency Departments
            </h2>

            {nearbyHospitals.map((hospital, index) => (
              <Card key={index} className="soro-card shadow-lg border-2 border-blue-300">
                <CardHeader className="bg-blue-50 pb-3">
                  <CardTitle className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Hospital className="w-6 h-6 text-blue-600" />
                      <span className="text-blue-900">{hospital.name}</span>
                    </div>
                    <Badge className={hospital.type === 'Public' ? 'bg-green-600 text-white' : 'bg-purple-600 text-white'}>
                      {hospital.type}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  {/* Distance */}
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-gray-700 mt-0.5" />
                    <div>
                      <p className="font-semibold text-gray-900">{hospital.distance_km} km away</p>
                      <p className="text-sm text-gray-700">{hospital.address}</p>
                    </div>
                  </div>

                  {/* Emergency Department Status */}
                  {hospital.has_emergency && (
                    <div className="bg-white p-3 rounded-lg border-2 border-green-200">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Clock className="w-5 h-5 text-green-600" />
                          <span className="font-semibold text-gray-900">Emergency Department</span>
                        </div>
                        <Badge className="bg-green-600 text-white">OPEN 24/7</Badge>
                      </div>
                      {hospital.estimated_wait_time && (
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-sm text-gray-700">Estimated Wait Time:</span>
                          <Badge className={getWaitTimeColor(hospital.estimated_wait_time)}>
                            {hospital.estimated_wait_time}
                          </Badge>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Phone */}
                  {hospital.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-5 h-5 text-gray-700" />
                      <a href={`tel:${hospital.phone}`} className="text-blue-600 hover:underline font-medium">
                        {hospital.phone}
                      </a>
                    </div>
                  )}

                  {/* Notes */}
                  {hospital.notes && (
                    <Alert className="bg-blue-50 border-blue-200">
                      <AlertDescription className="text-blue-900 text-sm">
                        {hospital.notes}
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* Actions */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <Button
                      onClick={() => getDirections(hospital.address)}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Navigation className="w-4 h-4 mr-2" />
                      Get Directions
                    </Button>
                    <Button
                      onClick={() => window.open(`tel:${hospital.phone}`, '_blank')}
                      variant="outline"
                      disabled={!hospital.phone}
                    >
                      <Phone className="w-4 h-4 mr-2" />
                      Call
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Help Card */}
        <Card className="soro-card shadow-lg bg-green-50 border-2 border-green-300">
          <CardContent className="p-6">
            <h3 className="font-bold text-green-900 text-lg mb-3">
              <Hospital className="w-5 h-5 inline mr-2" />
              When to Go to Hospital
            </h3>
            <div className="space-y-3 text-green-800">
              <div>
                <p className="font-semibold text-red-700">🚨 CALL 000 IMMEDIATELY if experiencing:</p>
                <ul className="list-disc ml-5 mt-1 space-y-1">
                  <li>Chest pain or pressure</li>
                  <li>Difficulty breathing or shortness of breath</li>
                  <li>Stroke symptoms (face drooping, arm weakness, speech difficulty)</li>
                  <li>Severe bleeding</li>
                  <li>Unconsciousness</li>
                  <li>Severe allergic reaction</li>
                </ul>
              </div>

              <div>
                <p className="font-semibold">🏥 Go to Emergency Department for:</p>
                <ul className="list-disc ml-5 mt-1 space-y-1">
                  <li>High fever with confusion</li>
                  <li>Severe pain</li>
                  <li>Suspected broken bones</li>
                  <li>Deep cuts requiring stitches</li>
                  <li>Severe burns</li>
                </ul>
              </div>

              <div>
                <p className="font-semibold">👨‍⚕️ See your GP or Urgent Care for:</p>
                <ul className="list-disc ml-5 mt-1 space-y-1">
                  <li>Minor injuries</li>
                  <li>Mild illness</li>
                  <li>Prescription refills</li>
                  <li>Ongoing health management</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}