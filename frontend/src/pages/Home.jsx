import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import SoroChat from "../components/dashboard/SoroChat";

export default function Home() {
  const [vitals, setVitals] = useState([]);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [vitalsData, profileData] = await Promise.all([
        base44.entities.VitalSign.list('-recorded_at', 10),
        base44.entities.MedicalProfile.list()
      ]);
      setVitals(vitalsData);
      setProfile(profileData[0] || null);
    } catch (error) {
      console.error("Error loading data:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{backgroundColor: 'rgb(10, 14, 39)'}}>
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full border-4 border-blue-500 border-t-transparent animate-spin"></div>
          <p className="text-white text-lg">Loading SORO...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(10, 14, 39)'}}>
      <div className="max-w-4xl mx-auto">
        <SoroChat vitals={vitals} profile={profile} />
      </div>
    </div>
  );
}