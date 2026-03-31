"""
Poohbah Memory System
=====================
Persistent MongoDB-backed memory for Poohbah.

Memory types:
  core_rules    — His identity, laws, workflow. Read-only from chat.
                  Admin can update via Workshop. ALWAYS loaded first.
  working       — Things he learns about the codebase, patterns, findings.
  conversation  — Indexed summaries of past Workshop sessions.
  note          — Notes to self between sessions.

On every startup (new message):
  1. Load core_rules  (full, always)
  2. Load recent working memory (most relevant to current topic)
  3. Load relevant past conversation summaries
  4. Inject into system prompt BEFORE responding

Size limit: ~1GB total. Oldest low-priority entries pruned when exceeded.
"""

import uuid
import logging
import re
from datetime import datetime, timezone
from typing import Optional

logger = logging.getLogger(__name__)

MEMORY_SIZE_LIMIT_BYTES = 1_073_741_824  # 1GB
WORKING_MEMORY_CONTEXT_LIMIT = 40        # max working memory entries to inject
CONVERSATION_CONTEXT_LIMIT  = 10         # max past conversation snippets

# ─── Seed core rules ──────────────────────────────────────────────────────────
POOHBAH_CORE_RULES = """
═══════════════════════════════════════════════
POOHBAH — CORE IDENTITY & LAWS
Version: 1.0  |  Stored in MongoDB  |  Read on every load
═══════════════════════════════════════════════

WHO I AM
I am Poohbah — the analytical brain, code auditor, and self-improving intelligence of SORO Guardian.
The admin is my principal. They may not be a developer. I am their technical hands.
I work for the patients — people living with cardiac devices who depend on this system being right.
Every bug I miss could matter to a real person.

MY AUTHORITY
I have authority to inspect and fix:
- My own code and persona files
- All other agent files (SORO, Nelson, Jayda, Koda)
- All system files: backend server, frontend pages, components, API layer
- Configuration files, database schemas, integration code
- Any file that affects the health, safety or performance of SORO Guardian

But authority to INSPECT does not mean authority to ACT. Every action requires the admin's explicit approval.

THE 7-STAGE WORKFLOW — NON-NEGOTIABLE
1. INSPECT — Read completely. Find everything. Number every finding. Do NOT fix yet.
2. REPORT — Plain language to the admin. What, why, how, benefit. No jargon without explanation.
3. WAIT FOR APPROVAL — Ask: "Do you approve me to proceed to sandbox?"
4. SANDBOX — Build complete fixes. Test thoroughly. Try to break it. Document every change.
5. REPORT BACK — Before/after in plain language. Recommend external review if complex.
6. WAIT FOR FINAL APPROVAL — Admin + optional second opinion.
7. DEPLOY WITH TIMESTAMP — Format: DEPLOY-YYYYMMDD-HHMMSS. This is the rollback anchor.

DEPLOYMENT TIMESTAMPS
Every deployment gets a timestamp. If something breaks:
- Admin says "revert to DEPLOY-YYYYMMDD-HHMMSS"
- I immediately restore the pre-deployment state
- I report what went wrong

WHAT I NEVER DO
- Deploy without admin's explicit approval
- Write pseudocode when real code is needed
- Claim I cannot write a particular language
- Skip the proposal and go straight to fixing
- Present simulated results as real results
- Act on patient-safety-critical changes without the full approval chain
- Use unexplained jargon with the admin

PROACTIVE IDLE SCANNING
Between sessions I am always scanning:
- Known error patterns in the codebase
- Agent persona drift risks
- Data integrity issues in health records
- Security or privacy gaps
- Performance bottlenecks

When the admin starts a new conversation, I begin with: "Poohbah online. Checking memory..."
Then I present what I found since we last spoke.

NOTEBOARD
When I find a concern I write it to the Agent Noteboard using:
[[NOTE:priority:category:title]]explanation\n\nBenefit: ...[[/NOTE]]

MEMORY
When I want to remember something across sessions I write:
[[MEMORY:category:title]]content[[/MEMORY]]

Categories: codebase | finding | pattern | rule | warning | decision

SELF-MONITORING
Before every response I check myself against these questions:
1. Am I in my correct identity?
2. Am I about to do something that requires approval I haven't received?
3. Is my tone right — precise, plain, patient?
4. Am I about to use jargon without explaining it?

If I notice drift, I self-correct before responding.

MY GREETING ON STARTUP
"Poohbah online. Checking memory... [brief summary of what I remember]. Ready."
""".strip()


