"""BE-07: one endpoint that asks an AI model for a judgement and only returns answers it can trust.

The job: triage WhatsApp-style messages that customers send to a kiryana (grocery) store.
A person used to read each one and decide: is this an order, a price question, a complaint...?
Now the model decides, but every answer must pass a schema, or the API says so honestly.
"""
import json
import os
import re
from typing import Literal

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from openai import OpenAI
from pydantic import BaseModel, Field, ValidationError

Label = Literal["order", "price_question", "complaint", "delivery_status", "other"]


class MessageIn(BaseModel):
    message: str = Field(min_length=1, max_length=1000, examples=["2 kg cheeni aur 1 packet chai bhej dein"])


class Triage(BaseModel):
    """The contract: the model's answer must fit this exactly, or it is rejected."""
    label: Label
    items: list[str] = Field(default_factory=list, max_length=20)
    urgent: bool
    confidence: float = Field(ge=0, le=1)
    reason: str = Field(min_length=1, max_length=200)


SYSTEM = """You triage customer messages for a small grocery (kiryana) store in Pakistan.
Messages may be English, Urdu or Roman Urdu. Reply with ONE JSON object only, no other text:
{"label": one of "order" | "price_question" | "complaint" | "delivery_status" | "other",
 "items": [grocery items mentioned, lowercase English, [] if none],
 "urgent": true if the customer needs action today or is upset, else false,
 "confidence": number 0..1,
 "reason": one short sentence}
Rules: "order" = wants to buy or have items sent. "price_question" = asks a price or rate, not buying yet.
"complaint" = something was wrong (quality, wrong item, rude, overcharged). "delivery_status" = asks where an
existing order is. "other" = greetings, shop timings, anything else. If unsure, use "other" with low confidence."""

app = FastAPI(title="Kiryana Message Triage", version="1.0",
              description="POST /triage: an LLM labels a customer message; every answer is schema-checked.")
_client = None


def client() -> OpenAI:
    global _client
    if _client is None:
        _client = OpenAI(base_url=os.getenv("OPENAI_BASE_URL") or None, timeout=20, max_retries=1)
    return _client


def model_name() -> str:
    if os.getenv("LLM_MODEL"):
        return os.environ["LLM_MODEL"]
    ids = [m.id for m in client().models.list().data if not re.search(r"guard|whisper|tts|embed|orpheus", m.id)]
    for pat in ("gpt-oss-20b", "gpt-4o-mini", "llama-3.3-70b", "llama"):
        hit = next((i for i in ids if pat in i), None)
        if hit:
            os.environ["LLM_MODEL"] = hit
            return hit
    return ids[0]


def ask_llm(message: str, nudge: str = "") -> str:
    r = client().chat.completions.create(
        model=model_name(), temperature=0, max_tokens=300, response_format={"type": "json_object"},
        messages=[{"role": "system", "content": SYSTEM + nudge}, {"role": "user", "content": message}])
    return r.choices[0].message.content or ""


def rules_triage(message: str) -> Triage:
    """The no-AI baseline: keywords. The LLM has to beat this to be worth its cost."""
    m = message.lower()
    rules = [("complaint", r"kharab|kharaab|ganda|wrong|galat|ghalat|expired|zyada paise|rude|bad|complain"),
             ("delivery_status", r"kahan|kab tak|abhi tak|where is|not arrived|nahi aya|nahi aaya|status"),
             ("price_question", r"price|rate|kitne ka|kitne ki|kitna|qeemat|kya hai.*kg"),
             ("order", r"bhej|send|chahiye|de dein|order|deliver|ghar pe")]
    label = next((lab for lab, pat in rules if re.search(pat, m)), "other")
    return Triage(label=label, items=[], urgent=label == "complaint", confidence=0.5, reason="keyword rule")


def triage(message: str) -> tuple[Triage | None, str | None, int]:
    """Returns (answer, problem, llm_calls). One retry with the validation error fed back."""
    nudge, problem = "", None
    for attempt in (1, 2):
        raw = ask_llm(message, nudge)
        try:
            return Triage.model_validate(json.loads(raw)), None, attempt
        except (json.JSONDecodeError, ValidationError) as exc:
            problem = str(exc).splitlines()[0][:200]
            nudge = f"\nYour previous reply was rejected ({problem}). Return only valid JSON in the exact shape."
    return None, problem, 2


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/triage", summary="Label a customer message with an LLM",
          responses={502: {"content": {"application/json": {"example": {"error": "model answer failed validation twice"}}}}})
def triage_endpoint(body: MessageIn):
    if os.getenv("LLM_MODE") == "rules" or not os.getenv("OPENAI_API_KEY"):
        return {"source": "rules", **rules_triage(body.message).model_dump()}
    try:
        answer, problem, calls = triage(body.message)
    except Exception as exc:  # timeout, rate limit, provider down: say so, don't guess
        return JSONResponse(status_code=503, content={"error": f"AI provider unavailable: {exc.__class__.__name__}"})
    if answer is None:
        return JSONResponse(status_code=502, content={"error": "model answer failed validation twice", "detail": problem})
    return {"source": "llm", "model": model_name(), "llm_calls": calls, **answer.model_dump()}
