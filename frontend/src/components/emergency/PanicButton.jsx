import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, X, Loader2, CheckCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function PanicButton({ onPanicActivated, isActivating }) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [isCountingDown, setIsCountingDown] = useState(false);

  const startPanic = () => {
    setShowConfirm(true);
  };

  const confirmPanic = () => {
    setIsCountingDown(true);
    let count = 3;
    setCountdown(count);

    const interval = setInterval(() => {
      count--;
      setCountdown(count);
      
      if (count === 0) {
        clearInterval(interval);
        onPanicActivated();
        setTimeout(() => {
          setShowConfirm(false);
          setIsCountingDown(false);
        }, 2000);
      }
    }, 1000);
  };

  const cancelPanic = () => {
    setShowConfirm(false);
    setIsCountingDown(false);
    setCountdown(3);
  };

  return (
    <>
      <AnimatePresence>
        {!showConfirm && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
          >
            <Button
              onClick={startPanic}
              disabled={isActivating}
              className="w-full h-32 text-2xl font-bold bg-gradient-to-br from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-2xl border-4 border-red-800 relative overflow-hidden"
              style={{
                animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
              }}
            >
              <div className="flex flex-col items-center gap-2">
                <AlertTriangle className="w-12 h-12" />
                <span>EMERGENCY PANIC BUTTON</span>
                <span className="text-sm font-normal">Tap to activate emergency alert</span>
              </div>
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-80 z-[60] flex items-center justify-center p-4"
          >
            <Card className="w-full max-w-md border-4 border-red-600">
              <CardContent className="p-8">
                {!isCountingDown ? (
                  <div className="text-center space-y-6">
                    <AlertTriangle className="w-20 h-20 mx-auto text-red-600 animate-pulse" />
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900 mb-2">
                        Activate Emergency Alert?
                      </h2>
                      <p className="text-gray-700 mb-4">
                        This will immediately:
                      </p>
                      <ul className="text-left space-y-2 bg-red-50 p-4 rounded-lg border-2 border-red-200">
                        <li className="flex items-start gap-2">
                          <span className="text-red-600 font-bold">•</span>
                          <span>Notify all your emergency contacts via email/SMS</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-red-600 font-bold">•</span>
                          <span>Share your current location</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-red-600 font-bold">•</span>
                          <span>Send your critical medical information</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-red-600 font-bold">•</span>
                          <span>Log the emergency event in your Black Box</span>
                        </li>
                      </ul>
                    </div>
                    <div className="flex gap-3">
                      <Button
                        onClick={cancelPanic}
                        variant="outline"
                        className="flex-1 h-14 text-lg border-2"
                      >
                        <X className="w-5 h-5 mr-2" />
                        Cancel
                      </Button>
                      <Button
                        onClick={confirmPanic}
                        className="flex-1 h-14 text-lg bg-red-600 hover:bg-red-700 text-white border-2 border-red-700"
                      >
                        <AlertTriangle className="w-5 h-5 mr-2" />
                        Confirm Emergency
                      </Button>
                    </div>
                  </div>
                ) : countdown > 0 ? (
                  <div className="text-center space-y-6">
                    <motion.div
                      key={countdown}
                      initial={{ scale: 1.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-8xl font-bold text-red-600"
                    >
                      {countdown}
                    </motion.div>
                    <p className="text-xl font-semibold text-gray-900">
                      Activating emergency alert...
                    </p>
                    <Button
                      onClick={cancelPanic}
                      variant="outline"
                      className="w-full h-14 text-lg border-2"
                    >
                      <X className="w-5 h-5 mr-2" />
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="text-center space-y-6">
                    <CheckCircle className="w-20 h-20 mx-auto text-green-600" />
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900 mb-2">
                        Emergency Alert Sent!
                      </h2>
                      <p className="text-gray-700">
                        Your emergency contacts have been notified with your location and medical information.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.7);
          }
          50% {
            transform: scale(1.02);
            box-shadow: 0 0 0 20px rgba(220, 38, 38, 0);
          }
        }
      `}</style>
    </>
  );
}