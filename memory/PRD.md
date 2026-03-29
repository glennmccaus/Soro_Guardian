# SORO Guardian — PRD

## Overview
SORO Guardian is a comprehensive health companion app for people living with serious cardiac conditions (ICDs, pacemakers, heart failure). It was originally built on the Base44 platform and has been migrated to Emergent (FastAPI + MongoDB + React).

## Architecture
- **Frontend**: React (CRA/craco) with SORO Guardian UI — dark blue/gold design system
- **Backend**: FastAPI + MongoDB (generic entity CRUD + AI agents)
- **Auth**: Auto-login as Glenn (admin), no login required
- **AI**: OpenAI GPT-4.1 via Emergent LLM key for Poohbah, SORO, Nelson, Jayda, Koda agents

## Migration from Base44
- Created `/app/frontend/src/api/base44Client.js` — shim that routes all Base44 SDK calls to FastAPI
- Created `/app/frontend/src/entities/` — entity proxy files
- Created `/app/frontend/src/functions/` — stub files for Twilio (not configured)
- Generic entity CRUD at `/api/entities/{collection}` in backend

## What's Been Implemented (2026-03-29)
- Full SORO Guardian frontend migrated from Base44 zip
- FastAPI backend with generic entity CRUD (any MongoDB collection)
- AI Agents: Poohbah, SORO, Nelson, Jayda, Koda
- Agent conversations stored in MongoDB
- Email/SMS integration stubs (logged only)
- PoohbahWorkshop sessions — create, manage, 7-stage workflow with timestamps
- Poohbah updated with proactive idle scanning + plain-language reporting workflow
- **Anti-Drift System** — each agent has built-in self-monitoring + a dedicated Anti-Drift Nano AI watching independently
- Nano scores every response 0-10: score 4-6 = alert sent; score 7-10 = automatic revert to last checkpoint
- Only each agent's own nano has revert authority over that agent — no other agent can touch it
- Conversation checkpoints saved after every clean response (score < 4)
- All drift events filed to Agent Noteboard automatically (red/yellow)
- Dashboard loading correctly
- All 50+ pages navigable

## Admin Access
- Admin password: `soro2026`
- Auto-login user: Glenn (glenn@soroguardian.com)

## Key Pages
- `/Dashboard` — main dashboard
- `/PoohbahWorkshop` — Poohbah code auditor (Admin only, password: soro2026)
- `/MedicalProfile` — patient profile
- `/Medications` — medication tracker
- `/EmergencyMode` — emergency SOS
- All other pages accessible via sidebar navigation

## P0 — Critical (done)
- [x] App loads without errors
- [x] PoohbahWorkshop (Glenn's projects) — sessions create, persist, stage workflow
- [x] Dashboard loads
- [x] Navigation works
- [x] Backend API running

## P1 — High Priority (backlog)
- [ ] Poohbah AI chat tested end-to-end
- [ ] MedicalProfile data save/load
- [ ] Medications CRUD
- [ ] Emergency contacts
- [ ] Twilio video calls (VideoCallRoom — needs Twilio keys)
- [ ] Stripe subscription (currently bypassed)

## P2 — Nice to have
- [ ] Google Fit / Terra wearable sync
- [ ] PBS medication price lookup
- [ ] Real-time WebSocket subscriptions (currently polling every 3s)
- [ ] File upload to cloud storage (currently stored in MongoDB as base64)
