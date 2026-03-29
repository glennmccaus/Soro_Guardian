import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Calendar as CalendarIcon, List, Check } from "lucide-react";
import { isAfter, isBefore, parseISO } from 'date-fns';

import AppointmentForm from "../components/appointments/AppointmentForm";
import AppointmentList from "../components/appointments/AppointmentList";
import SmartAppointmentScheduler from "../components/appointments/SmartAppointmentScheduler";
import AppointmentHistoryChart from "../components/appointments/AppointmentHistoryChart";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    setIsLoading(true);
    try {
      const appts = await base44.entities.Appointment.list('-appointment_date');
      setAppointments(appts);
    } catch (error) {
      console.error("Error loading appointments:", error);
    }
    setIsLoading(false);
  };

  const handleSubmit = async (appointmentData) => {
    const tempId = `temp_${Date.now()}`;
    if (editingAppointment) {
      // Optimistic update
      setAppointments(prev => prev.map(a => a.id === editingAppointment.id ? { ...a, ...appointmentData } : a));
      setShowForm(false);
      setEditingAppointment(null);
      await base44.entities.Appointment.update(editingAppointment.id, appointmentData);
      loadAppointments(); // sync real data
    } else {
      // Optimistic insert
      const optimistic = { id: tempId, ...appointmentData, is_completed: false };
      setAppointments(prev => [optimistic, ...prev]);
      setShowForm(false);
      const created = await base44.entities.Appointment.create(appointmentData);
      setAppointments(prev => prev.map(a => a.id === tempId ? created : a));
    }
  };

  const handleEdit = (appointment) => {
    setEditingAppointment(appointment);
    setShowForm(true);
  };

  const [deletingApptId, setDeletingApptId] = useState(null);

  const handleDelete = (appointmentId) => {
    setDeletingApptId(appointmentId);
  };

  const confirmDeleteAppt = async () => {
    if (!deletingApptId) return;
    setAppointments(prev => prev.filter(a => a.id !== deletingApptId));
    setDeletingApptId(null);
    await base44.entities.Appointment.delete(deletingApptId);
  };

  const toggleComplete = async (appointment) => {
    // Optimistic toggle
    setAppointments(prev => prev.map(a => a.id === appointment.id ? { ...a, is_completed: !a.is_completed } : a));
    await base44.entities.Appointment.update(appointment.id, { is_completed: !appointment.is_completed });
  };

  const upcomingAppointments = appointments.filter(a => isAfter(parseISO(a.appointment_date), new Date()));
  const pastAppointments = appointments.filter(a => isBefore(parseISO(a.appointment_date), new Date()));

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <CalendarIcon className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading appointments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-blue-900">Appointments</h1>
            <p className="text-gray-600 mt-1">
              Manage your upcoming and past medical appointments
            </p>
          </div>
          <Button 
            onClick={() => {
              setEditingAppointment(null);
              setShowForm(!showForm);
            }}
            className="soro-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            {showForm ? 'Close Form' : 'Add Appointment'}
          </Button>
        </div>

        {/* AI Smart Scheduler - NEW! */}
        <SmartAppointmentScheduler onAppointmentBooked={loadAppointments} />

        {/* Appointment History Chart */}
        <AppointmentHistoryChart />

        {showForm && (
          <AppointmentForm
            appointment={editingAppointment}
            onSubmit={handleSubmit}
            onCancel={() => {
              setShowForm(false);
              setEditingAppointment(null);
            }}
          />
        )}

        <Card className="soro-card shadow-lg">
          <Tabs defaultValue="upcoming">
            <CardHeader>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="upcoming" className="flex items-center gap-2">
                  <List className="w-4 h-4" />
                  Upcoming ({upcomingAppointments.length})
                </TabsTrigger>
                <TabsTrigger value="past" className="flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  Past ({pastAppointments.length})
                </TabsTrigger>
              </TabsList>
            </CardHeader>
            <CardContent>
              <TabsContent value="upcoming">
                <AppointmentList
                  appointments={upcomingAppointments}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onToggleComplete={toggleComplete}
                />
              </TabsContent>
              <TabsContent value="past">
                <AppointmentList
                  appointments={pastAppointments}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onToggleComplete={toggleComplete}
                />
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
      </div>

      <ConfirmDialog
        open={!!deletingApptId}
        onOpenChange={(open) => { if (!open) setDeletingApptId(null); }}
        title="Delete Appointment?"
        description="This appointment will be permanently removed. This cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDeleteAppt}
      />
    </div>
  );
}