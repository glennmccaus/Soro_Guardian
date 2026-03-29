# SORO Guardian — PRD

## Overview
SORO Guardian is a comprehensive health companion app for people living with serious cardiac conditions (ICDs, pacemakers, heart failure). Originally built on Base44, migrated to Emergent (FastAPI + MongoDB + React).

## Architecture
- **Frontend**: React (CRA/craco), SORO Guardian dark blue/gold design
- **Backend**: FastAPI + MongoDB
- **Auth**: Auto-login as Glenn (admin)
- **AI**: OpenAI GPT-4.1 via Emergent LLM key

## What's Been Built

### 2026-03-29 — Migration + Core Systems

**App Migration**
- Full SORO Guardian frontend migrated from Base44 zip to Emergent
- FastAPI backend with generic entity CRUD (any MongoDB collection)
- Base44 compatibility shim (`/api/base44Client.js`) routes all SDK calls to FastAPI

**AI Agents** (Poohbah, SORO, Nelson, Jayda, Koda)
- Agent conversations stored in MongoDB with full history
- All agents have self-monitoring built into their system prompts

**Poohbah's Workshop** (`/PoohbahWorkshop`)
- 7-stage workflow: Read → Report → Glenn Approves → Sandbox → Glenn Reviews → Snapshot → Deploy
- Timestamped deployments (DEPLOY-YYYYMMDD-HHMMSS) as rollback anchors
- Poohbah speaks plain English to Glenn at every stage

**Agent Noteboard** (`/AgentNoteboard`)
- All agents write 🔴/🟡/🟢 priority concerns/improvements
- Sidebar notification badge pulses red when urgent notes exist
- Auto-parsed from agent responses via `[[NOTE:priority:category:title]]` format

**Anti-Drift System** (`/DriftMinterDashboard`)
- Each agent has built-in self-monitoring (checks itself before every response)
- Dedicated Anti-Drift Nano AI (gpt-4.1-mini) watches each agent independently
- Scores 0–10: 0-3=clean, 4-6=alert, 7-10=revert
- Only each agent's own nano can revert that agent
- Checkpoints saved after every clean response

**Dead Man's Switch — Maintenance Mode**
- Protection ON is the natural resting state
- Maintenance mode (drift catching paused) must be ACTIVELY HELD by Glenn
- Timer-based: 15min / 30min / 1hr / 2hr (max) windows
- Glenn must click "Still Working" every 30min to extend
- If timer expires (emergency, Glenn walks away) → protection auto re-engages
- All events logged to Agent Noteboard

## Admin Access
- Admin password: `soro2026` (enter via sidebar "Admin Access" button)
- Auto-login user: Glenn (glenn@soroguardian.com)
- localStorage for testing: `soro_disclaimer_accepted=true`, `soro-role=admin`

## P0 Complete
- [x] App loads without errors
- [x] Poohbah's Workshop (Glenn's projects)
- [x] All agents with drift protection
- [x] Dead man's switch maintenance mode
- [x] Agent Noteboard with notifications

## P1 Backlog
- [ ] Poohbah can update his own cheat sheet via Workshop
- [ ] MedicalProfile data entry
- [ ] Medications CRUD
- [ ] Twilio video (needs Twilio keys)
- [ ] Email/SMS sending (needs provider keys)
- [ ] Daily digest email of agent noteboard
