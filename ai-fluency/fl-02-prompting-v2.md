# FL-02 v2: Prompting Fundamentals on a Real Task — iteration log

**Task (target task #1 from my FL-01 audit, [06-ai-workflow-audit.md](06-ai-workflow-audit.md)):** summarize a research paper for my M.Phil reading.
Success = 5-line summary, under 10 minutes, and every claim checkable against the paper.
**Input used for every version:** my own FlyRank ML paper ([ramzanpucit.github.io/flyrank-ml-internship](https://ramzanpucit.github.io/flyrank-ml-internship/), full text pasted).
**Model:** Claude (Opus 5.5) for V0–V5. The final prompt was also run in ChatGPT (free web app, 2 Dec 2026). Outputs are shortened where marked "…".

---

## V0 — naive one-liner (what I used before this track)

> Summarize this paper. {paper}

**Output (Claude):**
> This paper explores how to prioritize content pages for refreshing on websites. The authors rank over 18,000 pages using a simple rule and machine learning models, finding that the simple rule performs as well as or better than the models. The study highlights the importance of transparency and discusses several limitations…

**Note:** Readable but useless for my purpose. It has one number and no baseline, no validation method, and "performs as well as or better" is vaguer than the paper's 0.81 vs 0.63. I can't check a claim in under 10 minutes because nothing points to a section.

## V1 — + role assignment

> You are a research assistant for an M.Phil student in AI. Summarize this paper. {paper}

**Output:**
> **Research question:** Which pages should editors refresh first? **Approach:** A three-signal rule (young page, weak CTR, earlier demand) vs. Logistic Regression and Random Forest, evaluated on client-held-out folds. **Key finding:** The rule reaches precision@50 ≈ 0.81 vs. a 0.63 base rate… **Relevance:** Useful example of honest baselines in applied ML…

**Note:** The role alone changed the vocabulary. It now names the validation scheme ("client-held-out folds") and gives the number next to its base rate, because a "research assistant" reports evidence. It also added an unasked "Relevance" paragraph, and it got longer, not shorter.

## V2 — + context and motivation

> You are a research assistant for an M.Phil student in AI. **He reads papers to decide whether to cite them or reuse a method, and he must check every claim against the PDF in under 10 minutes, so every number you give must be traceable.** Summarize this paper. {paper}

**Output:**
> …The rule reaches precision@50 0.81 (Section 4) against a base rate of 0.63 (Abstract); Logistic Regression 0.75, Random Forest 0.80… Validation uses GroupKFold(5) by client (Section 3)… Note: the base rate is 0.63 in the Abstract but 0.62 in Section 3…

**Note:** The biggest single jump. Once it knew *why* (cite / reuse, 10-minute check), it attached section references to numbers without being told to. It also spotted the 0.63 vs 0.62 base-rate mismatch on its own. Still free-form prose, so every summary looks different.

## V3 — + few-shot example

Same as V2, plus one example summary of a *different, made-up* paper in the five-line shape I want (Question / Data / Method / Result / Limitation).

**Output:**
> Question: Which pages should an editor refresh first, ranked by risk of a demand drop?
> Data: 18,010 pages, 30 anonymized client sites; inputs from days 31–60, outcome from days 1–30.
> Method: Three-signal hand-written rule vs. Logistic Regression and Random Forest; GroupKFold(5) by client.
> Result: Rule precision@50 0.81 vs. base rate 0.63.
> Limitation: Single snapshot; no causal claim that a refresh recovers traffic.

**Note:** The example did more than any instruction. It copied the shape exactly, cut the "Relevance" padding, and the Result line now pairs a number with its baseline because the example did. Side effect: it dropped the section references from V2. The example had none, so the model treated them as optional.

## V4 — + explicit output structure

Same as V3, but the format is spelled out as a template with the rule for each line (`Result: <main number next to its baseline>` and so on) and "exactly five lines".

**Output:**
> Question: Which content pages should an editor review first for a refresh?
> Data: 18,010 pages from 30 anonymized client sites (starter release: 30,000 pages, 32 clients); earlier-window inputs, latest-30-day outcome.
> Method: Hand-written three-signal rule vs. Logistic Regression and Random Forest; GroupKFold(5) by client.
> Result: Rule precision@50 0.81 vs. base rate 0.63 (LR 0.75, RF 0.80).
> Limitation: One snapshot with no calendar-time test; findings directional, no causal claim.

**Note:** Line-level rules fixed the gaps the example left open. The Data line now holds size **and** source, and the Result line includes the competing models. But it silently joined 18,010 and 30,000 into one story. The paper never says the exclusions turn 30,000 into 18,010, so that is an inference I would have to catch myself.

## V5 — + step decomposition (final)

> Work in three steps. **Step 1 – Extract** every number with its section, copied exactly. **Step 2 – Summarize** in the five-line format using only Step 1 facts. **Step 3 – Check:** list any statement not directly supported by the text, or "none".

**Output (Claude, Step 2–3):**
> Question: Which content pages should an editor review first for a refresh, ranked by risk of a demand drop?
> Data: 18,010 pages from 30 anonymized client sites, drawn from a 30,000-page / 32-client starter release; inputs days 31–60, outcome days 1–30.
> Method: Hand-written three-signal rule vs. Logistic Regression and Random Forest; GroupKFold(5) by client, so every score is on unseen sites.
> Result: Rule precision@50 0.81 vs. base rate 0.63 (Logistic Regression 0.75, Random Forest 0.80).
> Limitation: One snapshot with no calendar-time test (a 30-day change can be seasonal); no causal claim that a refresh recovers traffic.
> **Check:** (1) "drawn from" is my inference. The paper gives both counts but does not state how 30,000 becomes 18,010. (2) Base rate is 0.63 in the Abstract and 0.62 in Section 3. Verify before citing.

**Note:** Making it extract first and audit itself last turned the hidden inference from V4 into an explicit flag. Now I only check two flagged items instead of re-reading the whole paper, which meets the 10-minute target. The cost is a longer total response (Step 1 list), which I skim.

---

## Cross-model comparison — final prompt on Claude vs. ChatGPT

| | Claude (Opus 5.5) | ChatGPT (free web app) |
| --- | --- | --- |
| Five-line format | Followed exactly | Followed exactly |
| Result line | 0.81 **vs. base rate 0.63**, models in brackets | 0.81 vs. the two models (0.75 / 0.80) plus a ROC-AUC comparison. The **base rate is missing**, although the template asked for "main number next to its baseline". |
| Step 1 extraction | Numbers only, with sections | More exhaustive, but padded with non-numbers ("Hundreds", "A few each week", "Three-signal"), which adds noise to a 10-minute check |
| Step 3 self-check | Flagged its own inference (30,000 → 18,010) and the 0.63 / 0.62 base-rate mismatch | Table that marked every line "directly supported" and concluded "No unsupported statements". It then raised the 18,010 / 30 vs. 30,000 / 32 difference as a separate "research note". |
| Tone | Terse, reads like notes | Polished, more headings, ends with advice on whether to cite |
| Failure point | Step 1 list is long to skim | Treated "the other models" as the baseline, and its self-check reported "none" while noticing a discrepancy elsewhere |

**Verdict for this task:** both are usable with this prompt. Claude's self-check was more honest about its own inference. ChatGPT surfaced the same dataset-size issue, but outside the check step, so I would read its research note too. The baseline instruction needs to be stricter (see the template), and the prompt, not the model choice, did most of the work: V0 → V5 changed the result far more than Claude → ChatGPT did.

---

## Final reusable template (no personal context)

```
You are a research assistant for a {role, e.g. graduate student} who reads papers to {decision the summary supports},
and must verify every claim against the source in under {N} minutes — so every number must be traceable.

Step 1 — Extract: list every NUMBER the paper reports with the section it appears in. Copy exactly; no rounding,
no new calculations, no non-numeric items.
Step 2 — Summarize in exactly five lines, using only Step 1 facts and the text:
Question: <one sentence>
Data: <size, source, split>
Method: <what is compared with what, and how it is validated>
Result: <main number> vs. <the paper's stated baseline or base rate — not just competing methods>
Limitation: <the authors' own main caveat>
Step 3 — Check: list every statement in Step 2 that is an inference or not directly stated, and any number that
appears with two different values in the paper. If there are none, write "none".

Example of the five-line format (made-up paper, format only):
Question: Can a pretrained ResNet-50 flag pneumonia on chest X-rays as well as radiologists?
Data: 112,120 frontal X-rays from one hospital; patient-level 70/10/20 split.
Method: Fine-tuned ResNet-50 vs. 4 radiologists; AUC on the held-out test set.
Result: AUC 0.84 vs. radiologist mean 0.81.
Limitation: Single hospital; no external validation.

Paper:
"""{paste text}"""
```

The template's changes from V5 came out of the comparison: "no non-numeric items" and "stated baseline or base rate, not just competing methods" fix ChatGPT's two failure points, and Step 3 now explicitly asks for numbers that appear with two values.

*Prepared with AI assistance (Claude), which the program allows. Claude's outputs for V0–V5 were produced in one working session rather than in six separate fresh chats, so later versions may carry some context from earlier ones. The ChatGPT output comes from a fresh chat that got only the final prompt.*
