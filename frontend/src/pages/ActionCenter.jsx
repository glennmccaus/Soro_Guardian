import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, Activity, Pill, Calendar, AlertTriangle, CreditCard } from "lucide-react"; // Added CreditCard icon
import { format, isAfter, isBefore, addDays, parseISO, startOfDay, endOfDay, addMonths } from 'date-fns'; // Added addMonths
import { base44 } from "@/api/base44Client";

const NotificationCard = ({ notification }) => {
  const priorityStyles = {
    high: { border: 'rgba(220,38,38,0.5)', bg: 'rgba(220,38,38,0.1)' },
    medium: { border: 'rgba(251,146,60,0.5)', bg: 'rgba(251,146,60,0.1)' },
    low: { border: 'rgba(59,130,246,0.5)', bg: 'rgba(59,130,246,0.1)' },
  };
  const iconMap = {
    appointment: <Calendar className="w-5 h-5 text-blue-400" />,
    medication: <Pill className="w-5 h-5 text-green-400" />,
    refill: <AlertTriangle className="w-5 h-5 text-orange-400" />,
    card_expiry: <CreditCard className="w-5 h-5 text-purple-400" />,
  };
  const style = priorityStyles[notification.priority] || priorityStyles.low;
  return (
    <Card style={{ background: style.bg, border: `1.5px solid ${style.border}` }}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-3 text-lg text-white">
          {iconMap[notification.category] || <Bell className="w-5 h-5 text-white" />}
          {notification.title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-white" style={{opacity: 0.9, lineHeight: '1.6'}}>{notification.message}</p>
      </CardContent>
    </Card>
  );
};

export default function ActionCenter() {
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastCheckIn, setLastCheckIn] = useState(null);

  useEffect(() => {
    generateNotifications();
    loadLastCheckIn();
  }, []);

  const loadLastCheckIn = async () => {
    try {
      const user = await base44.auth.me();
      const userProfile = await base44.entities.MedicalProfile.filter({ created_by: user.email });
      if (userProfile[0]?.last_check_in) {
        setLastCheckIn(new Date(userProfile[0].last_check_in));
      }
    } catch (error) {
      console.error("Error loading check-in:", error);
    }
  };

  const handleCheckIn = async () => {
    try {
      const user = await base44.auth.me();
      const userProfile = await base44.entities.MedicalProfile.filter({ created_by: user.email });
      
      if (userProfile[0]) {
        await base44.entities.MedicalProfile.update(userProfile[0].id, {
          last_check_in: new Date().toISOString()
        });
        setLastCheckIn(new Date());
        
        const contacts = await base44.entities.EmergencyContact.filter({ created_by: user.email, can_receive_alerts: true });
        for (const contact of contacts) {
          if (contact.email) {
            await base44.integrations.Core.SendEmail({
              to: contact.email,
              subject: `✓ Daily Check-In from ${userProfile[0].full_name}`,
              body: `
Hi ${contact.name},

${userProfile[0].full_name} has completed their daily health check-in.

Status: All good! 👍

Time: ${new Date().toLocaleString()}

This is an automated message from Soro Medical Core.
              `
            });
          }
        }
      }
    } catch (error) {
      console.error("Error checking in:", error);
    }
  };

  const generateNotifications = async () => {
    setIsLoading(true);
    try {
      const today = new Date();
      const nextWeek = addDays(today, 7);
      const in30Days = addDays(today, 30);
      const in3Months = addMonths(today, 3); // Added for card expiry

      const [allAppointments, allMedications, allCards] = await Promise.all([ // Added allCards
        base44.entities.Appointment.list(),
        base44.entities.Medication.list(),
        base44.entities.ImportantCard.list() // Fetches ImportantCard entities
      ]);

      const upcomingAppointments = allAppointments.filter(a => 
        !a.is_completed && isAfter(parseISO(a.appointment_date), today) && isBefore(parseISO(a.appointment_date), nextWeek)
      );

      const expiringMedications = allMedications.filter(m => 
        m.expiration_date && isAfter(in30Days, parseISO(m.expiration_date)) && isAfter(parseISO(m.expiration_date), today)
      );
      
      const expiringCards = allCards.filter(c =>
        c.expiry_date && isAfter(in3Months, parseISO(c.expiry_date)) && isAfter(parseISO(c.expiry_date), today)
      );
      
      const todayStart = startOfDay(today);
      const todayEnd = endOfDay(today);
      const todaysMedications = allMedications.filter(m => {
        const schedule = m.timing_schedule;
        if (!schedule) return false;
        return schedule.morning || schedule.lunch || schedule.evening || schedule.night || schedule.specific_times?.length > 0;
      });

      const prompt = `
        You are an AI medical assistant for the Soro Medical Core app. Your role is to provide clear, empathetic, and actionable notifications for the user based on their health data.

        Current Date: ${today.toDateString()}

        User's Data:
        1. Upcoming Appointments (next 7 days): ${JSON.stringify(upcomingAppointments.map(a => ({ title: a.title, date: a.appointment_date, doctor: a.doctor_name })))}
        2. Medications Expiring (next 30 days): ${JSON.stringify(expiringMedications.map(m => ({ name: m.medication_name, expires: m.expiration_date })))}
        3. Medications Scheduled for Today: ${JSON.stringify(todaysMedications.map(m => ({ name: m.medication_name, freq: m.frequency })))}
        4. Important Cards Expiring (next 3 months): ${JSON.stringify(expiringCards.map(c => ({ 
          type: c.card_type, 
          name: c.card_name, 
          expires: c.expiry_date,
          number: c.card_number
        })))}

        Task:
        Generate a list of notifications for the user. For each notification, provide:
        - title: A short, clear headline.
        - message: An empathetic and informative message explaining what the user needs to do or know.
        - priority: "high", "medium", or "low". High for immediate or very important actions (especially expiring Medicare/pension/driver's license).
        - category: "appointment", "refill", "medication", or "card_expiry".

        Guidelines:
        - Be encouraging and supportive, not alarming.
        - Prioritize card expiries (Medicare, pension, driver's license) as HIGH priority if expiring within 60 days.
        - Prioritize appointments happening soon and medications expiring soon.
        - For card expiries, be specific about which card and include renewal instructions.
        - Combine medication reminders into a single, summary notification if possible.
        - If there is no data for a category, do not generate a notification for it.
        - ALWAYS respond in the specified JSON format.
      `;

      const responseSchema = {
        type: "object",
        properties: {
          notifications: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                message: { type: "string" },
                priority: { type: "string", enum: ["high", "medium", "low"] },
                category: { type: "string", enum: ["appointment", "refill", "medication", "card_expiry"]} // Added card_expiry
              },
              required: ["title", "message", "priority", "category"]
            }
          }
        }
      };

      const result = await base44.integrations.Core.InvokeLLM({
        prompt: prompt,
        response_json_schema: responseSchema
      });

      if (result && result.notifications) {
        setNotifications(result.notifications);
      }

    } catch (error) {
      console.error("Error generating AI notifications:", error);
      setNotifications([{
        title: "Error",
        message: "Could not generate AI-powered notifications at this time. Please check your data and try again later.",
        priority: "high",
        category: "refill"
      }]);
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-2" style={{color:'rgb(197,158,80)'}}>AI Action Center</h1>
          <p className="text-white opacity-70">Your personalized health notifications for today</p>
        </div>

        <Card className="soro-card shadow-lg border-green-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-white mb-1">Daily Check-In</h3>
                <p className="text-white opacity-70">
                  {lastCheckIn 
                    ? `Last check-in: ${format(lastCheckIn, 'MMM d, h:mm a')}`
                    : "Haven't checked in today"
                  }
                </p>
              </div>
              <Button
                onClick={handleCheckIn}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Bell className="w-4 h-4 mr-2" />
                I'm Okay Today
              </Button>
            </div>
            <p className="text-xs text-white opacity-50 mt-3">
              Let your family know you're doing well. They'll receive a notification.
            </p>
          </CardContent>
        </Card>

        {isLoading ? (
          <Card className="soro-card shadow-lg">
            <CardContent className="p-8 text-center">
              <Activity className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-spin" />
              <p className="text-lg font-semibold text-white">Your AI assistant is analyzing your health data...</p>
              <p className="text-white opacity-70">This may take a moment.</p>
            </CardContent>
          </Card>
        ) : notifications.length > 0 ? (
          <div className="space-y-4">
            {notifications.map((notif, index) => (
              <NotificationCard key={index} notification={notif} />
            ))}
          </div>
        ) : (
          <Card className="soro-card shadow-lg">
            <CardContent className="p-8 text-center">
              <Bell className="w-12 h-12 mx-auto mb-4 text-green-500" />
              <p className="text-lg font-semibold text-white">All clear!</p>
              <p className="text-white opacity-70">You have no urgent actions for today. Great job staying on top of your health!</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}