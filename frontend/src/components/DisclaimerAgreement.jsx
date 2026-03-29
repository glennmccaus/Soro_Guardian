import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Shield, Heart, CheckCircle } from "lucide-react";

export default function DisclaimerAgreement({ onAccept }) {
  const [hasRead, setHasRead] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const handleAccept = () => {
    if (hasRead && agreedToTerms) {
      localStorage.setItem('soro_disclaimer_accepted', 'true');
      localStorage.setItem('soro_disclaimer_date', new Date().toISOString());
      onAccept();
    }
  };

  const canProceed = hasRead && agreedToTerms;

  return (
    <div 
      className="fixed inset-0 z-50 flex flex-col items-center justify-start overflow-y-auto p-4"
      style={{
        backgroundColor: 'rgba(10, 14, 39, 0.98)',
        backdropFilter: 'blur(10px)',
        paddingTop: 'calc(1rem + env(safe-area-inset-top, 0px))'
      }}
    >
      <div className="max-w-4xl w-full">
        {/* Header Section */}
        <div className="flex flex-col items-center mb-4">
          <div className="flex items-center gap-4 mb-2">
            <img
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/696231995c22aa3ee7201cd6/2f1e76769_image_1761431001353.jpg"
              alt="SORO Guardian"
              className="w-16 h-16 rounded-full object-cover shadow-2xl flex-shrink-0"
              style={{
                border: '3px solid rgb(212, 175, 55)',
                boxShadow: '0 0 30px rgba(212, 175, 55, 0.6), 0 0 60px rgba(212, 175, 55, 0.3)'
              }}
            />
            <h1 className="text-4xl font-bold" style={{color: 'rgb(212, 175, 55)'}}>
              SORO Guardian
            </h1>
          </div>
          <p className="text-lg text-white opacity-80">Your Personal Health Information Assistant</p>
        </div>

        {/* Main Card */}
        <Card className="shadow-2xl border-4" style={{borderColor: 'rgb(212, 175, 55)', background: 'rgba(15, 23, 42, 0.95)'}}>
          <CardHeader className="border-b-4 rounded-t-xl" style={{borderColor: 'rgb(212, 175, 55)', background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.95) 100%)'}}>
            <CardTitle className="flex items-center gap-3 text-3xl" style={{color: 'rgb(212, 175, 55)'}}>
              <AlertTriangle className="w-10 h-10" />
              Important: Please Read First
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-5" style={{background: 'rgba(15, 23, 42, 0.95)'}}>
          {/* Main Warning */}
          <div className="p-6 rounded-xl border-3 shadow-lg" style={{background: 'rgba(220, 38, 38, 0.15)', borderColor: 'rgba(220, 38, 38, 0.4)'}}>
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-8 h-8 flex-shrink-0 mt-1" style={{color: 'rgb(212, 175, 55)'}} />
              <div>
                <p className="font-bold text-lg" style={{color: 'rgb(212, 175, 55)'}}>⚠️ CRITICAL LEGAL NOTICE</p>
                <p className="text-xl font-bold mt-2 text-white">SORO GUARDIAN IS NOT A MEDICAL DEVICE OR DIAGNOSTIC TOOL</p>
                <p className="mt-2 text-sm text-gray-300">It is a health information organizer only. Never use it as a substitute for professional medical advice.</p>
              </div>
            </div>
          </div>

          {/* What SORO IS */}
          <div className="p-6 rounded-xl border-3 shadow-md" style={{background: 'rgba(212, 175, 55, 0.08)', borderColor: 'rgba(212, 175, 55, 0.35)'}}>
            <h3 className="font-bold mb-4 flex items-center gap-2 text-lg" style={{color: 'rgb(212, 175, 55)'}}>
              <Shield className="w-6 h-6" />
              ✅ What SORO Guardian IS:
            </h3>
            <ul className="space-y-3 text-white">
              <li className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 mt-0.5 flex-shrink-0" style={{color: 'rgb(212, 175, 55)'}} />
                <span className="text-base"><strong>Personal health information assistant</strong> that helps you organize medical records</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 mt-0.5 flex-shrink-0" style={{color: 'rgb(212, 175, 55)'}} />
                <span className="text-base">Tool to <strong>share your medical information</strong> with first responders in emergencies</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 mt-0.5 flex-shrink-0" style={{color: 'rgb(212, 175, 55)'}} />
                <span className="text-base"><strong>Medication reminder</strong> and appointment tracker</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 mt-0.5 flex-shrink-0" style={{color: 'rgb(212, 175, 55)'}} />
                <span className="text-base"><strong>Information organizer</strong> for you and your healthcare team</span>
              </li>
            </ul>
          </div>

          {/* What SORO IS NOT */}
          <div className="p-6 rounded-xl border-3 shadow-md" style={{background: 'rgba(220, 38, 38, 0.15)', borderColor: 'rgba(220, 38, 38, 0.4)'}}>
            <h3 className="font-bold mb-4 flex items-center gap-2 text-lg" style={{color: 'rgb(212, 175, 55)'}}>
              <AlertTriangle className="w-6 h-6" />
              ❌ What SORO Guardian IS NOT:
            </h3>
            <ul className="space-y-3 text-white font-medium">
              <li className="flex items-start gap-3 text-base">
                <span className="text-2xl">❌</span>
                <span><strong>NOT</strong> a substitute for professional medical advice, diagnosis, or treatment</span>
              </li>
              <li className="flex items-start gap-3 text-base">
                <span className="text-2xl">❌</span>
                <span><strong>NOT</strong> a medical diagnostic tool or medical device</span>
              </li>
              <li className="flex items-start gap-3 text-base">
                <span className="text-2xl">❌</span>
                <span><strong>NOT</strong> a replacement for calling emergency services (000 in Australia)</span>
              </li>
              <li className="flex items-start gap-3 text-base">
                <span className="text-2xl">❌</span>
                <span><strong>NOT</strong> monitored 24/7 by medical professionals</span>
              </li>
              <li className="flex items-start gap-3 text-base">
                <span className="text-2xl">❌</span>
                <span><strong>NOT</strong> FDA/TGA approved as a medical device</span>
              </li>
            </ul>
          </div>

          {/* Emergency Instructions */}
          <div className="p-6 rounded-xl border-3 shadow-lg" style={{background: 'rgba(220, 38, 38, 0.15)', borderColor: 'rgba(220, 38, 38, 0.4)'}}>
            <div className="flex items-start gap-4">
              <Heart className="w-8 h-8 flex-shrink-0 mt-1" style={{color: 'rgb(212, 175, 55)'}} />
              <div>
                <p className="font-bold text-2xl mb-2" style={{color: 'rgb(212, 175, 55)'}}>🚨 IN A MEDICAL EMERGENCY:</p>
                <p className="text-3xl font-bold mb-4 text-white">ALWAYS CALL 000 FIRST</p>
                <p className="text-base text-gray-300">Do not rely on SORO Guardian as your primary emergency response system. SORO Guardian is designed to <strong>support</strong> emergency responders by providing your medical information, not replace professional emergency services.</p>
              </div>
            </div>
          </div>

          {/* Key Warnings */}
          <div className="space-y-3">
            <div className="p-5 rounded-xl border-l-4 shadow-sm" style={{background: 'rgba(212, 175, 55, 0.08)', borderColor: 'rgba(212, 175, 55, 0.5)'}}>
              <p className="text-white font-semibold text-base">
                ⚠️ <strong>Always consult your doctor, pharmacist, or qualified healthcare professional</strong> before making any decisions about your health, medications, or treatment.
              </p>
            </div>
            <div className="p-5 rounded-xl border-l-4 shadow-sm" style={{background: 'rgba(212, 175, 55, 0.08)', borderColor: 'rgba(212, 175, 55, 0.5)'}}>
              <p className="text-white font-semibold text-base">
                ⚠️ <strong>Information provided by SORO Guardian's AI features is for general guidance only</strong> and should not be considered medical advice. The AI can make mistakes.
              </p>
            </div>
            <div className="p-5 rounded-xl border-l-4 shadow-sm" style={{background: 'rgba(212, 175, 55, 0.08)', borderColor: 'rgba(212, 175, 55, 0.5)'}}>
              <p className="text-white font-semibold text-base">
                ⚠️ <strong>If you have symptoms or health concerns, seek immediate professional medical attention.</strong> Do not delay seeking medical help because of information from this app.
              </p>
            </div>
          </div>

          {/* Agreement Checkboxes */}
          <div className="space-y-5 p-6 rounded-xl border-3 shadow-md" style={{background: 'rgba(212, 175, 55, 0.08)', borderColor: 'rgba(212, 175, 55, 0.4)'}}>
            <div className="flex items-start gap-4">
              <input
                type="checkbox"
                id="read-disclaimer"
                checked={hasRead}
                onChange={(e) => setHasRead(e.target.checked)}
                className="mt-2 w-6 h-6 cursor-pointer"
                style={{accentColor: 'rgb(212, 175, 55)'}}
              />
              <label htmlFor="read-disclaimer" className="text-white font-semibold text-base cursor-pointer leading-relaxed">
                ✓ I have read and understand that SORO Guardian is a <strong>health information assistant</strong>, NOT a medical device or diagnostic tool
              </label>
            </div>

            <div className="flex items-start gap-4">
              <input
                type="checkbox"
                id="agree-terms"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-2 w-6 h-6 cursor-pointer"
                style={{accentColor: 'rgb(212, 175, 55)'}}
              />
              <label htmlFor="agree-terms" className="text-white font-semibold text-base cursor-pointer leading-relaxed">
                ✓ I agree to <strong>always call 000 in medical emergencies</strong> and to <strong>consult qualified healthcare professionals</strong> for medical advice, diagnosis, and treatment
              </label>
            </div>
          </div>

          {/* Accept Button */}
          <div className="pt-6 space-y-4">
            <Button
              onClick={handleAccept}
              disabled={!canProceed}
              className={`w-full h-16 text-xl font-bold shadow-lg ${
                canProceed 
                  ? 'hover:opacity-90' 
                  : 'opacity-50 cursor-not-allowed'
              } text-white`}
              style={{
                background: canProceed ? 'rgb(10, 14, 39)' : 'rgba(100, 100, 100, 0.5)',
                border: '2px solid rgb(212, 175, 55)',
                boxShadow: canProceed ? '0 0 25px rgba(212, 175, 55, 0.4)' : 'none'
              }}
            >
              {canProceed ? (
                <>
                  <CheckCircle className="w-6 h-6 mr-2" />
                  I Understand - Enter SORO Guardian
                </>
              ) : (
                'Please read and tick both boxes above'
              )}
            </Button>
            <p className="text-center text-sm text-gray-400 font-medium">
              By continuing, you acknowledge that you have read and understood these important disclaimers
            </p>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}