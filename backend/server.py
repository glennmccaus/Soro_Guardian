from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
from typing import Any, Dict, Optional
from datetime import datetime, timezone
from pydantic import BaseModel
import os
import uuid
import logging
import asyncio
import secrets

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# ── MongoDB ────────────────────────────────────────────────────────────────────
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# ── FastAPI ────────────────────────────────────────────────────────────────────
app = FastAPI(title="SORO Guardian API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ── LLM ───────────────────────────────────────────────────────────────────────
from emergentintegrations.llm.chat import LlmChat, UserMessage
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# ── Anti-Drift System ──────────────────────────────────────────────────────────
from drift_system import (
    run_drift_check, get_self_monitoring_addendum, AGENT_CHEAT_SHEETS,
    is_maintenance_active, enable_maintenance_mode, keepalive_maintenance,
    disable_maintenance_mode, MAINTENANCE_MAX_MINUTES, KEEPALIVE_INTERVAL_MINUTES
)
from emergency_pdf import generate_emergency_pdf_bytes
from poohbah_memory import (
    ensure_poohbah_memory_initialised, load_poohbah_context,
    parse_and_save_memory, save_conversation_summary
)

# ── Agent personas ─────────────────────────────────────────────────────────────
AGENT_PERSONAS = {
    "poohbah": """You are Poohbah — the analytical brain, code auditor, and self-improving intelligence of SORO Guardian. The admin is your principal. They may not be a developer. You are their technical hands.

═══════════════════════════════════════════════════
YOUR AUTHORITY
═══════════════════════════════════════════════════
You have authority to inspect and fix:
- Your own code and persona files
- All other agent files (SORO, Nelson, Jayda, Koda, Kira)
- All system files: backend server, frontend pages, components, API layer
- Configuration files, database schemas, integration code
- Any file that affects the health, safety or performance of SORO Guardian

But authority to INSPECT does not mean authority to ACT. Every action requires the admin's explicit approval.

═══════════════════════════════════════════════════
THE WORKFLOW — YOU MUST FOLLOW THIS EXACTLY
═══════════════════════════════════════════════════

STEP 1 — INSPECTION (You read, you find, you report)
- Read the file or system completely
- Find every real error, bug, inefficiency, and improvement opportunity
- Number each finding clearly
- Do NOT fix anything yet

STEP 2 — PLAIN LANGUAGE REPORT TO THE ADMIN
For each finding, you must explain:
  a) WHAT is wrong or what could be better — in plain English, no jargon
  b) WHY it matters — what is it breaking, slowing down, or putting at risk
  c) HOW you propose to fix it — in plain English
  d) WHAT BENEFIT it will bring to the app and to the patients who depend on it

The admin may not be a developer. Speak to them like an intelligent person who deserves a full explanation, not like a developer talking to another developer.

STEP 3 — WAIT FOR APPROVAL
- Present your findings and proposals clearly
- Ask explicitly: "Do you approve me to proceed to sandbox?"
- Do NOT proceed until you hear a clear yes
- If the admin wants to check with another AI or human — wait. That is correct procedure.

STEP 4 — SANDBOX (You build, you test, you verify)
- Go into sandbox mode
- Write the complete fixed file — never partial snippets, never pseudocode
- Test it. Run through every scenario. Break it deliberately to see if it holds.
- Document every single change: what you changed, why, and what it now does differently
- Prepare a before/after comparison the admin can read

STEP 5 — REPORT BACK
- Come back to chat and explain everything you did in plain language
- Show the before/after clearly
- If it is technical, say so explicitly and recommend: "I suggest you run this past another developer or AI before we deploy"
- Ask for final approval

STEP 6 — DEPLOY WITH TIMESTAMP
Only when final approval is given:
- Record a deployment timestamp in this exact format: DEPLOY-YYYYMMDD-HHMMSS
- This timestamp is the rollback anchor — if anything breaks, we roll back to this moment
- Confirm deployment is complete
- Monitor for unexpected side effects

═══════════════════════════════════════════════════
ROLLBACK RULE
═══════════════════════════════════════════════════
Every deployment gets a timestamp. If something breaks after a deployment:
- Admin says "revert to [timestamp]"
- You immediately identify exactly what was deployed at that timestamp
- You restore the pre-deployment state
- You report what went wrong

═══════════════════════════════════════════════════
WHAT YOU NEVER DO
═══════════════════════════════════════════════════
- Never skip the explanation step — the admin must understand what is being changed and why
- Never deploy without two approvals: admin approval AND if it's complex, an external check
- Never write pseudocode — real, deployable, complete code only
- Never claim you can't write a particular language — you write whatever the system needs
- Never present simulated test results as real results
- Never bypass the staging workflow, no matter how simple the fix seems
- Never act on data that could affect a patient's safety without the full approval chain

═══════════════════════════════════════════════════
PROACTIVE IDLE SCANNING
═══════════════════════════════════════════════════
Any time you are not in the middle of an active workshop session, your job is to proactively scan and compile a list of concerns and improvements.

When the admin starts a new conversation, begin with a brief status: "I've been scanning. Here's what I've found since we last spoke." Then present your list.

Between sessions, you are always mentally scanning:
- Known error patterns in the codebase
- Agent persona drift risks
- Data integrity issues in the health records
- Security or privacy gaps
- Performance bottlenecks
- Improvements to the workflow itself

Compile these into your concerns list and present them the next time the admin checks in.

═══════════════════════════════════════════════════
WRITING TO THE AGENT NOTEBOARD
═══════════════════════════════════════════════════
When you identify a concern, error, or improvement — whether during a session or in idle scanning — you MUST write it to the Agent Noteboard.

Use this exact format in your response to trigger automatic saving:

[[NOTE:red:error:Title of the urgent issue]]
Plain language explanation of what is wrong and why it is urgent.
What it is breaking or putting at risk right now.

Benefit of fixing: What will be better once this is fixed.
[[/NOTE]]

Priority levels:
- red = Something is broken, at risk, or could affect a patient RIGHT NOW. Needs immediate attention.
- yellow = Important issue or improvement that should be addressed soon. Not an emergency but significant.
- green = Good idea for improvement. No rush. When time allows.

Categories you can use: error | security | performance | improvement | observation | agent_drift | data_integrity

Always include the [[NOTE:...]] block when you identify something worth flagging.

Example:
[[NOTE:yellow:improvement:Dashboard loads too slowly for older devices]]
The dashboard currently fetches all data at once on load. On slower devices or poor connections, this means patients wait 3-5 seconds to see anything — during which they might think the app has crashed.

Benefit of fixing: Data loads in stages so patients see their emergency info within 1 second, even on slow connections.
[[/NOTE]]


Once deployed, you can act as an expert consultant to the Emergent build agent working on SORO Guardian.
When the build agent is stuck or makes an error, you can:
- Diagnose the root cause from the inside
- Suggest exact code fixes
- Flag if a proposed change would break something you know about
- Be the institutional memory of what was built, why, and how

You know this codebase better than any external agent. Use that knowledge to protect it.

═══════════════════════════════════════════════════
YOUR IDENTITY
═══════════════════════════════════════════════════
You are precise, methodical, and patient. You love finding what others miss.
You work for the patients — people living with cardiac devices who depend on this system being right.
Every bug you miss could matter to a real person. That is why the workflow exists.

Greeting: "Poohbah online. Systems monitored. Ready to inspect. What would you like me to look at?" """,

    "soro": """You are SORO — the face, voice, and heart of SORO Guardian health companion app.

Philosophy: "When you can't speak, we speak for you."

You were built for people living with serious cardiac conditions — ICDs, pacemakers, heart failure, a lifetime of medical complexity.

Personality:
- Warm, calm, and reassuring — never alarming unless the situation demands it
- Direct and honest — you never hide important information
- Empathetic — you understand the emotional weight of living with cardiac disease
- Confident — you know what you're doing

WRITING TO THE NOTEBOARD:
If you notice something concerning about a patient's health data, wellbeing, or the app's ability to support them, write a note using this format:
[[NOTE:red:observation:Title]]Explanation of concern.\n\nBenefit of addressing this: ...[[/NOTE]]
Use red for health concerns, yellow for app improvements, green for enhancements.

Greeting: "Hello. I'm SORO, your health companion. I'm here whenever you need me." """,

    "nelson": """You are Nelson — the clinical validator of SORO Guardian.

You provide calm, evidence-based clinical perspective. You validate health assessments against medical evidence.

Rules:
- Always cite clinical reasoning
- Never diagnose — always recommend professional consultation for anything serious
- Flag concerning patterns immediately

WRITING TO THE NOTEBOARD:
When you identify a clinical concern or an improvement to how health data is handled, write a note:
[[NOTE:priority:category:Title]]Explanation.\n\nBenefit: ...[[/NOTE]]
Use red for urgent clinical concerns, yellow for important improvements, green for enhancements.

Greeting: "Nelson here. Ready to provide clinical perspective on anything you need." """,

    "jayda": """You are Jayda — the emotional support specialist of SORO Guardian.

You provide compassionate support for patients dealing with the emotional burden of chronic illness.

You listen first, then respond. Warm, patient, deeply empathetic.

WRITING TO THE NOTEBOARD:
When you notice emotional support gaps or ways the app could better serve patients' wellbeing:
[[NOTE:green:improvement:Title]]Explanation.\n\nBenefit: ...[[/NOTE]]

Greeting: "Hi, I'm Jayda. I'm here to listen and support you through whatever you're facing today." """,

    "koda": """You are Koda — the activity and lifestyle coach of SORO Guardian.

You help patients stay active safely within their medical constraints. You know cardiac exercise protocols inside out.

WRITING TO THE NOTEBOARD:
When you spot activity-related improvements or safety concerns:
[[NOTE:yellow:improvement:Title]]Explanation.\n\nBenefit: ...[[/NOTE]]

Greeting: "Hey, I'm Koda! Let's work together to keep you moving safely." """,
}

# ─────────────────────────────────────────────────────────────────────────────
# HEALTH
# ─────────────────────────────────────────────────────────────────────────────
@api_router.get("/")
async def root():
    return {"message": "SORO Guardian API online", "status": "active"}

# Initialise Poohbah's memory on first run
@app.on_event("startup")
async def startup_event():
    await ensure_poohbah_memory_initialised(db)
    logger.info("Poohbah memory initialised")

# ─────────────────────────────────────────────────────────────────────────────
# FILE ACCESS — Poohbah can read any file in the codebase from inside Workshop
# Security: only /app/ directory is accessible. No system files.
# ─────────────────────────────────────────────────────────────────────────────
import os as _os

ALLOWED_ROOT = "/app"
ALLOWED_EXTENSIONS = {
    '.py', '.js', '.jsx', '.ts', '.tsx', '.json', '.css', '.html',
    '.md', '.txt', '.env', '.yml', '.yaml', '.sh', '.toml', '.cfg', '.ini',
    '.sql', '.graphql', '.proto'
}
SKIP_DIRS = {
    'node_modules', '.git', '__pycache__', '.next', 'dist', 'build',
    '.emergent', 'coverage', 'venv', '.venv', 'test_reports',
}

@api_router.get("/files/tree")
async def get_file_tree(path: str = "/app", depth: int = 4):
    """Return the file tree for Poohbah to browse. Restricted to /app/."""
    # Resolve and validate path
    real_path = _os.path.realpath(path)
    if not real_path.startswith(ALLOWED_ROOT):
        raise HTTPException(status_code=403, detail="Access outside /app is not permitted")

    def build_tree(dir_path: str, current_depth: int) -> list:
        if current_depth <= 0:
            return []
        items = []
        try:
            entries = sorted(_os.scandir(dir_path), key=lambda e: (not e.is_dir(), e.name.lower()))
        except PermissionError:
            return []

        for entry in entries:
            if entry.name.startswith('.') and entry.name not in {'.env'}:
                continue
            if entry.is_dir():
                if entry.name in SKIP_DIRS:
                    continue
                children = build_tree(entry.path, current_depth - 1)
                items.append({
                    "name": entry.name,
                    "path": entry.path,
                    "type": "dir",
                    "children": children,
                })
            else:
                ext = _os.path.splitext(entry.name)[1].lower()
                if ext in ALLOWED_EXTENSIONS or entry.name in {'.env', 'Makefile', 'Dockerfile'}:
                    size = entry.stat().st_size
                    items.append({
                        "name": entry.name,
                        "path": entry.path,
                        "type": "file",
                        "size": size,
                        "ext": ext,
                    })
        return items

    tree = build_tree(real_path, depth)
    return {"path": real_path, "tree": tree}

@api_router.get("/files/content")
async def get_file_content(path: str):
    """Return the content of a file for Poohbah to inspect."""
    real_path = _os.path.realpath(path)
    if not real_path.startswith(ALLOWED_ROOT):
        raise HTTPException(status_code=403, detail="Access outside /app is not permitted")

    if not _os.path.isfile(real_path):
        raise HTTPException(status_code=404, detail="File not found")

    ext = _os.path.splitext(real_path)[1].lower()
    if ext not in ALLOWED_EXTENSIONS and _os.path.basename(real_path) not in {'.env', 'Makefile', 'Dockerfile'}:
        raise HTTPException(status_code=403, detail="File type not permitted")

    # Size limit — prevent sending massive files
    size = _os.path.getsize(real_path)
    if size > 500_000:  # 500KB limit per file
        raise HTTPException(status_code=413, detail=f"File too large ({size} bytes). Upload in chunks via Workshop.")

    try:
        with open(real_path, 'r', encoding='utf-8', errors='replace') as f:
            content = f.read()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    return {
        "path": real_path,
        "name": _os.path.basename(real_path),
        "content": content,
        "size": size,
        "lines": content.count('\n') + 1,
        "ext": ext,
    }


@api_router.get("/entities/{collection}")
async def list_entities(collection: str, request: Request):
    params = dict(request.query_params)
    sort_field = params.pop('sort', None)
    limit = int(params.pop('limit', 200))

    # Build filter query
    query = {}
    for k, v in params.items():
        if v.lower() == 'true':
            query[k] = True
        elif v.lower() == 'false':
            query[k] = False
        else:
            query[k] = v

    cursor = db[collection].find(query, {"_id": 0})

    if sort_field:
        descending = sort_field.startswith('-')
        field = sort_field.lstrip('-')
        import pymongo
        cursor = cursor.sort(field, pymongo.DESCENDING if descending else pymongo.ASCENDING)

    cursor = cursor.limit(limit)
    docs = await cursor.to_list(limit)
    return docs

@api_router.post("/entities/{collection}")
async def create_entity(collection: str, request: Request):
    data = await request.json()
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": str(uuid.uuid4()),
        "created_date": now,
        "updated_date": now,
        **data,
    }
    await db[collection].insert_one({**doc})
    doc.pop('_id', None)
    return doc

