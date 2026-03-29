import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Download,
  Share2,
  User,
  Pill,
  Calendar,
  Users,
  Heart,
  AlertTriangle,
  CheckCircle,
  Mail
} from "lucide-react";
import { format, isAfter } from 'date-fns';
import ProfileSwitcher from "../components/family/ProfileSwitcher";

export default function HealthSummary() {
  const [currentFamilyMemberId, setCurrentFamilyMemberId] = useState(null);
  const [currentMember, setCurrentMember] = useState(null);
  const [profile, setProfile] = useState(null);
  const [medications, setMedications] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [shareEmail, setShareEmail] = useState('');
  const [shareMessage, setShareMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);

  useEffect(() => {
    if (currentFamilyMemberId) {
      loadMemberData();
    }
  }, [currentFamilyMemberId]);

  const loadMemberData = async () => {
    setIsLoading(true);
    try {
      const [
        memberData,
        profileData,
        medsData,
        appointmentsData,
        contactsData,
        doctorsData,
        pharmaciesData
      ] = await Promise.all([
        base44.entities.FamilyMember.filter({ id: currentFamilyMemberId }),
        base44.entities.MedicalProfile.list(),
        base44.entities.Medication.list('-created_date'),
        base44.entities.Appointment.list('-appointment_date'),
        base44.entities.EmergencyContact.list(),
        base44.entities.DoctorSpecialist.list(),
        base44.entities.Pharmacy.list()
      ]);

      setCurrentMember(memberData[0] || null);
      setProfile(profileData[0] || null);
      setMedications(medsData);
      setAppointments(appointmentsData.filter(apt => 
        apt.appointment_date && isAfter(new Date(apt.appointment_date), new Date()) && !apt.is_completed
      ));
      setContacts(contactsData);
      setDoctors(doctorsData);
      setPharmacies(pharmaciesData);
    } catch (error) {
      console.error("Error loading member data:", error);
    }
    setIsLoading(false);
  };

  const generatePDFReport = () => {
    if (!currentMember || !profile) return;

    const printWindow = window.open('', '_blank');
    const reportHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Health Summary - ${currentMember.member_name}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: 'Segoe UI', Arial, sans-serif; 
            padding: 30px; 
            line-height: 1.6;
            color: #1f2937;
          }
          .header { 
            background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
            color: white; 
            padding: 30px; 
            text-align: center; 
            margin: -30px -30px 30px -30px;
            border-radius: 0 0 15px 15px;
          }
          .header h1 { 
            font-size: 32px; 
            margin-bottom: 10px;
            font-weight: 700;
          }
          .header p { 
            font-size: 16px; 
            opacity: 0.95;
          }
          .member-info {
            background: #f3f4f6;
            padding: 20px;
            border-radius: 12px;
            margin-bottom: 25px;
            border-left: 5px solid #2563eb;
          }
          .member-info h2 {
            color: #1e40af;
            margin-bottom: 15px;
            font-size: 20px;
          }
          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
          }
          .info-item {
            display: flex;
            flex-direction: column;
          }
          .info-label {
            font-size: 12px;
            color: #6b7280;
            text-transform: uppercase;
            font-weight: 600;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
          }
          .info-value {
            font-size: 16px;
            color: #1f2937;
            font-weight: 500;
          }
          .section {
            margin: 30px 0;
            padding: 25px;
            border: 2px solid #e5e7eb;
            border-radius: 12px;
            break-inside: avoid;
          }
          .section-title {
            font-size: 20px;
            font-weight: 700;
            color: #1e40af;
            margin-bottom: 20px;
            padding-bottom: 12px;
            border-bottom: 3px solid #dbeafe;
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .critical-section {
            background: #fef2f2;
            border-color: #dc2626;
          }
          .critical-section .section-title {
            color: #dc2626;
            border-bottom-color: #fecaca;
          }
          .badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 600;
            margin-right: 8px;
            margin-bottom: 8px;
          }
          .badge-red { background: #fecaca; color: #991b1b; }
          .badge-blue { background: #dbeafe; color: #1e40af; }
          .badge-green { background: #d1fae5; color: #065f46; }
          .badge-yellow { background: #fef3c7; color: #92400e; }
          .badge-purple { background: #e9d5ff; color: #6b21a8; }
          .item {
            padding: 15px;
            margin: 12px 0;
            background: white;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            border-left: 4px solid #3b82f6;
          }
          .item-title {
            font-weight: 600;
            color: #1f2937;
            font-size: 16px;
            margin-bottom: 6px;
          }
          .item-detail {
            font-size: 14px;
            color: #6b7280;
            margin: 4px 0;
          }
          .contact-item {
            border-left-color: #ef4444;
          }
          .medication-item {
            border-left-color: #8b5cf6;
          }
          .appointment-item {
            border-left-color: #10b981;
          }
          .empty-state {
            text-align: center;
            padding: 30px;
            color: #9ca3af;
            font-style: italic;
          }
          .footer {
            margin-top: 40px;
            padding-top: 25px;
            border-top: 2px solid #e5e7eb;
            font-size: 12px;
            color: #6b7280;
            text-align: center;
          }
          .footer strong {
            color: #1f2937;
          }
          .grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
          }
          @media print {
            body { padding: 15px; }
            .section { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📋 Health Summary Report</h1>
          <p>Comprehensive Medical Information</p>
        </div>

        <!-- Member Information -->
        <div class="member-info">
          <h2>👤 Client Information</h2>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">Full Name</span>
              <span class="info-value">${currentMember.member_name}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Relationship</span>
              <span class="info-value">${currentMember.relationship}</span>
            </div>
            ${currentMember.date_of_birth ? `
              <div class="info-item">
                <span class="info-label">Date of Birth</span>
                <span class="info-value">${format(new Date(currentMember.date_of_birth), 'MMMM d, yyyy')}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Age</span>
                <span class="info-value">${currentMember.age || 'N/A'} years</span>
              </div>
            ` : ''}
            ${profile?.phone_number ? `
              <div class="info-item">
                <span class="info-label">Phone</span>
                <span class="info-value">${profile.phone_number}</span>
              </div>
            ` : ''}
            ${profile?.blood_type ? `
              <div class="info-item">
                <span class="info-label">Blood Type</span>
                <span class="info-value" style="color: #dc2626; font-weight: 700;">${profile.blood_type}</span>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Critical Information -->
        <div class="section critical-section">
          <div class="section-title">⚠️ Critical Medical Information</div>
          
          ${profile?.allergies && profile.allergies.length > 0 ? `
            <div style="margin-bottom: 20px;">
              <strong style="color: #dc2626; font-size: 16px;">🚫 Allergies:</strong><br>
              <div style="margin-top: 8px;">
                ${profile.allergies.map(allergy => `<span class="badge badge-red">${allergy}</span>`).join('')}
              </div>
            </div>
          ` : '<p style="color: #059669; font-weight: 600;">✓ No known allergies</p>'}

          ${profile?.medical_conditions && profile.medical_conditions.length > 0 ? `
            <div style="margin-top: 20px;">
              <strong style="font-size: 16px;">📋 Medical Conditions:</strong><br>
              <div style="margin-top: 8px;">
                ${profile.medical_conditions.map(condition => `<span class="badge badge-yellow">${condition}</span>`).join('')}
              </div>
            </div>
          ` : ''}

          ${profile?.cardiac_history?.pacemaker_defib?.has_device ? `
            <div style="margin-top: 20px; background: #fef3c7; padding: 15px; border-radius: 8px; border: 2px solid #f59e0b;">
              <strong style="font-size: 16px; color: #92400e;">⚡ Cardiac Device Present</strong><br>
              <div style="margin-top: 10px; color: #78350f;">
                <strong>Device:</strong> ${profile.cardiac_history.pacemaker_defib.device_type}<br>
                <strong>Manufacturer:</strong> ${profile.cardiac_history.pacemaker_defib.manufacturer}<br>
                <strong>Model:</strong> ${profile.cardiac_history.pacemaker_defib.model}
              </div>
            </div>
          ` : ''}

          ${profile?.emergency_notes ? `
            <div style="margin-top: 20px; background: #fee2e2; padding: 15px; border-radius: 8px; border-left: 5px solid #dc2626;">
              <strong style="color: #991b1b;">⚠️ Emergency Notes:</strong><br>
              <p style="margin-top: 8px; color: #7f1d1d;">${profile.emergency_notes}</p>
            </div>
          ` : ''}
        </div>

        <!-- Current Medications -->
        <div class="section">
          <div class="section-title">💊 Current Medications (${medications.length})</div>
          ${medications.length > 0 ? medications.map(med => `
            <div class="item medication-item">
              <div class="item-title">
                ${med.medication_name}
                ${med.is_critical ? '<span class="badge badge-red">Critical</span>' : ''}
                ${med.is_cardiac ? '<span class="badge badge-purple">Cardiac</span>' : ''}
              </div>
              <div class="item-detail"><strong>Dosage:</strong> ${med.dosage}</div>
              <div class="item-detail"><strong>Frequency:</strong> ${med.frequency}</div>
              ${med.prescribing_doctor ? `<div class="item-detail"><strong>Prescribing Doctor:</strong> ${med.prescribing_doctor}</div>` : ''}
              ${med.side_effects_warnings ? `<div class="item-detail" style="color: #dc2626;"><strong>⚠️ Warnings:</strong> ${med.side_effects_warnings}</div>` : ''}
              ${med.emergency_instructions ? `<div class="item-detail" style="color: #dc2626; font-weight: 600;"><strong>🚨 Emergency Instructions:</strong> ${med.emergency_instructions}</div>` : ''}
            </div>
          `).join('') : '<div class="empty-state">No medications currently recorded</div>'}
        </div>

        <!-- Upcoming Appointments -->
        <div class="section">
          <div class="section-title">📅 Upcoming Appointments (${appointments.length})</div>
          ${appointments.length > 0 ? appointments.map(apt => `
            <div class="item appointment-item">
              <div class="item-title">${apt.title}</div>
              <div class="item-detail"><strong>Doctor:</strong> ${apt.doctor_name || 'Not specified'}</div>
              <div class="item-detail"><strong>Date & Time:</strong> ${format(new Date(apt.appointment_date), 'EEEE, MMMM d, yyyy \'at\' h:mm a')}</div>
              ${apt.location ? `<div class="item-detail"><strong>Location:</strong> ${apt.location}</div>` : ''}
              ${apt.notes ? `<div class="item-detail"><strong>Notes:</strong> ${apt.notes}</div>` : ''}
            </div>
          `).join('') : '<div class="empty-state">No upcoming appointments scheduled</div>'}
        </div>

        <!-- Emergency Contacts -->
        <div class="section">
          <div class="section-title">🚨 Emergency Contacts (${contacts.length})</div>
          ${contacts.length > 0 ? contacts.map(contact => `
            <div class="item contact-item">
              <div class="item-title">
                ${contact.name}
                ${contact.is_primary ? '<span class="badge badge-red">Primary</span>' : ''}
              </div>
              <div class="item-detail"><strong>Relationship:</strong> ${contact.relationship}</div>
              <div class="item-detail"><strong>Phone:</strong> ${contact.phone_number}</div>
              ${contact.alternate_phone ? `<div class="item-detail"><strong>Alternate Phone:</strong> ${contact.alternate_phone}</div>` : ''}
              ${contact.email ? `<div class="item-detail"><strong>Email:</strong> ${contact.email}</div>` : ''}
            </div>
          `).join('') : '<div class="empty-state">No emergency contacts added</div>'}
        </div>

        <!-- Healthcare Providers -->
        ${doctors.length > 0 ? `
          <div class="section">
            <div class="section-title">👨‍⚕️ Healthcare Providers (${doctors.length})</div>
            ${doctors.map(doctor => `
              <div class="item">
                <div class="item-title">
                  ${doctor.doctor_name}
                  ${doctor.is_primary_care ? '<span class="badge badge-blue">Primary Care</span>' : ''}
                  ${doctor.is_specialist ? '<span class="badge badge-green">Specialist</span>' : ''}
                </div>
                ${doctor.specialty ? `<div class="item-detail"><strong>Specialty:</strong> ${doctor.specialty}</div>` : ''}
                ${doctor.clinic_name ? `<div class="item-detail"><strong>Clinic:</strong> ${doctor.clinic_name}</div>` : ''}
                <div class="item-detail"><strong>Phone:</strong> ${doctor.phone_number}</div>
                ${doctor.clinic_address ? `<div class="item-detail"><strong>Address:</strong> ${doctor.clinic_address}</div>` : ''}
              </div>
            `).join('')}
          </div>
        ` : ''}

        <!-- Pharmacies -->
        ${pharmacies.length > 0 ? `
          <div class="section">
            <div class="section-title">💊 Pharmacies (${pharmacies.length})</div>
            ${pharmacies.map(pharmacy => `
              <div class="item">
                <div class="item-title">
                  ${pharmacy.pharmacy_name}
                  ${pharmacy.is_preferred ? '<span class="badge badge-blue">Preferred</span>' : ''}
                </div>
                <div class="item-detail"><strong>Phone:</strong> ${pharmacy.phone_number}</div>
                ${pharmacy.address ? `<div class="item-detail"><strong>Address:</strong> ${pharmacy.address}</div>` : ''}
                ${pharmacy.hours ? `<div class="item-detail"><strong>Hours:</strong> ${pharmacy.hours}</div>` : ''}
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="footer">
          <p><strong>Report Generated:</strong> ${format(new Date(), 'EEEE, MMMM d, yyyy \'at\' h:mm a')}</p>
          <p style="margin-top: 8px;"><strong>Generated by:</strong> SORO Health Assistant</p>
          <p style="margin-top: 12px; font-style: italic;">This report contains sensitive medical information. Handle with care and share only with authorized healthcare providers.</p>
        </div>

        <script>
          window.onload = () => {
            window.print();
          };
          window.onafterprint = () => {
            window.close();
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(reportHTML);
    printWindow.document.close();
  };

  const handleShareReport = async (e) => {
    e.preventDefault();
    if (!shareEmail || !currentMember || !profile) return;

    setIsSending(true);
    setSendSuccess(false);

    try {
      const reportSummary = `
Health Summary Report for ${currentMember.member_name}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CLIENT INFORMATION:
Name: ${currentMember.member_name}
Relationship: ${currentMember.relationship}
${currentMember.date_of_birth ? `Date of Birth: ${format(new Date(currentMember.date_of_birth), 'MMMM d, yyyy')}` : ''}
${currentMember.age ? `Age: ${currentMember.age} years` : ''}
${profile.blood_type ? `Blood Type: ${profile.blood_type}` : ''}

CRITICAL INFORMATION:
${profile.allergies && profile.allergies.length > 0 ? `
Allergies: ${profile.allergies.join(', ')}
` : 'No known allergies'}

${profile.medical_conditions && profile.medical_conditions.length > 0 ? `
Medical Conditions: ${profile.medical_conditions.join(', ')}
` : ''}

${profile.cardiac_history?.pacemaker_defib?.has_device ? `
⚡ CARDIAC DEVICE PRESENT
Device: ${profile.cardiac_history.pacemaker_defib.device_type}
Manufacturer: ${profile.cardiac_history.pacemaker_defib.manufacturer}
Model: ${profile.cardiac_history.pacemaker_defib.model}
` : ''}

CURRENT MEDICATIONS (${medications.length}):
${medications.map(med => `
• ${med.medication_name} - ${med.dosage}
  Frequency: ${med.frequency}
  ${med.prescribing_doctor ? `Prescribing Doctor: ${med.prescribing_doctor}` : ''}
  ${med.is_critical ? '⚠️ CRITICAL MEDICATION' : ''}
`).join('\n')}

UPCOMING APPOINTMENTS (${appointments.length}):
${appointments.map(apt => `
• ${apt.title}
  Doctor: ${apt.doctor_name || 'Not specified'}
  Date: ${format(new Date(apt.appointment_date), 'EEEE, MMMM d, yyyy \'at\' h:mm a')}
  ${apt.location ? `Location: ${apt.location}` : ''}
`).join('\n')}

EMERGENCY CONTACTS (${contacts.length}):
${contacts.map(contact => `
• ${contact.name} (${contact.relationship})${contact.is_primary ? ' - PRIMARY' : ''}
  Phone: ${contact.phone_number}
  ${contact.email ? `Email: ${contact.email}` : ''}
`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Report Generated: ${format(new Date(), 'EEEE, MMMM d, yyyy \'at\' h:mm a')}
Generated by: SORO Health Assistant

${shareMessage ? `\nAdditional Message:\n${shareMessage}\n` : ''}

This report contains sensitive medical information. Handle with appropriate confidentiality.
      `;

      await base44.integrations.Core.SendEmail({
        to: shareEmail,
        subject: `Health Summary Report - ${currentMember.member_name}`,
        body: reportSummary
      });

      setSendSuccess(true);
      setShareEmail('');
      setShareMessage('');
      setTimeout(() => {
        setShowShareDialog(false);
        setSendSuccess(false);
      }, 2000);
    } catch (error) {
      console.error("Error sharing report:", error);
      alert("Failed to send report. Please try again.");
    }

    setIsSending(false);
  };

  if (!currentFamilyMemberId) {
    return (
      <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold soro-gold-text mb-2">Health Summary Reports</h1>
            <p className="text-gray-400">Generate comprehensive health reports for family members</p>
          </div>

          <ProfileSwitcher 
            currentMemberId={currentFamilyMemberId}
            onMemberChange={setCurrentFamilyMemberId}
          />

          <Card className="soro-card shadow-lg mt-8">
            <CardContent className="text-center py-12">
              <FileText className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-semibold text-white mb-2">Select a Family Member</h3>
              <p className="text-gray-400">
                Use the profile switcher above to select a family member and view their health summary
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <FileText className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-400">Loading health summary...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold soro-gold-text mb-2">Health Summary Report</h1>
          <p className="text-gray-400">Comprehensive medical information for {currentMember?.member_name}</p>
        </div>

        {/* Profile Switcher */}
        <ProfileSwitcher 
          currentMemberId={currentFamilyMemberId}
          onMemberChange={setCurrentFamilyMemberId}
        />

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <Button
            onClick={generatePDFReport}
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
            disabled={!profile}
          >
            <Download className="w-4 h-4 mr-2" />
            Export as PDF
          </Button>
          <Button
            onClick={() => setShowShareDialog(!showShareDialog)}
            variant="outline"
            className="border-blue-600 text-white hover:bg-blue-600/10"
            disabled={!profile}
          >
            <Share2 className="w-4 h-4 mr-2" />
            Share Report
          </Button>
        </div>

        {/* Share Dialog */}
        {showShareDialog && (
          <Card className="soro-card shadow-lg border-blue-600">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-blue-600" />
                Share Health Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              {sendSuccess ? (
                <Alert className="border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    Health summary sent successfully!
                  </AlertDescription>
                </Alert>
              ) : (
                <form onSubmit={handleShareReport} className="space-y-4">
                  <div>
                    <Label htmlFor="shareEmail">Recipient Email *</Label>
                    <Input
                      id="shareEmail"
                      type="email"
                      value={shareEmail}
                      onChange={(e) => setShareEmail(e.target.value)}
                      placeholder="doctor@example.com"
                      required
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      Enter the email of the healthcare provider or authorized person
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="shareMessage">Additional Message (Optional)</Label>
                    <Input
                      id="shareMessage"
                      value={shareMessage}
                      onChange={(e) => setShareMessage(e.target.value)}
                      placeholder="Add a personal message..."
                    />
                  </div>

                  <Alert className="border-yellow-200 bg-yellow-50">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <AlertDescription className="text-yellow-800 text-sm">
                      This report contains sensitive medical information. Only share with authorized healthcare providers.
                    </AlertDescription>
                  </Alert>

                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowShareDialog(false)}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSending}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      {isSending ? 'Sending...' : 'Send Report'}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        )}

        {/* Summary Preview */}
        <div className="grid gap-6">
          {/* Client Info */}
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-blue-600" />
                Client Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-400">Name</p>
                  <p className="font-semibold text-white">{currentMember.member_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Relationship</p>
                  <p className="font-semibold text-white capitalize">{currentMember.relationship}</p>
                </div>
                {currentMember.age && (
                  <div>
                    <p className="text-sm text-gray-400">Age</p>
                    <p className="font-semibold text-white">{currentMember.age} years</p>
                  </div>
                )}
                {profile?.blood_type && (
                  <div>
                    <p className="text-sm text-gray-400">Blood Type</p>
                    <p className="font-semibold text-red-400 text-lg">{profile.blood_type}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Critical Info */}
          {profile && (
            <Card className="soro-card shadow-lg border-red-600">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-400">
                  <AlertTriangle className="w-5 h-5" />
                  Critical Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {profile.allergies && profile.allergies.length > 0 ? (
                  <div>
                    <p className="text-sm font-semibold text-red-400 mb-2">🚫 Allergies:</p>
                    <div className="flex flex-wrap gap-2">
                      {profile.allergies.map((allergy, i) => (
                        <Badge key={i} variant="destructive">{allergy}</Badge>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-green-400">✓ No known allergies</p>
                )}

                {profile.medical_conditions && profile.medical_conditions.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-gray-300 mb-2">Medical Conditions:</p>
                    <div className="flex flex-wrap gap-2">
                      {profile.medical_conditions.map((condition, i) => (
                        <Badge key={i} variant="outline" className="border-yellow-600 text-yellow-400">{condition}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Medications */}
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Pill className="w-5 h-5 text-purple-600" />
                Current Medications ({medications.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {medications.length > 0 ? (
                <div className="space-y-3">
                  {medications.map((med) => (
                    <div key={med.id} className="p-3 bg-white/5 rounded-lg border border-gray-700">
                      <div className="flex items-start justify-between mb-2">
                        <p className="font-semibold text-white">{med.medication_name}</p>
                        <div className="flex gap-1">
                          {med.is_critical && <Badge variant="destructive" className="text-xs">Critical</Badge>}
                          {med.is_cardiac && <Badge className="bg-purple-600 text-xs">Cardiac</Badge>}
                        </div>
                      </div>
                      <p className="text-sm text-gray-400">{med.dosage} - {med.frequency}</p>
                      {med.prescribing_doctor && (
                        <p className="text-xs text-gray-500 mt-1">Prescribed by: {med.prescribing_doctor}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-center py-4">No medications recorded</p>
              )}
            </CardContent>
          </Card>

          {/* Appointments */}
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-green-600" />
                Upcoming Appointments ({appointments.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {appointments.length > 0 ? (
                <div className="space-y-3">
                  {appointments.slice(0, 5).map((apt) => (
                    <div key={apt.id} className="p-3 bg-white/5 rounded-lg border border-gray-700">
                      <p className="font-semibold text-white">{apt.title}</p>
                      <p className="text-sm text-gray-400 mt-1">{apt.doctor_name}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {format(new Date(apt.appointment_date), 'EEEE, MMMM d \'at\' h:mm a')}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-center py-4">No upcoming appointments</p>
              )}
            </CardContent>
          </Card>

          {/* Emergency Contacts */}
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-red-600" />
                Emergency Contacts ({contacts.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {contacts.length > 0 ? (
                <div className="space-y-3">
                  {contacts.map((contact) => (
                    <div key={contact.id} className="p-3 bg-white/5 rounded-lg border border-gray-700">
                      <div className="flex items-start justify-between mb-1">
                        <p className="font-semibold text-white">{contact.name}</p>
                        {contact.is_primary && <Badge variant="destructive" className="text-xs">Primary</Badge>}
                      </div>
                      <p className="text-sm text-gray-400">{contact.relationship}</p>
                      <p className="text-xs text-gray-500 mt-1">📞 {contact.phone_number}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-center py-4">No emergency contacts added</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}