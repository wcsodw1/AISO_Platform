#!/usr/bin/env python3
"""Step 1 (Mac). Build the pool of REAL Chinese texts for the POC retest. Nothing is generated.

Source: LongBench (THUDM, public), Chinese subsets only.
  questions (real task + its real document): multifieldqa_zh (200), dureader (200),
                                             vcsum (200 real meeting transcripts, task: summarise the meeting)
  extra retrieved passages (real text, cut at sentence ends): lsht news, passage_retrieval_zh, dureader docs
Each request = 1 real question with its own document + extra real passages until it reaches the
input length (like a RAG system that retrieved several passages). Every question and every passage
is assigned to exactly ONE request in the whole test (all lengths, NP, rounds, models): no reuse.

Output: rag_pool.json = {"questions": [...], "passages": [...]}; run_one_test_cell.py takes them in order (each once).
"""
import json, re, hashlib, random, sys, os

SRC = sys.argv[1] if len(sys.argv) > 1 else "data"           # extracted LongBench data/ folder
OUT = sys.argv[2] if len(sys.argv) > 2 else "rag_pool.json"
LENS, NPS, ROUNDS, MODELS = [4096, 8192, 16384], [1, 3, 5], [1, 2, 3], ["A", "B", "C"]
OUTS = [512, 1024]                     # planned output 512, stress output 1,024 (Customize 1 使用情境, 12/29)
# characters of extra passages to reserve per request (Chinese ~1 token per 1-1.3 chars; the run step
# cuts to the exact token count with each model's own tokenizer, the unused rest is thrown away)
RESERVE = {4096: 6000, 8192: 12000, 16384: 24000}

def rows(name):
    return [json.loads(l) for l in open(os.path.join(SRC, name + ".jsonl"), encoding="utf-8")]

def sha(t):
    return hashlib.sha256(t.encode("utf-8")).hexdigest()

def sentences(text, target=800):
    """Cut a real text into passages of about `target` characters, only at sentence ends."""
    parts, cur = [], ""
    for s in re.split(r"(?<=[。！？!?\n])", text):
        cur += s
        if len(cur) >= target:
            parts.append(cur.strip()); cur = ""
    if len(cur.strip()) > 200:
        parts.append(cur.strip())
    return parts

questions = []
for r in rows("multifieldqa_zh"):
    questions.append(dict(src="multifieldqa_zh", qid=r["_id"], question=r["input"].strip(), doc=r["context"].strip()))
for r in rows("dureader"):
    # dureader context = several real web pages returned for a real search question; keep the first ~4,000 chars
    # as the question's own document, the rest of the pages go to the passage pool below
    doc = r["context"].strip()
    questions.append(dict(src="dureader", qid=r["_id"], question=r["input"].strip(), doc=doc[:4000], rest=doc[4000:]))

for r in rows("vcsum"):
    questions.append(dict(src="vcsum", qid=r["_id"], question="請閱讀上面的會議記錄，條列整理會議的重點、決議和待辦事項。", doc=r["context"].strip()))

passages = []
for q in questions:
    for p in sentences(q.pop("rest", "")):
        passages.append(dict(src="dureader", text=p))
for name in ["lsht", "passage_retrieval_zh"]:          # vcsum is used as questions, not as passages
    for r in rows(name):
        for p in sentences(r["context"]):
            passages.append(dict(src=name, text=p))

# drop exact duplicate texts so that no two requests can share any passage
seen, uniq = set(), []
for p in passages:
    h = sha(p["text"])
    if h not in seen:
        seen.add(h); p["pid"] = len(uniq); p["sha256"] = h; uniq.append(p)
passages = uniq
for q in questions:
    q["sha256"] = sha(q["doc"] + q["question"])

random.seed(20261229)
random.shuffle(questions); random.shuffle(passages)
# requests take questions and passages in order at run time (run_one_test_cell.py, cursor.json): each is used once
json.dump(dict(source="LongBench (THUDM) Chinese subsets", questions=questions, passages=passages),
          open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
print(f"questions {len(questions)}  passages {len(passages)}  -> {OUT}")
