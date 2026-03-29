import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  MapPin, 
  Navigation, 
  ExternalLink, 
  Heart, 
  RefreshCw, 
  Share2,
  Copy,
  CheckCircle,
  AlertTriangle
} from "lucide-react";

export default function LocationTracker({ currentLocation, onLocationUpdate }) {
  const [isTracking, setIsTracking] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [accuracy, setAccuracy] = useState(null);

  useEffect(() => {
    if (isTracking) {
      startContinuousTracking();
    }
  }, [isTracking]);

  const startContinuousTracking = () => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        onLocationUpdate({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
        setAccuracy(position.coords.accuracy);
        setLocationError(null);
      },
      (error) => {
        setLocationError(error.message);
        setIsTracking(false);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 5000
      }
    );

    return () => {
      if (watchId) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  };

  const refreshLocation = async () => {
    setIsRefreshing(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      setIsRefreshing(false);
      return;
    }

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          reject,
          {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 10000
          }
        );
      });

      onLocationUpdate({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy
      });
      setAccuracy(position.coords.accuracy);
    } catch (error) {
      setLocationError(error.message);
    }

    setIsRefreshing(false);
  };

  const findNearbyAEDs = () => {
    if (!currentLocation) return;
    
    const lat = currentLocation.latitude;
    const lng = currentLocation.longitude;
    const searchUrl = `https://www.google.com/maps/search/AED+defibrillator/@${lat},${lng},15z`;
    window.open(searchUrl, '_blank');
  };

  const shareLocation = async () => {
    if (!currentLocation) return;
    
    const locationUrl = `https://maps.google.com/?q=${currentLocation.latitude},${currentLocation.longitude}`;
    const locationText = `My Location: ${currentLocation.latitude.toFixed(6)}, ${currentLocation.longitude.toFixed(6)}\n${locationUrl}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Current Location',
          text: locationText,
          url: locationUrl
        });
      } catch (error) {
        // User cancelled or error occurred
        copyToClipboard(locationUrl);
      }
    } else {
      copyToClipboard(locationUrl);
    }
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      alert('Failed to copy to clipboard');
    }
  };

  const getAccuracyColor = (acc) => {
    if (!acc) return 'text-gray-500';
    if (acc < 20) return 'text-green-600';
    if (acc < 50) return 'text-yellow-600';
    return 'text-orange-600';
  };

  const getAccuracyText = (acc) => {
    if (!acc) return 'Unknown';
    if (acc < 20) return 'Excellent';
    if (acc < 50) return 'Good';
    if (acc < 100) return 'Fair';
    return 'Poor';
  };

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-600" />
            Real-Time Location
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={refreshLocation}
            disabled={isRefreshing}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {locationError && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800 text-sm">
              {locationError}
            </AlertDescription>
          </Alert>
        )}

        {currentLocation ? (
          <>
            <div className="bg-green-50 p-4 rounded-lg border-2 border-green-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Navigation className="w-5 h-5 text-green-600" />
                  <span className="font-semibold text-green-900">Location Active</span>
                </div>
                <Badge className="bg-green-600 text-white">
                  {isTracking ? 'Tracking' : 'Updated'}
                </Badge>
              </div>
              
              <div className="space-y-2">
                <div className="font-mono text-sm text-gray-700 bg-white p-3 rounded border">
                  <div className="flex justify-between items-center">
                    <span>Lat: {currentLocation.latitude.toFixed(6)}</span>
                    <span>Lng: {currentLocation.longitude.toFixed(6)}</span>
                  </div>
                </div>
                
                {accuracy && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Accuracy:</span>
                    <span className={`font-semibold ${getAccuracyColor(accuracy)}`}>
                      {getAccuracyText(accuracy)} (±{Math.round(accuracy)}m)
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                onClick={() => setIsTracking(!isTracking)}
                variant={isTracking ? "destructive" : "default"}
                className="flex-1"
                size="sm"
              >
                <Navigation className="w-4 h-4 mr-2" />
                {isTracking ? 'Stop Tracking' : 'Start Continuous Tracking'}
              </Button>
            </div>

            <div className="space-y-2">
              <Button
                onClick={findNearbyAEDs}
                className="w-full justify-start bg-red-600 hover:bg-red-700 text-white"
                size="sm"
              >
                <Heart className="w-4 h-4 mr-2" />
                Find Nearby AEDs
              </Button>
              
              <Button
                onClick={shareLocation}
                variant="outline"
                className="w-full justify-start"
                size="sm"
              >
                {copySuccess ? (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                    Copied to Clipboard!
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4 mr-2" />
                    Share My Location
                  </>
                )}
              </Button>
              
              <a 
                href={`https://maps.google.com/?q=${currentLocation.latitude},${currentLocation.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Open in Google Maps
                </Button>
              </a>
            </div>

            <Alert className="border-blue-200 bg-blue-50">
              <Heart className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-900 text-xs">
                <strong>Why AEDs Matter:</strong> Automated External Defibrillators can save lives during cardiac emergencies. 
                They're in shopping centers, gyms, and public spaces.
              </AlertDescription>
            </Alert>
          </>
        ) : (
          <div className="text-center py-8">
            <Navigation className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <p className="text-gray-600 text-sm mb-4">
              Location services not active
            </p>
            <Button onClick={refreshLocation} disabled={isRefreshing}>
              {isRefreshing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Getting Location...
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4 mr-2" />
                  Enable Location
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}