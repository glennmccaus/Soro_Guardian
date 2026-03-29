import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Pill, 
  Plus, 
  Clock, 
  AlertTriangle, 
  Heart,
  Bell,
  Calendar
} from "lucide-react";
import { format, isAfter, addDays } from "date-fns";

import MedicationForm from "../components/medications/MedicationForm";
import MedicationList from "../components/medications/MedicationList";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import MedicationSchedule from "../components/medications/MedicationSchedule";
import MedicationAlerts from "../components/medications/MedicationAlerts";
import MedicationLogger from "../components/medications/MedicationLogger";
import RefillPredictor from "../components/medications/RefillPredictor";
import MedicationAdherenceChart from "../components/medications/MedicationAdherenceChart";

export default function MedicationsPage() {
  const [medications, setMedications] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingMedication, setEditingMedication] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [deletingMedId, setDeletingMedId] = useState(null);

  useEffect(() => {
    loadMedicationData();
  }, []);

  const loadMedicationData = async () => {
    setIsLoading(true);
    try {
      const [medsData, remindersData] = await Promise.all([
        base44.entities.Medication.list('-created_date'),
        base44.entities.MedicationReminder.list()
      ]);

      setMedications(medsData);
      setReminders(remindersData);
    } catch (error) {
      console.error("Error loading medications:", error);
    }
    setIsLoading(false);
  };

  const handleSubmit = async (medicationData) => {
    const tempId = `temp_${Date.now()}`;
    if (editingMedication) {
      // Optimistic update
      setMedications(prev => prev.map(m => m.id === editingMedication.id ? { ...m, ...medicationData } : m));
      setShowForm(false);
      setEditingMedication(null);
      await base44.entities.Medication.update(editingMedication.id, medicationData);
      loadMedicationData();
    } else {
      // Optimistic insert
      const optimistic = { id: tempId, ...medicationData };
      setMedications(prev => [optimistic, ...prev]);
      setShowForm(false);
      setEditingMedication(null);
      const created = await base44.entities.Medication.create(medicationData);
      setMedications(prev => prev.map(m => m.id === tempId ? created : m));
    }
  };

  const handleEdit = (medication) => {
    setEditingMedication(medication);
    setShowForm(true);
  };

  const handleDelete = (medicationId) => {
    setDeletingMedId(medicationId);
  };

  const confirmDelete = async () => {
    if (!deletingMedId) return;
    setMedications(prev => prev.filter(m => m.id !== deletingMedId));
    setDeletingMedId(null);
    await base44.entities.Medication.delete(deletingMedId);
  };

  const getExpiringMedications = () => {
    const thirtyDaysFromNow = addDays(new Date(), 30);
    return medications.filter(med => 
      med.expiration_date && isAfter(thirtyDaysFromNow, new Date(med.expiration_date))
    );
  };

  const getCriticalMedications = () => {
    return medications.filter(med => med.is_critical || med.is_cardiac);
  };

  const getCardiacMedications = () => {
    return medications.filter(med => med.is_cardiac);
  };

  const filteredMedications = () => {
    switch (activeTab) {
      case 'critical':
        return getCriticalMedications();
      case 'cardiac':
        return getCardiacMedications();
      case 'expiring':
        return getExpiringMedications();
      default:
        return medications;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <Pill className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading medications...</p>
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
            <h1 className="text-3xl font-bold" style={{color:'rgb(197,158,80)'}}>Medication Management</h1>
            <p className="text-white opacity-70 mt-1">
              Manage your {medications.length} medications with reminders and alerts
            </p>
          </div>
          <Button 
            onClick={() => setShowForm(!showForm)}
            className="soro-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Medication
          </Button>
        </div>

        {/* Critical Alerts */}
        <MedicationAlerts 
          expiringMeds={getExpiringMedications()}
          criticalMeds={getCriticalMedications()}
        />

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Add/Edit Form */}
            {showForm && (
              <MedicationForm
                medication={editingMedication}
                onSubmit={handleSubmit}
                onCancel={() => {
                  setShowForm(false);
                  setEditingMedication(null);
                }}
              />
            )}

            {/* Medication Tabs */}
            <Card className="soro-card shadow-lg">
              <CardHeader>
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="all" className="flex items-center gap-2">
                      <Pill className="w-4 h-4" />
                      All ({medications.length})
                    </TabsTrigger>
                    <TabsTrigger value="critical" className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      Critical ({getCriticalMedications().length})
                    </TabsTrigger>
                    <TabsTrigger value="cardiac" className="flex items-center gap-2">
                      <Heart className="w-4 h-4" />
                      Cardiac ({getCardiacMedications().length})
                    </TabsTrigger>
                    <TabsTrigger value="expiring" className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Expiring ({getExpiringMedications().length})
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardHeader>
              <CardContent>
                <MedicationList
                  medications={filteredMedications()}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Today's Schedule */}
            <MedicationSchedule 
              medications={medications}
              reminders={reminders}
            />

            {/* Quick Stats */}
            <Card className="soro-card shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-blue-600" />
                  Medication Stats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-white opacity-70">Total Medications</span>
                  <Badge variant="outline">{medications.length}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white opacity-70">Critical/Cardiac</span>
                  <Badge variant="destructive">{getCriticalMedications().length}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white opacity-70">Expiring Soon</span>
                  <Badge variant={getExpiringMedications().length > 0 ? "destructive" : "outline"}>
                    {getExpiringMedications().length}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white opacity-70">Active Reminders</span>
                  <Badge variant="outline">{reminders.filter(r => r.is_active).length}</Badge>
                </div>
              </CardContent>
            </Card>
            
            {/* AI Refill Predictor */}
            <RefillPredictor />
          </div>
        </div>

        {/* Medication Logger */}
        <MedicationLogger />

        {/* Medication Adherence Chart */}
        <MedicationAdherenceChart />
      </div>

      <ConfirmDialog
        open={!!deletingMedId}
        onOpenChange={(open) => { if (!open) setDeletingMedId(null); }}
        title="Delete Medication?"
        description="This medication and its reminders will be permanently removed. This cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
      />
    </div>
  );
}