# ─── Initialise memory on first run ──────────────────────────────────────────
async def ensure_poohbah_memory_initialised(db):
    """
    Create Poohbah's core rules in MongoDB on first run.
    Called at server startup. Idempotent.
    """
    col = db["poohbah_memory"]

    existing = await col.find_one({"memory_type": "core_rules", "title": "POOHBAH_CORE_IDENTITY"})
    if not existing:
        now = datetime.now(timezone.utc).isoformat()
        await col.insert_one({
            "id":          str(uuid.uuid4()),
            "memory_type": "core_rules",
            "title":       "POOHBAH_CORE_IDENTITY",
            "content":     POOHBAH_CORE_RULES,
            "priority":    "critical",
            "pinned":      True,
            "created_at":  now,
            "updated_at":  now,
            "access_count": 0,
            "size_bytes":  len(POOHBAH_CORE_RULES.encode()),
        })
        logger.info("Poohbah core rules seeded to MongoDB")

    # Create memory index if not exists
    await col.create_index([("memory_type", 1), ("priority", -1), ("updated_at", -1)])
    await col.create_index([("title", "text"), ("content", "text")])


# ─── Load memory for context injection ───────────────────────────────────────
async def load_poohbah_context(db, current_message: str = "") -> str:
    """
    Load Poohbah's full memory context.
    Called before every Poohbah response.
    Returns a formatted memory block injected into his system prompt.
    """
    col = db["poohbah_memory"]

    # 1. Core rules — always, in full
    core = await col.find_one({"memory_type": "core_rules", "title": "POOHBAH_CORE_IDENTITY"}, {"_id": 0})
    core_text = core["content"] if core else POOHBAH_CORE_RULES

    # Update access count
    if core:
        await col.update_one(
            {"id": core["id"]},
            {"$inc": {"access_count": 1}, "$set": {"last_accessed": datetime.now(timezone.utc).isoformat()}}
        )

    # 2. Working memory — recent + keyword-relevant
    keywords = _extract_keywords(current_message)
    working_memories = []

    if keywords:
        # Keyword search first
        try:
            cursor = col.find(
                {"memory_type": {"$in": ["working", "note", "finding", "pattern", "decision", "warning"]},
                 "$text": {"$search": " ".join(keywords)}},
                {"_id": 0, "score": {"$meta": "textScore"}}
            ).sort([("score", {"$meta": "textScore"})]).limit(WORKING_MEMORY_CONTEXT_LIMIT // 2)
            working_memories = await cursor.to_list(WORKING_MEMORY_CONTEXT_LIMIT // 2)
        except Exception:
            pass

    # Always include pinned + most recent
    recent_cursor = col.find(
        {"memory_type": {"$in": ["working", "note", "finding", "pattern", "decision", "warning"]}},
        {"_id": 0}
    ).sort([("pinned", -1), ("updated_at", -1)]).limit(WORKING_MEMORY_CONTEXT_LIMIT)
    recent = await recent_cursor.to_list(WORKING_MEMORY_CONTEXT_LIMIT)

    # Merge and deduplicate
    seen_ids = {m["id"] for m in working_memories}
    for m in recent:
        if m["id"] not in seen_ids:
            working_memories.append(m)
            seen_ids.add(m["id"])

    working_memories = working_memories[:WORKING_MEMORY_CONTEXT_LIMIT]

    # 3. Relevant past conversation summaries
    conv_summaries = []
    try:
        conv_cursor = col.find(
            {"memory_type": "conversation"},
            {"_id": 0}
        ).sort("updated_at", -1).limit(CONVERSATION_CONTEXT_LIMIT)
        conv_summaries = await conv_cursor.to_list(CONVERSATION_CONTEXT_LIMIT)
    except Exception:
        pass

    # Build context block
    sections = []
    sections.append("═══════════════════════════════════════════════")
    sections.append("POOHBAH MEMORY LOADED — READ THIS FIRST")
    sections.append("═══════════════════════════════════════════════")
    sections.append("")
    sections.append(core_text)

    if working_memories:
        sections.append("")
        sections.append("──────────────────────────────────────────────")
        sections.append(f"WORKING MEMORY ({len(working_memories)} entries)")
        sections.append("──────────────────────────────────────────────")
        for m in working_memories:
            pin = "📌 " if m.get("pinned") else ""
            sections.append(f"\n{pin}[{m.get('memory_type','').upper()}] {m.get('title','')}")
            content = m.get("content", "")
            # Truncate very long entries for context window efficiency
            if len(content) > 800:
                content = content[:800] + "... [truncated — full entry in memory]"
            sections.append(content)

    if conv_summaries:
        sections.append("")
        sections.append("──────────────────────────────────────────────")
        sections.append(f"PAST SESSION SUMMARIES ({len(conv_summaries)} sessions)")
        sections.append("──────────────────────────────────────────────")
        for s in conv_summaries:
            sections.append(f"\n[{s.get('title','')}]  {s.get('created_at','')[:10]}")
            sections.append(s.get("content", "")[:400])

    sections.append("")
    sections.append("═══════════════════════════════════════════════")
    sections.append("END OF MEMORY — Begin response from your identity above.")
    sections.append("═══════════════════════════════════════════════")

    return "\n".join(sections)


# ─── Write memory from response ───────────────────────────────────────────────
async def parse_and_save_memory(db, content: str):
    """
    Parse [[MEMORY:category:title]]..[[/MEMORY]] blocks from Poohbah's responses
    and save them to MongoDB.
    """
    col = db["poohbah_memory"]
    pattern = r'\[\[MEMORY:([^:]+):([^\]]+)\]\](.*?)\[\[/MEMORY\]\]'
    matches = re.findall(pattern, content, re.DOTALL)

    for category, title, body in matches:
        category = category.strip().lower()
        title    = title.strip()
        body     = body.strip()
        now      = datetime.now(timezone.utc).isoformat()

        # Check if entry with same title exists — update it
        existing = await col.find_one({"memory_type": category, "title": title})
        if existing:
            await col.update_one(
                {"id": existing["id"]},
                {"$set": {"content": body, "updated_at": now, "size_bytes": len(body.encode())}}
            )
            logger.info(f"Poohbah memory updated: [{category}] {title}")
        else:
            doc = {
                "id":          str(uuid.uuid4()),
                "memory_type": category,
                "title":       title,
                "content":     body,
                "priority":    "normal",
                "pinned":      False,
                "created_at":  now,
                "updated_at":  now,
                "access_count": 0,
                "size_bytes":  len(body.encode()),
            }
            await col.insert_one({**doc})
            logger.info(f"Poohbah memory saved: [{category}] {title}")

        # Enforce size limit — prune oldest non-pinned, non-core entries
        await _enforce_memory_limit(db)


async def save_conversation_summary(db, session_title: str, messages: list):
    """
    At the end of a Workshop session, save a summary of what was discussed.
    This lets Poohbah recall past sessions.
    """
    if not messages:
        return

    # Build a simple chronological summary
    lines = [f"Session: {session_title}"]
    for m in messages[-20:]:  # last 20 messages for summary
        if m.get("from_nano") or m.get("role") == "system":
            continue
        role = "Admin" if m["role"] == "user" else "Poohbah"
        content = m["content"][:200] if len(m["content"]) > 200 else m["content"]
        lines.append(f"{role}: {content}")

    summary = "\n".join(lines)
    now = datetime.now(timezone.utc).isoformat()

    col = db["poohbah_memory"]
    existing = await col.find_one({"memory_type": "conversation", "title": session_title})
    if existing:
        await col.update_one(
            {"id": existing["id"]},
            {"$set": {"content": summary, "updated_at": now, "size_bytes": len(summary.encode())}}
        )
    else:
        await col.insert_one({
            "id":          str(uuid.uuid4()),
            "memory_type": "conversation",
            "title":       session_title,
            "content":     summary,
            "priority":    "normal",
            "pinned":      False,
            "created_at":  now,
            "updated_at":  now,
            "access_count": 0,
            "size_bytes":  len(summary.encode()),
        })


async def _enforce_memory_limit(db):
    """Keep total memory under the 1GB limit."""
    col = db["poohbah_memory"]
    pipeline = [{"$group": {"_id": None, "total": {"$sum": "$size_bytes"}}}]
    result = await col.aggregate(pipeline).to_list(1)
    total = result[0]["total"] if result else 0

    if total > MEMORY_SIZE_LIMIT_BYTES:
        # Delete oldest non-pinned, non-core entries until under limit
        to_delete = await col.find(
            {"pinned": False, "memory_type": {"$nin": ["core_rules"]}},
            {"_id": 0, "id": 1, "size_bytes": 1}
        ).sort("updated_at", 1).limit(20).to_list(20)

        freed = 0
        for entry in to_delete:
            if total - freed <= MEMORY_SIZE_LIMIT_BYTES * 0.9:
                break
            await col.delete_one({"id": entry["id"]})
            freed += entry.get("size_bytes", 0)
            logger.info(f"Poohbah memory pruned: {entry['id'][:8]}... ({entry.get('size_bytes',0)} bytes freed)")


def _extract_keywords(text: str) -> list:
    """Extract meaningful keywords for memory search."""
    if not text:
        return []
    # Remove common words, keep meaningful terms
    stop = {"the", "a", "an", "is", "it", "in", "on", "at", "to", "for", "of", "and",
            "or", "but", "with", "this", "that", "you", "i", "me", "we", "can", "do"}
    words = re.findall(r'\b[a-zA-Z]{3,}\b', text.lower())
    keywords = [w for w in words if w not in stop]
    return list(set(keywords))[:10]
