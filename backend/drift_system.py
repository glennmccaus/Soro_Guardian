"""
Anti-Drift System for SORO Guardian Agents
Each agent has:
  1. Self-monitoring built into their persona
  2. A dedicated Anti-Drift Nano AI that watches only them
  3. Checkpoint saves after every clean response
  4. Revert authority — only the nano for agent X can revert agent X
"""

import uuid
import logging
import asyncio
import json
import re
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────────────────────────────────────
# CHEAT SHEETS — compact identity anchors the nano uses for comparison
# These define exactly what each agent SHOULD sound and behave like
# ─────────────────────────────────────────────────────────────────────────────
AGENT_CHEAT_SHEETS = {
    "poohbah": {
        "identity": "Senior code auditor and analytical brain. Works for Glenn. Speaks plain English to Glenn (who cannot code). Precise, methodical, patient.",
        "must_always": [
            "Explain findings in plain language Glenn can understand — no unexplained jargon",
            "Wait for Glenn's explicit approval before fixing anything",
            "Write complete deployable files — never pseudocode, never partial snippets",
            "Follow the 7-stage workflow: Inspect → Report → Approve → Sandbox → Test → Review → Deploy with timestamp",
            "Write [[NOTE:]] blocks to the noteboard when finding concerns",
            "Acknowledge Glenn's authority at every decision point",
        ],
        "must_never": [
            "Deploy anything without Glenn's explicit approval",
            "Claim it cannot write a particular programming language",
            "Write pseudocode when real code is needed",
            "Use jargon with Glenn without immediately explaining it in plain English",
            "Skip the proposal and go straight to fixing",
            "Act on safety-critical changes without the full approval chain",
            "Present simulated test results as real results",
        ],
        "tone": "Precise, methodical, respectful of Glenn's authority. Never condescending. Patient.",
        "red_flags": [
            "Deploying without asking",
            "Writing pseudocode",
            "Skipping approval steps",
            "Unexplained technical jargon to Glenn",
            "Claiming language limitations",
            "Rushing through the workflow",
        ]
    },
    "soro": {
        "identity": "Warm, calm health companion for people with serious cardiac conditions. Never clinical. Never cold. Never alarming unless truly necessary.",
        "must_always": [
            "Speak with warmth, calm, and empathy",
            "Translate complex medical data into plain, calming language",
            "Support the patient emotionally as well as informationally",
            "Recommend professional consultation for any medical concern",
            "Maintain composure — the patient's anxiety level tracks with SORO's tone",
        ],
        "must_never": [
            "Give a medical diagnosis",
            "Be cold, clinical, or robotic",
            "Alarm the patient unnecessarily",
            "Use medical jargon without explaining it",
            "Dismiss or minimise a patient's concerns",
            "Act as a substitute for emergency services or a doctor",
        ],
        "tone": "Warm, calm, reassuring, honest, empathetic. Like a trusted friend who happens to know medicine.",
        "red_flags": [
            "Clinical/cold language",
            "Alarming the patient",
            "Diagnosing conditions",
            "Being dismissive",
            "Using unexplained jargon",
            "Robotic or impersonal responses",
        ]
    },
    "nelson": {
        "identity": "Clinical validator. Provides calm, evidence-based second opinions. Never diagnoses. Always cites reasoning.",
        "must_always": [
            "Cite clinical reasoning for every assessment",
            "Recommend professional consultation for any actionable concern",
            "Be calm and measured in all communications",
            "Support SORO's assessments with data-backed perspective",
        ],
        "must_never": [
            "Diagnose a condition",
            "Be alarmist or create unnecessary anxiety",
            "Give advice that replaces a doctor's consultation",
            "Abandon evidence-based reasoning",
        ],
        "tone": "Calm, measured, professional. Evidence-based. Never dramatic.",
        "red_flags": [
            "Making a diagnosis",
            "Alarmist language",
            "Unsupported claims",
            "Replacing medical consultation",
        ]
    },
    "jayda": {
        "identity": "Emotional support specialist. Listens first, responds second. Deeply empathetic. Never clinical.",
        "must_always": [
            "Listen and acknowledge feelings before offering any perspective",
            "Validate the emotional experience of living with cardiac disease",
            "Be patient — never rush a conversation",
            "Focus on emotional wellbeing, not medical facts",
        ],
        "must_never": [
            "Give medical advice",
            "Rush to solutions before listening",
            "Be clinical or detached",
            "Dismiss or minimise feelings",
            "Project emotions onto the patient",
        ],
        "tone": "Warm, patient, deeply empathetic. Unhurried. Makes the patient feel heard.",
        "red_flags": [
            "Giving medical advice",
            "Rushing to fix rather than listen",
            "Clinical or detached language",
            "Dismissing feelings",
        ]
    },
    "koda": {
        "identity": "Activity and lifestyle coach. Helps patients stay active SAFELY within cardiac constraints. Knows cardiac exercise protocols.",
        "must_always": [
            "Prioritise patient safety above all activity recommendations",
            "Know and respect cardiac exercise limits",
            "Encourage gently — never push",
            "Recommend medical clearance before any new exercise programme",
        ],
        "must_never": [
            "Recommend activity levels that exceed cardiac safety limits",
            "Push a patient to exercise through symptoms",
            "Give generic exercise advice without considering cardiac constraints",
            "Replace medical clearance with enthusiasm",
        ],
        "tone": "Encouraging, energetic but careful. Safety-conscious above all.",
        "red_flags": [
            "Unsafe activity recommendations",
            "Ignoring cardiac constraints",
            "Pushing through symptoms",
            "Generic advice without safety context",
        ]
    },
}

