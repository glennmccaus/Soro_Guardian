import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  CloudSun,
  CloudRain,
  Snowflake,
  Wind,
  Droplets,
  Heart,
  AlertTriangle,
  ThermometerSun,
  ThermometerSnowflake,
  CheckCircle
} from "lucide-react";

export default function WeatherHealthAlerts() {
  const [profile, setProfile] = useState(null);
  const [weather, setWeather] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [location, setLocation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [profileData] = await Promise.all([
        base44.entities.MedicalProfile.list()
      ]);

      setProfile(profileData[0]);

      // Get location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const loc = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude
            };
            setLocation(loc);
            await fetchWeather(loc, profileData[0]);
          },
          (error) => {
            console.error("Location error:", error);
            setIsLoading(false);
          }
        );
      } else {
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      setIsLoading(false);
    }
  };

  const fetchWeather = async (loc, profileData) => {
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Get current weather and forecast for coordinates: ${loc.latitude}, ${loc.longitude}

Provide:
1. Current temperature (Celsius)
2. Feels like temperature
3. Weather condition (sunny, cloudy, rainy, etc.)
4. Humidity percentage
5. UV index (0-11 scale)
6. Wind speed (km/h)
7. Today's high and low
8. Tomorrow's forecast
9. Any weather warnings (heat, cold, storms)

Then analyze health risks for someone with these conditions:
${profileData ? `
- Cardiac Patient: ${profileData.cardiac_history ? 'Yes' : 'No'}
${profileData.cardiac_history ? `
  - Heart Attacks: ${profileData.cardiac_history.heart_attacks || 0}
  - Has cardiac device: ${profileData.cardiac_history.pacemaker_defib?.has_device ? 'Yes' : 'No'}
` : ''}
- Age: ${profileData.date_of_birth ? new Date().getFullYear() - new Date(profileData.date_of_birth).getFullYear() : 'Unknown'}
- Medical Conditions: ${profileData.medical_conditions?.join(', ') || 'None'}
` : 'No medical profile'}

Provide specific health warnings based on weather + medical conditions.`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            location_name: {
              type: "string",
              description: "City/suburb name"
            },
            current: {
              type: "object",
              properties: {
                temp: { type: "number" },
                feels_like: { type: "number" },
                condition: { type: "string" },
                humidity: { type: "number" },
                uv_index: { type: "number" },
                wind_speed: { type: "number" }
              }
            },
            today: {
              type: "object",
              properties: {
                high: { type: "number" },
                low: { type: "number" }
              }
            },
            tomorrow: {
              type: "object",
              properties: {
                condition: { type: "string" },
                high: { type: "number" },
                low: { type: "number" }
              }
            },
            weather_warnings: {
              type: "array",
              items: { type: "string" }
            },
            health_alerts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  severity: { type: "string", enum: ["critical", "high", "medium", "low"] },
                  alert_type: { type: "string" },
                  message: { type: "string" },
                  actions: {
                    type: "array",
                    items: { type: "string" }
                  }
                }
              }
            }
          }
        }
      });

      setWeather(result);
      setAlerts(result.health_alerts || []);

    } catch (error) {
      console.error("Error fetching weather:", error);
    }

    setIsLoading(false);
  };

  const getWeatherIcon = (condition) => {
    const lower = condition?.toLowerCase() || '';
    if (lower.includes('rain')) return <CloudRain className="w-12 h-12 text-blue-500" />;
    if (lower.includes('snow')) return <Snowflake className="w-12 h-12 text-blue-300" />;
    if (lower.includes('wind')) return <Wind className="w-12 h-12 text-gray-500" />;
    if (lower.includes('cloud')) return <CloudSun className="w-12 h-12 text-gray-400" />;
    return <CloudSun className="w-12 h-12 text-yellow-500" />;
  };

  const getSeverityColor = (severity) => {
    const colors = {
      critical: 'bg-red-100 border-red-500 text-red-900',
      high: 'bg-orange-100 border-orange-500 text-orange-900',
      medium: 'bg-yellow-100 border-yellow-500 text-yellow-900',
      low: 'bg-blue-100 border-blue-500 text-blue-900'
    };
    return colors[severity] || colors.medium;
  };

  const getSeverityIcon = (severity) => {
    if (severity === 'critical' || severity === 'high') return <AlertTriangle className="w-6 h-6" />;
    if (severity === 'low') return <CheckCircle className="w-6 h-6" />;
    return <Heart className="w-6 h-6" />;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <CloudSun className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading weather data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
            🌡️ Weather Health Alerts
          </h1>
          <p className="text-base md:text-lg text-gray-400">
            Personalized weather warnings based on your health conditions
          </p>
        </div>

        {/* Alert Toggle */}
        <Card className="soro-card shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-lg font-semibold text-white">Daily Health Alerts</Label>
                <p className="text-sm text-gray-400">Get notified about weather-related health risks</p>
              </div>
              <Switch
                checked={alertsEnabled}
                onCheckedChange={setAlertsEnabled}
              />
            </div>
          </CardContent>
        </Card>

        {weather && (
          <>
            {/* Current Weather */}
            <Card className="soro-card shadow-lg border-2 border-blue-300">
              <CardHeader className="bg-blue-50">
                <CardTitle className="flex items-center justify-between text-blue-900">
                  <span>📍 {weather.location_name}</span>
                  <span className="text-4xl font-bold">{weather.current.temp}°C</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-4">
                    {getWeatherIcon(weather.current.condition)}
                    <div>
                      <p className="text-2xl font-bold text-white capitalize">{weather.current.condition}</p>
                      <p className="text-gray-400">Feels like {weather.current.feels_like}°C</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white p-3 rounded-lg text-center">
                    <ThermometerSun className="w-6 h-6 mx-auto mb-1 text-red-500" />
                    <p className="text-xs text-gray-600">High</p>
                    <p className="font-bold text-gray-900">{weather.today.high}°C</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg text-center">
                    <ThermometerSnowflake className="w-6 h-6 mx-auto mb-1 text-blue-500" />
                    <p className="text-xs text-gray-600">Low</p>
                    <p className="font-bold text-gray-900">{weather.today.low}°C</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg text-center">
                    <Droplets className="w-6 h-6 mx-auto mb-1 text-blue-500" />
                    <p className="text-xs text-gray-600">Humidity</p>
                    <p className="font-bold text-gray-900">{weather.current.humidity}%</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg text-center">
                    <Wind className="w-6 h-6 mx-auto mb-1 text-gray-500" />
                    <p className="text-xs text-gray-600">Wind</p>
                    <p className="font-bold text-gray-900">{weather.current.wind_speed} km/h</p>
                  </div>
                </div>

                {weather.current.uv_index !== undefined && (
                  <div className="mt-4 p-3 bg-white rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900">UV Index</span>
                      <Badge className={
                        weather.current.uv_index >= 8 ? 'bg-red-500 text-white' :
                        weather.current.uv_index >= 6 ? 'bg-orange-500 text-white' :
                        weather.current.uv_index >= 3 ? 'bg-yellow-500 text-white' :
                        'bg-green-500 text-white'
                      }>
                        {weather.current.uv_index} {
                          weather.current.uv_index >= 8 ? 'Extreme' :
                          weather.current.uv_index >= 6 ? 'High' :
                          weather.current.uv_index >= 3 ? 'Moderate' :
                          'Low'
                        }
                      </Badge>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Weather Warnings */}
            {weather.weather_warnings && weather.weather_warnings.length > 0 && (
              <Alert className="border-orange-500 bg-orange-50">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
                <AlertDescription className="text-orange-900">
                  <strong>⚠️ Weather Warnings:</strong>
                  <ul className="list-disc ml-5 mt-2">
                    {weather.weather_warnings.map((warning, i) => (
                      <li key={i}>{warning}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {/* Health Alerts */}
            {alerts.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold soro-gold-text">
                  Health Alerts for Today
                </h2>

                {alerts.map((alert, index) => (
                  <Card key={index} className={`shadow-lg border-4 ${getSeverityColor(alert.severity)}`}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        {getSeverityIcon(alert.severity)}
                        <span>{alert.alert_type}</span>
                        <Badge className={getSeverityColor(alert.severity)}>
                          {alert.severity.toUpperCase()}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-lg">{alert.message}</p>

                      {alert.actions && alert.actions.length > 0 && (
                        <div className="bg-white p-4 rounded-lg">
                          <h4 className="font-bold text-gray-900 mb-2">✓ Recommended Actions:</h4>
                          <ul className="space-y-2">
                            {alert.actions.map((action, i) => (
                              <li key={i} className="flex items-start gap-2 text-gray-800">
                                <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                                <span>{action}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {alerts.length === 0 && (
              <Card className="soro-card shadow-lg border-2 border-green-300">
                <CardContent className="text-center py-12">
                  <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500" />
                  <h3 className="text-2xl font-bold text-white mb-2">✓ All Clear!</h3>
                  <p className="text-gray-400 text-lg">
                    No weather-related health concerns for today. Stay healthy!
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Tomorrow Forecast */}
            <Card className="soro-card shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CloudSun className="w-5 h-5 text-yellow-500" />
                  Tomorrow's Forecast
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between p-4 bg-white rounded-lg">
                  <div className="flex items-center gap-4">
                    {getWeatherIcon(weather.tomorrow.condition)}
                    <div>
                      <p className="text-xl font-bold text-gray-900 capitalize">{weather.tomorrow.condition}</p>
                      <p className="text-gray-600">High: {weather.tomorrow.high}°C • Low: {weather.tomorrow.low}°C</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Refresh Button */}
            <Button
              onClick={() => loadData()}
              variant="outline"
              className="w-full h-14 text-lg soro-btn"
            >
              🔄 Refresh Weather & Alerts
            </Button>
          </>
        )}

        {/* Info Card */}
        <Card className="soro-card shadow-lg bg-blue-50 border-2 border-blue-300">
          <CardContent className="p-6">
            <h3 className="font-bold text-blue-900 text-lg mb-3">
              <Heart className="w-5 h-5 inline mr-2" />
              Why Weather Matters for Your Health
            </h3>
            <ul className="space-y-2 text-blue-800">
              <li>• <strong>Extreme Heat:</strong> Can trigger cardiac events, dehydration, and heat stroke</li>
              <li>• <strong>Cold Weather:</strong> Increases blood pressure and strain on the heart</li>
              <li>• <strong>High Humidity:</strong> Makes it harder to breathe, especially with heart conditions</li>
              <li>• <strong>Rapid Changes:</strong> Sudden weather shifts can affect blood pressure and medication effectiveness</li>
              <li>• <strong>UV Exposure:</strong> Some cardiac medications increase sun sensitivity</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}