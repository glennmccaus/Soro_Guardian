import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  DollarSign, 
  Plus, 
  CheckCircle,
  AlertTriangle,
  TrendingDown,
  Calendar,
  Trash2
} from "lucide-react";
import { format } from 'date-fns';

// 2025 PBS Safety Net thresholds (update annually)
const PBS_THRESHOLDS = {
  general: 1647.90,
  concession: 277.20
};

export default function PBSSafetyNetTracker() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [totalSpent, setTotalSpent] = useState(0);
  const [userType, setUserType] = useState('concession'); // concession or general
  const [newPrescription, setNewPrescription] = useState({
    medication_name: '',
    cost: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [isAdding, setIsAdding] = useState(false);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [profileData, prescriptionsData] = await Promise.all([
        base44.entities.MedicalProfile.list(),
        base44.entities.Prescription.list('-issue_date')
      ]);

      setProfile(profileData[0]);
      setPrescriptions(prescriptionsData);

      // Calculate total spent from prescriptions
      const total = prescriptionsData.reduce((sum, p) => {
        return sum + (parseFloat(p.cost_paid) || 0);
      }, 0);
      setTotalSpent(total);

      // Auto-detect user type from profile
      if (profileData[0]?.pension_card_number) {
        setUserType('concession');
      }
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const handleAddPrescription = async () => {
    if (!newPrescription.medication_name || !newPrescription.cost) {
      alert('Please fill in all fields');
      return;
    }

    setIsAdding(true);

    try {
      await base44.entities.Prescription.create({
        medication_name: newPrescription.medication_name,
        cost_paid: parseFloat(newPrescription.cost),
        issue_date: newPrescription.date,
        is_safety_net_tracked: true
      });

      setNewPrescription({
        medication_name: '',
        cost: '',
        date: new Date().toISOString().split('T')[0]
      });

      loadData();
    } catch (error) {
      console.error("Error adding prescription:", error);
      alert('Error adding prescription');
    }

    setIsAdding(false);
  };

  const handleDelete = async (prescriptionId) => {
    if (confirm('Delete this prescription record?')) {
      try {
        await base44.entities.Prescription.delete(prescriptionId);
        loadData();
      } catch (error) {
        console.error("Error deleting prescription:", error);
      }
    }
  };

  const threshold = userType === 'concession' ? PBS_THRESHOLDS.concession : PBS_THRESHOLDS.general;
  const remaining = Math.max(0, threshold - totalSpent);
  const progress = Math.min(100, (totalSpent / threshold) * 100);
  const reachedSafetyNet = totalSpent >= threshold;

  const projectedSavings = reachedSafetyNet 
    ? prescriptions.filter(p => new Date(p.issue_date) > new Date(Date.now() - 365 * 24 * 60 * 60 * 1000))
        .reduce((sum, p) => sum + (parseFloat(p.cost_paid) || 0), 0)
    : 0;

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
            💰 PBS Safety Net Tracker
          </h1>
          <p className="text-base md:text-lg text-gray-400">
            Track your medication costs towards FREE scripts!
          </p>
        </div>

        {/* User Type Selection */}
        <Card className="soro-card shadow-lg">
          <CardContent className="p-6">
            <Label className="text-white mb-3 block">Your PBS Status:</Label>
            <div className="flex gap-4">
              <Button
                onClick={() => setUserType('concession')}
                variant={userType === 'concession' ? 'default' : 'outline'}
                className={userType === 'concession' ? 'bg-blue-600 text-white' : ''}
              >
                Concession Card Holder (${PBS_THRESHOLDS.concession})
              </Button>
              <Button
                onClick={() => setUserType('general')}
                variant={userType === 'general' ? 'default' : 'outline'}
                className={userType === 'general' ? 'bg-blue-600 text-white' : ''}
              >
                General Patient (${PBS_THRESHOLDS.general})
              </Button>
            </div>
            {profile?.pension_card_number && (
              <Alert className="mt-4 bg-blue-50 border-blue-200">
                <AlertDescription className="text-blue-900">
                  ✓ Concession card detected in your profile ({profile.pension_card_number})
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Progress Tracker */}
        <Card className={`soro-card shadow-2xl border-4 ${reachedSafetyNet ? 'border-green-500' : 'border-blue-500'}`}>
          <CardHeader className={reachedSafetyNet ? 'bg-green-50' : 'bg-blue-50'}>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {reachedSafetyNet ? (
                  <>
                    <CheckCircle className="w-6 h-6 text-green-600" />
                    <span className="text-green-900">🎉 Safety Net Reached!</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-6 h-6 text-blue-600" />
                    <span className="text-blue-900">Progress to Safety Net</span>
                  </>
                )}
              </div>
              <Badge className={reachedSafetyNet ? 'bg-green-600 text-white' : 'bg-blue-600 text-white'}>
                2025
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-8 space-y-6">
            {/* Amount Display */}
            <div className="text-center">
              <div className="text-5xl font-bold text-gray-900 mb-2">
                ${totalSpent.toFixed(2)}
              </div>
              <p className="text-gray-700 text-xl">
                of ${threshold.toFixed(2)} threshold
              </p>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <Progress value={progress} className="h-6" />
              <div className="flex justify-between text-sm text-gray-700">
                <span>{progress.toFixed(1)}% Complete</span>
                <span>${remaining.toFixed(2)} to go</span>
              </div>
            </div>

            {/* Status Message */}
            {reachedSafetyNet ? (
              <Alert className="border-green-500 bg-green-50">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <AlertDescription className="text-green-900">
                  <strong>🎉 Congratulations!</strong> You've reached the PBS Safety Net!
                  Your next scripts will be FREE (or $7.70 for concession) for the rest of the year.
                  Estimated annual savings: <strong>${projectedSavings.toFixed(2)}</strong>
                </AlertDescription>
              </Alert>
            ) : (
              <Alert className="border-blue-500 bg-blue-50">
                <AlertTriangle className="w-5 h-5 text-blue-600" />
                <AlertDescription className="text-blue-900">
                  <strong>Keep going!</strong> After spending ${threshold.toFixed(2)}, 
                  all your PBS medications will be FREE (or $7.70 for concession) for the rest of the calendar year.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Add Prescription */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-blue-600" />
              Add Prescription Purchase
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>Medication Name</Label>
                <Input
                  value={newPrescription.medication_name}
                  onChange={(e) => setNewPrescription({...newPrescription, medication_name: e.target.value})}
                  placeholder="e.g., Lipitor"
                />
              </div>
              <div>
                <Label>Amount Paid ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={newPrescription.cost}
                  onChange={(e) => setNewPrescription({...newPrescription, cost: e.target.value})}
                  placeholder="e.g., 31.60"
                />
              </div>
              <div>
                <Label>Date Purchased</Label>
                <Input
                  type="date"
                  value={newPrescription.date}
                  onChange={(e) => setNewPrescription({...newPrescription, date: e.target.value})}
                />
              </div>
            </div>

            <Button
              onClick={handleAddPrescription}
              disabled={isAdding}
              className="w-full h-14 text-lg bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="w-5 h-5 mr-2" />
              {isAdding ? 'Adding...' : 'Add to Tracker'}
            </Button>
          </CardContent>
        </Card>

        {/* Prescription History */}
        <Card className="soro-card shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              Prescription History ({prescriptions.length} purchases)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {prescriptions.length > 0 ? (
              <div className="space-y-2">
                {prescriptions.map(prescription => (
                  <div key={prescription.id} className="flex items-center justify-between p-4 bg-white rounded-lg border-2 border-gray-200">
                    <div>
                      <p className="font-semibold text-gray-900">{prescription.medication_name}</p>
                      <p className="text-sm text-gray-600">
                        {format(new Date(prescription.issue_date), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-lg font-bold text-gray-900">
                        ${parseFloat(prescription.cost_paid || 0).toFixed(2)}
                      </span>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDelete(prescription.id)}
                        className="text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <DollarSign className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p className="text-gray-600">No prescriptions tracked yet</p>
                <p className="text-sm text-gray-500 mt-2">Add your first prescription above to start tracking</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="soro-card shadow-lg bg-blue-50 border-2 border-blue-300">
          <CardContent className="p-6">
            <h3 className="font-bold text-blue-900 text-lg mb-3">
              <CheckCircle className="w-5 h-5 inline mr-2" />
              What is the PBS Safety Net?
            </h3>
            <ul className="space-y-2 text-blue-800">
              <li>• <strong>Concession Card Holders:</strong> After spending ${PBS_THRESHOLDS.concession}, scripts cost only $7.70 for the rest of the year</li>
              <li>• <strong>General Patients:</strong> After spending ${PBS_THRESHOLDS.general}, scripts are FREE for the rest of the year</li>
              <li>• <strong>Calendar Year:</strong> Safety net resets on January 1st each year</li>
              <li>• <strong>Automatic Registration:</strong> Your pharmacist tracks this, but this app helps you monitor progress</li>
              <li>• <strong>All PBS Medications:</strong> Counts towards all PBS-listed medications</li>
            </ul>
            <Alert className="mt-4 bg-white border-blue-300">
              <AlertDescription className="text-blue-900">
                💡 <strong>Tip:</strong> Always ask your pharmacist for a receipt and mention "PBS Safety Net" 
                to ensure your purchases are being tracked correctly!
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}