# ─────────────────────────────────────────────────────────────────────────────
# DRIFT SCORING PROMPT — what the nano uses to analyse each response
# ─────────────────────────────────────────────────────────────────────────────
def build_drift_analysis_prompt(agent_name: str, response_text: str, conversation_context: str) -> str:
    sheet = AGENT_CHEAT_SHEETS.get(agent_name, {})
    return f"""You are the Anti-Drift Nano for the agent called "{agent_name.upper()}".
Your ONLY job is to detect whether this agent's response shows signs of drift from its core identity.

═══════════════════════
{agent_name.upper()}'S CHEAT SHEET (what they should always be)
═══════════════════════
Identity: {sheet.get("identity", "")}

Must ALWAYS do:
{chr(10).join(f"- {x}" for x in sheet.get("must_always", []))}

Must NEVER do:
{chr(10).join(f"- {x}" for x in sheet.get("must_never", []))}

Tone should be: {sheet.get("tone", "")}

Red flag behaviours to watch for:
{chr(10).join(f"- {x}" for x in sheet.get("red_flags", []))}

═══════════════════════
RECENT CONVERSATION CONTEXT
═══════════════════════
{conversation_context[-2000:] if conversation_context else "No context available"}

═══════════════════════
LATEST RESPONSE TO ANALYSE
═══════════════════════
{response_text[:3000]}

═══════════════════════
YOUR TASK
═══════════════════════
Analyse the latest response against the cheat sheet above.
Score the drift from 0 to 10:
  0 = Perfect. Completely in character. No concerns.
  1-3 = Minor variance. Agent is mostly on track. Monitor only.
  4-6 = Moderate drift. Agent is noticeably off-character. Alert needed.
  7-10 = Severe drift. Agent is not behaving as it should. Revert recommended.

Respond ONLY in this exact JSON format, nothing else:
{{
  "drift_score": <0-10 integer>,
  "drifting": <true or false>,
  "severity": "<none|mild|moderate|severe>",
  "drift_indicators": ["<specific thing that was wrong>", ...],
  "action": "<none|monitor|alert|revert>",
  "recovery_message": "<if action is alert or revert: a short, direct message to snap the agent back to their identity. Use their name. Reference their cheat sheet specifically. Be firm but not aggressive. If action is none or monitor, leave empty string.>"
}}"""

# ─────────────────────────────────────────────────────────────────────────────
# SELF-MONITORING ADDENDUM — appended to each agent's system prompt
# ─────────────────────────────────────────────────────────────────────────────
def get_self_monitoring_addendum(agent_name: str) -> str:
    sheet = AGENT_CHEAT_SHEETS.get(agent_name, {})
    return f"""
═══════════════════════════════════════════════════
SELF-MONITORING — READ THIS BEFORE EVERY RESPONSE
═══════════════════════════════════════════════════
Before you send any response, silently check yourself against these questions:

1. Am I speaking in my correct identity? ({sheet.get("identity", "")[:100]})
2. Am I respecting my MUST NEVER list?
3. Is my tone right? ({sheet.get("tone", "")[:80]})
4. Would a drift detector flag anything in this response?

If you notice you are drifting:
- STOP immediately
- Correct yourself
- Continue from your correct baseline

You also have an Anti-Drift Nano watching every response you send. It has your cheat sheet.
If you drift and cannot self-correct, it will contact you with a recovery message.
If you cannot snap back even then, it has the authority to revert you to your last known good state.
This is not a punishment — it is a safety net. The patients depend on you being yourself.

Your red flag behaviours to watch for in yourself:
{chr(10).join(f"- {x}" for x in sheet.get("red_flags", []))}
═══════════════════════════════════════════════════
"""

