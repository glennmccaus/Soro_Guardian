import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  MapPin,
  Home,
  Building2,
  ShoppingCart,
  Hospital,
  Users,
  Wifi,
  Trash2,
  Edit,
  Plus,
  Navigation,
  CheckCircle,
  AlertTriangle,
  Signal
} from "lucide-react";
import { format } from 'date-fns';

export default function LocationManager() {
  const [locations, setLocations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isTagging, setIsTagging] = useState(false);
  const [isMatching, setIsMatching] = useState(false);
  const [newLocationName, setNewLocationName] = useState('');
  const [selectedType, setSelectedType] = useState('home');
  const [matchResult, setMatchResult] = useState(null);

  useEffect(() => {
    loadLocations();
  }, []);

  const loadLocations = async () => {
    try {
      const data = await base44.entities.SavedLocation.list('-visit_count');
      setLocations(data);
    } catch (error) {
      console.error("Error loading locations:", error);
    }
    setIsLoading(false);
  };

  const tagCurrentLocation = async () => {
    if (!newLocationName.trim()) {
      alert('Please enter a location name');
      return;
    }

    setIsTagging(true);

    try {
      // Get current GPS location
      let gpsCoords = null;
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true });
        });
        gpsCoords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
      } catch (e) {
        console.log("GPS not available");
      }

      // Simulate WiFi scan (in production, this comes from native app)
      const simulatedWiFiSignature = [
        { BSSID: "00:11:22:33:44:55", RSSI_dBm: -45, SSID: "Home WiFi" },
        { BSSID: "AA:BB:CC:DD:EE:FF", RSSI_dBm: -67, SSID: "Neighbor WiFi" }
      ];

      const response = await base44.functions.invoke('indoorLocationService', {
        action: 'tag_location',
        location_name: newLocationName.trim(),
        location_type: selectedType,
        wifi_signature: simulatedWiFiSignature,
        gps_coordinates: gpsCoords
      });

      if (response.data.success) {
        alert(`✅ ${response.data.message}`);
        setNewLocationName('');
        loadLocations();
      }
    } catch (error) {
      console.error("Error tagging location:", error);
      alert('Failed to tag location. Please try again.');
    }

    setIsTagging(false);
  };

  const testLocationMatch = async () => {
    setIsMatching(true);
    setMatchResult(null);

    try {
      // Simulate current WiFi signature
      const currentSignature = {
        wifi_signature: [
          { BSSID: "00:11:22:33:44:55", RSSI_dBm: -48 },  // Slightly different signal
          { BSSID: "AA:BB:CC:DD:EE:FF", RSSI_dBm: -65 }
        ]
      };

      const response = await base44.functions.invoke('indoorLocationService', {
        action: 'match_location',
        current_signature: currentSignature
      });

      setMatchResult(response.data);
    } catch (error) {
      console.error("Error matching location:", error);
      alert('Failed to match location. Please try again.');
    }

    setIsMatching(false);
  };

  const deleteLocation = async (locationId) => {
    if (confirm('Delete this saved location?')) {
      try {
        await base44.entities.SavedLocation.delete(locationId);
        loadLocations();
      } catch (error) {
        console.error("Error deleting location:", error);
      }
    }
  };

  const getLocationIcon = (type) => {
    const icons = {
      home: Home,
      work: Building2,
      shopping: ShoppingCart,
      hospital: Hospital,
      family: Users,
      frequent: MapPin,
      other: MapPin
    };
    return icons[type] || MapPin;
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <MapPin className="w-8 h-8 text-blue-500" />
            Indoor Location Manager
          </h1>
          <p className="text-gray-400 mt-2">
            Tag and recognize indoor locations using WiFi fingerprinting
          </p>
        </div>

        {/* How It Works */}
        <Alert className="bg-blue-50 border-blue-200">
          <Wifi className="h-5 w-5 text-blue-600" />
          <AlertDescription className="text-blue-900">
            <strong>Indoor Positioning:</strong> Your phone scans nearby WiFi routers (without connecting) 
            to create a unique "fingerprint\" for each location. When emergency mode is activated, 
            the system can identify "You're at Home\" instead of showing raw GPS coordinates - 
            especially useful indoors where GPS is inaccurate.
          </AlertDescription>
        </Alert>

        {/* Tag New Location */}
        <Card className="soro-card shadow-2xl border-blue-400">
          <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600">
            <CardTitle className="text-white flex items-center gap-2">
              <Plus className="w-6 h-6" />
              Tag Current Location
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="bg-white p-4 rounded-lg">
              <p className="text-sm text-gray-700 mb-4">
                <strong>Step 1:</strong> Go to the location you want to tag (e.g., your home)<br/>
                <strong>Step 2:</strong> Enter a name and tap "Tag This Location"<br/>
                <strong>Step 3:</strong> Your phone will scan WiFi signals in the background
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="md:col-span-2">
                  <Input
                    placeholder="Location name (e.g., 'Home', 'Shopping Center')"
                    value={newLocationName}
                    onChange={(e) => setNewLocationName(e.target.value)}
                    className="w-full"
                  />
                </div>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="px-4 py-2 border rounded-lg"
                >
                  <option value="home">🏠 Home</option>
                  <option value="work">🏢 Work</option>
                  <option value="shopping">🛒 Shopping</option>
                  <option value="hospital">🏥 Hospital</option>
                  <option value="family">👨‍👩‍👧 Family</option>
                  <option value="frequent">⭐ Frequent</option>
                  <option value="other">📍 Other</option>
                </select>
              </div>

              <Button
                onClick={tagCurrentLocation}
                disabled={isTagging || !newLocationName.trim()}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12"
              >
                {isTagging ? (
                  <>
                    <Signal className="w-5 h-5 mr-2 animate-pulse" />
                    Scanning WiFi Signals...
                  </>
                ) : (
                  <>
                    <MapPin className="w-5 h-5 mr-2" />
                    Tag This Location
                  </>
                )}
              </Button>
            </div>

            <div className="bg-yellow-50 p-4 rounded-lg border-2 border-yellow-200">
              <p className="text-sm text-yellow-900">
                <strong>Note:</strong> In the production app, WiFi scanning happens automatically. 
                This demo uses simulated WiFi data.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Test Location Matching */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Navigation className="w-5 h-5 text-green-500" />
              Test Location Recognition
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <Button
              onClick={testLocationMatch}
              disabled={isMatching || locations.length === 0}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              {isMatching ? (
                <>
                  <Signal className="w-5 h-5 mr-2 animate-pulse" />
                  Scanning...
                </>
              ) : (
                <>
                  <Navigation className="w-5 h-5 mr-2" />
                  Test: Where Am I?
                </>
              )}
            </Button>

            {matchResult && (
              <div className={`p-4 rounded-lg border-2 ${
                matchResult.matched 
                  ? 'bg-green-50 border-green-500' 
                  : 'bg-orange-50 border-orange-500'
              }`}>
                {matchResult.matched ? (
                  <>
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle className="w-6 h-6 text-green-600" />
                      <h3 className="text-xl font-bold text-green-900">Location Recognized!</h3>
                    </div>
                    <p className="text-lg text-green-900 mb-2">
                      📍 You're at: <strong>{matchResult.location_name}</strong>
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-sm text-green-800">
                      <p><strong>Confidence:</strong> {Math.round(matchResult.confidence * 100)}%</p>
                      <p><strong>Accuracy:</strong> {matchResult.accuracy_level}</p>
                      <p><strong>WiFi APs Matched:</strong> {matchResult.matched_aps}</p>
                      <p><strong>Safe Zone:</strong> {matchResult.is_safe_zone ? 'Yes' : 'No'}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-5 h-5 text-orange-600" />
                      <h3 className="text-lg font-bold text-orange-900">No Match Found</h3>
                    </div>
                    <p className="text-orange-800">{matchResult.message}</p>
                    {matchResult.suggestion && (
                      <p className="text-sm text-orange-700 mt-2">💡 {matchResult.suggestion}</p>
                    )}
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Saved Locations List */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Saved Locations ({locations.length})
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {locations.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <MapPin className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No locations saved yet</p>
                <p className="text-sm mt-2">Tag your first location above!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {locations.map((location) => {
                  const Icon = getLocationIcon(location.location_type);
                  return (
                    <div key={location.id} className="bg-white p-4 rounded-lg border-2 border-gray-200">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3 flex-1">
                          <div className="p-2 bg-blue-100 rounded-lg">
                            <Icon className="w-6 h-6 text-blue-600" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-bold text-gray-900 text-lg">{location.location_name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge className="bg-blue-100 text-blue-800 text-xs">
                                {location.location_type}
                              </Badge>
                              {location.is_safe_zone && (
                                <Badge className="bg-green-100 text-green-800 text-xs">
                                  Safe Zone
                                </Badge>
                              )}
                              <Badge className="bg-gray-100 text-gray-700 text-xs">
                                <Wifi className="w-3 h-3 mr-1" />
                                {location.wifi_signature?.length || 0} WiFi APs
                              </Badge>
                            </div>
                            <div className="grid grid-cols-2 gap-2 mt-3 text-xs text-gray-600">
                              <p>Visits: {location.visit_count || 1}</p>
                              <p>Confidence: {Math.round((location.confidence_score || 0.5) * 100)}%</p>
                              {location.last_visited && (
                                <p className="col-span-2">
                                  Last visited: {format(new Date(location.last_visited), 'PPp')}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteLocation(location.id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Integration Info */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="text-white">How This Works in Emergency Mode</CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300 space-y-3">
            <p>✅ <strong>Phone App Integration:</strong> Your phone (iOS/Android) scans WiFi signals in the background</p>
            <p>✅ <strong>Emergency Activation:</strong> When you press SOS, it sends WiFi fingerprint + GPS</p>
            <p>✅ <strong>Smart Matching:</strong> System recognizes "You're at Home" instead of coordinates</p>
            <p>✅ <strong>Emergency Contacts:</strong> Get notified with "Admin is at Shopping Center" - much clearer!</p>
            <p>✅ <strong>Indoor Accuracy:</strong> Works where GPS fails - inside buildings, shopping centers, hospitals</p>
            <p>✅ <strong>Privacy:</strong> Only YOU can see your saved locations, WiFi data is encrypted</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}