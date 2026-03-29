import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus, AlertTriangle } from "lucide-react";
import { format } from 'date-fns';

export default function VitalsHistory({ vitals }) {
  const getHeartRateTrend = (currentIndex) => {
    if (currentIndex >= vitals.length - 1) return 'stable';
    const current = vitals[currentIndex].heart_rate;
    const previous = vitals[currentIndex + 1].heart_rate;
    const diff = current - previous;
    if (diff > 5) return 'up';
    if (diff < -5) return 'down';
    return 'stable';
  };

  const getTrendIcon = (trend) => {
    if (trend === 'up') return <TrendingUp className="w-4 h-4 text-red-500" />;
    if (trend === 'down') return <TrendingDown className="w-4 h-4 text-green-500" />;
    return <Minus className="w-4 h-4 text-gray-400" />;
  };

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-blue-600" />
          Vitals History
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {vitals.slice(0, 10).map((vital, index) => (
            <div 
              key={vital.id} 
              className={`flex items-center justify-between p-3 rounded-lg ${
                vital.is_vt_episode ? 'bg-red-50 border border-red-200' : 'bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-3">
                {vital.is_vt_episode && (
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                )}
                <div>
                  <p className="font-semibold text-gray-900">{vital.heart_rate} BPM</p>
                  <p className="text-xs text-gray-600">
                    {format(new Date(vital.recorded_at), 'MMM d, h:mm a')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {vital.blood_pressure_systolic && (
                  <span className="text-sm text-gray-600">
                    {vital.blood_pressure_systolic}/{vital.blood_pressure_diastolic}
                  </span>
                )}
                {vital.is_vt_episode ? (
                  <Badge variant="destructive" className="text-xs">VT</Badge>
                ) : (
                  getTrendIcon(getHeartRateTrend(index))
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}