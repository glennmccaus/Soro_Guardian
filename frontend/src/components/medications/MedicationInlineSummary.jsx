import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Sparkles } from "lucide-react";

const STORAGE_KEY = 'soro_med_summaries';

function getCached(key) {
  try {
    const store = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return store[key] || null;
  } catch { return null; }
}

function setCached(key, value) {
  try {
    const store = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    store[key] = value;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {}
}

export default function MedicationInlineSummary({ medicationName, dosage }) {
  const cacheKey = `${medicationName}_${dosage}`;
  const cached = getCached(cacheKey);
  const [summary, setSummary] = useState(cached);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    if (getCached(cacheKey)) {
      setSummary(getCached(cacheKey));
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    base44.integrations.Core.InvokeLLM({
      prompt: `In one short sentence (max 12 words), describe what ${medicationName} (${dosage}) is used to treat. Be plain and factual. No warnings, no brand names, just the primary use.`,
    }).then((result) => {
      if (!cancelled) {
        const text = typeof result === 'string' ? result : result?.text || result?.response || '';
        const clean = text.replace(/^["']|["']$/g, '').trim();
        setCached(cacheKey, clean);
        setSummary(clean);
        setLoading(false);
      }
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, [cacheKey]);

  if (loading) {
    return (
      <span className="text-xs opacity-40 italic ml-2 animate-pulse">AI looking up…</span>
    );
  }

  if (!summary) return null;

  return (
    <span className="flex items-center gap-1 text-xs ml-2" style={{ color: 'rgba(147,197,253,0.85)' }}>
      <Sparkles className="w-3 h-3 flex-shrink-0" style={{ color: 'rgb(167,139,250)' }} />
      <span>{summary}</span>
    </span>
  );
}