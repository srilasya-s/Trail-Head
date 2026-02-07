import re

FORBIDDEN_TASK_VERBS = [
    "read", "write", "learn", "study", "plan",
    "identify", "start", "think", "decide"
]

def is_valid_task(task: str) -> bool:
    task_lower = task.lower()
    if "..." in task_lower:
        return False
    for verb in FORBIDDEN_TASK_VERBS:
        if task_lower.startswith(verb):
            return False
    return True
