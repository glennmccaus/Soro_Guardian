import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Calendar, 
  Heart, 
  Pill, 
  FileText,
  Activity,
  AlertTriangle,
  Download,
  Printer
} from "lucide-react";
import { format, parseISO } from 'date-fns';

export default function MedicalTimeline() {
  const [timelineEvents, setTimelineEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    loadTimelineData();
  }, []);

  const loadTimelineData = async () => {
    setIsLoading(true);
    try {
      const [medications, appointments, documents, blackBoxEvents, profile] = await Promise.all([
        base44.entities.Medication.list('-created_date'),
        base44.entities.Appointment.list('-appointment_date'),
        base44.entities.MedicalDocument.list('-created_date'),
        base44.entities.BlackBoxEvent.list('-timestamp'),
        base44.entities.MedicalProfile.list()
      ]);

      const events = [];

      // Add medication events
      medications.forEach(med => {
        events.push({
          type: 'medication',
          date: med.prescription_date || med.created_date,
          title: `${med.medication_name} prescribed`,
          description: `${med.dosage} - ${med.frequency}`,
          icon: Pill,
          color: 'bg-purple-100 border-purple-300',
          iconColor: 'text-purple-600',
          details: med,
          isCritical: med.is_critical || med.is_cardiac
        });
      });

      // Add appointment events
      appointments.forEach(apt => {
        events.push({
          type: 'appointment',
          date: apt.appointment_date,
          title: apt.title,
          description: `${apt.doctor_name}${apt.location ? ' - ' + apt.location : ''}`,
          icon: Calendar,
          color: 'bg-blue-100 border-blue-300',
          iconColor: 'text-blue-600',
          details: apt,
          isCompleted: apt.is_completed
        });
      });

      // Add document events
      documents.forEach(doc => {
        events.push({
          type: 'document',
          date: doc.issue_date || doc.created_date,
          title: doc.document_name,
          description: `Document uploaded: ${doc.document_type}`,
          icon: FileText,
          color: 'bg-green-100 border-green-300',
          iconColor: 'text-green-600',
          details: doc
        });
      });

      // Add black box events
      blackBoxEvents.forEach(event => {
        events.push({
          type: 'emergency',
          date: event.timestamp,
          title: `Emergency Event: ${event.event_type}`,
          description: event.notes || `Severity: ${event.severity_level}`,
          icon: AlertTriangle,
          color: 'bg-red-100 border-red-300',
          iconColor: 'text-red-600',
          details: event,
          isCritical: event.severity_level === 'critical' || event.severity_level === 'high'
        });
      });

      // Add cardiac history milestones
      if (profile[0]?.cardiac_history) {
        const cardiac = profile[0].cardiac_history;
        
        if (cardiac.pacemaker_defib?.has_device && cardiac.pacemaker_defib.implant_date) {
          events.push({
            type: 'cardiac',
            date: cardiac.pacemaker_defib.implant_date,
            title: `${cardiac.pacemaker_defib.device_type} Implanted`,
            description: `${cardiac.pacemaker_defib.manufacturer} ${cardiac.pacemaker_defib.model}`,
            icon: Heart,
            color: 'bg-red-100 border-red-300',
            iconColor: 'text-red-600',
            details: cardiac.pacemaker_defib,
            isCritical: true
          });
        }

        if (cardiac.last_episode_date) {
          events.push({
            type: 'cardiac',
            date: cardiac.last_episode_date,
            title: 'VT Episode',
            description: `VT Episodes: ${cardiac.vt_episodes}`,
            icon: Activity,
            color: 'bg-orange-100 border-orange-300',
            iconColor: 'text-orange-600',
            details: cardiac,
            isCritical: true
          });
        }
      }

      // Sort by date (most recent first)
      events.sort((a, b) => new Date(b.date) - new Date(a.date));

      setTimelineEvents(events);
    } catch (error) {
      console.error("Error loading timeline:", error);
    }
    setIsLoading(false);
  };

  const filteredEvents = timelineEvents.filter(event => {
    if (filterType === 'all') return true;
    if (filterType === 'critical') return event.isCritical;
    return event.type === filterType;
  });

  const printTimeline = () => {
    const printWindow = window.open('', '_blank');
    const timelineHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Medical Timeline</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .event { margin-bottom: 20px; padding: 15px; border-left: 4px solid #2563EB; background: #F3F4F6; }
          .event-date { font-weight: bold; color: #1F2937; }
          .event-title { font-size: 18px; font-weight: bold; margin: 5px 0; }
          .event-description { color: #6B7280; }
          .critical { border-left-color: #DC2626; background: #FEE2E2; }
          @media print { body { margin: 0; padding: 15px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Medical History Timeline</h1>
          <p>Generated: ${new Date().toLocaleString()}</p>
        </div>
        ${filteredEvents.map(event => `
          <div class="event ${event.isCritical ? 'critical' : ''}">
            <div class="event-date">${format(parseISO(event.date), 'MMMM d, yyyy')}</div>
            <div class="event-title">${event.title}</div>
            <div class="event-description">${event.description}</div>
          </div>
        `).join('')}
        <script>window.print(); window.onafterprint = () => window.close();</script>
      </body>
      </html>
    `;
    printWindow.document.write(timelineHTML);
    printWindow.document.close();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <Calendar className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading your medical timeline...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
              📊 Medical History Timeline
            </h1>
            <p className="text-base md:text-lg text-gray-400">
              Visual timeline of your medical journey - {timelineEvents.length} events tracked
            </p>
          </div>
          <Button
            onClick={printTimeline}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Printer className="w-4 h-4 mr-2" />
            Print Timeline
          </Button>
        </div>

        {/* Filters */}
        <Card className="soro-card shadow-lg">
          <CardContent className="p-6">
            <div className="flex flex-wrap gap-3">
              {[
                { value: 'all', label: 'All Events', count: timelineEvents.length },
                { value: 'critical', label: 'Critical Only', count: timelineEvents.filter(e => e.isCritical).length },
                { value: 'medication', label: 'Medications', count: timelineEvents.filter(e => e.type === 'medication').length },
                { value: 'appointment', label: 'Appointments', count: timelineEvents.filter(e => e.type === 'appointment').length },
                { value: 'cardiac', label: 'Cardiac', count: timelineEvents.filter(e => e.type === 'cardiac').length },
                { value: 'emergency', label: 'Emergencies', count: timelineEvents.filter(e => e.type === 'emergency').length }
              ].map(filter => (
                <Button
                  key={filter.value}
                  onClick={() => setFilterType(filter.value)}
                  variant={filterType === filter.value ? 'default' : 'outline'}
                  className={filterType === filter.value ? 'bg-blue-600 text-white' : ''}
                >
                  {filter.label} ({filter.count})
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Timeline */}
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-8 top-0 bottom-0 w-1 bg-gradient-to-b from-blue-600 via-purple-600 to-red-600"></div>

          {/* Timeline events */}
          <div className="space-y-8 relative">
            {filteredEvents.map((event, index) => (
              <div key={index} className="relative pl-20">
                {/* Timeline dot */}
                <div className={`absolute left-5 w-8 h-8 rounded-full ${event.color} border-4 ${event.isCritical ? 'border-red-500 animate-pulse' : 'border-white'} flex items-center justify-center`}>
                  <event.icon className={`w-4 h-4 ${event.iconColor}`} />
                </div>

                {/* Event card */}
                <Card className={`soro-card shadow-lg border-2 ${event.color}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <CardTitle className="text-lg text-gray-900">{event.title}</CardTitle>
                          {event.isCritical && (
                            <Badge variant="destructive" className="text-xs">CRITICAL</Badge>
                          )}
                          {event.isCompleted && (
                            <Badge className="bg-green-100 text-green-800 text-xs">Completed</Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-700">{event.description}</p>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {format(parseISO(event.date), 'MMM d, yyyy')}
                      </Badge>
                    </div>
                  </CardHeader>
                </Card>
              </div>
            ))}
          </div>
        </div>

        {filteredEvents.length === 0 && (
          <Card className="soro-card shadow-lg">
            <CardContent className="text-center py-12">
              <Calendar className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-semibold text-white mb-2">No Events Found</h3>
              <p className="text-gray-400">
                {filterType === 'all' 
                  ? 'Start adding medications, appointments, and documents to build your timeline'
                  : 'No events match this filter'}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}