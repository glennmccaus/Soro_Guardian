import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { base44 } from "@/api/base44Client";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Calendar, AlertCircle } from 'lucide-react';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';

export default function MedicationAdherenceChart() {
  const [adherenceData, setAdherenceData] = useState([]);
  const [weeklyStats, setWeeklyStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAdherenceData();
  }, []);

  const loadAdherenceData = async () => {
    setIsLoading(true);
    try {
      // Get medication logs for the last 30 days
      const thirtyDaysAgo = subDays(new Date(), 30);
      const logs = await base44.entities.MedicationLog.list('-scheduled_time', 1000);
      
      // Filter to last 30 days
      const recentLogs = logs.filter(log => 
        new Date(log.scheduled_time) >= thirtyDaysAgo
      );

      // Group by day and calculate adherence
      const dailyData = {};
      recentLogs.forEach(log => {
        const day = format(new Date(log.scheduled_time), 'MMM dd');
        if (!dailyData[day]) {
          dailyData[day] = { date: day, taken: 0, missed: 0, total: 0 };
        }
        dailyData[day].total++;
        if (log.status === 'taken' || log.status === 'late') {
          dailyData[day].taken++;
        } else if (log.status === 'missed' || log.status === 'skipped') {
          dailyData[day].missed++;
        }
      });

      // Calculate adherence percentage for each day
      const chartData = Object.values(dailyData).map(day => ({
        ...day,
        adherence: day.total > 0 ? Math.round((day.taken / day.total) * 100) : 0
      }));

      setAdherenceData(chartData);

      // Calculate weekly stats
      const lastWeekLogs = recentLogs.filter(log => 
        new Date(log.scheduled_time) >= subDays(new Date(), 7)
      );
      const taken = lastWeekLogs.filter(l => l.status === 'taken' || l.status === 'late').length;
      const missed = lastWeekLogs.filter(l => l.status === 'missed' || l.status === 'skipped').length;
      const total = lastWeekLogs.length;
      
      setWeeklyStats({
        adherence: total > 0 ? Math.round((taken / total) * 100) : 0,
        taken,
        missed,
        total
      });

    } catch (error) {
      console.error("Error loading adherence data:", error);
    }
    setIsLoading(false);
  };

  const pieData = weeklyStats ? [
    { name: 'Taken', value: weeklyStats.taken, color: '#10b981' },
    { name: 'Missed', value: weeklyStats.missed, color: '#ef4444' }
  ] : [];

  if (isLoading) {
    return (
      <Card className="soro-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Medication Adherence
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
          <TrendingUp className="w-5 h-5 text-blue-600" />
          Medication Adherence - Last 30 Days
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Weekly Summary */}
        {weeklyStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg" style={{background:'rgba(37,99,235,0.15)', border:'1px solid rgba(37,99,235,0.4)'}}>
              <p className="text-sm text-blue-300 font-semibold">This Week</p>
              <p className="text-3xl font-bold text-white">{weeklyStats.adherence}%</p>
              <p className="text-xs text-blue-300">Adherence Rate</p>
            </div>
            <div className="p-4 rounded-lg" style={{background:'rgba(34,197,94,0.12)', border:'1px solid rgba(34,197,94,0.4)'}}>
              <p className="text-sm text-green-300 font-semibold">Taken</p>
              <p className="text-3xl font-bold text-white">{weeklyStats.taken}</p>
              <p className="text-xs text-green-300">Doses</p>
            </div>
            <div className="p-4 rounded-lg" style={{background:'rgba(220,38,38,0.12)', border:'1px solid rgba(220,38,38,0.4)'}}>
              <p className="text-sm text-red-300 font-semibold">Missed</p>
              <p className="text-3xl font-bold text-white">{weeklyStats.missed}</p>
              <p className="text-xs text-red-300">Doses</p>
            </div>
            <div className="p-4 rounded-lg" style={{background:'rgba(139,92,246,0.12)', border:'1px solid rgba(139,92,246,0.4)'}}>
              <p className="text-sm text-purple-300 font-semibold">Total</p>
              <p className="text-3xl font-bold text-white">{weeklyStats.total}</p>
              <p className="text-xs text-purple-300">Scheduled</p>
            </div>
          </div>
        )}

        {/* Trend Line Chart */}
        {adherenceData.length > 0 ? (
          <>
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Daily Adherence Trend</h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={adherenceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis 
                    tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 12 }}
                    label={{ value: 'Adherence %', angle: -90, position: 'insideLeft', fill: 'rgba(255,255,255,0.6)' }}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgb(15,23,42)', border: '1px solid rgba(212,175,55,0.3)', borderRadius: '8px' }}
                    labelStyle={{ color: 'white', fontWeight: 'bold' }}
                    itemStyle={{ color: 'rgba(255,255,255,0.8)' }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="adherence" 
                    stroke="#2563eb" 
                    strokeWidth={3}
                    dot={{ fill: '#2563eb', r: 4 }}
                    activeDot={{ r: 6 }}
                    name="Adherence %"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Weekly Pie Chart */}
            {weeklyStats && weeklyStats.total > 0 && (
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white mb-3">This Week Breakdown</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-col justify-center space-y-3">
                  <div className="flex items-center gap-3 p-3 rounded-lg" style={{background:'rgba(34,197,94,0.1)', border:'1px solid rgba(34,197,94,0.3)'}}>
                    <div className="w-4 h-4 rounded-full bg-green-500"></div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-white">Taken on Time</p>
                      <p className="text-xs text-green-300">{weeklyStats.taken} doses</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg" style={{background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.3)'}}>
                    <div className="w-4 h-4 rounded-full bg-red-500"></div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-white">Missed</p>
                      <p className="text-xs text-red-300">{weeklyStats.missed} doses</p>
                    </div>
                  </div>
                  {weeklyStats.adherence < 80 && (
                    <div className="flex items-center gap-2 p-3 rounded-lg" style={{background:'rgba(251,146,60,0.1)', border:'1px solid rgba(251,146,60,0.3)'}}>
                      <AlertCircle className="w-4 h-4 text-orange-400" />
                      <p className="text-xs text-orange-300">Adherence below 80% - consider setting more reminders</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8">
            <Calendar className="w-12 h-12 mx-auto text-gray-400 mb-3" />
            <p className="text-white opacity-70">No medication logs yet</p>
            <p className="text-sm text-white opacity-50">Start logging your medications to see adherence trends</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}