import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, Calendar, MapPin, User, Check, MoreVertical } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export default function AppointmentList({ appointments, onEdit, onDelete, onToggleComplete }) {
  if (appointments.length === 0) {
    return (
      <div className="text-center py-12">
        <Calendar className="w-16 h-16 mx-auto mb-4 text-gray-400" />
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No appointments here</h3>
        <p className="text-gray-600">Add a new appointment to get started.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {appointments.map((appointment) => (
        <Card key={appointment.id} className={`soro-card shadow-md ${appointment.is_completed ? 'bg-gray-50' : ''}`}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className={`text-lg font-semibold text-gray-900 ${appointment.is_completed ? 'line-through text-gray-500' : ''}`}>
                    {appointment.title}
                  </h3>
                  <Badge variant={appointment.is_completed ? 'outline' : 'default'} className="capitalize soro-gradient text-white">
                    {appointment.appointment_type}
                  </Badge>
                </div>

                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {format(new Date(appointment.appointment_date), 'EEE, MMM d, yyyy @ h:mm a')}
                      {!appointment.is_completed && ` (${formatDistanceToNow(new Date(appointment.appointment_date), { addSuffix: true })})`}
                    </span>
                  </div>
                  {appointment.doctor_name && (
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      <span>{appointment.doctor_name}</span>
                    </div>
                  )}
                  {appointment.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span>{appointment.location}</span>
                    </div>
                  )}
                  {appointment.notes && (
                    <p className="pt-2 italic">Notes: {appointment.notes}</p>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-2 ml-4">
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => onToggleComplete(appointment)}>
                        <Check className="w-4 h-4 mr-2" />
                        {appointment.is_completed ? 'Mark as Upcoming' : 'Mark as Completed'}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onEdit(appointment)}>
                        <Edit className="w-4 h-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onDelete(appointment.id)} className="text-red-600">
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}