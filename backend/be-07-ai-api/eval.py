"""Scores the LLM and the no-AI keyword baseline on 20 hand-labelled messages."""
import json
import sys
from collections import Counter

import app

rows = [json.loads(line) for line in open("evalset.jsonl", encoding="utf-8")]
use_llm = "--rules-only" not in sys.argv
score, calls, misses = Counter(), 0, []
for row in rows:
    base = app.rules_triage(row["message"]).label
    score["rules"] += base == row["label"]
    if use_llm:
        answer, problem, n = app.triage(row["message"])
        calls += n
        got = answer.label if answer else f"INVALID ({problem})"
        score["llm"] += got == row["label"]
        if got != row["label"]:
            misses.append(f"  {row['message']!r}: expected {row['label']}, llm said {got}")
print(f"messages: {len(rows)}")
print(f"keyword baseline accuracy: {score['rules']}/{len(rows)}")
if use_llm:
    print(f"llm accuracy ({app.model_name()}): {score['llm']}/{len(rows)}  · llm calls: {calls} (retries: {calls - len(rows)})")
    print("misses:\n" + ("\n".join(misses) or "  none"))
    sys.exit(0 if score["llm"] >= 16 else 1)