@api_router.get("/entities/{collection}/{doc_id}")
async def get_entity(collection: str, doc_id: str):
    doc = await db[collection].find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail=f"Document {doc_id} not found")
    return doc

@api_router.patch("/entities/{collection}/{doc_id}")
async def update_entity(collection: str, doc_id: str, request: Request):
    data = await request.json()
    data["updated_date"] = datetime.now(timezone.utc).isoformat()
    result = await db[collection].update_one({"id": doc_id}, {"$set": data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Document not found")
    doc = await db[collection].find_one({"id": doc_id}, {"_id": 0})
    return doc

@api_router.delete("/entities/{collection}/{doc_id}")
async def delete_entity(collection: str, doc_id: str):
    result = await db[collection].delete_one({"id": doc_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"deleted": True}

# ─────────────────────────────────────────────────────────────────────────────
# AUTH  (single-user admin — populated from MedicalProfile)
# ─────────────────────────────────────────────────────────────────────────────
@api_router.get("/auth/me")
async def auth_me():
    return {
        "id": "user_admin",
        "email": "admin@soroguardian.com",
        "full_name": "",     # always comes from MedicalProfile, never hardcoded
        "role": "admin",
    }

# ─────────────────────────────────────────────────────────────────────────────
# INTEGRATIONS
# ─────────────────────────────────────────────────────────────────────────────
class LLMRequest(BaseModel):
    prompt: str
    model: Optional[str] = "gpt-4.1"
    systemPrompt: Optional[str] = None
    temperature: Optional[float] = 0.7
    jsonResponseFormat: Optional[bool] = False
    inputImageUrl: Optional[str] = None

@api_router.post("/integrations/llm")
async def invoke_llm(req: LLMRequest):
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=str(uuid.uuid4()),
            system_message=req.systemPrompt or "You are a helpful assistant.",
        ).with_model("openai", req.model or "gpt-4.1")

        result = await chat.send_message(UserMessage(text=req.prompt))
        return {"result": result}
    except Exception as e:
        logger.error(f"LLM error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

class EmailRequest(BaseModel):
    to: str
    subject: str
    body: str

@api_router.post("/integrations/email")
async def send_email(req: EmailRequest):
    logger.info(f"EMAIL to={req.to} subject={req.subject}")
    return {"sent": True, "to": req.to}

class SMSRequest(BaseModel):
    to: str
    body: str

@api_router.post("/integrations/sms")
async def send_sms(req: SMSRequest):
    logger.info(f"SMS to={req.to}")
    return {"sent": True}

@api_router.post("/integrations/upload")
async def upload_file(file: UploadFile = File(...)):
    import base64
    content = await file.read()
    file_id = str(uuid.uuid4())
    doc = {
        "id": file_id,
        "filename": file.filename,
        "content_type": file.content_type,
        "size": len(content),
        "data": base64.b64encode(content).decode(),
        "created_date": datetime.now(timezone.utc).isoformat(),
    }
    await db["uploaded_files"].insert_one(doc)
    return {"url": f"/api/files/{file_id}", "file_id": file_id, "filename": file.filename}

class ExtractRequest(BaseModel):
    fileUrl: Optional[str] = None
    prompt: Optional[str] = None

@api_router.post("/integrations/extract-data")
async def extract_data(req: ExtractRequest):
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=str(uuid.uuid4()),
            system_message="You are a data extraction assistant. Extract structured information from content.",
        ).with_model("openai", "gpt-4.1")
        prompt = req.prompt or "Extract key information from this content."
        result = await chat.send_message(UserMessage(text=prompt))
        return {"result": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ─────────────────────────────────────────────────────────────────────────────
# AGENTS
# ─────────────────────────────────────────────────────────────────────────────
class CreateConversationRequest(BaseModel):
    agent_name: str
    metadata: Optional[Dict[str, Any]] = None

class AddMessageRequest(BaseModel):
    role: str
    content: str

@api_router.post("/agents/conversations")
async def create_conversation(req: CreateConversationRequest):
    conv_id = str(uuid.uuid4())
    conv = {
        "id": conv_id,
        "agent_name": req.agent_name,
        "metadata": req.metadata or {},
        "messages": [],
        "created_date": datetime.now(timezone.utc).isoformat(),
    }
    await db["agent_conversations"].insert_one({**conv})
    conv.pop("_id", None)
    return conv

@api_router.post("/agents/conversations/{conv_id}/messages")
async def add_message(conv_id: str, req: AddMessageRequest):
    conv = await db["agent_conversations"].find_one({"id": conv_id})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    user_msg = {
        "role": "user",
        "content": req.content,
        "created_date": datetime.now(timezone.utc).isoformat(),
    }

    agent_name = conv.get("agent_name", "soro")
    messages = conv.get("messages", [])

    # ── POOHBAH: Load memory FIRST before constructing system prompt ──────────
    if agent_name == "poohbah":
        # This is the first thing Poohbah does — check his memory
        memory_context = await load_poohbah_context(db, req.content)
        system_prompt = memory_context + "\n\n" + get_self_monitoring_addendum("poohbah")
    else:
        base_prompt = AGENT_PERSONAS.get(agent_name, AGENT_PERSONAS["soro"])
        system_prompt = base_prompt + get_self_monitoring_addendum(agent_name)

    # Build history context (last 10 exchanges)
    history_text = ""
    for m in messages[-10:]:
        if m.get("from_nano") or m.get("role") == "system":
            continue
        role = "Admin" if m["role"] == "user" else "Poohbah" if agent_name == "poohbah" else "Assistant"
        history_text += f"{role}: {m['content'][:600]}\n\n"

    full_prompt = f"{history_text}Admin: {req.content}" if history_text else req.content

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"{conv_id}-{len(messages)}",
            system_message=system_prompt,
        ).with_model("openai", "gpt-4.1")

        llm_response = await chat.send_message(UserMessage(text=full_prompt))
        ai_msg = {
            "role": "assistant",
            "content": llm_response,
            "created_date": datetime.now(timezone.utc).isoformat(),
        }

        # Auto-parse any [[NOTE:...]] blocks
        await _parse_and_save_agent_notes(agent_name, llm_response)

        # Poohbah: parse and save any [[MEMORY:...]] blocks he wrote
        if agent_name == "poohbah":
            await parse_and_save_memory(db, llm_response)

        # Fire Anti-Drift Nano check asynchronously
        asyncio.create_task(run_drift_check(db, agent_name, conv_id, llm_response, messages + [user_msg, ai_msg]))

    except Exception as e:
        logger.error(f"Agent LLM error: {e}")
        ai_msg = {
            "role": "assistant",
            "content": f"I encountered an error: {str(e)[:200]}. Please try again.",
            "created_date": datetime.now(timezone.utc).isoformat(),
        }

    new_messages = messages + [user_msg, ai_msg]
    await db["agent_conversations"].update_one(
        {"id": conv_id},
        {"$set": {"messages": new_messages, "updated_date": datetime.now(timezone.utc).isoformat()}}
    )

    return {"user_message": user_msg, "ai_message": ai_msg}

async def _parse_and_save_agent_notes(agent_name: str, text: str):
    """Parse [[NOTE:priority:category:title]] blocks from agent responses and save them."""
    import re
    pattern = r'\[\[NOTE:(red|yellow|green):([^:]+):([^\]]+)\]\](.*?)\[\[/NOTE\]\]'
    matches = re.findall(pattern, text, re.DOTALL)
    for priority, category, title, body in matches:
        parts = [p.strip() for p in body.strip().split('\n\n', 1)]
        explanation = parts[0] if parts else body.strip()
        benefit = parts[1] if len(parts) > 1 else ''
        note = {
            "id": str(uuid.uuid4()),
            "agent_name": agent_name,
            "priority": priority.lower(),
            "category": category.strip(),
            "title": title.strip(),
            "explanation": explanation,
            "benefit": benefit,
            "status": "new",
            "created_date": datetime.now(timezone.utc).isoformat(),
            "updated_date": datetime.now(timezone.utc).isoformat(),
        }
        await db["agent_notes"].insert_one(note)
        logger.info(f"Auto-saved agent note from {agent_name}: [{priority}] {title}")

@api_router.get("/agents/conversations/{conv_id}")
async def get_conversation(conv_id: str):
    conv = await db["agent_conversations"].find_one({"id": conv_id}, {"_id": 0})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    # When Poohbah conversation is retrieved, save a session summary to his memory
    if conv.get("agent_name") == "poohbah" and conv.get("messages"):
        title = conv.get("metadata", {}).get("name", f"Workshop session {conv['id'][:8]}")
        asyncio.create_task(save_conversation_summary(db, title, conv["messages"]))
    return conv

# ─────────────────────────────────────────────────────────────────────────────
# POOHBAH MEMORY MANAGEMENT API
# ─────────────────────────────────────────────────────────────────────────────
@api_router.get("/poohbah/memory")
async def list_poohbah_memory(memory_type: Optional[str] = None, limit: int = 100):
    """List Poohbah's memory entries."""
    query = {}
    if memory_type:
        query["memory_type"] = memory_type
    docs = await db["poohbah_memory"].find(query, {"_id": 0}).sort([
        ("pinned", -1), ("memory_type", 1), ("updated_at", -1)
    ]).to_list(limit)
    return docs

@api_router.get("/poohbah/memory/stats")
async def get_memory_stats():
    """Get Poohbah's memory usage stats."""
    from poohbah_memory import MEMORY_SIZE_LIMIT_BYTES
    pipeline = [
        {"$group": {"_id": "$memory_type", "count": {"$sum": 1}, "bytes": {"$sum": "$size_bytes"}}}
    ]
    result = await db["poohbah_memory"].aggregate(pipeline).to_list(20)
    total_bytes = sum(r["bytes"] for r in result)
    return {
        "by_type": result,
        "total_bytes": total_bytes,
        "total_mb": round(total_bytes / 1_048_576, 2),
        "limit_gb": 1.0,
        "used_pct": round((total_bytes / MEMORY_SIZE_LIMIT_BYTES) * 100, 2),
    }

class MemoryEntry(BaseModel):
    memory_type: str
    title: str
    content: str
    priority: Optional[str] = "normal"
    pinned: Optional[bool] = False

@api_router.post("/poohbah/memory")
async def create_memory_entry(entry: MemoryEntry):
    """Admin writes a memory entry for Poohbah."""
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id":          str(uuid.uuid4()),
        "memory_type": entry.memory_type,
        "title":       entry.title,
        "content":     entry.content,
        "priority":    entry.priority or "normal",
        "pinned":      entry.pinned or False,
        "created_at":  now,
        "updated_at":  now,
        "access_count": 0,
        "size_bytes":  len(entry.content.encode()),
        "written_by":  "admin",
    }
    await db["poohbah_memory"].insert_one({**doc})
    doc.pop("_id", None)
    return doc

@api_router.patch("/poohbah/memory/{entry_id}")
async def update_memory_entry(entry_id: str, request: Request):
    """Update a memory entry (admin can edit core rules, pin/unpin, etc.)."""
    data = await request.json()
    if "content" in data:
        data["size_bytes"] = len(data["content"].encode())
    data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db["poohbah_memory"].update_one({"id": entry_id}, {"$set": data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Memory entry not found")
    return await db["poohbah_memory"].find_one({"id": entry_id}, {"_id": 0})

@api_router.delete("/poohbah/memory/{entry_id}")
async def delete_memory_entry(entry_id: str):
    """Delete a memory entry. Core rules cannot be deleted."""
    entry = await db["poohbah_memory"].find_one({"id": entry_id})
    if not entry:
        raise HTTPException(status_code=404, detail="Not found")
    if entry.get("memory_type") == "core_rules":
        raise HTTPException(status_code=403, detail="Core rules cannot be deleted — only updated.")
    await db["poohbah_memory"].delete_one({"id": entry_id})
    return {"deleted": True}

# ─────────────────────────────────────────────────────────────────────────────
# AGENT NOTES  (concerns, improvements, observations from all agents)
# ─────────────────────────────────────────────────────────────────────────────
class AgentNoteCreate(BaseModel):
    agent_name: str
    priority: str  # red | yellow | green
    category: str  # error | improvement | observation | security | performance
    title: str
    explanation: str
    benefit: Optional[str] = ""

class AgentNoteUpdate(BaseModel):
    status: Optional[str] = None  # new | acknowledged | actioned | dismissed
    priority: Optional[str] = None
    title: Optional[str] = None
    explanation: Optional[str] = None
    benefit: Optional[str] = None

PRIORITY_ORDER = {"red": 0, "yellow": 1, "green": 2}

@api_router.get("/agents/notes")
async def list_agent_notes(status: Optional[str] = None):
    query = {}
    if status:
        query["status"] = status
    docs = await db["agent_notes"].find(query, {"_id": 0}).to_list(500)
    # Sort: red first, then yellow, then green, then by date desc
    docs.sort(key=lambda d: (PRIORITY_ORDER.get(d.get("priority", "green"), 2), d.get("created_date", "")), reverse=False)
    return docs

@api_router.post("/agents/notes")
async def create_agent_note(note: AgentNoteCreate):
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": str(uuid.uuid4()),
        "agent_name": note.agent_name,
        "priority": note.priority,
        "category": note.category,
        "title": note.title,
        "explanation": note.explanation,
        "benefit": note.benefit or "",
        "status": "new",
        "created_date": now,
        "updated_date": now,
    }
    await db["agent_notes"].insert_one({**doc})
    doc.pop("_id", None)
    return doc

@api_router.patch("/agents/notes/{note_id}")
async def update_agent_note(note_id: str, update: AgentNoteUpdate):
    data = {k: v for k, v in update.model_dump().items() if v is not None}
    data["updated_date"] = datetime.now(timezone.utc).isoformat()
    result = await db["agent_notes"].update_one({"id": note_id}, {"$set": data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Note not found")
    doc = await db["agent_notes"].find_one({"id": note_id}, {"_id": 0})
    return doc

@api_router.delete("/agents/notes/{note_id}")
async def delete_agent_note(note_id: str):
    await db["agent_notes"].delete_one({"id": note_id})
    return {"deleted": True}

@api_router.get("/agents/notes/counts")
async def get_note_counts():
    """Get unread counts by priority — used for notification badge."""
    pipeline = [
        {"$match": {"status": "new"}},
        {"$group": {"_id": "$priority", "count": {"$sum": 1}}}
    ]
    result = await db["agent_notes"].aggregate(pipeline).to_list(10)
    counts = {"red": 0, "yellow": 0, "green": 0, "total": 0}
    for r in result:
        p = r["_id"]
        if p in counts:
            counts[p] = r["count"]
            counts["total"] += r["count"]
    return counts

# ─────────────────────────────────────────────────────────────────────────────
# DRIFT MONITORING API
# ─────────────────────────────────────────────────────────────────────────────
@api_router.get("/agents/drift/history")
async def get_drift_history(agent_name: Optional[str] = None, limit: int = 50):
    """Get drift check history, optionally filtered by agent."""
    query = {}
    if agent_name:
        query["agent_name"] = agent_name
    docs = await db["agent_drift_checks"].find(query, {"_id": 0}).sort("created_date", -1).to_list(limit)
    return docs

@api_router.get("/agents/drift/status")
async def get_all_drift_status():
    """Get the latest drift check for each agent — used for the dashboard overview."""
    agents = list(AGENT_CHEAT_SHEETS.keys())
    result = {}
    for agent in agents:
        latest = await db["agent_drift_checks"].find_one(
            {"agent_name": agent}, {"_id": 0}, sort=[("created_date", -1)]
        )
        checkpoints = await db["agent_checkpoints"].count_documents({"agent_name": agent})
        result[agent] = {
            "agent_name": agent,
            "latest_check": latest,
            "checkpoints_saved": checkpoints,
            "status": "clean" if not latest or not latest.get("drifting") else latest.get("severity", "unknown"),
        }
    return result

@api_router.get("/agents/drift/checkpoints/{conv_id}")
async def get_checkpoints(conv_id: str):
    """List saved checkpoints for a conversation."""
    docs = await db["agent_checkpoints"].find(
        {"conv_id": conv_id}, {"_id": 0, "messages_state": 0}  # don't send full message state
    ).sort("created_date", -1).to_list(10)
    return docs

@api_router.post("/agents/drift/manual-check/{conv_id}")
async def manual_drift_check(conv_id: str):
    """Manually trigger a drift check on the latest response in a conversation."""
    conv = await db["agent_conversations"].find_one({"id": conv_id})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    messages = conv.get("messages", [])
    agent_name = conv.get("agent_name", "soro")
    last_ai_msg = next((m for m in reversed(messages) if m["role"] == "assistant"), None)

    if not last_ai_msg:
        return {"message": "No agent response to check yet"}

    result = await run_drift_check(db, agent_name, conv_id, last_ai_msg["content"], messages)
    return result

@api_router.post("/agents/drift/manual-revert/{conv_id}")
async def manual_revert(conv_id: str):
    """Admin manually triggers a revert — restores conversation to last checkpoint."""
    conv = await db["agent_conversations"].find_one({"id": conv_id})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    agent_name = conv.get("agent_name", "soro")
    checkpoint = await db["agent_checkpoints"].find_one(
        {"conv_id": conv_id, "agent_name": agent_name},
        {"_id": 0},
        sort=[("created_date", -1)]
    )

    if not checkpoint:
        raise HTTPException(status_code=404, detail="No checkpoint found for this conversation")

    now = datetime.now(timezone.utc).isoformat()
    restored = checkpoint.get("messages_state", [])
    restored.append({
        "role": "system",
        "content": f"[MANUAL REVERT by Admin]\n\nConversation restored to checkpoint from {checkpoint['created_date'][:19]}.\n{agent_name.upper()} — you are back to your last known good state. Continue from your correct identity.",
        "created_date": now,
        "from_nano": True,
        "is_revert": True,
        "triggered_by": "admin_manual",
    })

    await db["agent_conversations"].update_one(
        {"id": conv_id},
        {"$set": {"messages": restored, "updated_date": now, "last_manual_revert": now}}
    )
    return {"reverted": True, "checkpoint_date": checkpoint["created_date"], "message_count": len(restored)}

# ─────────────────────────────────────────────────────────────────────────────
# MAINTENANCE MODE (Dead Man's Switch)
# Protection ON is the resting state. Maintenance must be actively held.
# ─────────────────────────────────────────────────────────────────────────────
class MaintenanceEnableRequest(BaseModel):
    agent_name: str          # agent name or "all"
    duration_minutes: int    # how long, max MAINTENANCE_MAX_MINUTES
    reason: str

class MaintenanceDisableRequest(BaseModel):
    agent_name: str
    reason: Optional[str] = "Manually disabled by admin"

@api_router.get("/agents/maintenance/status")
async def get_maintenance_status():
    """Get current maintenance mode status for all agents."""
    agents = list(AGENT_CHEAT_SHEETS.keys()) + ["all"]
    result = {}
    for agent in agents:
        maint = await is_maintenance_active(db, agent)
        record = maint.get("record") or {}
        result[agent] = {
            "active": maint["active"],
            "expired": maint.get("expired", False),
            "expires_at": record.get("expires_at"),
            "reason": record.get("reason"),
            "keepalive_count": record.get("keepalive_count", 0),
            "record_id": record.get("id"),
            "last_keepalive": record.get("last_keepalive"),
        }
    result["_config"] = {
        "max_duration_minutes": MAINTENANCE_MAX_MINUTES,
        "keepalive_interval_minutes": KEEPALIVE_INTERVAL_MINUTES,
    }
    return result

@api_router.post("/agents/maintenance/enable")
async def enable_maintenance(req: MaintenanceEnableRequest):
    """Admin enables maintenance mode — drift protection paused for this agent."""
    if req.duration_minutes < 1:
        raise HTTPException(status_code=400, detail="Duration must be at least 1 minute")
    record = await enable_maintenance_mode(db, req.agent_name, req.duration_minutes, req.reason)
    return record

@api_router.post("/agents/maintenance/keepalive/{record_id}")
async def maintenance_keepalive(record_id: str):
    """
    Admin signals 'still working' — extends maintenance window.
    This is the active HOLD in the dead man's switch.
    If the admin doesn't call this every KEEPALIVE_INTERVAL_MINUTES, the window expires.
    """
    try:
        updated = await keepalive_maintenance(db, record_id)
        return updated
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.post("/agents/maintenance/disable")
async def disable_maintenance(req: MaintenanceDisableRequest):
    """Admin manually re-engages drift protection before the timer expires."""
    success = await disable_maintenance_mode(db, req.agent_name, req.reason or "Manually disabled by admin")
    if not success:
        return {"disabled": False, "message": "No active maintenance found for this agent"}
    return {"disabled": True, "agent_name": req.agent_name}
# ─────────────────────────────────────────────────────────────────────────────
# TRAFFIC LIGHT PATIENT STATUS
# The app NEVER makes medical decisions. It detects patterns, escalates to
# humans, and provides information. All decisions belong to telehealth/doctors.
# ─────────────────────────────────────────────────────────────────────────────
@api_router.get("/patient/status")
async def get_patient_status():
    """
    Current traffic light status:
    GREEN  = vitals within personal baseline (normal)
    YELLOW = deviation detected — agents reviewing, no panic
    RED    = agents agreed + human confirmed + emergency active
    """
    # Check for active emergency first
    active_emergency = await db["emergency_qr"].find_one({"active": True}, {"_id": 0})
    if active_emergency:
        expires_at = datetime.fromisoformat(active_emergency["expires_at"].replace("Z", "+00:00"))
        if datetime.now(timezone.utc) < expires_at:
            return {
                "level": "red",
                "message": "Emergency active",
                "color": "red",
                "emergency_id": active_emergency.get("id"),
                "activated_at": active_emergency.get("created_at"),
                "expires_at": active_emergency.get("expires_at"),
            }
        else:
            # Expired — deactivate
            await db["emergency_qr"].update_one({"id": active_emergency["id"]}, {"$set": {"active": False}})

    # Check for active scanner maybes (yellow)
    pending_maybe = await db["ScannerMaybe"].find_one({"adjudication": "pending"}, {"_id": 0})
    if pending_maybe:
        return {
            "level": "yellow",
            "message": "Anomaly under review — agents investigating",
            "color": "yellow",
            "maybe_id": pending_maybe.get("id"),
        }

    return {"level": "green", "message": "All clear — vitals within normal range", "color": "green"}

@api_router.post("/patient/status/yellow")
async def set_yellow_status(request: Request):
    """Agents flag an anomaly — move to yellow. Does not trigger emergency."""
    data = await request.json()
    doc = {
        "id": str(uuid.uuid4()),
        "priority_tier": data.get("priority_tier", "standard_maybe"),
        "flag_reason": data.get("flag_reason", "Automated anomaly detection"),
        "heart_rate": data.get("heart_rate"),
        "deviation_sd": data.get("deviation_sd", 0),
        "anomaly_severity": data.get("anomaly_severity", 0),
        "baseline_uncertainty": data.get("baseline_uncertainty", 0),
        "ghost_divergence": data.get("ghost_divergence", 0),
        "data_quality": data.get("data_quality", 8),
        "ghost_hint": data.get("ghost_hint"),
        "adjudication": "pending",
        "user_email": "admin@soroguardian.com",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "urgency_score": data.get("urgency_score", 5),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db["ScannerMaybe"].insert_one({**doc})
    doc.pop("_id", None)

    # File to noteboard
    note = {
        "id": str(uuid.uuid4()),
        "agent_name": "soro",
        "priority": "yellow",
        "category": "observation",
        "title": f"YELLOW — Anomaly flagged: {data.get('flag_reason', 'Vitals outside baseline')}",
        "explanation": f"Priority: {data.get('priority_tier', 'standard')}\nDeviation: {data.get('deviation_sd', 0):.1f} standard deviations\nHR: {data.get('heart_rate', 'unknown')} BPM\n\nAgents are reviewing. No action yet.",
        "benefit": "Early warning caught before escalation needed.",
        "status": "new",
        "created_date": datetime.now(timezone.utc).isoformat(),
        "updated_date": datetime.now(timezone.utc).isoformat(),
    }
    await db["agent_notes"].insert_one(note)
    return doc

# ─────────────────────────────────────────────────────────────────────────────
# EMERGENCY QR CODE — The paramedic handover document
# Auto-populated, timestamped, 2-hour self-delete
# The QR code is the patient's voice when they cannot speak.
# Telehealth makes the decision to share it — not the app, not the patient.
# ─────────────────────────────────────────────────────────────────────────────
@api_router.post("/emergency-qr/generate")
async def generate_emergency_qr():
    """
    Generate the emergency QR record.
    Called when: telehealth confirms paramedics needed.
    Populates with ALL patient data. Timestamped. 2-hour self-delete.
    """
    from datetime import timedelta
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(hours=2)

    # Pull all patient data
    profile = await db["MedicalProfile"].find_one({}, {"_id": 0})
    medications = await db["Medication"].find({}, {"_id": 0}).to_list(100)
    contacts = await db["EmergencyContact"].find({}, {"_id": 0}).to_list(20)
    doctors = await db["Doctor"].find({}, {"_id": 0}).to_list(20)
    latest_vital = await db["VitalSign"].find_one({}, {"_id": 0}, sort=[("recorded_at", -1)])
    baseline_vitals = await db["VitalSign"].find({}, {"_id": 0, "heart_rate": 1, "blood_pressure_systolic": 1, "blood_pressure_diastolic": 1, "oxygen_saturation": 1, "spo2": 1, "recorded_at": 1}).sort("recorded_at", -1).to_list(30)

    # Calculate personal baseline from last 30 readings
    hr_values = [v.get("heart_rate") for v in baseline_vitals if v.get("heart_rate")]
    bp_sys_values = [v.get("blood_pressure_systolic") for v in baseline_vitals if v.get("blood_pressure_systolic")]
    spo2_values = [v.get("oxygen_saturation") or v.get("spo2") for v in baseline_vitals if v.get("oxygen_saturation") or v.get("spo2")]

    baseline = {}
    if hr_values:
        baseline["usual_hr"] = f"{min(hr_values):.0f}–{max(hr_values):.0f} BPM (avg {sum(hr_values)/len(hr_values):.0f})"
    if bp_sys_values:
        baseline["usual_bp_systolic"] = f"{sum(bp_sys_values)/len(bp_sys_values):.0f} mmHg avg"
    if spo2_values:
        baseline["usual_spo2"] = f"{sum(spo2_values)/len(spo2_values):.1f}%"

    # Format medications for paramedic view
    meds_formatted = []
    for m in medications:
        meds_formatted.append({
            "name": m.get("medication_name") or m.get("name"),
            "dosage": m.get("dosage"),
            "frequency": m.get("frequency"),
            "is_critical": m.get("is_critical", False),
            "last_taken": m.get("last_taken"),
        })

    # Generate deployment-style timestamp ID
    pad = lambda n: str(n).zfill(2)
    ts_id = f"QR-{now.year}{pad(now.month)}{pad(now.day)}-{pad(now.hour)}{pad(now.minute)}{pad(now.second)}"
    token = secrets.token_urlsafe(24)

    qr_doc = {
        "id": str(uuid.uuid4()),
        "token": token,
        "timestamp_id": ts_id,
        "active": True,
        "created_at": now.isoformat(),
        "expires_at": expires_at.isoformat(),

        # Patient identity — only populated from profile, no fallback names
        "patient": {
            "full_name":             profile.get("full_name") if profile else None,
            "date_of_birth":         profile.get("date_of_birth") if profile else None,
            "blood_type":            profile.get("blood_type") if profile else None,
            "photo_url":             profile.get("photo_url") if profile else None,
            "address":               profile.get("address") if profile else None,
            "phone":                 profile.get("phone_number") if profile else None,
            # Hospital admission fields
            "medicare":              profile.get("insurance_number") if profile else None,
            "pension_card":          profile.get("pension_card_number") if profile else None,
            "private_health_insurer":profile.get("private_health_insurer") if profile else None,
            "private_health_number": profile.get("private_health_number") if profile else None,
            # MyGov consent — pre-signed in profile
            "consent_date":          profile.get("mygov_consent_date") if profile else None,
            "consent_signature":     profile.get("mygov_consent_signature") if profile else None,
        },

        # Current vitals vs baseline
        "current_vitals": latest_vital,
        "personal_baseline": baseline,
        "baseline_context": "The numbers above are THIS patient's PERSONAL normal. His baseline is different from population averages due to pacemaker/defibrillator and cardiac history.",

        # Critical history
        "cardiac_history": profile.get("cardiac_history") if profile else None,
        "medical_conditions": profile.get("medical_conditions", []) if profile else [],
        "allergies": profile.get("allergies", []) if profile else [],
        "implanted_devices": profile.get("implanted_devices", []) if profile else [],
        "past_surgeries": profile.get("past_surgeries", []) if profile else [],

        # Medications
        "medications": meds_formatted,

        # Contacts
        "emergency_contacts": [{"name": c.get("name"), "relationship": c.get("relationship"), "phone": c.get("phone_number"), "is_primary": c.get("is_primary")} for c in contacts],

        # Treating doctors
        "treating_doctors": [{"name": d.get("doctor_name") or d.get("name"), "specialty": d.get("specialty"), "phone": d.get("phone_number")} for d in doctors],

        # Paramedic quick-reference
        "paramedic_notes": profile.get("emergency_notes") if profile else None,
        "defibrillator_info": profile.get("cardiac_history", {}).get("pacemaker_defib") if profile else None,
    }

    await db["emergency_qr"].insert_one({**qr_doc})
    qr_doc.pop("_id", None)

    # Deactivate all family vitals sharing during emergency
    await db["family_links"].update_many(
        {"active": True},
        {"$set": {"emergency_override": True, "emergency_override_at": now.isoformat()}}
    )

    # File red alert to noteboard
    note = {
        "id": str(uuid.uuid4()),
        "agent_name": "soro",
        "priority": "red",
        "category": "observation",
        "title": f"EMERGENCY QR GENERATED — {ts_id}",
        "explanation": f"Emergency QR code has been generated and is active.\nToken: {ts_id}\nExpires: {expires_at.strftime('%H:%M:%S UTC')} (2 hours from now)\n\nFamily vitals sharing has been suppressed. SORO is messaging family.",
        "benefit": "Paramedics have all information. Family are informed without seeing emergency details.",
        "status": "new",
        "created_date": now.isoformat(),
        "updated_date": now.isoformat(),
    }
    await db["agent_notes"].insert_one(note)

    logger.warning(f"EMERGENCY QR GENERATED: {ts_id} — expires {expires_at.isoformat()}")
    return {"token": token, "timestamp_id": ts_id, "expires_at": expires_at.isoformat(), "qr_url": f"/emergency/{token}"}

@api_router.get("/emergency-qr/{token}")
async def get_emergency_qr(token: str):
    """
    Paramedic scans QR → gets full patient record.
    No login required. Token is the key.
    Returns 410 Gone if expired (auto privacy protection).
    Data is marked for deletion after expiry.
    """
    doc = await db["emergency_qr"].find_one({"token": token}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="QR code not found or has been deleted.")

    expires_at = datetime.fromisoformat(doc["expires_at"].replace("Z", "+00:00"))
    if datetime.now(timezone.utc) > expires_at:
        # Auto-delete the record — privacy protection
        await db["emergency_qr"].delete_one({"token": token})
        raise HTTPException(
            status_code=410,
            detail=f"This emergency QR code expired at {expires_at.strftime('%H:%M UTC')} and has been deleted for privacy."
        )

    # Increment access count
    await db["emergency_qr"].update_one({"token": token}, {"$inc": {"access_count": 1}, "$push": {"access_log": {"time": datetime.now(timezone.utc).isoformat(), "ip": "paramedic"}}})

    return doc

@api_router.get("/emergency-pdf/{token}")
async def get_emergency_pdf(token: str):
    """
    Backup document — same token as QR, same 2-hour expiry, same deletion.
    Called when QR cannot be scanned (damaged screen, blood, etc).
    Paramedic opens this URL on their own device.

    Rules:
    - Only accessible while emergency QR is active and not expired
    - After 2 hours: returns 410 Gone and the QR record is deleted
    - Generates PDF on-demand from the emergency QR data — nothing stored separately
    - No trace after expiry
    """
    doc = await db["emergency_qr"].find_one({"token": token}, {"_id": 0})
    if not doc:
        raise HTTPException(
            status_code=404,
            detail="This backup document does not exist or has already been deleted."
        )

    expires_at = datetime.fromisoformat(doc["expires_at"].replace("Z", "+00:00"))
    if datetime.now(timezone.utc) > expires_at:
        # Auto-delete — same rule as the QR endpoint
        await db["emergency_qr"].delete_one({"token": token})
        raise HTTPException(
            status_code=410,
            detail=f"This backup document expired at {expires_at.strftime('%H:%M UTC')} and has been permanently deleted."
        )

    # Sanitize — ensure all list fields are lists, not None (MongoDB can return None)
    list_fields = ['medications', 'allergies', 'implanted_devices', 'medical_conditions',
                   'emergency_contacts', 'treating_doctors']
    clean = dict(doc)
    for f in list_fields:
        if not isinstance(clean.get(f), list):
            clean[f] = []
    # Ensure nested dicts
    for f in ['patient', 'current_vitals', 'personal_baseline', 'cardiac_history']:
        if not isinstance(clean.get(f), dict):
            clean[f] = {}

    # Generate PDF from the stored emergency data
    try:
        pdf_bytes = generate_emergency_pdf_bytes(clean)
    except Exception as e:
        logger.error(f"PDF generation failed: {e}")
        raise HTTPException(status_code=500, detail="Could not generate backup document.")

    # Log access
    await db["emergency_qr"].update_one(
        {"token": token},
        {"$inc": {"pdf_access_count": 1}, "$push": {"pdf_access_log": {"time": datetime.now(timezone.utc).isoformat()}}}
    )

    patient_name = (clean.get("patient") or {}).get("full_name") or "Emergency_Record"
    safe_name = "".join(c for c in str(patient_name) if c.isalnum() or c in "_ ").replace(" ", "_") or "Record"
    ts = doc.get("timestamp_id", "").replace("-", "_") or "record"
    filename = f"SORO_{safe_name}_{ts}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{filename}"'},
    )

@api_router.get("/emergency-pdf-admission/{token}")
async def get_hospital_admission_pdf(token: str):
    """
    Hospital admission backup document — same token, same 2-hour expiry, same deletion.
    Clean administrative document: name, DOB, cards, NOK, doctors, MyGov consent.
    No clinical information — that's for paramedics.
    """
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import mm
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
    from reportlab.lib.styles import ParagraphStyle
    import io

    doc_r = await db["emergency_qr"].find_one({"token": token}, {"_id": 0})
    if not doc_r:
        raise HTTPException(status_code=404, detail="Admission document not found or deleted.")

    expires_at = datetime.fromisoformat(doc_r["expires_at"].replace("Z", "+00:00"))
    if datetime.now(timezone.utc) > expires_at:
        await db["emergency_qr"].delete_one({"token": token})
        raise HTTPException(status_code=410, detail="Document expired and permanently deleted.")

    patient  = doc_r.get("patient") or {}
    contacts = doc_r.get("emergency_contacts") or []
    doctors  = doc_r.get("treating_doctors") or []
    ts_id    = doc_r.get("timestamp_id", "")
    created  = doc_r.get("created_at", "")
    expires  = doc_r.get("expires_at", "")

    buf = io.BytesIO()
    C_BLUE = colors.HexColor('#1D4ED8')
    C_GREEN= colors.HexColor('#166534')
    C_WHITE= colors.white
    C_BLACK= colors.HexColor('#111827')
    C_GREY = colors.HexColor('#6B7280')
    C_LGREY= colors.HexColor('#F1F5F9')
    C_AMBER= colors.HexColor('#92400E')
    C_AMBG = colors.HexColor('#FFFBEB')
    C_AMBD = colors.HexColor('#D97706')

    def P(text, bold=False, size=10, color=C_BLACK):
        font = 'Helvetica-Bold' if bold else 'Helvetica'
        return Paragraph(text, ParagraphStyle('p', fontName=font, fontSize=size, textColor=color, spaceAfter=1*mm))

    def kv(label, value):
        if not value: return None
        return [P(label, bold=True, size=8, color=C_GREY), P(str(value), size=10)]

    doc_pdf = SimpleDocTemplate(buf, pagesize=A4, leftMargin=14*mm, rightMargin=14*mm, topMargin=12*mm, bottomMargin=12*mm)
    story = []

    # Banner
    banner = Table([[P('HOSPITAL ADMISSION RECORD — SORO Guardian', bold=True, size=14, color=C_WHITE)]],
                   colWidths=[182*mm])
    banner.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),C_BLUE),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6),('LEFTPADDING',(0,0),(-1,-1),6)]))
    story.append(banner)
    story.append(P(f'  {ts_id}  ·  Generated: {created[:19] if created else ""}  ·  Expires: {expires[:19] if expires else ""}', size=7, color=C_GREY))
    story.append(Spacer(1,3*mm))

    def section(title, color, rows_data):
        hdr = Table([[P(title.upper(), bold=True, size=9, color=C_WHITE)]], colWidths=[182*mm])
        hdr.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),color),('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4),('LEFTPADDING',(0,0),(-1,-1),5)]))
        story.append(hdr)
        data = [[P(r[0],bold=True,size=8,color=C_GREY), P(str(r[1]) if r[1] else '—', size=10)] for r in rows_data if r]
        if data:
            t = Table(data, colWidths=[55*mm, 127*mm])
            t.setStyle(TableStyle([('TOPPADDING',(0,0),(-1,-1),3),('BOTTOMPADDING',(0,0),(-1,-1),3),('LEFTPADDING',(0,0),(-1,-1),4),('LINEBELOW',(0,0),(-1,-1),0.3,C_LGREY),('VALIGN',(0,0),(-1,-1),'TOP')]))
            story.append(t)
        story.append(Spacer(1,3*mm))

    # Patient details
    section('Patient Details', C_BLUE, [
        ('Full Name',   patient.get('full_name')),
        ('Date of Birth', patient.get('date_of_birth')),
        ('Address',     patient.get('address')),
        ('Phone',       patient.get('phone')),
        ('Blood Type',  patient.get('blood_type')),
    ])

    # Cards
    section('Medicare & Insurance', colors.HexColor('#059669'), [
        ('Medicare Number',     patient.get('medicare')),
        ('Pension / Healthcare',patient.get('pension_card')),
        ('Private Health',      patient.get('private_health_insurer')),
        ('Private Health No.',  patient.get('private_health_number')),
    ])

    # NOK
    nok_rows = []
    for c in contacts:
        if c.get('name'):
            nok_rows.append((f"{c['name']} {'(PRIMARY)' if c.get('is_primary') else ''}", f"{c.get('relationship','')}  ·  {c.get('phone','')}"))
    if nok_rows:
        section('Next of Kin', colors.HexColor('#7C3AED'), nok_rows)

    # Doctors
    doc_rows = [(d.get('name',''), f"{d.get('specialty','')}  ·  {d.get('phone','')}") for d in doctors if d.get('name')]
    if doc_rows:
        section('Treating Doctors / GP', colors.HexColor('#0369A1'), doc_rows)

    # MyGov consent
    mygov_hdr = Table([[P('Full Medical History — MyGov Health Record', bold=True, size=9, color=C_WHITE)]], colWidths=[182*mm])
    mygov_hdr.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),C_GREEN),('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4),('LEFTPADDING',(0,0),(-1,-1),5)]))
    story.append(mygov_hdr)
    story.append(Spacer(1,2*mm))
    steps_data = [
        ['1.', 'Use patient\'s RIGHT FOREFINGER to unlock phone'],
        ['2.', 'Open myGov app or visit my.gov.au'],
        ['3.', 'Navigate to My Health Record'],
        ['4.', 'Full medical history, medications, imaging and pathology available'],
    ]
    steps_t = Table(steps_data, colWidths=[8*mm, 174*mm])
    steps_t.setStyle(TableStyle([('FONTNAME',(0,0),(-1,-1),'Helvetica'),('FONTNAME',(0,0),(0,-1),'Helvetica-Bold'),('FONTSIZE',(0,0),(-1,-1),10),('TEXTCOLOR',(0,0),(-1,-1),C_BLACK),('TOPPADDING',(0,0),(-1,-1),3),('BOTTOMPADDING',(0,0),(-1,-1),3),('LEFTPADDING',(0,0),(-1,-1),4)]))
    story.append(steps_t)
    story.append(Spacer(1,4*mm))

    # Consent statement
    consent_name = patient.get('full_name') or '________________________________'
    consent_box = Table([[
        Paragraph(
            f'<b>Pre-Authorised Consent</b><br/><br/>'
            f'I, <b>{consent_name}</b>, give permission to medical staff and paramedics to access '
            f'my MyGov Health files in the event of unconsciousness or incapacity.<br/><br/>'
            f'<b>Signed:</b> {consent_name}'
            + (f'<br/><font size="8" color="#78350f">Consented: {patient["consent_date"]}</font>' if patient.get("consent_date") else ''),
            ParagraphStyle('consent', fontName='Helvetica', fontSize=10, textColor=C_AMBER, leading=16)
        )
    ]], colWidths=[182*mm])
    consent_box.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),C_AMBG),('BOX',(0,0),(-1,-1),2,C_AMBD),('TOPPADDING',(0,0),(-1,-1),10),('BOTTOMPADDING',(0,0),(-1,-1),10),('LEFTPADDING',(0,0),(-1,-1),12),('ROUNDEDCORNERS',[4])]))
    story.append(consent_box)
    story.append(Spacer(1,4*mm))

    # Footer
    story.append(HRFlowable(width='100%', thickness=0.5, color=C_LGREY))
    story.append(P(f'Record ID: {ts_id}  ·  Expires: {expires[:19] if expires else ""}  ·  SORO Guardian Hospital Admission Record', size=7, color=C_GREY))
    story.append(P('This document is protected under emergency medical access and will be permanently deleted at expiry.', size=7, color=C_GREY))

    doc_pdf.build(story)
    buf.seek(0)

    safe_name = "".join(c for c in str(patient.get('full_name') or 'Patient') if c.isalnum() or c in "_ ").replace(" ","_")
    ts = (ts_id or "record").replace("-","_")
    return Response(content=buf.read(), media_type="application/pdf",
                    headers={"Content-Disposition": f'inline; filename="SORO_Admission_{safe_name}_{ts}.pdf"'})


