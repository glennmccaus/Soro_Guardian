import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { 
  Heart, 
  Brain, 
  Droplets, 
  Users, 
  Shield, 
  AlertTriangle,
  Camera,
  MapPin,
  Activity,
  Clock,
  Video
} from 'lucide-react';

export default function ModuleSystem() {
  const [selectedModule, setSelectedModule] = useState(null);
  const [activeModules, setActiveModules] = useState(['CARDIAC']);
  const [systemStatus, setSystemStatus] = useState('NORMAL');
  const [profile, setProfile] = useState(null);
  const [vitals, setVitals] = useState([]);
  const [medications, setMedications] = useState([]);
  const [medLogs, setMedLogs] = useState([]);
  const [aiInsights, setAiInsights] = useState({});

  useEffect(() => {
    loadProfile();
    loadPatientData();
  }, []);

  const loadProfile = async () => {
    const user = await base44.auth.me();
    const profiles = await base44.entities.MedicalProfile.list();
    if (profiles.length > 0) {
      setProfile(profiles[0]);
    }
  };

  const loadPatientData = async () => {
    const [vitalsData, medsData, logsData] = await Promise.all([
      base44.entities.VitalSign.list('-recorded_at', 30),
      base44.entities.Medication.list(),
      base44.entities.MedicationLog.list('-scheduled_time', 50)
    ]);
    setVitals(vitalsData);
    setMedications(medsData);
    setMedLogs(logsData);
    await generateAIInsights(vitalsData, medsData, logsData);
  };

  const generateAIInsights = async (vitalsData, medsData, logsData) => {
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze patient data and provide personalized insights:

CARDIAC HISTORY:
- VT Episodes: ${vitalsData.filter(v => v.is_vt_episode).length} in last 30 days
- Average Heart Rate: ${Math.round(vitalsData.reduce((sum, v) => sum + v.heart_rate, 0) / vitalsData.length || 72)} bpm
- Last Episode: ${vitalsData.find(v => v.is_vt_episode)?.recorded_at || 'None recorded'}

DIABETES DATA:
- Medications: ${medsData.map(m => m.medication_name).join(', ')}
- Recent Logs: ${logsData.slice(0, 10).map(l => `${l.medication_name} - ${l.status}`).join(', ')}
- Adherence Rate: ${Math.round((logsData.filter(l => l.status === 'taken').length / logsData.length) * 100) || 0}%

COGNITIVE STATE:
- Memory: Mild decline expected
- Preferred Activities: Nature documentaries, family photos

Provide JSON response:
{
  "cardiac_alert": "string - personalized alert based on VT history",
  "diabetes_reminder": "string - adaptive reminder based on recent glucose and logs",
  "memorylane_suggestions": ["string", "string", "string"] - 3 content suggestions based on cognitive state
}`,
        response_json_schema: {
          type: 'object',
          properties: {
            cardiac_alert: { type: 'string' },
            diabetes_reminder: { type: 'string' },
            memorylane_suggestions: { type: 'array', items: { type: 'string' } }
          }
        }
      });
      setAiInsights(response);
    } catch (error) {
      console.error('AI insights generation failed:', error);
    }
  };

  const handleModuleToggle = (moduleKey, enabled) => {
    if (enabled) {
      setActiveModules([...activeModules, moduleKey]);
    } else {
      setActiveModules(activeModules.filter(m => m !== moduleKey));
    }
  };

  const handleEmergency = (type) => {
    alert(`🚨 EMERGENCY PROTOCOL ACTIVATED: ${type}`);
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* System Status Banner */}
        <div className={`status-banner status-${systemStatus.toLowerCase()} border-2 rounded-xl p-4`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5" />
              <span className="font-bold text-lg">SORO GUARDIAN SYSTEM: {systemStatus}</span>
            </div>
            {systemStatus === 'EMERGENCY' && (
              <button 
                className="soro-btn-emergency px-6 py-2 rounded-lg font-bold"
                onClick={() => handleEmergency('SYSTEM_EMERGENCY')}
              >
                ACTIVATE FULL EMERGENCY PROTOCOL
              </button>
            )}
          </div>
        </div>

        {/* Module Selector Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(MODULE_CONFIG).map(([moduleKey, config]) => {
            const isActive = activeModules.includes(moduleKey);
            
            return (
              <div 
                key={moduleKey}
                onClick={() => setSelectedModule(moduleKey)}
                className={`cursor-pointer rounded-xl p-6 border-2 transition-all duration-300 hover:scale-105 ${
                  isActive 
                    ? 'border-[rgb(212,175,55)] bg-[rgba(212,175,55,0.1)]' 
                    : 'border-[rgba(212,175,55,0.3)] bg-[rgba(15,23,42,0.95)]'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-16 h-16 rounded-xl flex items-center justify-center ${
                    isActive ? 'bg-[rgb(212,175,55)]' : 'bg-[rgba(212,175,55,0.2)]'
                  }`}>
                    <div className={isActive ? 'text-[rgb(10,14,39)]' : 'text-[rgb(212,175,55)]'}>
                      {config.icon}
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-lg mb-2" style={{color: 'rgb(212, 175, 55)'}}>{config.name}</h3>
                    <p className="text-sm mb-3">{config.description}</p>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        isActive 
                          ? 'bg-green-500 text-white' 
                          : 'bg-gray-600 text-gray-300'
                      }`}>
                        {isActive ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Module Dashboard */}
        {selectedModule && (
          <div className="border-2 border-[rgb(212,175,55)] rounded-2xl p-1 shadow-2xl">
            <div className="bg-[rgba(15,23,42,0.95)] rounded-xl">
              <div className="p-6 border-b-2 border-[rgba(212,175,55,0.3)]">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold" style={{color: 'rgb(212, 175, 55)'}}>
                    {MODULE_CONFIG[selectedModule].name} DASHBOARD
                  </h2>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox"
                        checked={activeModules.includes(selectedModule)}
                        onChange={(e) => handleModuleToggle(selectedModule, e.target.checked)}
                        className="w-5 h-5 accent-[rgb(212,175,55)]"
                      />
                      <span className="font-medium">
                        {activeModules.includes(selectedModule) ? 'Module Active' : 'Module Inactive'}
                      </span>
                    </label>
                  </div>
                </div>
              </div>
              
              <div className="p-6">
                {renderModuleComponent(selectedModule, profile, vitals, medications, medLogs, aiInsights)}
              </div>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .status-banner.status-normal {
          border-color: rgb(37, 99, 235);
          background: rgba(37, 99, 235, 0.1);
        }

        .status-banner.status-alert {
          border-color: rgb(251, 146, 60);
          background: rgba(251, 146, 60, 0.1);
          animation: pulse 2s infinite;
        }

        .status-banner.status-emergency {
          border-color: rgb(220, 38, 38);
          background: rgba(220, 38, 38, 0.1);
          animation: emergencyPulse 1s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }

        @keyframes emergencyPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.4); }
          70% { box-shadow: 0 0 0 10px rgba(220, 38, 38, 0); }
        }
      `}</style>
    </div>
  );
}

// Module Components
const CardiacModule = ({ profile, vitals, aiInsights }) => {
  const latestVital = vitals[0] || { heart_rate: 72, blood_pressure_systolic: 128, blood_pressure_diastolic: 84, oxygen_saturation: 98 };
  const vtEpisodes = vitals.filter(v => v.is_vt_episode).length;
  const cardiacHistory = profile?.cardiac_history || {};

  return (
    <div className="space-y-6">
      {aiInsights?.cardiac_alert && (
        <div className="bg-[rgba(251,146,60,0.1)] border-2 border-orange-500 rounded-lg p-4">
          <h4 className="font-bold mb-2" style={{color: 'rgb(212, 175, 55)'}}>🤖 AI Personalized Alert</h4>
          <p className="text-sm">{aiInsights.cardiac_alert}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-4">
          <div style={{color: 'rgb(212, 175, 55)'}} className="text-sm mb-1">Heart Rate</div>
          <div className="text-3xl font-bold">{latestVital.heart_rate} <span className="text-lg">bpm</span></div>
        </div>
        <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-4">
          <div style={{color: 'rgb(212, 175, 55)'}} className="text-sm mb-1">Blood Pressure</div>
          <div className="text-3xl font-bold">{latestVital.blood_pressure_systolic}/{latestVital.blood_pressure_diastolic}</div>
        </div>
        <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-4">
          <div style={{color: 'rgb(212, 175, 55)'}} className="text-sm mb-1">Oxygen</div>
          <div className="text-3xl font-bold">{latestVital.oxygen_saturation}%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-4">
          <Heart className="w-8 h-8 mb-2" style={{color: 'rgb(212, 175, 55)'}} />
          <h4 className="font-bold mb-2" style={{color: 'rgb(212, 175, 55)'}}>VT Detection</h4>
          <div className={vtEpisodes > 0 ? "text-red-400 text-sm" : "text-green-400 text-sm"}>
            {vtEpisodes > 0 ? `${vtEpisodes} episodes (30 days)` : 'No VT detected'}
          </div>
          {cardiacHistory.vt_episodes && (
            <div className="text-xs mt-1 opacity-70">History: {cardiacHistory.vt_episodes}</div>
          )}
        </div>
        
        <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-4">
          <Activity className="w-8 h-8 mb-2" style={{color: 'rgb(212, 175, 55)'}} />
          <h4 className="font-bold mb-2" style={{color: 'rgb(212, 175, 55)'}}>Bilateral Monitor</h4>
          <div className="text-green-400 text-sm">Normal symmetry</div>
        </div>

        <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-4">
          <Shield className="w-8 h-8 mb-2" style={{color: 'rgb(212, 175, 55)'}} />
          <h4 className="font-bold mb-2" style={{color: 'rgb(212, 175, 55)'}}>ICD Coordination</h4>
          <div className="text-green-400 text-sm">
            {cardiacHistory.pacemaker_defib?.has_device 
              ? `${cardiacHistory.pacemaker_defib.manufacturer} ${cardiacHistory.pacemaker_defib.device_type}` 
              : 'No device'}
          </div>
        </div>
      </div>

      <div className="bg-[rgba(15,23,42,0.8)] border-2 border-red-500 rounded-lg p-6">
        <h4 className="font-bold text-lg mb-4" style={{color: 'rgb(212, 175, 55)'}}>Emergency Cascade</h4>
        <div className="space-y-2">
          {['VT Detection', '10-second analysis', 'ICD notification', 'Emergency contacts', 'Ambulance dispatch'].map((step, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center font-bold text-white">
                {i + 1}
              </div>
              <span>{step}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const StrokeModule = ({ profile }) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-6">
          <Activity className="w-8 h-8 mb-3" style={{color: 'rgb(212, 175, 55)'}} />
          <h4 className="font-bold mb-2" style={{color: 'rgb(212, 175, 55)'}}>Bilateral Asymmetry</h4>
          <div className="text-3xl font-bold mb-2">0%</div>
          <button className="w-full mt-3 soro-btn py-2 rounded-lg">Test Grip Strength</button>
        </div>

        <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-6">
          <Users className="w-8 h-8 mb-3" style={{color: 'rgb(212, 175, 55)'}} />
          <h4 className="font-bold mb-2" style={{color: 'rgb(212, 175, 55)'}}>Speech Coherence</h4>
          <div className="text-3xl font-bold mb-2">85%</div>
          <button className="w-full mt-3 soro-btn py-2 rounded-lg">Speech Test</button>
        </div>

        <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-6">
          <Clock className="w-8 h-8 mb-3" style={{color: 'rgb(212, 175, 55)'}} />
          <h4 className="font-bold mb-2" style={{color: 'rgb(212, 175, 55)'}}>Response Time</h4>
          <div className="text-3xl font-bold mb-2">2.4s</div>
          <div className="text-sm">Average response</div>
        </div>
      </div>

      <div className="bg-[rgba(15,23,42,0.8)] border-2 border-red-500 rounded-lg p-6">
        <h4 className="font-bold text-lg mb-4" style={{color: 'rgb(212, 175, 55)'}}>Emergency Stroke Protocol</h4>
        <ol className="space-y-2 list-decimal list-inside">
          <li>FAST Test activation</li>
          <li>Speech recording analysis</li>
          <li>Facial symmetry check</li>
          <li>Emergency services + stroke unit notification</li>
          <li>Family alert with location</li>
        </ol>
      </div>
    </div>
  );
};

const DiabetesModule = ({ profile, medications, medLogs, aiInsights }) => {
  const diabetesMeds = medications.filter(m => m.medication_name?.toLowerCase().includes('metformin') || m.medication_name?.toLowerCase().includes('insulin'));
  const recentLogs = medLogs.slice(0, 7);
  const adherenceRate = Math.round((recentLogs.filter(l => l.status === 'taken').length / recentLogs.length) * 100) || 0;
  const missedDoses = recentLogs.filter(l => l.status === 'missed').length;

  return (
    <div className="space-y-6">
      {aiInsights?.diabetes_reminder && (
        <div className="bg-[rgba(37,99,235,0.1)] border-2 border-blue-500 rounded-lg p-4">
          <h4 className="font-bold mb-2" style={{color: 'rgb(212, 175, 55)'}}>🤖 AI Adaptive Reminder</h4>
          <p className="text-sm">{aiInsights.diabetes_reminder}</p>
        </div>
      )}

      <div className="bg-[rgba(15,23,42,0.8)] border-2 border-[rgba(212,175,55,0.5)] rounded-lg p-6">
        <h4 className="font-bold text-lg mb-4" style={{color: 'rgb(212, 175, 55)'}}>Blood Glucose Management</h4>
        <div className="flex items-center justify-center mb-4">
          <div className="text-6xl font-bold">5.8 <span className="text-2xl">mmol/L</span></div>
        </div>
        <div className="text-center text-green-400 font-medium">Within target range</div>
      </div>

      <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-6">
        <h4 className="font-bold mb-4" style={{color: 'rgb(212, 175, 55)'}}>Medication Adherence</h4>
        <div className="mb-4">
          <div className="flex justify-between mb-2">
            <span>7-Day Adherence Rate</span>
            <span className={adherenceRate >= 80 ? "text-green-400" : "text-orange-400"}>{adherenceRate}%</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-3">
            <div className={`h-3 rounded-full ${adherenceRate >= 80 ? 'bg-green-500' : 'bg-orange-500'}`} style={{width: `${adherenceRate}%`}}></div>
          </div>
        </div>
        {missedDoses > 0 && (
          <div className="bg-orange-500/20 border border-orange-500 rounded p-3 mb-3">
            <p className="text-sm text-orange-400">⚠️ {missedDoses} missed dose{missedDoses > 1 ? 's' : ''} this week</p>
          </div>
        )}
        <div className="bg-[rgba(10,14,39,0.8)] border border-[rgba(212,175,55,0.2)] rounded-lg p-4">
          <p className="text-center text-sm">Say: "Hey Soro, I took my {diabetesMeds[0]?.medication_name || 'medication'}"</p>
        </div>
      </div>

      <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-6">
        <h4 className="font-bold mb-4" style={{color: 'rgb(212, 175, 55)'}}>Hypoglycemia Detection</h4>
        <div className="space-y-3">
          {['Heart rate variability monitoring', 'Sweating detection via sensors', 'Confusion pattern recognition'].map((item, i) => (
            <label key={i} className="flex items-center gap-3">
              <input type="checkbox" defaultChecked={i < 2} className="w-5 h-5 accent-[rgb(212,175,55)]" />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="bg-[rgba(15,23,42,0.8)] border-2 border-orange-500 rounded-lg p-6">
        <h4 className="font-bold mb-4" style={{color: 'rgb(212, 175, 55)'}}>Drug Interaction Warnings</h4>
        <div className="flex items-start gap-3 text-orange-400">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span className="text-sm">Metformin + Alcohol: Increased risk of hypoglycemia</span>
        </div>
      </div>
    </div>
  );
};

const MemoryLaneTVModule = ({ profile, aiInsights }) => {
  const suggestions = aiInsights?.memorylane_suggestions || ['Planet Earth II', 'Family Photos', 'Classic Films'];

  return (
    <div className="space-y-6">
      {aiInsights?.memorylane_suggestions && (
        <div className="bg-[rgba(168,85,247,0.1)] border-2 border-purple-500 rounded-lg p-4">
          <h4 className="font-bold mb-2" style={{color: 'rgb(212, 175, 55)'}}>🤖 AI Content Suggestions</h4>
          <p className="text-sm">Based on your viewing history and cognitive state preferences</p>
        </div>
      )}

      <div className="bg-[rgba(15,23,42,0.8)] border-2 border-[rgba(212,175,55,0.5)] rounded-xl p-8 min-h-[400px]">
        <h4 className="font-bold text-2xl mb-6 text-center" style={{color: 'rgb(212, 175, 55)'}}>Welcome to MemoryLane TV</h4>
        <p className="text-center mb-8">What would you like to watch today?</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {suggestions.map((label, i) => (
            <button key={i} className="soro-btn p-6 rounded-lg flex flex-col items-center gap-3">
              <div style={{color: 'rgb(212, 175, 55)'}}>
                {i === 0 ? <Video size={32} /> : i === 1 ? <Users size={32} /> : <Camera size={32} />}
              </div>
              <span className="font-medium">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-6">
          <h4 className="font-bold mb-4" style={{color: 'rgb(212, 175, 55)'}}>Memory Support</h4>
          <div className="space-y-3">
            {[
              { q: "What day is it?", a: new Date().toLocaleDateString('en-AU', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) },
              { q: "What was I watching?", a: "You haven't started watching yet" },
              { q: "Who called?", a: "Sarah called 2 hours ago" }
            ].map((item, i) => (
              <div key={i}>
                <button className="w-full soro-btn py-2 rounded-lg mb-1 text-left px-4">{item.q}</button>
                <div className="text-sm bg-[rgba(10,14,39,0.8)] p-2 rounded">{item.a}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[rgba(15,23,42,0.8)] border border-red-500 rounded-lg p-6">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-5 h-5 text-red-500" />
            <h4 className="font-bold" style={{color: 'rgb(212, 175, 55)'}}>Wandering Prevention</h4>
          </div>
          <div className="bg-green-500/20 border border-green-500 rounded p-3 mb-4">
            <div className="text-green-400 font-bold text-center">Within safe zone</div>
          </div>
          <div className="text-sm">
            <p className="mb-2">If leaving safe zone:</p>
            <ol className="list-decimal list-inside space-y-1 text-sm">
              <li>Gentle reminder via TV</li>
              <li>Family notification</li>
              <li>GPS tracking activation</li>
              <li>Emergency services if needed</li>
            </ol>
          </div>
        </div>
      </div>

      <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-6">
        <h4 className="font-bold mb-4" style={{color: 'rgb(212, 175, 55)'}}>Daily Routine</h4>
        <div className="space-y-2">
          <div className="flex justify-between items-center bg-green-500/20 border border-green-500 rounded p-3">
            <span>Breakfast</span>
            <span className="text-green-400">✓ 8:30 AM</span>
          </div>
          <div className="flex justify-between items-center bg-orange-500/20 border border-orange-500 rounded p-3">
            <span>Morning Medication</span>
            <span className="text-orange-400">Due 9:00 AM</span>
          </div>
          <div className="flex justify-between items-center bg-[rgba(10,14,39,0.8)] border border-gray-600 rounded p-3">
            <span>Afternoon Walk</span>
            <span className="text-gray-400">Not started</span>
          </div>
          <div className="flex justify-between items-center bg-[rgba(10,14,39,0.8)] border border-gray-600 rounded p-3">
            <span>Dinner</span>
            <span className="text-gray-400">Scheduled 6:00 PM</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const FallDetectionModule = ({ profile }) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: '📱', name: 'Phone Accelerometer', status: 'Active', active: true },
          { icon: '⌚', name: 'Wearable Device', status: 'Connected', active: true },
          { icon: '🏠', name: 'Home Sensors', status: 'Not installed', active: false }
        ].map((sensor, i) => (
          <div key={i} className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-6 text-center">
            <div className="text-4xl mb-3">{sensor.icon}</div>
            <h4 className="font-bold mb-2" style={{color: 'rgb(212, 175, 55)'}}>{sensor.name}</h4>
            <div className={`text-sm font-medium ${sensor.active ? 'text-green-400' : 'text-gray-400'}`}>
              {sensor.status}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[rgba(15,23,42,0.8)] border-2 border-red-500 rounded-lg p-6">
        <h4 className="font-bold text-lg mb-6" style={{color: 'rgb(212, 175, 55)'}}>Emergency Response Protocol</h4>
        <div className="space-y-4">
          {[
            { num: 1, title: 'Fall detected', desc: '10-second analysis period' },
            { num: 2, title: 'User response check', desc: '"Are you OK?" voice prompt' },
            { num: 3, title: 'Emergency activation', desc: 'Auto-dial 000 with location' },
            { num: 4, title: 'Family notification', desc: 'All emergency contacts alerted' }
          ].map((step, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center font-bold text-white flex-shrink-0">
                {step.num}
              </div>
              <div>
                <div className="font-bold" style={{color: 'rgb(212, 175, 55)'}}>{step.title}</div>
                <div className="text-sm">{step.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[rgba(15,23,42,0.8)] border border-[rgba(212,175,55,0.3)] rounded-lg p-6">
        <h4 className="font-bold mb-4" style={{color: 'rgb(212, 175, 55)'}}>Fall History</h4>
        <div className="text-center py-8">
          No falls detected in the last 30 days
        </div>
      </div>
    </div>
  );
};

const MODULE_CONFIG = {
  CARDIAC: {
    name: 'Cardiac Module',
    description: 'VT detection, bilateral monitoring, ICD coordination',
    icon: <Heart size={32} />,
    component: CardiacModule
  },
  STROKE: {
    name: 'Stroke Module',
    description: 'Bilateral asymmetry, speech coherence, stroke protocol',
    icon: <Brain size={32} />,
    component: StrokeModule
  },
  DIABETES: {
    name: 'Diabetes Module',
    description: 'Medication logging, hypo detection, drug interactions',
    icon: <Droplets size={32} />,
    component: DiabetesModule
  },
  DEMENTIA: {
    name: 'MemoryLane TV',
    description: 'Alzheimer\'s/dementia support, wandering prevention',
    icon: <Users size={32} />,
    component: MemoryLaneTVModule
  },
  FALL: {
    name: 'Fall Detection',
    description: 'Accelerometer detection, emergency response, family alerts',
    icon: <Shield size={32} />,
    component: FallDetectionModule
  }
};

const renderModuleComponent = (module, profile, vitals, medications, medLogs, aiInsights) => {
  const Component = MODULE_CONFIG[module].component;
  return <Component profile={profile} vitals={vitals} medications={medications} medLogs={medLogs} aiInsights={aiInsights} />;
};