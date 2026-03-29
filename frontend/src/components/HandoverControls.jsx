import React, { useState } from 'react';
import { useAuthority } from './AuthorityContext';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Users, UserCheck, AlertTriangle, Activity, Shield } from 'lucide-react';

export default function HandoverControls() {
  const {
    authorityLevel,
    controlActor,
    handoverActive,
    handoverReason,
    initiateHandover,
    resumeAIControl,
    emergencyRevoke,
    AuthorityLevel,
    ControlActor
  } = useAuthority();

  const [reason, setReason] = useState('');
  const [showConfirm, setShowConfirm] = useState(null);

  const handleHandoverStart = (actor) => {
    setShowConfirm(null);
    initiateHandover(actor, reason || `Handover to ${actor}`);
    setReason('');
  };

  const handleHandoverFinalize = () => {
    setShowConfirm(null);
    emergencyRevoke(reason || 'Emergency responder on scene - handover finalized');
    setReason('');
  };

  const handleResume = () => {
    setShowConfirm(null);
    resumeAIControl(reason || 'User resumed AI assistance');
    setReason('');
  };

  const getStatusColor = () => {
    switch (authorityLevel) {
      case AuthorityLevel.REVOKED: return 'bg-red-100 border-red-300 text-red-900';
      case AuthorityLevel.OBSERVER: return 'bg-orange-100 border-orange-300 text-orange-900';
      case AuthorityLevel.LIMITED: return 'bg-yellow-100 border-yellow-300 text-yellow-900';
      default: return 'bg-green-100 border-green-300 text-green-900';
    }
  };

  return (
    <Card className="soro-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[rgb(212,175,55)]" />
          <span className="soro-gold-text">Handover Controls</span>
        </CardTitle>
        <p className="text-sm text-white opacity-75">
          Explicit, dignified transitions of control between user, AI, and responders
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Status */}
        <Alert className={getStatusColor()}>
          <Activity className="h-4 w-4" />
          <AlertDescription>
            <div className="font-semibold">Current State: {authorityLevel}</div>
            <div className="text-sm mt-1">Control: {controlActor}</div>
            {handoverReason && (
              <div className="text-xs mt-2 opacity-75">Reason: {handoverReason}</div>
            )}
          </AlertDescription>
        </Alert>

        {/* Reason Input */}
        <div>
          <label className="text-sm font-medium text-white mb-2 block">
            Reason (optional but recommended)
          </label>
          <Input
            placeholder="e.g., Carer arrived, Patient unconscious, etc."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="bg-white"
          />
        </div>

        {/* Handover Actions */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-white mb-2">Handover Actions</h3>

          {/* Start Handover (to OBSERVER) */}
          {!handoverActive && authorityLevel === AuthorityLevel.FULL && (
            <>
              <Button
                onClick={() => setShowConfirm('carer')}
                className="w-full soro-btn flex items-center justify-start gap-2"
              >
                <Users className="w-4 h-4" />
                Start Handover to Carer (OBSERVER Mode)
              </Button>
              <Button
                onClick={() => setShowConfirm('user')}
                className="w-full soro-btn flex items-center justify-start gap-2"
              >
                <UserCheck className="w-4 h-4" />
                User Takes Control (OBSERVER Mode)
              </Button>
            </>
          )}

          {/* Finalize Handover (to REVOKED) */}
          {handoverActive && authorityLevel === AuthorityLevel.OBSERVER && (
            <Button
              onClick={() => setShowConfirm('finalize')}
              className="w-full soro-btn-emergency flex items-center justify-start gap-2"
            >
              <AlertTriangle className="w-4 h-4" />
              Finalize Handover (REVOKED - Hard Mute)
            </Button>
          )}

          {/* Emergency Revoke */}
          {authorityLevel !== AuthorityLevel.REVOKED && (
            <Button
              onClick={() => setShowConfirm('emergency')}
              variant="destructive"
              className="w-full bg-red-600 hover:bg-red-700 flex items-center justify-start gap-2"
            >
              <AlertTriangle className="w-4 h-4" />
              Emergency Revoke (Immediate REVOKED)
            </Button>
          )}

          {/* Resume AI Control */}
          {handoverActive && controlActor === ControlActor.USER && authorityLevel !== AuthorityLevel.REVOKED && (
            <Button
              onClick={() => setShowConfirm('resume')}
              className="w-full bg-green-600 hover:bg-green-700 text-white flex items-center justify-start gap-2"
            >
              <Activity className="w-4 h-4" />
              Resume AI Control (FULL)
            </Button>
          )}
        </div>

        {/* Confirmation Dialog */}
        {showConfirm && (
          <Alert className="bg-yellow-50 border-yellow-300">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription>
              <div className="text-yellow-900">
                {showConfirm === 'finalize' && (
                  <>
                    <p className="font-semibold mb-2">⚠️ IRREVERSIBLE ACTION</p>
                    <p className="text-sm mb-3">
                      This will REVOKE AI authority completely. Only emergency responders can use the system.
                      This cannot be undone without developer intervention.
                    </p>
                  </>
                )}
                {showConfirm === 'emergency' && (
                  <>
                    <p className="font-semibold mb-2">🚨 EMERGENCY REVOCATION</p>
                    <p className="text-sm mb-3">
                      This immediately mutes AI and blocks all actions except emergency calls.
                      Use only in critical situations.
                    </p>
                  </>
                )}
                {(showConfirm === 'carer' || showConfirm === 'user') && (
                  <>
                    <p className="font-semibold mb-2">Start Handover</p>
                    <p className="text-sm mb-3">
                      AI will enter OBSERVER mode (read-only). You'll need to finalize handover separately.
                    </p>
                  </>
                )}
                {showConfirm === 'resume' && (
                  <>
                    <p className="font-semibold mb-2">Resume AI Control</p>
                    <p className="text-sm mb-3">
                      AI will return to FULL authority. Only do this when appropriate.
                    </p>
                  </>
                )}
              </div>
              <div className="flex gap-2 mt-3">
                <Button
                  size="sm"
                  onClick={() => {
                    if (showConfirm === 'finalize') handleHandoverFinalize();
                    else if (showConfirm === 'emergency') emergencyRevoke(reason || 'Emergency revocation');
                    else if (showConfirm === 'carer') handleHandoverStart(ControlActor.CARER);
                    else if (showConfirm === 'user') handleHandoverStart(ControlActor.USER);
                    else if (showConfirm === 'resume') handleResume();
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  Confirm
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowConfirm(null)}
                >
                  Cancel
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* State Transition Guide */}
        <div className="mt-6 p-4 bg-white bg-opacity-10 rounded-lg">
          <h4 className="text-sm font-semibold text-white mb-2">State Transitions</h4>
          <div className="text-xs text-white opacity-75 space-y-1">
            <div>✅ FULL → OBSERVER (handover started)</div>
            <div>✅ OBSERVER → REVOKED (handover finalized, IRREVERSIBLE)</div>
            <div>✅ FULL/LIMITED → REVOKED (emergency revoke, IRREVERSIBLE)</div>
            <div>✅ OBSERVER → FULL (resume, only if not finalized)</div>
            <div>❌ REVOKED → any (requires developer override)</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}