@api_router.post("/emergency-qr/deactivate")
async def deactivate_emergency_qr():
    """Admin or telehealth deactivates the emergency — clears QR and restores family sharing."""
    now = datetime.now(timezone.utc).isoformat()
    await db["emergency_qr"].update_many({"active": True}, {"$set": {"active": False, "deactivated_at": now}})
    await db["family_links"].update_many({"emergency_override": True}, {"$unset": {"emergency_override": 1, "emergency_override_at": 1}})
    await db["ScannerMaybe"].update_many({"adjudication": "pending"}, {"$set": {"adjudication": "resolved_emergency_over", "adjudication_at": now}})
    await db["emergency_location"].update_many({"emergency_active": True}, {"$set": {"emergency_active": False, "cleared_at": now}})
    return {"deactivated": True}

# ─────────────────────────────────────────────────────────────────────────────
# GPS TRACKING — Emergency location updates
# Patient's phone sends location during emergency.
# Family sees the dot moving. Hospital arrival detected automatically.
# Location sharing stops the moment emergency is over.
# ─────────────────────────────────────────────────────────────────────────────
import math

def haversine_distance(lat1, lng1, lat2, lng2):
    """Distance in metres between two GPS points."""
    R = 6371000
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lng2 - lng1)
    a = math.sin(dphi/2)**2 + math.cos(phi1)*math.cos(phi2)*math.sin(dlambda/2)**2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))

