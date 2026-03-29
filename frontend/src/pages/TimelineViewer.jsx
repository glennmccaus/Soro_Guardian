import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Clock, 
  Activity, 
  AlertTriangle, 
  Heart, 
  Shield, 
  User,
  Search,
  Calendar
} from "lucide-react";

export default function TimelineViewer() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchCorrelation, setSearchCorrelation] = useState('');
  const [correlationTimeline, setCorrelationTimeline] = useState(null);

  useEffect(() => {
    loadDailyEvents();
  }, [selectedDate]);

  const loadDailyEvents = async () => {
    setLoading(true);
    try {
      const startOfDay = new Date(selectedDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(selectedDate);
      endOfDay.setHours(23, 59, 59, 999);

      const user = await base44.auth.me();
      const dailyEvents = await base44.entities.SOROEvent.filter({
        user_email: user.email,
        epoch_ms: {
          $gte: startOfDay.getTime(),
          $lte: endOfDay.getTime()
        }
      });

      setEvents(dailyEvents.sort((a, b) => b.epoch_ms - a.epoch_ms));
    } catch (error) {
      console.error('Error loading events:', error);
    }
    setLoading(false);
  };

  const loadCorrelation = async () => {
    if (!searchCorrelation.trim()) return;
    
    setLoading(true);
    try {
      const { data } = await base44.functions.invoke('timestampUtils', {}, {
        method: 'GET',
        params: {
          action: 'get_correlation',
          correlation_id: searchCorrelation
        }
      });

      setCorrelationTimeline(data);
    } catch (error) {
      console.error('Error loading correlation:', error);
      alert('Correlation not found');
    }
    setLoading(false);
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'biometric': return <Heart className="w-4 h-4 text-red-500" />;
      case 'ai_safety': return <Shield className="w-4 h-4 text-blue-500" />;
      case 'user': return <User className="w-4 h-4 text-purple-500" />;
      case 'alert': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default: return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const getSeverityColor = (severity) => {
    if (severity >= 8) return 'bg-red-500';
    if (severity >= 5) return 'bg-yellow-500';
    if (severity >= 3) return 'bg-blue-500';
    return 'bg-gray-500';
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-AU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white">Forensic Timeline</h1>
          <p className="text-gray-400">Every event, timestamped and traceable</p>
        </div>

        {/* Date Selector */}
        <Card className="soro-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-500" />
              Select Date
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="flex-1"
              />
              <Button onClick={loadDailyEvents} className="soro-btn">
                Load Events
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Correlation Search */}
        <Card className="soro-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5 text-purple-500" />
              Search Correlation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                placeholder="Enter correlation ID (e.g., cor_admin_crisis_1234567890)"
                value={searchCorrelation}
                onChange={(e) => setSearchCorrelation(e.target.value)}
                className="flex-1"
              />
              <Button onClick={loadCorrelation} className="soro-btn">
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Correlation Timeline */}
        {correlationTimeline && (
          <Card className="soro-card border-2 border-purple-500">
            <CardHeader>
              <CardTitle>Correlation Timeline: {correlationTimeline.correlation_id}</CardTitle>
              <p className="text-sm text-gray-400">
                {correlationTimeline.event_count} events • Duration: {correlationTimeline.duration.human_readable}
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {correlationTimeline.timeline.map((step, i) => (
                  <div key={i} className="flex items-start gap-4 relative">
                    {/* Timeline line */}
                    {i < correlationTimeline.timeline.length - 1 && (
                      <div className="absolute left-[15px] top-8 bottom-0 w-0.5 bg-purple-500/30" />
                    )}
                    
                    {/* Step number */}
                    <div className="w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center font-bold z-10">
                      {step.step}
                    </div>
                    
                    {/* Event details */}
                    <div className="flex-1 bg-white/5 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-white">
                          {step.event_type.replace(/_/g, ' ').toUpperCase()}
                        </h4>
                        <Badge variant={step.severity >= 8 ? 'destructive' : 'default'}>
                          Severity: {step.severity}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-400">
                        <p>Time: {formatTime(step.timestamp)}</p>
                        <p>Elapsed: {step.elapsed}</p>
                      </div>
                      {step.data && Object.keys(step.data).length > 0 && (
                        <pre className="mt-2 text-xs bg-black/30 p-2 rounded overflow-x-auto">
                          {JSON.stringify(step.data, null, 2)}
                        </pre>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Daily Events */}
        <Card className="soro-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" />
              Events for {selectedDate}
            </CardTitle>
            <p className="text-sm text-gray-400">{events.length} events recorded</p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <Activity className="w-8 h-8 animate-spin text-blue-500 mx-auto" />
              </div>
            ) : events.length === 0 ? (
              <p className="text-center py-8 text-gray-400">No events found for this date</p>
            ) : (
              <div className="space-y-3">
                {events.map((event, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-all">
                    {/* Category icon */}
                    <div className="mt-1">
                      {getCategoryIcon(event.category)}
                    </div>
                    
                    {/* Event details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-white">
                          {event.event_type.replace(/_/g, ' ').toUpperCase()}
                        </h4>
                        {event.correlation_id && (
                          <Badge 
                            variant="outline" 
                            className="text-xs cursor-pointer"
                            onClick={() => {
                              setSearchCorrelation(event.correlation_id);
                              loadCorrelation();
                            }}
                          >
                            View Group
                          </Badge>
                        )}
                      </div>
                      
                      <div className="text-sm text-gray-400 space-y-1">
                        <p>Time: {formatTime(event.timestamp)}</p>
                        <p>Source: {event.source?.system || 'unknown'}</p>
                        {event.data && Object.keys(event.data).length > 0 && (
                          <details className="mt-2">
                            <summary className="cursor-pointer text-blue-400 hover:text-blue-300">
                              View Data
                            </summary>
                            <pre className="mt-2 text-xs bg-black/30 p-2 rounded overflow-x-auto">
                              {JSON.stringify(event.data, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                    
                    {/* Severity indicator */}
                    <div className="flex flex-col items-end gap-2">
                      <div 
                        className={`w-2 h-2 rounded-full ${getSeverityColor(event.severity)}`}
                        title={`Severity: ${event.severity}/10`}
                      />
                      <span className="text-xs text-gray-500">
                        {event.priority}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}