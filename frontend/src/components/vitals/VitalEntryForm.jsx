import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { X, Heart, Droplet, Wind, Save } from 'lucide-react';

export default function VitalEntryForm({ onSave, onClose }) {
  const [form, setForm] = useState({
    heart_rate: '',
    blood_pressure_systolic: '',
    blood_pressure_diastolic: '',
    oxygen_saturation: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.heart_rate) return alert('Heart rate is required');
    setSaving(true);
    await base44.entities.VitalSign.create({
      heart_rate: Number(form.heart_rate),
      blood_pressure_systolic: form.blood_pressure_systolic ? Number(form.blood_pressure_systolic) : null,
      blood_pressure_diastolic: form.blood_pressure_diastolic ? Number(form.blood_pressure_diastolic) : null,
      oxygen_saturation: form.oxygen_saturation ? Number(form.oxygen_saturation) : null,
      notes: form.notes || null,
      recorded_at: new Date().toISOString(),
      source: 'manual',
    });
    setSaving(false);
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-[rgb(13,18,48)] rounded-2xl max-w-sm w-full border border-[rgba(212,175,55,0.3)]" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-[rgba(255,255,255,0.08)]">
          <h2 className="font-bold text-white text-lg">Add Vital Reading</h2>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="p-5 space-y-4">

          <div>
            <label className="flex items-center gap-2 text-sm text-gray-300 mb-1">
              <Heart className="w-4 h-4 text-red-400" /> Heart Rate (BPM) *
            </label>
            <input
              type="number"
              value={form.heart_rate}
              onChange={e => setForm(f => ({ ...f, heart_rate: e.target.value }))}
              placeholder="e.g. 72"
              className="w-full px-4 py-3 rounded-xl text-white"
              style={{ background: 'rgba(255,255,255,0.07)', border: '1.5px solid rgba(255,255,255,0.12)', outline: 'none' }}
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm text-gray-300 mb-1">
              <Droplet className="w-4 h-4 text-purple-400" /> Blood Pressure (mmHg)
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                value={form.blood_pressure_systolic}
                onChange={e => setForm(f => ({ ...f, blood_pressure_systolic: e.target.value }))}
                placeholder="Systolic"
                className="flex-1 px-4 py-3 rounded-xl text-white"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1.5px solid rgba(255,255,255,0.12)', outline: 'none' }}
              />
              <span className="text-gray-400 font-bold">/</span>
              <input
                type="number"
                value={form.blood_pressure_diastolic}
                onChange={e => setForm(f => ({ ...f, blood_pressure_diastolic: e.target.value }))}
                placeholder="Diastolic"
                className="flex-1 px-4 py-3 rounded-xl text-white"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1.5px solid rgba(255,255,255,0.12)', outline: 'none' }}
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm text-gray-300 mb-1">
              <Wind className="w-4 h-4 text-blue-400" /> Oxygen Saturation (%)
            </label>
            <input
              type="number"
              value={form.oxygen_saturation}
              onChange={e => setForm(f => ({ ...f, oxygen_saturation: e.target.value }))}
              placeholder="e.g. 98"
              className="w-full px-4 py-3 rounded-xl text-white"
              style={{ background: 'rgba(255,255,255,0.07)', border: '1.5px solid rgba(255,255,255,0.12)', outline: 'none' }}
            />
          </div>

          <div>
            <label className="text-sm text-gray-300 mb-1 block">Notes (optional)</label>
            <textarea
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Any additional notes..."
              rows={2}
              className="w-full px-4 py-3 rounded-xl text-white resize-none"
              style={{ background: 'rgba(255,255,255,0.07)', border: '1.5px solid rgba(255,255,255,0.12)', outline: 'none' }}
            />
          </div>

          <Button
            onClick={handleSave}
            disabled={saving || !form.heart_rate}
            className="w-full"
            style={{ background: 'rgb(197,158,80)', color: 'rgb(10,14,39)', fontWeight: 700 }}
          >
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving…' : 'Save Reading'}
          </Button>
        </div>
      </div>
    </div>
  );
}