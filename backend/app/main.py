from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from .agent import run_trailhead
from .state import new_conversation_id, get_history, save_history, end_conversation

app = FastAPI(title="Trailhead")

# Allow local frontend to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TrailheadRequest(BaseModel):
    text: str
    conversation_id: str | None = None
    messages: list[tuple[str, str]] | None = None

class TrailheadResponse(BaseModel):
    task: str
    step: str
    time: str
    note: str
    conversation_id: str
    messages: list[tuple[str, str]]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/trailhead", response_model=TrailheadResponse)
def trailhead(req: TrailheadRequest):
    convo_id = req.conversation_id or new_conversation_id()
    history = get_history(req.conversation_id)
    result = run_trailhead(req.text, history)
    save_history(convo_id, result["messages"])
    return {**result, "conversation_id": convo_id}


class FollowUpRequest(BaseModel):
    conversation_id: str
    text: str


@app.post("/followup", response_model=TrailheadResponse)
def followup(req: FollowUpRequest):
    history = get_history(req.conversation_id)
    result = run_trailhead(req.text, history)
    save_history(req.conversation_id, result["messages"])
    return {**result, "conversation_id": req.conversation_id}


class EndConversationRequest(BaseModel):
    conversation_id: str


@app.post("/end")
def end(req: EndConversationRequest):
    end_conversation(req.conversation_id)
    return {"ended": True}
