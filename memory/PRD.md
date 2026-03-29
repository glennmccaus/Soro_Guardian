# SORO Guardian — Product PRD

## What This Is
SORO Guardian is a medical companion platform built for people living with serious cardiac conditions — ICDs, pacemakers, ventricular tachycardia, heart failure, complex cardiac histories.

It was designed from lived experience — twenty years of VT episodes, ambulance trips, defibrillator firings, and the struggle of trying to communicate vital medical context while barely able to breathe.

**Core philosophy:** "When you can't speak, we speak for you."

This is not built for one person. It is built for everyone who lives with what that person lives with.

---

## The Problem This Solves

During a cardiac emergency — VT, defibrillator firing, loss of consciousness — the patient cannot speak. Paramedics ask critical questions the patient cannot answer. The patient's numbers are wildly outside population norms because their baseline is different. Family members ring constantly while doctors are trying to work.

SORO Guardian addresses all of this:
- The QR code is the patient's voice
- The baseline comparison tells paramedics what "normal" actually means for this patient
- The family heartbeat view gives peace of mind without interference
- The hospital arrival message tells family when to step back and let professionals work

---

## Architecture
- **Frontend**: React (CRA/craco), SORO Guardian dark blue/gold design system
- **Backend**: FastAPI + MongoDB
- **Auth**: Single-user admin mode (auth expansion planned for multi-user)
- **AI Agents**: OpenAI GPT-4.1 via Emergent LLM key

---

## Core Systems Built

### Patient Status — Traffic Light
- 🟢 Green: vitals within personal baseline
- 🟡 Yellow: scanner detects deviation — agents investigate, no panic
- 🔴 Red: agents agree + human confirms + emergency chain activates

### Emergency QR Code
- Auto-populated with all patient data on emergency activation
- Patient photo, name, blood type, Medicare, address
- Current vitals vs **personal baseline** (not population averages)
- All medications (critical flagged), allergies, implants, cardiac history
- Timestamped: `QR-YYYYMMDD-HHMMSS`
- **Self-deletes after 2 hours** — automatic privacy protection
- Telehealth hands it to paramedics — not the app, not the patient

### Family & Carer View
- Glass love heart with anatomical heart beating at patient's actual BPM
- Lub-dub audio toggleable and in sync
- Admin creates share links per person — controls what each sees
- During emergency: vitals turn off, GPS tracking activates
- Family sees: "Your loved one is being cared for." Nothing more.
- Moving dot toward hospital with distance
- On GPS-confirmed hospital arrival: "[Name] has made it to [Hospital] now with professionally trained medical staff. Give some time for staff to diagnose before calling. — SORO Guardian"
- **Name only appears when GPS + hospital + profile all confirmed**

### AI Agent System
- **Poohbah**: Code auditor, idle scanner, 7-stage workshop workflow
- **SORO**: Warm health companion, plain language, never diagnoses
- **Nelson**: Clinical validator, evidence-based, never diagnoses
- **Jayda**: Emotional support, listens first
- **Koda**: Activity coach within cardiac constraints

### Anti-Drift System
- Each agent self-monitors before every response
- Dedicated nano AI watches each agent independently
- Scores 0–10: 4+ = alert, 7+ = revert to last checkpoint
- Only each agent's own nano can revert that agent
- Dead man's switch on maintenance mode (max 2hr, requires active keepalive)

### Agent Noteboard
- All agents write 🔴/🟡/🟢 priority concerns
- Auto-parsed from `[[NOTE:priority:category:title]]` format
- Sidebar notification badge pulses red when urgent

---

## Privacy Rules
- No patient names appear in public-facing views until GPS + hospital + profile all confirmed
- Emergency QR auto-deletes after 2 hours
- GPS tracking only active during emergency, stops immediately on deactivation
- Family links instantly revocable

---

## Admin Access
- Password: `soro2026`
- All patient data comes from Medical Profile — nothing hardcoded
- localStorage for testing: `soro_disclaimer_accepted=true`, `soro-role=admin`

---

## P0 Complete ✅
- Full app migration and deployment ready
- Traffic light status system
- Emergency QR with 2hr self-delete and baseline comparison
- Family heartbeat view (glass love heart)
- GPS tracking + hospital arrival message
- AI agents with drift protection
- Agent Noteboard with notifications
- Poohbah Workshop with full workflow

## P1 Backlog
- Multi-user support (each patient has their own profile/data)
- Medical Profile data entry UI (cardiac history, stents, implants, medications)
- Vitals entry (manual + wearable sync)
- Real hospital database for auto-arrival detection
- Twilio video sessions (needs keys)
- Email/SMS alerts (needs provider keys)
- PBS medication lookup
- Peer support forum
