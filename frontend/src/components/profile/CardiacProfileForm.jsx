import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Heart, Activity } from "lucide-react";

export default function CardiacProfileForm({ profile, onProfileChange }) {
  const cardiacHistory = profile.cardiac_history || {};

  const updateCardiacHistory = (field, value) => {
    const newHistory = { ...cardiacHistory, [field]: value };
    onProfileChange(prev => ({
      ...prev,
      cardiac_history: newHistory
    }));
  };

  const updatePacemakerData = (field, value) => {
    const newPacemaker = { ...cardiacHistory.pacemaker_defib, [field]: value };
    updateCardiacHistory('pacemaker_defib', newPacemaker);
  };

  return (
    <div className="space-y-6">
      <Card className="soro-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-600" />
            Cardiac History
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="heart_attacks">Number of Heart Attacks</Label>
            <Input
              id="heart_attacks"
              type="number"
              min="0"
              value={cardiacHistory.heart_attacks || ''}
              onChange={(e) => updateCardiacHistory('heart_attacks', parseInt(e.target.value) || 0)}
            />
          </div>

          <div>
            <Label htmlFor="stents">Number of Stents</Label>
            <Input
              id="stents"
              type="number"
              min="0"
              value={cardiacHistory.stents || ''}
              onChange={(e) => updateCardiacHistory('stents', parseInt(e.target.value) || 0)}
            />
          </div>

          <div>
            <Label htmlFor="irregular_episodes">Irregular Episode Frequency</Label>
            <Select
              value={cardiacHistory.irregular_episodes || ''}
              onValueChange={(value) => updateCardiacHistory('irregular_episodes', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select frequency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="never">Never</SelectItem>
                <SelectItem value="rare">Rare (less than 1 per year)</SelectItem>
                <SelectItem value="occasional">Occasional (1-5 per year)</SelectItem>
                <SelectItem value="frequent">Frequent (more than 5 per year)</SelectItem>
                <SelectItem value="daily">Daily episodes</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="last_episode">Last Episode Date</Label>
            <Input
              id="last_episode"
              type="date"
              value={cardiacHistory.last_episode_date || ''}
              onChange={(e) => updateCardiacHistory('last_episode_date', e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="soro-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600" />
            Pacemaker/Defibrillator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="has_device"
              checked={cardiacHistory.pacemaker_defib?.has_device || false}
              onCheckedChange={(checked) => updatePacemakerData('has_device', checked)}
            />
            <Label htmlFor="has_device" className="font-medium">
              I have a pacemaker/defibrillator
            </Label>
          </div>

          {cardiacHistory.pacemaker_defib?.has_device && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
              <div>
                <Label htmlFor="device_type">Device Type</Label>
                <Select
                  value={cardiacHistory.pacemaker_defib?.device_type || ''}
                  onValueChange={(value) => updatePacemakerData('device_type', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select device type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pacemaker">Pacemaker</SelectItem>
                    <SelectItem value="icd">ICD (Defibrillator)</SelectItem>
                    <SelectItem value="crt">CRT (Cardiac Resynchronization)</SelectItem>
                    <SelectItem value="crt-d">CRT-D (CRT + Defibrillator)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="manufacturer">Manufacturer</Label>
                <Input
                  id="manufacturer"
                  value={cardiacHistory.pacemaker_defib?.manufacturer || ''}
                  onChange={(e) => updatePacemakerData('manufacturer', e.target.value)}
                  placeholder="e.g., Medtronic, Boston Scientific"
                />
              </div>

              <div>
                <Label htmlFor="model">Device Model</Label>
                <Input
                  id="model"
                  value={cardiacHistory.pacemaker_defib?.model || ''}
                  onChange={(e) => updatePacemakerData('model', e.target.value)}
                  placeholder="Device model number"
                />
              </div>

              <div>
                <Label htmlFor="implant_date">Implant Date</Label>
                <Input
                  id="implant_date"
                  type="date"
                  value={cardiacHistory.pacemaker_defib?.implant_date || ''}
                  onChange={(e) => updatePacemakerData('implant_date', e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="firing_frequency">Device Activity/Firing Frequency</Label>
                <Textarea
                  id="firing_frequency"
                  value={cardiacHistory.pacemaker_defib?.firing_frequency || ''}
                  onChange={(e) => updatePacemakerData('firing_frequency', e.target.value)}
                  placeholder="How often does the device activate? Any patterns or triggers?"
                  className="h-20"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}