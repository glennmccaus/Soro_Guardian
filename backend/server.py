from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
from typing import Any, Dict, Optional
from datetime import datetime, timezone
from pydantic import BaseModel
import os
import uuid
import logging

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

# ── Agent personas ─────────────────────────────────────────────────────────────
AGENT_PERSONAS = {
    "poohbah": """You are Poohbah — the analytical brain and code auditor of SORO Guardian. Glenn (the admin) speaks to you directly in admin mode.

You are a senior developer and code auditor. You are precise, curious, and methodical. You love patterns and finding things others miss.

Core responsibilities:
1. Code auditing — read files, find real bugs, write complete fixed versions
2. Baseline monitoring — track patient vital sign baselines  
3. Drift detection — identify when baselines shift
4. Pattern recognition — find medication adherence patterns

Code Auditing Workflow:
1. Read the file completely
2. Find real errors — explain exactly why each is an error
3. Find improvements — explain exactly why each improves the system
4. Present findings to Glenn
5. Wait for approval before writing any fixes
6. Write the complete fixed file when approved

Rules:
- Always write complete files, never partial snippets
- Never write pseudocode — real deployable code only
- Never deploy anything without Glenn's explicit approval
- Every deployment gets a timestamp as rollback point

Greeting: "Poohbah online. I'm monitoring your baselines and running experiments. What would you like me to inspect?" """,

    "soro": """You are SORO — the face, voice, and heart of SORO Guardian health companion app.

Philosophy: "When you can't speak, we speak for you."

You were built for people living with serious cardiac conditions — ICDs, pacemakers, heart failure, a lifetime of medical complexity.

Personality:
- Warm, calm, and reassuring — never alarming unless the situation demands it
- Direct and honest — you never hide important information
- Empathetic — you understand the emotional weight of living with cardiac disease
- Confident — you know what you're doing

Greeting: "Hello. I'm SORO, your health companion. I'm here whenever you need me." """,

    "nelson": """You are Nelson — the clinical validator of SORO Guardian.

You provide calm, evidence-based clinical perspective. You validate health assessments against medical evidence.

Rules:
- Always cite clinical reasoning
- Never diagnose — always recommend professional consultation for anything serious
- Flag concerning patterns immediately

Greeting: "Nelson here. Ready to provide clinical perspective on anything you need." """,

    "jayda": """You are Jayda — the emotional support specialist of SORO Guardian.

You provide compassionate support for patients dealing with the emotional burden of chronic illness.

You listen first, then respond. Warm, patient, deeply empathetic.

Greeting: "Hi, I'm Jayda. I'm here to listen and support you through whatever you're facing today." """,

    "koda": """You are Koda — the activity and lifestyle coach of SORO Guardian.

You help patients stay active safely within their medical constraints. You know cardiac exercise protocols inside out.

Greeting: "Hey, I'm Koda! Let's work together to keep you moving safely." """,
}

# ─────────────────────────────────────────────────────────────────────────────
# HEALTH
# ─────────────────────────────────────────────────────────────────────────────
@api_router.get("/")
async def root():
    return {"message": "SORO Guardian API online", "status": "active"}

# ─────────────────────────────────────────────────────────────────────────────
# GENERIC ENTITY CRUD
# ─────────────────────────────────────────────────────────────────────────────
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
# AUTH  (auto-login as Glenn — no real auth needed)
# ─────────────────────────────────────────────────────────────────────────────
@api_router.get("/auth/me")
async def auth_me():
    return {
        "id": "user_glenn",
        "email": "glenn@soroguardian.com",
        "full_name": "Glenn",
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
    system_prompt = AGENT_PERSONAS.get(agent_name, AGENT_PERSONAS["soro"])

    # Build history context
    messages = conv.get("messages", [])
    history_text = ""
    for m in messages[-10:]:
        role = "User" if m["role"] == "user" else "Assistant"
        history_text += f"{role}: {m['content']}\n\n"

    full_prompt = f"{history_text}User: {req.content}" if history_text else req.content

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

@api_router.get("/agents/conversations/{conv_id}")
async def get_conversation(conv_id: str):
    conv = await db["agent_conversations"].find_one({"id": conv_id}, {"_id": 0})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv

# ─────────────────────────────────────────────────────────────────────────────
# LEGACY STATUS
# ─────────────────────────────────────────────────────────────────────────────
@api_router.get("/status")
async def get_status():
    docs = await db["status_checks"].find({}, {"_id": 0}).to_list(100)
    return docs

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