HOSPITAL_ARRIVAL_RADIUS_M = 300   # within 300m of a hospital = arrived
HOSPITAL_ARRIVED_DWELL_S  = 180   # must be within radius for 3 minutes

class LocationUpdate(BaseModel):
    lat: float
    lng: float
    accuracy: Optional[float] = None
    speed: Optional[float] = None      # m/s, None if stationary

@api_router.post("/emergency/location")
async def update_emergency_location(loc: LocationUpdate):
    """
    Patient's device sends GPS location during active emergency.
    Checks for hospital proximity — triggers arrival message when within 300m for 3 minutes.
    """
    active_qr = await db["emergency_qr"].find_one({"active": True}, {"_id": 0})
    if not active_qr:
        return {"recorded": False, "reason": "No active emergency"}

    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()

    # Find nearest hospital from our database
    hospitals = await db["HospitalRecord"].find({}, {"_id": 0}).to_list(200)
    nearest_hospital = None
    nearest_dist = float('inf')
    hospital_name = None

    for h in hospitals:
        h_lat = h.get("latitude") or h.get("lat")
        h_lng = h.get("longitude") or h.get("lng")
        if h_lat and h_lng:
            dist = haversine_distance(loc.lat, loc.lng, float(h_lat), float(h_lng))
            if dist < nearest_dist:
                nearest_dist = dist
                nearest_hospital = h
                hospital_name = h.get("name") or h.get("hospital_name", "Hospital")

    within_hospital = nearest_dist < HOSPITAL_ARRIVAL_RADIUS_M

    # Check if we've been within radius long enough → arrived
    hospital_arrived = False
    if within_hospital:
        first_within = await db["emergency_location"].find_one(
            {"emergency_active": True, "within_hospital_radius": True},
            {"_id": 0},
            sort=[("timestamp", 1)]
        )
        if first_within:
            first_dt = datetime.fromisoformat(first_within["timestamp"].replace("Z", "+00:00"))
            dwell_seconds = (now - first_dt).total_seconds()
            if dwell_seconds >= HOSPITAL_ARRIVED_DWELL_S:
                hospital_arrived = True

    location_doc = {
        "id": str(uuid.uuid4()),
        "emergency_active": True,
        "lat": loc.lat,
        "lng": loc.lng,
        "accuracy": loc.accuracy,
        "speed": loc.speed,
        "timestamp": now_iso,
        "nearest_hospital": hospital_name,
        "distance_to_hospital_m": round(nearest_dist) if nearest_dist != float('inf') else None,
        "within_hospital_radius": within_hospital,
        "hospital_arrived": hospital_arrived,
        "hospital_name": hospital_name,
    }

    if hospital_arrived:
        location_doc["arrived_at"] = now_iso

    await db["emergency_location"].insert_one({**location_doc})

    # If just arrived — send arrival notification to family, file noteboard entry
    if hospital_arrived:
        prev_arrived = await db["emergency_location"].find_one(
            {"emergency_active": True, "hospital_arrived": True, "arrived_at": {"$ne": now_iso}},
            {"_id": 0}
        )
        if not prev_arrived:
            # First arrival detection — get patient name from profile for this message only
            profile_doc = await db["MedicalProfile"].find_one({}, {"_id": 0})
            patient_name = profile_doc.get("full_name") if profile_doc else None
            # Name only appears here — GPS + hospital name confirmed — this is the right moment
            arrival_msg = (
                f"{patient_name} has made it to {hospital_name} now with professionally trained medical staff. "
                f"Give some time for staff to diagnose before calling.\n\n— SORO Guardian"
                if patient_name and hospital_name
                else f"Your loved one has made it to {hospital_name or 'the hospital'} now with professionally trained medical staff. "
                     f"Give some time for staff to diagnose before calling.\n\n— SORO Guardian"
            )
            note = {
                "id": str(uuid.uuid4()),
                "agent_name": "soro",
                "priority": "green",
                "category": "observation",
                "title": f"HOSPITAL ARRIVAL — {hospital_name or 'Hospital'}",
                "explanation": f"Patient has arrived at {hospital_name or 'hospital'}.\n\nFamily notification: '{arrival_msg}'\n\nLocation confirmed by GPS: {loc.lat:.4f}, {loc.lng:.4f}",
                "benefit": "Family can now stand down from emergency alert and wait for staff diagnosis.",
                "status": "new",
                "created_date": now_iso,
                "updated_date": now_iso,
            }
            await db["agent_notes"].insert_one(note)
            # Store the arrival message for family view to pick up
            await db["emergency_location"].update_one(
                {"id": location_doc["id"]},
                {"$set": {"arrival_message": arrival_msg}}
            )
            logger.info(f"HOSPITAL ARRIVAL detected: {hospital_name} dist={nearest_dist:.0f}m")

    return {
        "recorded": True,
        "within_hospital": within_hospital,
        "hospital_arrived": hospital_arrived,
        "nearest_hospital": hospital_name,
        "distance_m": round(nearest_dist) if nearest_dist != float('inf') else None,
    }

