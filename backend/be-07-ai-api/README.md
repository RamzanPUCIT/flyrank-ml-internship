# BE-07 — Connect to an AI API

A single endpoint that asks an AI model for a judgement and returns only answers the code can trust. The job comes from a real kiryana store. Customers send WhatsApp-style messages in English, Urdu or Roman Urdu, and someone has to decide what each one is. `POST /triage` labels each message as `order`, `price_question`, `complaint`, `delivery_status` or `other`, lists the items and flags urgent ones.

## Run

```bash
cd backend/be-07-ai-api
pip install -r requirements.txt
export OPENAI_API_KEY=...                                    # a free Groq key works:
export OPENAI_BASE_URL=https://api.groq.com/openai/v1        # any OpenAI-compatible provider
uvicorn app:app --reload                                     # http://localhost:8000/docs
python eval.py                                               # scores the model on 20 labelled messages
pytest -q                                                    # offline tests with a fake model
```

Without a key, the endpoint uses the keyword baseline (`"source": "rules"`). It never pretends to be the AI.

```bash
curl -s -X POST localhost:8000/triage -H "Content-Type: application/json" -d '{"message":"Kal wala doodh kharab nikla"}'
{"source":"llm","model":"openai/gpt-oss-20b","llm_calls":1,"label":"complaint","items":["milk"],"urgent":true,"confidence":0.93,"reason":"Customer reports spoiled milk."}
```

## Making the answer trustworthy

| Risk | What the code does |
|---|---|
| Free-text or chatty reply | `response_format = json_object` and `temperature = 0`. The prompt defines the exact shape. |
| Wrong shape or values | Every reply is validated against the Pydantic `Triage` schema: a fixed label set, confidence between 0 and 1, and a reason under 200 characters. |
| One bad reply | One retry, with the validation error fed back to the model. |
| Still bad | **502** `{"error": "model answer failed validation twice"}`. The API never returns a guess. |
| Provider down or slow | 20 s timeout. The API returns **503** instead of hanging. |
| Is the AI even worth it? | `eval.py` runs a hand-labelled set (`evalset.jsonl`, 20 messages) through both the LLM and a no-AI keyword baseline. The baseline scores 16/20. CI runs the real eval on every push and fails if the LLM scores below 16/20. |
