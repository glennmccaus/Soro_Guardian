import React from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { User, Users, Pill, Calendar } from "lucide-react";

export default function QuickStats({ profileCount, contactsCount, medicationsCount, appointmentsCount }) {
  const stats = [
    {
      title: "Medical Profile",
      value: profileCount,
      icon: User,
      color: "blue",
      status: profileCount > 0 ? "Complete" : "Setup Required",
      url: createPageUrl("MedicalProfile")
    },
    {
      title: "Emergency Contacts",
      value: contactsCount,
      icon: Users,
      color: "teal",
      status: contactsCount > 0 ? "Ready" : "Add Contacts",
      url: createPageUrl("MedicalProfile") // Contacts are in Medical Profile page
    },
    {
      title: "Medications",
      value: medicationsCount,
      icon: Pill,
      color: "purple",
      status: "Tracked",
      url: createPageUrl("Medications")
    },
    {
      title: "Appointments",
      value: appointmentsCount,
      icon: Calendar,
      color: "green",
      status: "Upcoming",
      url: createPageUrl("Appointments")
    }
  ];

  const colorClasses = {
    blue: "bg-blue-500 text-blue-500",
    teal: "bg-teal-500 text-teal-500", 
    purple: "bg-purple-500 text-purple-500",
    green: "bg-green-500 text-green-500"
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {stats.map((stat, index) => (
        <Link key={index} to={stat.url} className="block">
          <Card className="soro-card shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer hover:scale-105 transform">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-[rgb(212,175,55)]">{stat.title}</p>
                  <p className="text-3xl font-bold text-white mt-2">{stat.value}</p>
                  <p className={`text-sm font-medium mt-1 ${
                    stat.status.includes("Required") || stat.status.includes("Add") 
                      ? "text-orange-400" 
                      : "text-gray-400"
                  }`}>
                    {stat.status}
                  </p>
                </div>
                <div className={`p-3 rounded-xl bg-opacity-10 ${colorClasses[stat.color]}`}>
                  <stat.icon className={`w-6 h-6 ${colorClasses[stat.color].split(' ')[1]}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}