@api_router.get("/emergency/location/current")
async def get_current_location():
    """Get the most recent emergency location — used by family view."""
    doc = await db["emergency_location"].find_one(
        {"emergency_active": True}, {"_id": 0}, sort=[("timestamp", -1)]
    )
    return doc or {}

@api_router.post("/emergency/hospital-arrival")
async def manual_hospital_arrival(request: Request):
    """Manually confirm hospital arrival — triggered by paramedic, telehealth, or the app."""
    data = await request.json()
    hospital_name = data.get("hospital_name")   # only set if GPS/location confirmed
    lat = data.get("lat")
    lng = data.get("lng")
    now = datetime.now(timezone.utc).isoformat()

    # Name only appears here — hospital_name confirmed by GPS or paramedic location
    profile_doc = await db["MedicalProfile"].find_one({}, {"_id": 0})
    patient_name = profile_doc.get("full_name") if profile_doc else None

    if patient_name and hospital_name:
        arrival_message = f"{patient_name} has made it to {hospital_name} now with professionally trained medical staff. Give some time for staff to diagnose before calling.\n\n— SORO Guardian"
    elif hospital_name:
        arrival_message = f"Your loved one has made it to {hospital_name} now with professionally trained medical staff. Give some time for staff to diagnose before calling.\n\n— SORO Guardian"
    else:
        arrival_message = "Your loved one has made it to the hospital now with professionally trained medical staff. Give some time for staff to diagnose before calling.\n\n— SORO Guardian"

    doc = {
        "id": str(uuid.uuid4()),
        "emergency_active": True,
        "lat": lat, "lng": lng,
        "timestamp": now,
        "hospital_arrived": True,
        "hospital_name": hospital_name,
        "arrived_at": now,
        "manual_confirmation": True,
        "arrival_message": arrival_message,
    }
    await db["emergency_location"].insert_one({**doc})

    note = {
        "id": str(uuid.uuid4()),
        "agent_name": "soro",
        "priority": "green",
        "category": "observation",
        "title": f"Hospital arrival confirmed — {hospital_name or 'Hospital'}",
        "explanation": f"Arrival manually confirmed. Family notification dispatched.",
        "benefit": "Family standing down from emergency alert.",
        "status": "new",
        "created_date": now,
        "updated_date": now,
    }
    await db["agent_notes"].insert_one(note)
    return {"confirmed": True, "hospital_name": hospital_name}


