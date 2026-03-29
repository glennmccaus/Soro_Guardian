# SORO Guardian — PRD

## Overview
SORO Guardian is a health companion app built by Glenn — a cardiac patient who has had 8 heart attacks, 8 stents, a pacemaker/defibrillator, and lives with one of the most severe cases of VT recorded, resulting in ambulance trips every ~3 months for 20 years.

**Core philosophy:** "When you can't speak, we speak for you."
The QR code is Glenn's voice when he cannot breathe.
The heartbeat is his daughter's peace of mind at 3am.
The baseline context is what paramedics need when his numbers are completely outside normal ranges.

## Architecture
- **Frontend**: React (CRA/craco), SORO Guardian dark blue/gold design
- **Backend**: FastAPI + MongoDB  
- **Auth**: Auto-login as Glenn (admin)
- **AI**: OpenAI GPT-4.1 via Emergent LLM key

## What's Been Built

### 2026-03-29 — Full Migration + Core Systems

**App Migration** — Base44 → Emergent
- Full SORO Guardian frontend + compatibility shim
- FastAPI backend with generic entity CRUD

**AI Agents** — Poohbah, SORO, Nelson, Jayda, Koda

**Poohbah's Workshop** — 7-stage code audit workflow with timestamped deployments

**Agent Noteboard** — 🔴/🟡/🟢 priority concerns from all agents, sidebar notification badge

**Anti-Drift System** — Each agent has self-monitoring + dedicated nano AI watcher
- Scores 0–10, alerts at 4+, reverts at 7+
- Only each agent's own nano can revert that agent

**Dead Man's Switch** — Maintenance mode with forced auto-re-engagement
- Protection ON is resting state
- Must be actively held by Glenn (keepalive every 30min)
- Max 2 hour windows, no indefinite maintenance

**Family & Carer Access** (`/FamilyShareManager`)
- Glass love heart with anatomical heart beating inside at Glenn's actual BPM
- Lub-dub audio syncable to the beat
- Expandable/contracts like a real heart (systole/diastole)
- Generate share links — choose exactly what each person sees
- Revokable instantly
- Auto-refreshes every 30s
- The heartbeat changes pace with the data — 65 BPM (calm) to 180 BPM (VT)
- Glenn's daughter bookmarks her link, opens it at 3am, sees the heart beating at dad's pace, goes back to sleep

**Carer View** (`/carer/:token`)
- Token-based, no login required
- Status banner: Everything looks fine / Something to keep an eye on / Something is happening
- Heartbeat display with sound toggle
- Vitals with baseline comparison
- Revokable by Glenn instantly

## Admin Access
- Password: `soro2026`
- User: Glenn (auto-login)
- localStorage: `soro_disclaimer_accepted=true`, `soro-role=admin`

## P0 Complete ✅
- App loads and runs
- Poohbah's Workshop with full workflow
- All agents with drift protection and dead man's switch
- Family heartbeat view — glass love heart + anatomical heart
- Family share link management

## P1 Backlog
- Fill in MedicalProfile with Glenn's actual baseline numbers (normal HR, BP, SpO2)
- Add vitals entry (VitalSign records) so heartbeat shows real data
- Emergency QR code with baseline comparison for paramedics
- Twilio video (needs keys)
- Email/SMS alerts (needs provider)
- The beating heart audio file (Glenn has a recording matching his heart rate in VT)
