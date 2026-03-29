import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { base44 } from "@/api/base44Client";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calendar, TrendingUp } from 'lucide-react';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';

export default function AppointmentHistoryChart() {
  const [appointmentData, setAppointmentData] = useState([]);
  const [typeBreakdown, setTypeBreakdown] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAppointmentData();
  }, []);

  const loadAppointmentData = async () => {
    setIsLoading(true);
    try {
      // Get all appointments
      const appointments = await base44.entities.Appointment.list('-appointment_date', 1000);
      
      // Get last 6 months
      const sixMonthsAgo = subMonths(new Date(), 6);
      const recentAppointments = appointments.filter(apt => 
        new Date(apt.appointment_date) >= sixMonthsAgo
      );

      // Group by month
      const monthlyData = {};
      recentAppointments.forEach(apt => {
        const month = format(new Date(apt.appointment_date), 'MMM yyyy');
        if (!monthlyData[month]) {
          monthlyData[month] = { month, total: 0, completed: 0, upcoming: 0, types: {} };
        }
        monthlyData[month].total++;
        
        if (apt.is_completed) {
          monthlyData[month].completed++;
        } else if (new Date(apt.appointment_date) > new Date()) {
          monthlyData[month].upcoming++;
        }

        // Track types
        const type = apt.appointment_type || 'other';
        monthlyData[month].types[type] = (monthlyData[month].types[type] || 0) + 1;
      });

      const chartData = Object.values(monthlyData).sort((a, b) => {
        const dateA = new Date(a.month);
        const dateB = new Date(b.month);
        return dateA - dateB;
      });

      setAppointmentData(chartData);

      // Calculate type breakdown
      const typeCount = {};
      recentAppointments.forEach(apt => {
        const type = apt.appointment_type || 'other';
        typeCount[type] = (typeCount[type] || 0) + 1;
      });

      const typeColors = {
        checkup: '#3b82f6',
        specialist: '#8b5cf6',
        test: '#10b981',
        surgery: '#ef4444',
        follow_up: '#f59e0b',
        other: '#6b7280'
      };

      const typeLabels = {
        checkup: 'Checkup',
        specialist: 'Specialist',
        test: 'Lab/Test',
        surgery: 'Surgery',
        follow_up: 'Follow-up',
        other: 'Other'
      };

      const breakdown = Object.entries(typeCount).map(([type, count]) => ({
        name: typeLabels[type] || type,
        value: count,
        color: typeColors[type] || '#6b7280'
      }));

      setTypeBreakdown(breakdown);

      // Calculate stats
      const total = appointments.length;
      const completed = appointments.filter(a => a.is_completed).length;
      const upcoming = appointments.filter(a => !a.is_completed && new Date(a.appointment_date) > new Date()).length;
      const thisMonth = appointments.filter(a => {
        const aptDate = new Date(a.appointment_date);
        return aptDate >= startOfMonth(new Date()) && aptDate <= endOfMonth(new Date());
      }).length;

      setStats({ total, completed, upcoming, thisMonth });

    } catch (error) {
      console.error("Error loading appointment data:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <Card className="soro-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            Appointment History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="soro-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-600" />
          Appointment History - Last 6 Months
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-900 to-blue-950 p-4 rounded-lg border-2 border-blue-500/30">
              <p className="text-sm text-blue-300 font-semibold">Total</p>
              <p className="text-3xl font-bold text-white">{stats.total}</p>
              <p className="text-xs text-blue-400">All Time</p>
            </div>
            <div className="bg-gradient-to-br from-green-900 to-green-950 p-4 rounded-lg border-2 border-green-500/30">
              <p className="text-sm text-green-300 font-semibold">Completed</p>
              <p className="text-3xl font-bold text-white">{stats.completed}</p>
              <p className="text-xs text-green-400">Attended</p>
            </div>
            <div className="bg-gradient-to-br from-purple-900 to-purple-950 p-4 rounded-lg border-2 border-purple-500/30">
              <p className="text-sm text-purple-300 font-semibold">Upcoming</p>
              <p className="text-3xl font-bold text-white">{stats.upcoming}</p>
              <p className="text-xs text-purple-400">Scheduled</p>
            </div>
            <div className="bg-gradient-to-br from-orange-900 to-orange-950 p-4 rounded-lg border-2 border-orange-500/30">
              <p className="text-sm text-orange-300 font-semibold">This Month</p>
              <p className="text-3xl font-bold text-white">{stats.thisMonth}</p>
              <p className="text-xs text-orange-400">Appointments</p>
            </div>
          </div>
        )}

        {appointmentData.length > 0 ? (
          <>
            {/* Monthly Trend */}
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Monthly Appointments</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={appointmentData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="month" 
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                  />
                  <YAxis 
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                    label={{ value: 'Appointments', angle: -90, position: 'insideLeft', fill: '#6b7280' }}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                  />
                  <Legend />
                  <Bar dataKey="completed" fill="#10b981" name="Completed" stackId="a" />
                  <Bar dataKey="upcoming" fill="#3b82f6" name="Upcoming" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Type Breakdown */}
            {typeBreakdown.length > 0 && (
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Appointment Types</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={typeBreakdown}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {typeBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-col justify-center space-y-2">
                  {typeBreakdown.map((type, index) => (
                    <div key={index} className="flex items-center gap-3 p-2 bg-white rounded-lg border">
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: type.color }}></div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900">{type.name}</p>
                      </div>
                      <p className="text-sm font-bold text-gray-700">{type.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8">
            <Calendar className="w-12 h-12 mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600">No appointments yet</p>
            <p className="text-sm text-gray-500">Start adding appointments to see your history</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}