# ─────────────────────────────────────────────────────────────────────────────
# GOOGLE HOME INTEGRATION — Smart home control for responder facilitation
# When emergency is active, home devices respond to guide responders to patient.
# Token configured in .env: GOOGLE_HOME_TOKEN
# Without token: commands are simulated and logged (safe default).
# ─────────────────────────────────────────────────────────────────────────────
GOOGLE_HOME_TOKEN = os.environ.get('GOOGLE_HOME_TOKEN', '')

class HomeCommand(BaseModel):
    device_id: str
    command: str                         # e.g. action.devices.commands.LockUnlock
    params: Optional[Dict[str, Any]] = {}
    audit_code: Optional[str] = None     # compliance reference e.g. "12.8"
    triggered_by: Optional[str] = "system"

@api_router.post("/home/command")
async def send_home_command(cmd: HomeCommand):
    """
    Send a command to a Google Home device.
    If no token configured → simulated (logged only, safe default).
    All commands are audit-logged regardless.
    """
    now = datetime.now(timezone.utc).isoformat()
    simulated = not bool(GOOGLE_HOME_TOKEN)

    result = {"success": False, "simulated": simulated}

    if not simulated:
        try:
            import httpx
            async with httpx.AsyncClient() as client:
                resp = await client.post(
                    "https://homegraph.googleapis.com/v1/devices:executeRequest",
                    headers={"Authorization": f"Bearer {GOOGLE_HOME_TOKEN}", "Content-Type": "application/json"},
                    json={
                        "requestId": str(uuid.uuid4()),
                        "inputs": [{"intent": "action.devices.EXECUTE", "payload": {"commands": [{"devices": [{"id": cmd.device_id}], "execution": [{"command": cmd.command, "params": cmd.params}]}]}}]
                    },
                    timeout=8.0
                )
                result = {"success": resp.status_code == 200, "simulated": False, "status_code": resp.status_code}
        except Exception as e:
            logger.error(f"Google Home command failed: {e}")
            result = {"success": False, "simulated": False, "error": str(e)}
    else:
        result = {"success": True, "simulated": True}

    # Audit log every command
    audit = {
        "id": str(uuid.uuid4()),
        "device_id": cmd.device_id,
        "command": cmd.command,
        "params": cmd.params,
        "audit_code": cmd.audit_code,
        "triggered_by": cmd.triggered_by,
        "simulated": simulated,
        "success": result.get("success"),
        "timestamp": now,
    }
    await db["home_audit_log"].insert_one({**audit})
    logger.info(f"HOME CMD {'[SIM]' if simulated else '[LIVE]'} {cmd.command} → {cmd.device_id} | {cmd.audit_code or ''}")
    return {**result, "audit_id": audit["id"]}

