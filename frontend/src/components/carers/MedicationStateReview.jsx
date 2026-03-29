import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Shield,
  AlertTriangle,
  CheckCircle,
  RotateCcw,
  Eye,
  Clock,
  Plus,
  Minus,
  Edit,
  X
} from "lucide-react";
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function MedicationStateReview({ patientEmail, patientName }) {
  const [pendingChanges, setPendingChanges] = useState([]);
  const [changeDiff, setChangeDiff] = useState([]);
  const [lastApprovedAt, setLastApprovedAt] = useState(null);
  const [approvedBy, setApprovedBy] = useState(null);
  const [hasBaseline, setHasBaseline] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showDiffModal, setShowDiffModal] = useState(false);
  const [showRevertModal, setShowRevertModal] = useState(false);
  const [isReverting, setIsReverting] = useState(false);
  const [isApproving, setIsApproving] = useState(false);

  useEffect(() => {
    loadPendingChanges();
  }, [patientEmail]);

  const loadPendingChanges = async () => {
    setIsLoading(true);
    try {
      // Get pending changes
      const changesResponse = await base44.functions.invoke('medicationStateManager', {
        action: 'get_pending_changes',
        patient_email: patientEmail
      });

      if (changesResponse.data.success) {
        setPendingChanges(changesResponse.data.pending_changes || []);
        setLastApprovedAt(changesResponse.data.last_approved_at);
        setApprovedBy(changesResponse.data.approved_by);
        setHasBaseline(changesResponse.data.has_approved_baseline);
      }

      // Get diff
      const diffResponse = await base44.functions.invoke('medicationStateManager', {
        action: 'get_change_diff',
        patient_email: patientEmail
      });

      if (diffResponse.data.success) {
        setChangeDiff(diffResponse.data.diff || []);
      }
    } catch (error) {
      console.error("Error loading pending changes:", error);
    }
    setIsLoading(false);
  };

  const handleApproveCurrentState = async () => {
    if (!confirm(`Approve Current Medication State?\n\nThis will set the current medications as the new approved baseline for ${patientName}.`)) {
      return;
    }

    setIsApproving(true);
    try {
      const response = await base44.functions.invoke('medicationStateManager', {
        action: 'approve_current_state',
        patient_email: patientEmail,
        reason: 'Carer reviewed and approved changes'
      });

      if (response.data.success) {
        alert('✅ Current medication state approved successfully!');
        loadPendingChanges();
      }
    } catch (error) {
      console.error("Error approving state:", error);
      alert('Failed to approve state. Please try again.');
    }
    setIsApproving(false);
  };

  const handleRevertToApproved = async () => {
    if (!confirm(
      `⚠️ REVERT TO LAST APPROVED STATE?\n\n` +
      `This will:\n` +
      `• Delete any medications added since approval\n` +
      `• Restore medications that were deleted\n` +
      `• Reset all dosages and schedules\n\n` +
      `This action protects ${patientName} from changes they may have made while compromised.\n\n` +
      `Continue with revert?`
    )) {
      return;
    }

    setIsReverting(true);
    try {
      const response = await base44.functions.invoke('medicationStateManager', {
        action: 'revert_to_approved',
        patient_email: patientEmail,
        reason: `Carer determined patient was compromised and reverted medications`
      });

      if (response.data.success) {
        alert(
          `✅ SUCCESSFULLY REVERTED\n\n` +
          `Medications restored to last approved state.\n\n` +
          `${response.data.medications_affected} medication(s) affected:\n` +
          response.data.revert_log.map(log => `• ${log.medication_name} - ${log.action}`).join('\n')
        );
        setShowRevertModal(false);
        loadPendingChanges();
      }
    } catch (error) {
      console.error("Error reverting state:", error);
      alert('Failed to revert. Please try again or contact support.');
    }
    setIsReverting(false);
  };

  const getChangeIcon = (changeType) => {
    const icons = {
      added: Plus,
      deleted: Minus,
      modified: Edit,
      dosage_changed: Edit
    };
    return icons[changeType] || Edit;
  };

  const getChangeColor = (changeType) => {
    const colors = {
      added: 'text-green-600 bg-green-50',
      deleted: 'text-red-600 bg-red-50',
      modified: 'text-orange-600 bg-orange-50',
      dosage_changed: 'text-blue-600 bg-blue-50'
    };
    return colors[changeType] || 'text-gray-600 bg-gray-50';
  };

  if (isLoading) {
    return (
      <Card className="soro-card shadow-lg animate-pulse">
        <CardContent className="p-6">
          <div className="h-24 bg-gray-200 rounded"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className={`shadow-lg border-2 ${changeDiff.length > 0 ? 'border-orange-500 soro-card' : 'soro-card'}`}>
        <CardHeader className={changeDiff.length > 0 ? 'bg-orange-50' : ''}>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-600" />
              Medication Safety Monitor
            </div>
            {changeDiff.length > 0 && (
              <Badge className="bg-orange-500 text-white animate-pulse">
                {changeDiff.length} Change{changeDiff.length !== 1 ? 's' : ''} Pending Review
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Status Summary */}
          {hasBaseline ? (
            <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-semibold text-gray-900 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    Last Approved State
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    {approvedBy} on {format(new Date(lastApprovedAt), 'MMM d, yyyy \'at\' h:mm a')}
                  </p>
                </div>
                {changeDiff.length > 0 && (
                  <Badge className="bg-orange-100 text-orange-800">
                    Changes Detected
                  </Badge>
                )}
              </div>

              {changeDiff.length === 0 && (
                <Alert className="bg-green-50 border-green-200">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-900">
                    ✅ No changes since approval - medications are in approved state
                  </AlertDescription>
                </Alert>
              )}
            </div>
          ) : (
            <Alert className="bg-blue-50 border-blue-200">
              <AlertTriangle className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-900">
                <strong>No approved baseline yet.</strong> Review current medications and approve them to establish a safe baseline.
              </AlertDescription>
            </Alert>
          )}

          {/* Changes Detected */}
          {changeDiff.length > 0 && (
            <div className="bg-orange-50 p-4 rounded-lg border-2 border-orange-200">
              <h4 className="font-bold text-orange-900 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                ⚠️ Changes Detected - Review Required
              </h4>
              <div className="space-y-2 mb-4">
                {changeDiff.slice(0, 3).map((change, idx) => {
                  const ChangeIcon = getChangeIcon(change.change_type);
                  return (
                    <div key={idx} className={`flex items-center gap-2 p-2 rounded ${getChangeColor(change.change_type)}`}>
                      <ChangeIcon className="w-4 h-4" />
                      <span className="font-medium">{change.medication_name}</span>
                      <Badge variant="outline" className="text-xs capitalize">{change.change_type}</Badge>
                    </div>
                  );
                })}
                {changeDiff.length > 3 && (
                  <p className="text-sm text-orange-700">
                    + {changeDiff.length - 3} more change{changeDiff.length - 3 !== 1 ? 's' : ''}
                  </p>
                )}
              </div>
              
              <div className="flex gap-2">
                <Button
                  onClick={() => setShowDiffModal(true)}
                  variant="outline"
                  className="flex-1"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Review All Changes
                </Button>
                <Button
                  onClick={() => setShowRevertModal(true)}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Revert to Approved
                </Button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-3 border-t">
            <Button
              onClick={handleApproveCurrentState}
              disabled={isApproving || changeDiff.length === 0}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white"
            >
              {isApproving ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Approving...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {hasBaseline ? 'Approve Current State' : 'Set as Approved Baseline'}
                </>
              )}
            </Button>
          </div>

          {/* Info */}
          <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
            <p className="text-xs text-blue-900">
              <strong>🛡️ Safety Feature:</strong> This monitors {patientName}'s medication changes. 
              If they modify medications while compromised (post-procedure, medication side-effects), 
              you can instantly revert to the last safe state you approved.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Review Changes Modal */}
      <Dialog open={showDiffModal} onOpenChange={setShowDiffModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Medication Changes Review
            </DialogTitle>
            <DialogDescription>
              Compare current medications vs last approved state
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {changeDiff.map((change, idx) => {
              const ChangeIcon = getChangeIcon(change.change_type);
              return (
                <div key={idx} className="border-2 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-bold text-gray-900">{change.medication_name}</h4>
                      <Badge className={`mt-1 capitalize ${getChangeColor(change.change_type)}`}>
                        <ChangeIcon className="w-3 h-3 mr-1" />
                        {change.change_type}
                      </Badge>
                    </div>
                  </div>

                  {change.change_type === 'added' && (
                    <div className="bg-green-50 p-3 rounded">
                      <p className="text-sm text-green-900">
                        <strong>New medication added:</strong> {change.current_value.dosage} - {change.current_value.frequency}
                      </p>
                    </div>
                  )}

                  {change.change_type === 'deleted' && (
                    <div className="bg-red-50 p-3 rounded">
                      <p className="text-sm text-red-900">
                        <strong>Medication removed:</strong> Was {change.approved_value.dosage} - {change.approved_value.frequency}
                      </p>
                    </div>
                  )}

                  {change.change_type === 'modified' && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-red-50 p-3 rounded">
                        <p className="text-xs text-red-600 font-semibold mb-2">❌ CURRENT (Unapproved)</p>
                        <p className="text-sm text-red-900">
                          <strong>Dosage:</strong> {change.current_value.dosage}<br/>
                          <strong>Frequency:</strong> {change.current_value.frequency}
                        </p>
                      </div>
                      <div className="bg-green-50 p-3 rounded">
                        <p className="text-xs text-green-600 font-semibold mb-2">✅ APPROVED</p>
                        <p className="text-sm text-green-900">
                          <strong>Dosage:</strong> {change.approved_value.dosage}<br/>
                          <strong>Frequency:</strong> {change.approved_value.frequency}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDiffModal(false)}>
              Close
            </Button>
            <Button
              onClick={() => {
                setShowDiffModal(false);
                setShowRevertModal(true);
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Revert All Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revert Confirmation Modal */}
      <Dialog open={showRevertModal} onOpenChange={setShowRevertModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-6 h-6" />
              ⚠️ Confirm Revert to Approved State
            </DialogTitle>
            <DialogDescription>
              This action will restore medications to the last approved state
            </DialogDescription>
          </DialogHeader>

          <Alert className="bg-red-50 border-red-200">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <AlertDescription className="text-red-900">
              <strong>This will:</strong>
              <ul className="list-disc ml-5 mt-2 space-y-1">
                <li>Delete {changeDiff.filter(c => c.change_type === 'added').length} added medication(s)</li>
                <li>Restore {changeDiff.filter(c => c.change_type === 'deleted').length} deleted medication(s)</li>
                <li>Reset {changeDiff.filter(c => c.change_type === 'modified').length} modified medication(s)</li>
              </ul>
            </AlertDescription>
          </Alert>

          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-blue-900">
              <strong>Use this when:</strong> {patientName} has modified medications while compromised 
              (after procedure, experiencing side-effects, confused, or not thinking clearly).
            </p>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowRevertModal(false)}
              disabled={isReverting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleRevertToApproved}
              disabled={isReverting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isReverting ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Reverting...
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Yes, Revert Now
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}