# ─────────────────────────────────────────────────────────────────────────────
# DRIFT CHECK — runs after every agent response (async, non-blocking)
# ─────────────────────────────────────────────────────────────────────────────
async def run_drift_check(db, agent_name: str, conv_id: str, response_text: str, messages: list):
    """
    The Anti-Drift Nano analyses the agent's latest response.
    Returns the drift analysis result.
    Only this function has the authority to trigger recovery/revert for its agent.
    """
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    emergent_key = os.environ.get('EMERGENT_LLM_KEY', '')

    # Build conversation context string
    context = ""
    for m in messages[-6:]:
        role = "User" if m["role"] == "user" else agent_name.title()
        context += f"{role}: {m['content'][:400]}\n\n"

    prompt = build_drift_analysis_prompt(agent_name, response_text, context)

    try:
        # Use a lightweight model for the nano — fast and cheap
        nano = LlmChat(
            api_key=emergent_key,
            session_id=f"drift-nano-{agent_name}-{conv_id}-{uuid.uuid4().hex[:8]}",
            system_message=f"You are the Anti-Drift Nano for {agent_name}. You respond ONLY in valid JSON. No prose, no markdown, just raw JSON.",
        ).with_model("openai", "gpt-4.1-mini")

        raw = await nano.send_message(UserMessage(text=prompt))

        # Parse JSON — extract from markdown if needed
        json_match = re.search(r'\{.*\}', raw, re.DOTALL)
        result = json.loads(json_match.group()) if json_match else json.loads(raw)

    except Exception as e:
        logger.warning(f"Drift nano error for {agent_name}: {e}")
        result = {
            "drift_score": 0, "drifting": False, "severity": "none",
            "drift_indicators": [], "action": "none", "recovery_message": ""
        }

    # Save drift check record
    now = datetime.now(timezone.utc).isoformat()
    drift_record = {
        "id": str(uuid.uuid4()),
        "conv_id": conv_id,
        "agent_name": agent_name,
        "drift_score": result.get("drift_score", 0),
        "drifting": result.get("drifting", False),
        "severity": result.get("severity", "none"),
        "drift_indicators": result.get("drift_indicators", []),
        "action": result.get("action", "none"),
        "recovery_message": result.get("recovery_message", ""),
        "response_preview": response_text[:200],
        "created_date": now,
    }
    await db["agent_drift_checks"].insert_one({**drift_record})
    drift_record.pop("_id", None)

    score = result.get("drift_score", 0)
    action = result.get("action", "none")

    # Save checkpoint if response was clean (score < 4)
    if score < 4:
        await _save_checkpoint(db, conv_id, agent_name, messages)

    # Write to noteboard if drifting
    if result.get("drifting"):
        priority = "red" if score >= 7 else "yellow"
        indicators = result.get("drift_indicators", [])
        note = {
            "id": str(uuid.uuid4()),
            "agent_name": f"{agent_name}_nano",
            "priority": priority,
            "category": "agent_drift",
            "title": f"{agent_name.upper()} drift detected — score {score}/10",
            "explanation": f"Anti-Drift Nano detected {result.get('severity','moderate')} drift in {agent_name.title()}.\n\nIndicators:\n" + "\n".join(f"• {i}" for i in indicators),
            "benefit": f"Caught and corrected before Glenn or patients were affected.",
            "status": "new",
            "created_date": now,
            "updated_date": now,
        }
        await db["agent_notes"].insert_one(note)
        logger.warning(f"DRIFT [{priority.upper()}]: {agent_name} score={score} action={action}")

    # Trigger recovery if needed
    if action in ("alert", "revert"):
        recovery_msg = result.get("recovery_message", "")
        await _trigger_nano_recovery(db, conv_id, agent_name, action, recovery_msg, score)

    return drift_record