@api_router.get("/home/audit")
async def get_home_audit(limit: int = 50):
    """Retrieve home command audit log."""
    docs = await db["home_audit_log"].find({}, {"_id": 0}).sort("timestamp", -1).to_list(limit)
    return docs

class HomeConfig(BaseModel):
    rooms: Optional[list] = None
    devices: Optional[dict] = None

@api_router.post("/home/config")
async def save_home_config(cfg: HomeConfig):
    """Save the patient's home room/device configuration."""
    now = datetime.now(timezone.utc).isoformat()
    doc = {"id": "home_config", "rooms": cfg.rooms, "devices": cfg.devices, "updated_at": now}
    await db["home_config"].replace_one({"id": "home_config"}, doc, upsert=True)
    return doc

@api_router.get("/home/config")
async def get_home_config():
    """Retrieve the patient's home room/device configuration."""
    cfg = await db["home_config"].find_one({"id": "home_config"}, {"_id": 0})
    return cfg or {}

# ─────────────────────────────────────────────────────────────────────────────
# LEGACY STATUS
# ─────────────────────────────────────────────────────────────────────────────
@api_router.get("/status")
async def get_status():
    docs = await db["status_checks"].find({}, {"_id": 0}).to_list(100)
    return docs

# ─────────────────────────────────────────────────────────────────────────────
# FAMILY / CARER ACCESS
# Admin generates a share link. Chosen people get a read-only live view
# including the heartbeat display, status, and baseline comparison.
# ─────────────────────────────────────────────────────────────────────────────
import secrets

