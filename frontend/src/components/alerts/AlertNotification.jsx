import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle, ArrowUpCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AlertNotification({ alert, onAcknowledge, onEscalate, onDismiss }) {
  const [timeElapsed, setTimeElapsed] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const timestamp = new Date(alert.timestamp);
      const seconds = Math.floor((now - timestamp) / 1000);
      
      if (seconds < 60) {
        setTimeElapsed(`${seconds}s ago`);
      } else if (seconds < 3600) {
        setTimeElapsed(`${Math.floor(seconds / 60)}m ago`);
      } else {
        setTimeElapsed(`${Math.floor(seconds / 3600)}h ago`);
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [alert.timestamp]);

  const getSeverityStyles = () => {
    switch (alert.severity) {
      case 'critical':
        return {
          bg: 'bg-red-900/30',
          border: 'border-red-500',
          icon: <AlertCircle className="w-5 h-5 text-red-500" />,
          pulse: 'animate-pulse'
        };
      case 'high':
        return {
          bg: 'bg-yellow-900/30',
          border: 'border-yellow-500',
          icon: <AlertCircle className="w-5 h-5 text-yellow-500" />,
          pulse: ''
        };
      default:
        return {
          bg: 'bg-blue-900/30',
          border: 'border-blue-500',
          icon: <AlertCircle className="w-5 h-5 text-blue-500" />,
          pulse: ''
        };
    }
  };

  const styles = getSeverityStyles();

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 300, scale: 0.9 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        exit={{ opacity: 0, x: 300, scale: 0.9 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <Card className={`${styles.bg} border-2 ${styles.border} ${styles.pulse} shadow-2xl`}>
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-1">
                {styles.icon}
              </div>
              
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-sm mb-1">{alert.title}</h4>
                <p className="text-xs text-gray-300 mb-2">{alert.message}</p>
                
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
                  <span>{timeElapsed}</span>
                  {alert.acknowledged && (
                    <span className="flex items-center gap-1 text-green-400">
                      <CheckCircle className="w-3 h-3" />
                      Acknowledged
                    </span>
                  )}
                  {alert.escalated && (
                    <span className="flex items-center gap-1 text-orange-400">
                      <ArrowUpCircle className="w-3 h-3" />
                      Escalated
                    </span>
                  )}
                </div>

                {alert.requiresAction && !alert.acknowledged && (
                  <div className="flex gap-2">
                    <Button
                      onClick={() => onAcknowledge(alert.id)}
                      size="sm"
                      className="soro-btn-blue text-xs h-7"
                    >
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Acknowledge
                    </Button>
                    {alert.severity === 'critical' && !alert.escalated && (
                      <Button
                        onClick={() => onEscalate(alert)}
                        size="sm"
                        className="soro-btn-emergency text-xs h-7"
                      >
                        <ArrowUpCircle className="w-3 h-3 mr-1" />
                        Escalate
                      </Button>
                    )}
                  </div>
                )}

                {alert.acknowledged && (
                  <Button
                    onClick={() => onDismiss(alert.id)}
                    size="sm"
                    variant="ghost"
                    className="text-xs h-7"
                  >
                    Dismiss
                  </Button>
                )}
              </div>

              <button
                onClick={() => onDismiss(alert.id)}
                className="flex-shrink-0 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}