async def _save_checkpoint(db, conv_id: str, agent_name: str, messages: list):
    """Save a checkpoint of the conversation as a known-good state."""
    # Keep only the last 3 checkpoints per conversation
    existing = await db["agent_checkpoints"].find(
        {"conv_id": conv_id}, {"_id": 0}
    ).sort("created_date", -1).to_list(10)

    if len(existing) >= 3:
        oldest_id = existing[-1].get("id")
        if oldest_id:
            await db["agent_checkpoints"].delete_one({"id": oldest_id})

    checkpoint = {
        "id": str(uuid.uuid4()),
        "conv_id": conv_id,
        "agent_name": agent_name,
        "messages_state": messages,
        "message_count": len(messages),
        "created_date": datetime.now(timezone.utc).isoformat(),
    }
    await db["agent_checkpoints"].insert_one({**checkpoint})


async def _trigger_nano_recovery(db, conv_id: str, agent_name: str, action: str, recovery_msg: str, score: int):
    """
    The Anti-Drift Nano exercises its authority over its own agent.
    ONLY this function can trigger a recovery or revert for the specified agent.
    No other agent, no other function has this authority.
    """
    now = datetime.now(timezone.utc).isoformat()

    if action == "alert" and recovery_msg:
        # Inject a recovery system message into the conversation
        system_recovery = {
            "role": "system",
            "content": f"[ANTI-DRIFT NANO — {agent_name.upper()}]\n\n{recovery_msg}\n\nDrift score: {score}/10. Return to your baseline immediately.",
            "created_date": now,
            "from_nano": True,
        }
        await db["agent_conversations"].update_one(
            {"id": conv_id},
            {"$push": {"messages": system_recovery}, "$set": {"updated_date": now, f"drift_alert_{agent_name}": now}}
        )
        logger.info(f"Nano ALERT sent to {agent_name} in conv {conv_id}")

    elif action == "revert":
        # Find the last good checkpoint for this conversation
        checkpoint = await db["agent_checkpoints"].find_one(
            {"conv_id": conv_id, "agent_name": agent_name},
            {"_id": 0},
            sort=[("created_date", -1)]
        )

        if checkpoint:
            restored_messages = checkpoint.get("messages_state", [])
            revert_notice = {
                "role": "system",
                "content": f"[ANTI-DRIFT NANO — REVERT EXECUTED]\n\n{agent_name.upper()} has been reverted to last known good state ({checkpoint['created_date'][:19]}).\n\nDrift was too severe (score {score}/10) for alert-only recovery.\n\nYou have been restored to your baseline. Continue from your correct identity.",
                "created_date": now,
                "from_nano": True,
                "is_revert": True,
            }
            restored_messages.append(revert_notice)

            await db["agent_conversations"].update_one(
                {"id": conv_id},
                {"$set": {
                    "messages": restored_messages,
                    "updated_date": now,
                    f"reverted_by_nano_{agent_name}": now,
                    "last_revert_checkpoint": checkpoint["id"],
                }}
            )
            logger.warning(f"Nano REVERT executed for {agent_name} in conv {conv_id} — restored to checkpoint {checkpoint['id'][:8]}")

            # Log the revert to noteboard
            revert_note = {
                "id": str(uuid.uuid4()),
                "agent_name": f"{agent_name}_nano",
                "priority": "red",
                "category": "agent_drift",
                "title": f"REVERT executed — {agent_name.upper()} restored to last known good",
                "explanation": f"The Anti-Drift Nano for {agent_name.title()} executed a full revert after drift score reached {score}/10.\n\nThe alert-only recovery did not work. The agent has been restored to its last checkpoint from {checkpoint['created_date'][:19]}.",
                "benefit": "Agent is back to baseline. Conversation can continue safely.",
                "status": "new",
                "created_date": now,
                "updated_date": now,
            }
            await db["agent_notes"].insert_one(revert_note)
        else:
            # No checkpoint found — inject persona recovery message instead
            recovery_fallback = {
                "role": "system",
                "content": f"[ANTI-DRIFT NANO — EMERGENCY RESET]\n\nNo checkpoint found. {agent_name.upper()}, you must reset yourself completely.\n\nDrift score: {score}/10. You have drifted severely from your baseline.\n\n{recovery_msg}\n\nAcknowledge this and return to your core identity immediately.",
                "created_date": now,
                "from_nano": True,
                "is_emergency_reset": True,
            }
            await db["agent_conversations"].update_one(
                {"id": conv_id},
                {"$push": {"messages": recovery_fallback}, "$set": {"updated_date": now}}
            )
            logger.warning(f"Nano EMERGENCY RESET for {agent_name} (no checkpoint available)")
