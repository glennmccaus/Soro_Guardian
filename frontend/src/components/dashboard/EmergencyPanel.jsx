import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Shield, QrCode, Phone, Printer, FileText, Activity, Hospital } from "lucide-react";
import { base44 } from "@/api/base44Client";
import EmergencyQRCode from "@/components/emergency/EmergencyQRCode";

const CARD = { background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(255,255,255,0.08)', borderRadius: 16 };

export default function EmergencyPanel({ profile }) {
  const [privateHealthCard, setPrivateHealthCard] = useState(null);

  useEffect(() => {
    base44.entities.ImportantCard.filter({ card_type: 'private_health_insurance' })
      .then(cards => {
        if (cards.length > 0) setPrivateHealthCard(cards.find(c => c.is_primary) || cards[0]);
      })
      .catch(console.error);
  }, []);

  const printWalletCard = () => {
    const win = window.open('', '_blank');
    win.document.write(`<!DOCTYPE html><html><head><title>Emergency Card - ${profile?.full_name}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:20px}
      .card{border:3px solid #c5a050;border-radius:10px;padding:20px;max-width:600px}
      .header{background:#c5a050;color:#0a0e27;padding:12px;text-align:center;margin:-20px -20px 20px;border-radius:7px 7px 0 0;font-weight:bold}
      .row{margin:10px 0}.label{font-weight:bold;color:#c5a050}
      .warn{background:#fff7e6;padding:10px;border-left:4px solid #c5a050;margin:10px 0}
      @media print{body{margin:0}}
    </style></head><body>
    <div class="card">
      <div class="header">🛡️ EMERGENCY INFORMATION CARD — FOR FIRST RESPONDERS</div>
      <div class="row"><span class="label">NAME:</span> ${profile?.full_name || 'N/A'}</div>
      <div class="row"><span class="label">BLOOD TYPE:</span> <span style="font-size:24px;font-weight:bold">${profile?.blood_type || 'Unknown'}</span></div>
      ${profile?.allergies?.length ? `<div class="warn"><span class="label">⚠️ ALLERGIES:</span> ${profile.allergies.join(', ')}</div>` : ''}
      ${profile?.medical_conditions?.length ? `<div class="row"><span class="label">CONDITIONS:</span> ${profile.medical_conditions.join(', ')}</div>` : ''}
      ${profile?.emergency_notes ? `<div class="warn"><span class="label">IMPORTANT NOTES:</span><br>${profile.emergency_notes}</div>` : ''}
      <div class="row" style="font-size:12px;color:#666;margin-top:20px;border-top:1px solid #ddd;padding-top:10px">
        Generated: ${new Date().toLocaleString()} — SORO Guardian
      </div>
    </div>
    <script>window.print();window.onafterprint=()=>window.close();</script>
    </body></html>`);
    win.document.close();
  };

  const printAdmissionPack = () => {
    const win = window.open('', '_blank');
    win.document.write(`<!DOCTYPE html><html><head><title>Admission Pack - ${profile?.full_name}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:20px;line-height:1.6}
      .header{background:#c5a050;color:#0a0e27;padding:15px;text-align:center;border-radius:8px;margin-bottom:20px}
      .section{margin:20px 0;padding:15px;border:2px solid #e5e7eb;border-radius:8px}
      .section-title{background:#c5a050;color:#0a0e27;padding:8px 12px;margin:-15px -15px 15px;font-weight:bold;border-radius:6px 6px 0 0}
      .label{font-weight:bold;min-width:180px;display:inline-block}
      .warn{background:#fff7e6;padding:12px;border:2px solid #c5a050;border-radius:6px;margin:10px 0}
      .checkbox{display:inline-block;width:15px;height:15px;border:2px solid #999;margin-right:8px;vertical-align:middle}
      .footer{margin-top:30px;padding-top:15px;border-top:2px solid #ccc;font-size:11px;color:#666}
      @media print{body{margin:0;padding:15px}}
    </style></head><body>
    <div class="header"><h1>🏥 HEALTH ADMISSION PACK</h1>
      <p>${profile?.full_name || 'Patient Name'} — Generated: ${new Date().toLocaleString()}</p>
    </div>

    <div class="section">
      <div class="section-title">📋 PERSONAL INFORMATION</div>
      <p><span class="label">Full Name:</span> ${profile?.full_name || 'N/A'}</p>
      <p><span class="label">Date of Birth:</span> ${profile?.date_of_birth ? new Date(profile.date_of_birth).toLocaleDateString('en-AU') : 'N/A'}</p>
      <p><span class="label">Phone:</span> ${profile?.phone_number || 'Not provided'}</p>
      <p><span class="label">Address:</span> ${profile?.address || 'Not provided'}</p>
      <p><span class="label">Medicare:</span> ${profile?.insurance_number || 'Not provided'}</p>
      ${profile?.pension_card_number ? `<p><span class="label">Pension Card:</span> ${profile.pension_card_number}</p>` : ''}
      ${privateHealthCard ? `<p><span class="label">Private Health:</span> ${privateHealthCard.provider || 'Private Health'} — ${privateHealthCard.card_number || 'N/A'}</p>` : ''}
    </div>

    <div class="section">
      <div class="section-title">⚠️ CRITICAL HEALTH INFORMATION</div>
      <p><span class="label">Blood Type:</span> <strong style="font-size:24px;color:#c5a050">${profile?.blood_type || 'UNKNOWN'}</strong></p>
      ${profile?.allergies?.length ? `<div class="warn"><strong>🚫 ALLERGIES:</strong> ${profile.allergies.join(' • ')}</div>` : '<p style="color:#059669;font-weight:bold">✓ No Known Allergies</p>'}
      ${profile?.medical_conditions?.length ? `<p><span class="label">Health Conditions:</span> ${profile.medical_conditions.join(', ')}</p>` : ''}
      ${profile?.emergency_notes ? `<div class="warn"><strong>Important Notes:</strong><br>${profile.emergency_notes}</div>` : ''}
    </div>

    <div class="section">
      <div class="section-title">✅ ADMISSION CHECKLIST</div>
      <div style="line-height:2.2">
        <p><span class="checkbox"></span> Identity verified: <strong>${profile?.full_name || '___'}</strong></p>
        <p><span class="checkbox"></span> DOB confirmed: <strong>${profile?.date_of_birth ? new Date(profile.date_of_birth).toLocaleDateString('en-AU') : '___'}</strong></p>
        <p><span class="checkbox"></span> Medicare verified: <strong>${profile?.insurance_number || '___'}</strong></p>
        <p><span class="checkbox"></span> Blood type confirmed: <strong>${profile?.blood_type || '___'}</strong></p>
        <p><span class="checkbox"></span> Allergies reviewed with client</p>
        <p><span class="checkbox"></span> Current medications verified</p>
        <p><span class="checkbox"></span> Health conditions noted</p>
        <p><span class="checkbox"></span> Emergency contacts documented</p>
        <p><span class="checkbox"></span> Preferred facility: ${profile?.preferred_hospital || 'None specified'}</p>
      </div>
    </div>

    <div class="footer">
      <p><strong>Generated by SORO Guardian</strong> — Personal Wellness & Safety System</p>
      <p>This document contains self-reported information. Please verify critical details with the individual and official records.</p>
    </div>
    <script>window.print();window.onafterprint=()=>window.close();</script>
    </body></html>`);
    win.document.close();
  };

  const testEmergencyVideo = () => {
    if (confirm("This opens the emergency video in safe test mode — no contacts notified. Continue?")) {
      window.open(window.location.origin + '/EmergencyVideo', '_blank', 'fullscreen=yes');
    }
  };

  return (
    <div style={CARD} className="p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Shield className="w-5 h-5 text-red-400" />
        <span className="font-semibold text-white">Emergency & Safety</span>
        <Badge
          className="ml-auto text-xs"
          style={profile
            ? { background: 'rgba(74,222,128,0.15)', color: 'rgb(74,222,128)', border: '1px solid rgba(74,222,128,0.3)' }
            : { background: 'rgba(248,113,113,0.15)', color: 'rgb(248,113,113)', border: '1px solid rgba(248,113,113,0.3)' }
          }
        >
          {profile ? '✓ Profile Ready' : '⚠ Profile Needed'}
        </Badge>
      </div>

      {/* Primary actions */}
      <div className="grid grid-cols-2 gap-3">
        <Link to={createPageUrl("EmergencyMode")} className="block">
          <button
            className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95"
            style={{ background: 'rgba(220,38,38,0.15)', border: '1.5px solid rgba(220,38,38,0.4)', color: 'rgb(248,113,113)' }}
          >
            <QrCode className="w-4 h-4" />
            Emergency Mode
          </button>
        </Link>
        <button
          onClick={() => { window.location.href = 'tel:000'; }}
          className="py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95"
          style={{ background: 'rgba(220,38,38,0.15)', border: '1.5px solid rgba(220,38,38,0.4)', color: 'rgb(248,113,113)' }}
        >
          <Phone className="w-4 h-4" />
          Call 000
        </button>
      </div>

      {/* Test button */}
      <button
        onClick={testEmergencyVideo}
        className="w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-all"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.6)' }}
      >
        <Activity className="w-4 h-4" />
        Test Emergency Video (safe mode)
      </button>

      {/* Emergency QR Code */}
      <div className="pt-2 border-t border-[rgba(255,255,255,0.07)]">
        <EmergencyQRCode profile={profile} />
      </div>

      {/* Print tools */}
      {profile && (
        <div className="space-y-2 pt-2 border-t border-[rgba(255,255,255,0.07)]">
          <button
            onClick={printAdmissionPack}
            className="w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-all"
            style={{ background: 'rgba(197,158,80,0.1)', border: '1.5px solid rgba(197,158,80,0.3)', color: 'rgb(197,158,80)' }}
          >
            <Hospital className="w-4 h-4" />
            Print Hospital Admission Pack
          </button>
          <button
            onClick={printWalletCard}
            className="w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-all"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.6)' }}
          >
            <Printer className="w-4 h-4" />
            Print Wallet Card
          </button>
        </div>
      )}
    </div>
  );
}