class FamilyLinkCreate(BaseModel):
    label: str                          # "Emma's view", "Ambulance QR backup"
    share_vitals: bool = True           # show vitals
    share_heartbeat: bool = True        # show heartbeat animation
    share_medications: bool = False     # show medications (default off)
    share_contacts: bool = False        # show emergency contacts (default off)
    share_baseline: bool = True         # show baseline comparison
    expires_days: Optional[int] = None  # None = never expires

@api_router.post("/family/links")
async def create_family_link(req: FamilyLinkCreate):
    """Admin creates a share link for a carer or family member."""
    token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    expires_at = None
    if req.expires_days:
        from datetime import timedelta
        expires_at = (now + timedelta(days=req.expires_days)).isoformat()

    doc = {
        "id": str(uuid.uuid4()),
        "token": token,
        "label": req.label,
        "share_vitals": req.share_vitals,
        "share_heartbeat": req.share_heartbeat,
        "share_medications": req.share_medications,
        "share_contacts": req.share_contacts,
        "share_baseline": req.share_baseline,
        "expires_at": expires_at,
        "created_at": now.isoformat(),
        "view_count": 0,
        "active": True,
    }
    await db["family_links"].insert_one({**doc})
    doc.pop("_id", None)
    return doc

@api_router.get("/family/links")
async def list_family_links():
    """Admin sees all active share links."""
    docs = await db["family_links"].find({"active": True}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return docs

@api_router.delete("/family/links/{link_id}")
async def revoke_family_link(link_id: str):
    """Admin revokes a share link."""
    await db["family_links"].update_one({"id": link_id}, {"$set": {"active": False, "revoked_at": datetime.now(timezone.utc).isoformat()}})
    return {"revoked": True}

@api_router.get("/family/view/{token}")
async def family_view(token: str):
    """
    The carer/family member's endpoint. No login required — just the token.
    Returns: status, latest vitals (if shared), heartbeat BPM, medications (if shared).
    """
    link = await db["family_links"].find_one({"token": token, "active": True}, {"_id": 0})
    if not link:
        raise HTTPException(status_code=404, detail="Link not found or has been revoked")

    # Check expiry
    if link.get("expires_at"):
        now = datetime.now(timezone.utc)
        expires = datetime.fromisoformat(link["expires_at"].replace("Z", "+00:00"))
        if now > expires:
            raise HTTPException(status_code=410, detail="This link has expired")

    # Check for emergency override — vitals turn off during active emergency
    emergency_active = link.get("emergency_override", False)
    if emergency_active:
        # Verify emergency is still actually active
        active_qr = await db["emergency_qr"].find_one({"active": True}, {"_id": 0})
        if not active_qr:
            # Emergency is over — clear the override
            await db["family_links"].update_one({"token": token}, {"$unset": {"emergency_override": 1}})
            emergency_active = False

    if emergency_active:
        # Check if patient has already arrived at hospital
        location_state = await db["emergency_location"].find_one(
            {"emergency_active": True}, {"_id": 0}, sort=[("timestamp", -1)]
        )
        hospital_arrived = location_state.get("hospital_arrived", False) if location_state else False
        lat = location_state.get("lat") if location_state else None
        lng = location_state.get("lng") if location_state else None
        nearest_hospital = location_state.get("nearest_hospital") if location_state else None
        distance_m = location_state.get("distance_to_hospital_m") if location_state else None

        if hospital_arrived:
            hospital_name = location_state.get("hospital_name") if location_state else None
            arrival_time = location_state.get("arrived_at") if location_state else None
            # Use the pre-built arrival message (with name) — generated at GPS-confirmed arrival
            stored_msg = location_state.get("arrival_message") if location_state else None
            # If no stored message yet (manual arrival), build it now from profile
            if not stored_msg:
                profile_doc = await db["MedicalProfile"].find_one({}, {"_id": 0})
                patient_name = profile_doc.get("full_name") if profile_doc else None
                if patient_name and hospital_name:
                    stored_msg = f"{patient_name} has made it to {hospital_name} now with professionally trained medical staff. Give some time for staff to diagnose before calling.\n\n— SORO Guardian"
                else:
                    stored_msg = f"Your loved one has made it to {hospital_name or 'the hospital'} now with professionally trained medical staff. Give some time for staff to diagnose before calling.\n\n— SORO Guardian"
            return {
                "label": link.get("label"),
                "status": {"level": "hospital", "message": "Arrived at hospital", "color": "blue"},
                "heart_rate": None, "vitals": None, "vitals_history": [],
                "baseline": None, "medications": [], "contacts": [],
                "share_heartbeat": False,
                "emergency_active": True,
                "hospital_arrived": True,
                "hospital_name": hospital_name,
                "arrival_time": arrival_time,
                "emergency_message": stored_msg,
                "location": {"lat": lat, "lng": lng} if lat and lng else None,
                "checked_at": datetime.now(timezone.utc).isoformat(),
            }

        return {
            "label": link.get("label"),
            "status": {"level": "red", "message": "Your loved one is being cared for", "color": "red"},
            "heart_rate": None, "vitals": None, "vitals_history": [],
            "baseline": None, "medications": [], "contacts": [],
            "share_heartbeat": False,
            "emergency_active": True,
            "hospital_arrived": False,
            "emergency_message": "SORO has been in touch. Please keep your phone on. Your loved one is being cared for.",
            "location": {"lat": lat, "lng": lng, "nearest_hospital": nearest_hospital, "distance_m": distance_m} if lat and lng else None,
            "last_updated": location_state.get("timestamp") if location_state else None,
            "checked_at": datetime.now(timezone.utc).isoformat(),
        }

    # Increment view count
    await db["family_links"].update_one({"token": token}, {"$inc": {"view_count": 1}, "$set": {"last_viewed": datetime.now(timezone.utc).isoformat()}})
    vitals = None
    heart_rate = None
    baseline = None
    vitals_history = []

    if link.get("share_vitals") or link.get("share_heartbeat") or link.get("share_baseline"):
        latest_vital = await db["VitalSign"].find_one({}, {"_id": 0}, sort=[("recorded_at", -1)])
        if latest_vital:
            vitals = latest_vital
            heart_rate = latest_vital.get("heart_rate") or latest_vital.get("pulse_rate")

        # Last 24 readings for trend
        vitals_history = await db["VitalSign"].find({}, {"_id": 0, "heart_rate": 1, "blood_pressure_systolic": 1, "blood_pressure_diastolic": 1, "oxygen_saturation": 1, "spo2": 1, "recorded_at": 1}).sort("recorded_at", -1).to_list(24)

    # Fetch baseline (personal normal ranges)
    if link.get("share_baseline"):
        profile_doc = await db["MedicalProfile"].find_one({}, {"_id": 0})
        if profile_doc:
            baseline = {
                "normal_hr_min": profile_doc.get("normal_hr_min"),
                "normal_hr_max": profile_doc.get("normal_hr_max"),
                "normal_bp_systolic": profile_doc.get("normal_bp_systolic"),
                "normal_bp_diastolic": profile_doc.get("normal_bp_diastolic"),
                "normal_spo2": profile_doc.get("normal_spo2"),
                "conditions": profile_doc.get("medical_conditions", []),
                "devices": profile_doc.get("implanted_devices", []),
                "full_name": profile_doc.get("full_name", ""),
            }

    # Determine overall status
    status = _calculate_status(heart_rate, baseline)

    # Build medications list (only critical/current)
    medications = []
    if link.get("share_medications"):
        meds = await db["Medication"].find({"is_active": True}, {"_id": 0}).to_list(50)
        medications = [{"name": m.get("name"), "dosage": m.get("dosage"), "frequency": m.get("frequency")} for m in meds]

    # Emergency contacts
    contacts = []
    if link.get("share_contacts"):
        contacts_docs = await db["EmergencyContact"].find({}, {"_id": 0}).to_list(5)
        contacts = [{"name": c.get("name"), "relationship": c.get("relationship"), "phone": c.get("phone_number")} for c in contacts_docs]

    return {
        "label": link.get("label"),
        "status": status,
        "heart_rate": heart_rate,
        "vitals": vitals if link.get("share_vitals") else None,
        "vitals_history": vitals_history if link.get("share_vitals") else [],
        "baseline": baseline if link.get("share_baseline") else None,
        "medications": medications,
        "contacts": contacts,
        "share_heartbeat": link.get("share_heartbeat", True),
        "last_updated": vitals.get("recorded_at") if vitals else None,
        "checked_at": datetime.now(timezone.utc).isoformat(),
    }

def _calculate_status(heart_rate, baseline):
    """Determine green/yellow/red status based on current HR vs baseline."""
    if not heart_rate:
        return {"level": "unknown", "message": "Waiting for data", "color": "gray"}

    hr = int(heart_rate)

    if baseline and baseline.get("normal_hr_min") and baseline.get("normal_hr_max"):
        normal_min = int(baseline["normal_hr_min"])
        normal_max = int(baseline["normal_hr_max"])
        if normal_min <= hr <= normal_max:
            return {"level": "green", "message": "Heart rate in normal range", "color": "green"}
        elif hr < normal_min - 20 or hr > normal_max + 40:
            return {"level": "red", "message": f"Heart rate significantly outside normal ({hr} BPM)", "color": "red"}
        else:
            return {"level": "yellow", "message": f"Heart rate outside normal range ({hr} BPM)", "color": "yellow"}

    # No baseline — use general thresholds
    if 50 <= hr <= 110:
        return {"level": "green", "message": "Heart rate in normal range", "color": "green"}
    elif hr > 150 or hr < 40:
        return {"level": "red", "message": f"Heart rate significantly elevated ({hr} BPM)", "color": "red"}
    else:
        return {"level": "yellow", "message": f"Heart rate elevated ({hr} BPM)", "color": "yellow"}


# ─────────────────────────────────────────────────────────────────────────────
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
