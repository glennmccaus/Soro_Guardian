import React from "react";
import { Shield, Users, AlertTriangle, Bell } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import EmergencyContactsManager from "../components/emergency/EmergencyContactsManager";

export default function EmergencyContactsPage() {
  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Shield className="w-12 h-12 text-red-600" />
            <h1 className="text-4xl font-bold text-white">Emergency Contacts</h1>
          </div>
          <p className="text-gray-300 text-lg">
            Manage who gets notified when you need help
          </p>
        </div>

        {/* Info Alert */}
        <Alert className="border-blue-200 bg-blue-50">
          <Bell className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-900">
            <strong>How it works:</strong> When you press the panic button or trigger an emergency alert, 
            all contacts with alerts enabled will receive your location, critical medical information, 
            and blood type instantly via email and SMS.
          </AlertDescription>
        </Alert>

        {/* Key Features */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-yellow-500">
            <Users className="w-10 h-10 text-yellow-600 mb-3" />
            <h3 className="font-bold text-lg text-gray-900 mb-2">Primary Contact</h3>
            <p className="text-sm text-gray-700">
              Designate one person as your primary emergency contact - they'll be contacted first
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-blue-500">
            <Bell className="w-10 h-10 text-blue-600 mb-3" />
            <h3 className="font-bold text-lg text-gray-900 mb-2">Alert Preferences</h3>
            <p className="text-sm text-gray-700">
              Choose which contacts receive different types of emergency notifications
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-red-500">
            <AlertTriangle className="w-10 h-10 text-red-600 mb-3" />
            <h3 className="font-bold text-lg text-gray-900 mb-2">Test Alerts</h3>
            <p className="text-sm text-gray-700">
              Send test notifications to make sure your contacts receive emergency alerts
            </p>
          </div>
        </div>

        {/* Emergency Contacts Manager */}
        <EmergencyContactsManager />

        {/* Bottom Info */}
        <div className="bg-white p-6 rounded-lg shadow-lg border-2 border-gray-200">
          <h3 className="font-bold text-lg text-gray-900 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
            What happens during an emergency?
          </h3>
          <ul className="space-y-2 text-gray-700">
            <li className="flex items-start gap-2">
              <span className="text-red-600 font-bold">1.</span>
              <span>All enabled contacts receive instant notification via email and SMS</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-600 font-bold">2.</span>
              <span>Your real-time GPS location is shared with Google Maps link</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-600 font-bold">3.</span>
              <span>Critical medical info sent: blood type, allergies, medications, cardiac history</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-600 font-bold">4.</span>
              <span>Event logged in your Black Box for medical records</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-600 font-bold">5.</span>
              <span>Primary contact is notified first, followed by other enabled contacts</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}