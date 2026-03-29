import React from 'react';
import { useAuthority } from './AuthorityContext';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Shield, Eye, AlertTriangle, User, Users, Activity } from 'lucide-react';

export default function AuthorityIndicator({ showDetails = false }) {
  const { 
    authorityLevel, 
    controlActor, 
    handoverActive,
    handoverReason,
    resumeAIControl,
    AuthorityLevel,
    ControlActor
  } = useAuthority();

  const getStatusConfig = () => {
    switch (authorityLevel) {
      case AuthorityLevel.REVOKED:
        return {
          icon: AlertTriangle,
          color: 'red',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-300',
          textColor: 'text-red-900',
          iconColor: 'text-red-600',
          label: 'AI REVOKED',
          message: 'AI assistance is completely disabled. Emergency control active.'
        };
      case AuthorityLevel.OBSERVER:
        return {
          icon: Eye,
          color: 'orange',
          bgColor: 'bg-orange-50',
          borderColor: 'border-orange-300',
          textColor: 'text-orange-900',
          iconColor: 'text-orange-600',
          label: 'OBSERVER MODE',
          message: 'AI is read-only. Human has full control.'
        };
      case AuthorityLevel.LIMITED:
        return {
          icon: Shield,
          color: 'yellow',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-300',
          textColor: 'text-yellow-900',
          iconColor: 'text-yellow-600',
          label: 'LIMITED MODE',
          message: 'AI can suggest but cannot take actions without approval.'
        };
      default:
        return {
          icon: Activity,
          color: 'white',
          bgColor: 'bg-green-50',
          borderColor: 'border-green-300',
          textColor: 'text-white',
          iconColor: 'text-white',
          label: 'FULL ASSISTANCE',
          message: 'AI has standard authority to assist.'
        };
    }
  };

  const getActorIcon = () => {
    switch (controlActor) {
      case ControlActor.CARER:
        return Users;
      case ControlActor.EMERGENCY_RESPONDER:
        return AlertTriangle;
      case ControlActor.USER:
        return User;
      default:
        return Activity;
    }
  };

  const config = getStatusConfig();
  const StatusIcon = config.icon;
  const ActorIcon = getActorIcon();

  if (authorityLevel === AuthorityLevel.FULL) {
    return null; // Don't show indicator in normal mode
  }

  return (
    <Alert className={`${config.bgColor} ${config.borderColor}`}>
      <StatusIcon className={`h-4 w-4 ${config.iconColor}`} />
      <AlertDescription className={config.textColor}>
        <div className="flex items-center justify-between">
          <div>
            <strong>{config.label}</strong>
            {showDetails && (
              <>
                <p className="text-sm mt-1">{config.message}</p>
                {handoverActive && handoverReason && (
                  <p className="text-xs mt-2 opacity-75">Reason: {handoverReason}</p>
                )}
                <div className="flex items-center gap-2 mt-2 text-xs">
                  <ActorIcon className="w-3 h-3" />
                  <span>Control: {controlActor.replace('_', ' ').toUpperCase()}</span>
                </div>
              </>
            )}
          </div>
          {handoverActive && controlActor === ControlActor.USER && (
            <Button 
              size="sm" 
              onClick={() => resumeAIControl('User manually resumed AI')}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              Resume AI
            </Button>
          )}
        </div>
      </AlertDescription>
    </Alert>
  );
}