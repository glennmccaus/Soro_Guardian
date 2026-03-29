import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Phone, Mail, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function EmergencyContacts({ contacts }) {
  if (contacts.length === 0) {
    return (
      <Card className="soro-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-red-600" />
            Emergency Contacts
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-6">
          <Users className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600 mb-4">No emergency contacts added</p>
          <Link to={createPageUrl("MedicalProfile")}>
            <Button className="soro-gradient text-white">
              <Plus className="w-4 h-4 mr-2" />
              Add Contacts
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5 text-red-600" />
          Emergency Contacts ({contacts.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {contacts.slice(0, 3).map((contact) => (
          <div key={contact.id} className="p-3 bg-red-50 rounded-lg">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="font-semibold text-gray-900">{contact.name}</p>
                <p className="text-sm text-gray-600">{contact.relationship}</p>
              </div>
              {contact.is_primary && (
                <Badge variant="destructive" className="text-xs">
                  Primary
                </Badge>
              )}
            </div>
            
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Phone className="w-3 h-3 text-gray-500" />
                <a 
                  href={`tel:${contact.phone_number}`}
                  className="text-sm text-blue-600 hover:underline"
                >
                  {contact.phone_number}
                </a>
              </div>
              {contact.email && (
                <div className="flex items-center gap-2">
                  <Mail className="w-3 h-3 text-gray-500" />
                  <span className="text-sm text-gray-600">{contact.email}</span>
                </div>
              )}
            </div>
          </div>
        ))}
        
        {contacts.length > 3 && (
          <p className="text-sm text-gray-500 text-center">
            +{contacts.length - 3} more contacts
          </p>
        )}
        
        <Link to={createPageUrl("MedicalProfile")} className="block">
          <Button variant="outline" className="w-full">
            <Plus className="w-4 h-4 mr-2" />
            Manage Contacts
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}