import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { RotateCcw, Check } from "lucide-react";

const DEFAULTS = {
  bgColor: '#0a0e27',
  bg2Color: '#080c20',
  goldColor: '#c59e50',
  glowColor: '#00b4ff',
  emergencyColor: '#dc2626',
  cardOpacity: 6,
  glowIntensity: 28,
  borderRadius: 16,
  buttonLift: 2,
  baseFontSize: 15,
  headingSize: 20,
};

const STORAGE_KEY = 'soro-theme-v1';

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r}, ${g}, ${b}`;
}

export function applyTheme(theme) {
  const root = document.documentElement;
  const style = document.getElementById('soro-dynamic-theme');
  if (!style) return;

  const gR = parseInt(theme.glowColor.slice(1, 3), 16);
  const gG = parseInt(theme.glowColor.slice(3, 5), 16);
  const gB = parseInt(theme.glowColor.slice(5, 7), 16);

  style.innerHTML = `
    :root {
      --soro-bg: ${hexToRgb(theme.bgColor)};
      --soro-gold: ${hexToRgb(theme.goldColor)};
      --soro-glow: ${gR}, ${gG}, ${gB};
      --soro-emergency: ${hexToRgb(theme.emergencyColor)};
      --soro-radius: ${theme.borderRadius}px;
      --soro-font-base: ${theme.baseFontSize}px;
      --soro-font-heading: ${theme.headingSize}px;
    }
    html, body, #root, .min-h-screen {
      background-color: rgb(${hexToRgb(theme.bgColor)}) !important;
      font-size: ${theme.baseFontSize}px !important;
    }
    h1, h2, h3, h4, h5, h6, .soro-gold-text {
      color: rgb(${hexToRgb(theme.goldColor)}) !important;
      font-size: ${theme.headingSize}px !important;
    }
    .soro-card,
    .bg-white, .bg-gray-50, .bg-gray-100, .bg-gray-200, .bg-gray-300,
    [class*="bg-white"], [class*="bg-gray-"], [class*="bg-slate-"] {
      background: rgba(255,255,255,${theme.cardOpacity / 100}) !important;
      border: 1.5px solid rgba(${gR},${gG},${gB},0.25) !important;
      border-radius: ${theme.borderRadius}px !important;
      box-shadow: 0 8px ${theme.glowIntensity}px rgba(${gR},${gG},${gB},0.28), 0 4px 12px rgba(0,0,0,0.5) !important;
      transform: translateY(-${theme.buttonLift}px);
    }
    [data-slot="card"] {
      background: rgba(255,255,255,${theme.cardOpacity / 100}) !important;
      border: 1.5px solid rgba(${gR},${gG},${gB},0.25) !important;
      border-radius: ${theme.borderRadius}px !important;
      box-shadow: 0 8px ${theme.glowIntensity}px rgba(${gR},${gG},${gB},0.28), 0 4px 12px rgba(0,0,0,0.5) !important;
      transform: translateY(-${theme.buttonLift}px);
    }
    button:not(.sos-pulse):not([disabled]) {
      box-shadow: 0 6px 20px rgba(${gR},${gG},${gB},0.35), 0 3px 8px rgba(0,0,0,0.5) !important;
      transform: translateY(-${theme.buttonLift}px);
    }
    button:not(.sos-pulse):not([disabled]):hover {
      box-shadow: 0 10px 32px rgba(${gR},${gG},${gB},0.55) !important;
      transform: translateY(-${theme.buttonLift * 2}px) !important;
    }
  `;
}

export function loadTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...DEFAULTS, ...JSON.parse(saved) } : { ...DEFAULTS };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveTheme(theme) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
}

export default function ThemeSettings() {
  const [theme, setTheme] = useState(loadTheme);
  const [saved, setSaved] = useState(false);

  const update = (key, value) => {
    const next = { ...theme, [key]: value };
    setTheme(next);
    applyTheme(next);
  };

  const handleSave = () => {
    saveTheme(theme);
    applyTheme(theme);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    setTheme({ ...DEFAULTS });
    applyTheme({ ...DEFAULTS });
    saveTheme({ ...DEFAULTS });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const ColorRow = ({ label, themeKey }) => (
    <div className="flex items-center justify-between gap-4">
      <Label className="text-white text-sm w-40">{label}</Label>
      <div className="flex items-center gap-3">
        <input
          type="color"
          value={theme[themeKey]}
          onChange={(e) => update(themeKey, e.target.value)}
          className="w-10 h-10 rounded-lg cursor-pointer border-0"
          style={{ padding: 2 }}
        />
        <span className="text-gray-400 text-xs font-mono">{theme[themeKey]}</span>
      </div>
    </div>
  );

  const SliderRow = ({ label, themeKey, min, max, step = 1, unit = '' }) => (
    <div className="space-y-2">
      <div className="flex justify-between">
        <Label className="text-white text-sm">{label}</Label>
        <span className="text-gray-400 text-sm">{theme[themeKey]}{unit}</span>
      </div>
      <Slider
        min={min} max={max} step={step}
        value={[theme[themeKey]]}
        onValueChange={([v]) => update(themeKey, v)}
        className="w-full"
      />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Colors */}
      <div className="rounded-2xl p-5 space-y-4" style={{ background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.1)' }}>
        <h3 className="font-bold text-white text-base">🎨 Colours</h3>
        <ColorRow label="Background" themeKey="bgColor" />
        <ColorRow label="Gold / Accent" themeKey="goldColor" />
        <ColorRow label="Glow / Border" themeKey="glowColor" />
        <ColorRow label="Emergency Red" themeKey="emergencyColor" />
      </div>

      {/* Typography */}
      <div className="rounded-2xl p-5 space-y-4" style={{ background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.1)' }}>
        <h3 className="font-bold text-white text-base">🔤 Text Size</h3>
        <SliderRow label="Body Text" themeKey="baseFontSize" min={12} max={22} unit="px" />
        <SliderRow label="Headings" themeKey="headingSize" min={14} max={36} unit="px" />
      </div>

      {/* Cards & Effects */}
      <div className="rounded-2xl p-5 space-y-4" style={{ background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.1)' }}>
        <h3 className="font-bold text-white text-base">✨ Cards & Effects</h3>
        <SliderRow label="Card Transparency" themeKey="cardOpacity" min={1} max={20} unit="%" />
        <SliderRow label="Glow Intensity" themeKey="glowIntensity" min={0} max={60} unit="px" />
        <SliderRow label="Corner Roundness" themeKey="borderRadius" min={0} max={32} unit="px" />
        <SliderRow label="Lift / Float Effect" themeKey="buttonLift" min={0} max={8} unit="px" />
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button onClick={handleSave} className="flex-1 font-bold" style={{ background: 'rgb(197,158,80)', color: 'rgb(10,14,39)' }}>
          {saved ? <><Check className="w-4 h-4 mr-2" /> Saved!</> : 'Save Theme'}
        </Button>
        <Button onClick={handleReset} variant="outline" className="gap-2">
          <RotateCcw className="w-4 h-4" />
          Reset to Default
        </Button>
      </div>
    </div>
  );
}