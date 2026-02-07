from typing import Dict, List, Tuple
from uuid import uuid4

# Simple in-memory store for demo purposes
conversations: Dict[str, List[Tuple[str, str]]] = {}


def new_conversation_id() -> str:
    return uuid4().hex


def get_history(conversation_id: str | None) -> List[Tuple[str, str]]:
    if conversation_id and conversation_id in conversations:
        return conversations[conversation_id]
    return []


def save_history(conversation_id: str, messages: List[Tuple[str, str]]):
    conversations[conversation_id] = messages[-12:]  # cap history to last 12 turns


def end_conversation(conversation_id: str | None):
    if conversation_id and conversation_id in conversations:
        conversations.pop(conversation_id, None)
