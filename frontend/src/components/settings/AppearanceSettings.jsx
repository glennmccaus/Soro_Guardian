import React, { useState, useEffect } from 'react';
import { Paintbrush, Type, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';

const DEFAULTS = {
  fontSize: 'medium',       // small | medium | large | xlarge
  goldColor: '#c59e50',
  bgColor: '#0a0e27',
  cardColor: '#ffffff0a',
  textColor: '#ffffff',
};

const FONT_SIZES = [
  { key: 'small',  label: 'Small',   scale: '14px' },
  { key: 'medium', label: 'Medium',  scale: '16px' },
  { key: 'large',  label: 'Large',   scale: '18px' },
  { key: 'xlarge', label: 'X-Large', scale: '21px' },
];

function loadPrefs() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('soro_appearance') || '{}') }; }
  catch { return DEFAULTS; }
}

function applyPrefs(prefs) {
  const root = document.documentElement;
  const size = FONT_SIZES.find(f => f.key === prefs.fontSize) || FONT_SIZES[1];
  root.style.setProperty('--soro-font-size', size.scale);
  root.style.setProperty('--soro-gold', prefs.goldColor);
  root.style.setProperty('--soro-bg', prefs.bgColor);
  root.style.setProperty('--soro-card', prefs.cardColor);
  root.style.setProperty('--soro-text', prefs.textColor);

  // Apply globals
  document.body.style.fontSize = size.scale;
  document.documentElement.style.setProperty('--bg', prefs.bgColor);
  document.documentElement.style.setProperty('--gold', prefs.goldColor);
  document.documentElement.style.setProperty('--text', prefs.textColor);
}

export default function AppearanceSettings() {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [open, setOpen] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => { applyPrefs(prefs); }, []);

  const update = (key, value) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    applyPrefs(next);
    localStorage.setItem('soro_appearance', JSON.stringify(next));
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const reset = () => {
    setPrefs(DEFAULTS);
    applyPrefs(DEFAULTS);
    localStorage.removeItem('soro_appearance');
    document.body.style.fontSize = '';
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const CARD = { background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(255,255,255,0.08)', borderRadius: 16 };

  return (
    <div style={CARD} className="overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-5 py-4"
      >
        <div className="flex items-center gap-2">
          <Paintbrush className="w-5 h-5" style={{ color: 'rgb(197,158,80)' }} />
          <span className="font-semibold text-white">Display & Appearance</span>
          {saved && <span className="text-xs text-green-400 ml-2">✓ Saved</span>}
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-6 border-t border-[rgba(255,255,255,0.06)]">

          {/* Font Size */}
          <div className="pt-5">
            <div className="flex items-center gap-2 mb-3">
              <Type className="w-4 h-4 text-gray-400" />
              <span className="text-sm font-medium text-white">Text Size</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {FONT_SIZES.map(f => (
                <button
                  key={f.key}
                  onClick={() => update('fontSize', f.key)}
                  className="py-2 rounded-xl text-sm font-medium transition-all"
                  style={prefs.fontSize === f.key
                    ? { background: 'rgba(197,158,80,0.25)', border: '1.5px solid rgba(197,158,80,0.6)', color: 'rgb(197,158,80)' }
                    : { background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.6)' }
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">Preview: <span style={{ fontSize: FONT_SIZES.find(f => f.key === prefs.fontSize)?.scale }}>SORO Guardian</span></p>
          </div>

          {/* Colors */}
          <div className="space-y-4">
            <p className="text-sm font-medium text-white">Colours</p>

            <ColorRow
              label="Accent / Gold"
              hint="Titles, highlights, buttons"
              value={prefs.goldColor}
              onChange={v => update('goldColor', v)}
            />
            <ColorRow
              label="Background"
              hint="App background"
              value={prefs.bgColor}
              onChange={v => update('bgColor', v)}
            />
            <ColorRow
              label="Card / Panel"
              hint="Cards & section backgrounds (hex with alpha)"
              value={prefs.cardColor}
              onChange={v => update('cardColor', v)}
              isHexAlpha
            />
            <ColorRow
              label="Text"
              hint="Main body text"
              value={prefs.textColor}
              onChange={v => update('textColor', v)}
            />
          </div>

          {/* Reset */}
          <button
            onClick={reset}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to defaults
          </button>
        </div>
      )}
    </div>
  );
}

function ColorRow({ label, hint, value, onChange, isHexAlpha }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <p className="text-sm text-white">{label}</p>
        <p className="text-xs text-gray-500">{hint}</p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {!isHexAlpha && (
          <input
            type="color"
            value={value.slice(0, 7)}
            onChange={e => onChange(e.target.value)}
            className="w-10 h-10 rounded-lg cursor-pointer border-0"
            style={{ background: 'transparent', padding: '2px' }}
          />
        )}
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-32 px-2 py-1.5 rounded-lg text-xs font-mono text-white"
          style={{ background: 'rgba(255,255,255,0.07)', border: '1.5px solid rgba(255,255,255,0.12)' }}
          placeholder={isHexAlpha ? '#ffffffXX' : '#rrggbb'}
        />
        <div
          className="w-8 h-8 rounded-lg border border-[rgba(255,255,255,0.15)] flex-shrink-0"
          style={{ background: value }}
        />
      </div>
    </div>
  );
}