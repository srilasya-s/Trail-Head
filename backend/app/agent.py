from typing import List, Tuple
from .llm import call_ollama
from .prompts import TRAILHEAD_SYSTEM_PROMPT


def infer_task_label(user_text: str) -> str:
    """
    Infer a short, safe task label from user input.
    This is deterministic on purpose (no LLM here).
    """
    text = user_text.lower()

    if any(word in text for word in ["study", "exam", "test", "homework"]):
        return "Studying"

    if any(word in text for word in ["clean", "mess", "room", "desk"]):
        return "Cleaning"

    if any(word in text for word in ["email", "reply", "message", "mail"]):
        return "Messages"

    if any(word in text for word in ["work", "project", "assignment"]):
        return "Work"

    return "Getting started"


def extract_step(llm_output: str) -> str:
    """
    Extract the steps from the LLM output.
    Collects up to three lines starting with Step; pads if short.
    """
    lines = []
    for line in llm_output.splitlines():
        stripped = line.strip()
        if stripped.lower().startswith("step"):
            # Remove leading label like "Step 1:" or "Step:"
            cleaned = stripped.split(":", 1)[-1].strip() if ":" in stripped else stripped[4:].strip()
            if cleaned:
                lines.append(cleaned)
        if len(lines) >= 3:
            break

    if len(lines) < 3:
        for line in llm_output.splitlines():
            stripped = line.strip()
            if stripped and stripped not in lines:
                lines.append(stripped)
            if len(lines) >= 3:
                break

    if len(lines) < 3:
        lines.extend(["Take a breath.", "Open your notes."][: 3 - len(lines)])

    if lines:
        return "\n".join(lines[:3])

    # Fallback: return first non-empty line
    for line in llm_output.splitlines():
        if line.strip():
            return line.strip()

    return "Open your notes."


def build_prompt(messages: List[Tuple[str, str]], user_text: str) -> str:
    """
    Build a simple chat-style prompt preserving short history.
    messages: list of (role, content)
    user_text: new user message
    """
    history = "\n".join(
        [f"{role.capitalize()}: {content}" for role, content in messages[-6:]]
    )
    return f"""
{TRAILHEAD_SYSTEM_PROMPT}

Conversation so far:
{history}

User says:
{user_text}
"""


def run_trailhead(user_text: str, messages: List[Tuple[str, str]] | None = None) -> dict:
    """
    Core Trailhead agent loop.
    The model ONLY generates the step.
    Everything else is controlled here.
    """
    messages = messages or []
    prompt = build_prompt(messages, user_text)

    llm_output = call_ollama(prompt)
    step = extract_step(llm_output)

    return {
        "task": infer_task_label(user_text),
        "step": step,
        "time": "10 minutes",
        "note": "You can stop when the timer ends.",
        "messages": messages + [("user", user_text), ("assistant", step)],
    }
