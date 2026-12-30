#!/usr/bin/env python3
"""Step 1d (Mac, CPU only). v5 (研發部 2026-12-29): MORE input files on top of 1c, so the 8-card ladder has enough
files without using any document twice.

  inputs/longtext/L<t><S|M|L>_5nn.json   長文本 session from DuReader 2.0 (search + zhidao): the real question and ITS
                                         OWN retrieved documents (搜尋結果) as 文件1; 換條件 = the next retrieved
                                         documents of the SAME question (relevant, not random); 換話題 = another real
                                         DuReader question with its own documents. Same 8-turn layout as 1c.
  inputs/longtext_single/4K_nnn.json     A0 (①): one real question + its own retrieved documents, cut at sentence ends
                                         so the full input is 3,800-4,096 tokens on the largest of the 3 tokenizers.
                                         NO padding, no unrelated text.
  inputs/tool/T1_1nnn.json, T4_1nnn.json BFCL v4 single-turn sets (simple / multiple / parallel / parallel_multiple /
                                         live_simple / live_parallel* / live_relevance -> 單步查詢; irrelevance /
                                         live_irrelevance -> 沒有對的工具), one request each.
Every item (question, document, BFCL task) is used by ONE file only, also against the files 1c already wrote
(question text, 13-gram document overlap > 0.3, sha256, same first request). Appends to inputs/manifest.csv and
writes inputs/supply_extra.json.
usage: build_inputs_longtext_sessions_extra.py <dureader2 dir> <bfcl_eval parent dir> <inputs dir>   env N_SESS (default 1600), N_A0 (400)
"""
import json, os, re, sys, glob, csv, random, hashlib, html
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import count_tokens_on_cpu as cpu_tok

DU, BFCL_PARENT, OUT = sys.argv[1:4]
N_SESS, N_A0 = int(os.environ.get("N_SESS", "1600")), int(os.environ.get("N_A0", "400"))
# second pass (v5, 12/29): OFF picks other lines of DuReader, ID_BASE avoids file-name clashes, NO_TOOL skips section 4
OFF, ID_BASE, NO_TOOL = int(os.environ.get("OFF", "0")), int(os.environ.get("ID_BASE", "500")), os.environ.get("NO_TOOL") == "1"
SUPPLY = os.environ.get("SUPPLY", "supply_extra.json")
random.seed(202612295)
M3 = "ABC"
RAG_SYS = "你是企業內部的知識助理。只根據使用者提供的文件回答問題；條列重點，並在每一點後面註明出處文件編號，例如［文件2］。文件裡沒有的內容請直接說明找不到。"
TOOL_SYS = "你是企業內部的作業助理。請依使用者的要求，呼叫下面提供的工具完成任務；需要多個步驟時逐步呼叫，完成後用一段話說明結果。缺少必要資訊時先向使用者確認；沒有合適的工具時直接說明做不到。"
BINS = {"短": (1024, 2048), "中": (2048, 4096), "長": (4096, 8192)}
TYPES = ["操作步驟", "故障排除", "規格數字", "條件判斷", "紀錄整理"]
TCODE = {"操作步驟": "L1", "故障排除": "L2", "規格數字": "L3", "條件判斷": "L4", "紀錄整理": "L5"}
LCODE = {"短": "S", "中": "M", "長": "L"}
MODES = ["初問", "追問細節", "換條件", "要求整理", "換話題", "追問細節", "換條件", "要求整理"]
A0_LO, A0_HI = 3800, 4096

src_1c = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "build_inputs_first_set_all_kinds.py"), encoding="utf-8").read()
FOLLOW = eval(src_1c.split("FOLLOW = ", 1)[1].split("\n}\n", 1)[0] + "\n}")          # the same templates as 1c
classify_src = src_1c.split("def classify(q, src):", 1)[1].split("\nitems = []", 1)[0]
exec("def classify(q, src):" + classify_src)

def sha(x):
    return hashlib.sha256((x if isinstance(x, str) else json.dumps(x, ensure_ascii=False, sort_keys=True)).encode()).hexdigest()
def sents(text):
    return [s for s in re.split(r"(?<=[。！？!?\n；;])", text) if s]

# ---------------------------------------------------------------- repeat guard (also against 1c's files)
SH = {}                                    # shingle -> owner id
def shingles(t, k=13):
    t = re.sub(r"\s", "", t)[:4000]
    return {hash(t[i:i + k]) for i in range(0, max(0, len(t) - k), 11)}
def overlaps(s, thr=0.3):
    hits = {}
    for x in s:
        o = SH.get(x)
        if o is not None: hits[o] = hits.get(o, 0) + 1
    return any(v / max(1, len(s)) > thr for v in hits.values())
def own(s, oid):
    for x in s: SH.setdefault(x, oid)
seen_q, seen_sha = set(), set()
man_path = os.path.join(OUT, "manifest.csv")
old_rows = list(csv.DictReader(open(man_path, encoding="utf-8")))
seen_sha.update(r["sha256"] for r in old_rows)
for p in glob.glob(os.path.join(OUT, "longtext", "*.json")) + glob.glob(os.path.join(OUT, "longtext_single", "*.json")) + glob.glob(os.path.join(OUT, "retired*", "*.json")):
    f = json.load(open(p, encoding="utf-8"))
    for t in f.get("turns", []):
        if t.get("question_src") == "real": seen_q.add(t["question"])
        if t.get("doc"): own(shingles(t["doc"]), p)
    for m in f.get("messages", []):
        if m["role"] == "user": own(shingles(m["content"]), p)

# ---------------------------------------------------------------- 1. DuReader 2.0 items
TAG = re.compile(r"<[^>]+>")
def clean(p):
    p = html.unescape(TAG.sub("", p)).replace("\u3000", " ")
    p = re.sub(r"[ \t\xa0]+", " ", p).strip()
    return p
def read_items(path, every, cap):
    out = []
    with open(path, encoding="utf-8") as fh:
        for i, line in enumerate(fh):
            if i % every != OFF: continue
            try: d = json.loads(line)
            except Exception: continue
            docs = []
            for j, doc in enumerate(d.get("documents", [])):
                ps = [clean(p) for p in doc.get("paragraphs", [])]
                ps = [p for p in ps if len(p) >= 15 and "百度经验:jingyan" not in p]
                if not ps: continue
                docs.append(f"【搜尋結果{len(docs) + 1}】{clean(doc.get('title', ''))}\n" + "\n".join(ps))
            q = d.get("question", "").strip()
            if len(docs) < 2 or not q: continue
            out.append(dict(src=os.path.basename(path).split(".")[0], qid=str(d.get("question_id", i)), q=q, docs=docs,
                            answers=[clean(a) for a in d.get("answers", []) if a]))
            if len(out) >= cap: break
    return out
EVERY = int(os.environ.get("EVERY", "25"))
CAP = int(os.environ.get("CAP", "9000"))
raw = []
for name in ["search.json", "zhidao.json"]:
    p = os.path.join(DU, name)
    if os.path.exists(p): raw += read_items(p, EVERY, CAP)
items, dropped = [], 0
for it in raw:
    s = shingles("".join(it["docs"]))
    if it["q"] in seen_q or overlaps(s): dropped += 1; continue
    seen_q.add(it["q"]); own(s, it["src"] + ":" + it["qid"])
    it["type"] = classify(it["q"], it["src"]); items.append(it)
random.shuffle(items)
print(f"DuReader items read {len(raw)}, kept {len(items)}, dropped as repeats {dropped}", file=sys.stderr)

OVH = {m: cpu_tok.ntok(m, [{"role": "system", "content": RAG_SYS}, {"role": "user", "content": "［文件1］\n\n\n問題："}]) for m in M3}
def approx(m, doc, q): return OVH[m] + cpu_tok.ntext(m, doc + q)
def first_msgs(doc, q): return [{"role": "system", "content": RAG_SYS}, {"role": "user", "content": f"［文件1］\n{doc}\n\n問題：{q}"}]

def fit(it, lo, hi):
    """Whole retrieved documents first, the last one cut at a sentence end, so the first-turn prompt is in [lo, hi]
    for all three tokenizers. Returns (doc, rest_docs, tokens) or None."""
    docs = it["docs"]; acc = []
    for j, d in enumerate(docs):
        cand = "\n\n".join(acc + [d])
        if max(approx(m, cand, it["q"]) for m in M3) <= hi * 0.97:
            acc.append(d); continue
        ss = sents(d); a, b = 0, len(ss)
        while a < b:
            mid = (a + b + 1) // 2
            if max(approx(m, "\n\n".join(acc + ["".join(ss[:mid])]), it["q"]) for m in M3) <= hi * 0.97: a = mid
            else: b = mid - 1
        tail = "".join(ss[a:]).strip()
        if a: acc.append("".join(ss[:a]).strip())
        rest = ([tail] if len(tail) >= 200 else []) + docs[j + 1:]
        break
    else:
        rest = []
    doc = "\n\n".join(acc)
    n = {m: cpu_tok.ntok(m, first_msgs(doc, it["q"])) for m in M3}
    if max(n.values()) > hi or min(n.values()) < lo: return None
    return doc, rest, n

def passage(rest):
    out = ""
    for s in sents("\n".join(rest)):
        out += s
        if len(out) >= 900: break
    out = out[:1200]                                  # a source paragraph without sentence ends: hard cap
    return out.strip() if len(out.strip()) >= 200 else None

# ---------------------------------------------------------------- 2. A0 one-shot 4K (taken first, from the longest items)
os.makedirs(os.path.join(OUT, "longtext_single"), exist_ok=True)
used = set(); a0 = []
def a0_file(it, k):
    docs = it["docs"]; acc = []
    def mm(ds):
        body = "".join(f"［文件{i + 1}］\n{d}\n\n" for i, d in enumerate(ds))
        return [{"role": "system", "content": RAG_SYS}, {"role": "user", "content": body + "問題：" + it["q"]}]
    def cnt(ds): return max(cpu_tok.ntok(m, mm(ds)) for m in M3)
    for d in docs:
        if cnt(acc + [d]) <= A0_HI: acc.append(d); continue
        ss = sents(d); a, b = 0, len(ss)
        while a < b:
            mid = (a + b + 1) // 2
            if cnt(acc + ["".join(ss[:mid])]) <= A0_HI: a = mid
            else: b = mid - 1
        if a: acc.append("".join(ss[:a]).strip())
        break
    m_ = mm(acc); n = {m: cpu_tok.ntok(m, m_) for m in M3}
    if not (A0_LO <= max(n.values()) <= A0_HI): return None
    return dict(id=f"4K_{k:03d}", kind="longtext_single", type=it["type"] or "其他", length="4K", system=RAG_SYS,
                source=f"dureader2-{it['src']}:{it['qid']}", padding_sources=[], messages=m_, tools=None, tokens=n,
                sha256=sha([m_, None]), note="A0：真實題目＋它自己的搜尋結果，句尾切到 3,800-4,096 token，不補任何不相關文字。")
long_first = sorted(items, key=lambda it: -sum(len(d) for d in it["docs"]))
for it in long_first:
    if len(a0) >= N_A0: break
    if sum(len(d) for d in it["docs"]) < 4500: break
    f = a0_file(it, len(a0) + 1)
    if f and f["sha256"] not in seen_sha: a0.append(f); used.add(id(it)); seen_sha.add(f["sha256"])

# ---------------------------------------------------------------- 3. sessions
def unused(pool): return [it for it in pool if id(it) not in used]
by_type = {t: [it for it in items if it["type"] == t] for t in TYPES}
others = [it for it in items if it["type"] is None]
counter = {(t, b): 0 for t in TYPES for b in BINS}
sessions = []
def turn_doc(it, bin_):
    f = fit(it, *BINS[bin_])
    if not f: return None
    doc, rest, n = f
    rp = passage(rest)
    if not rp: return None
    return dict(doc=doc, rest=rp, n=n)
no_fit = set()
def take_switch(bin_, ty):
    pools = [others] + [by_type[t] for t in sorted([t for t in TYPES if t != ty], key=lambda t: -len(unused(by_type[t])))]
    for pool in pools:
        tried = 0
        for it in unused(pool):
            if (id(it), bin_) in no_fit: continue
            tried += 1
            if tried > 60: break
            b = turn_doc(it, bin_)
            if b: used.add(id(it)); return it, b
            no_fit.add((id(it), bin_))
    return None, None
def make(it, bin_, b, k):
    ty = it["type"]; sw_it, sw = take_switch(bin_, ty)
    if not sw_it: return None
    turns, cur = [], (b["rest"], f"dureader2-{it['src']}:{it['qid']}(其他搜尋結果)", ty)
    vi = 0
    for mode in MODES:
        if mode == "初問":
            turns.append(dict(mode=mode, question=it["q"], retrieval="new_doc", doc=b["doc"], question_src="real", tokens_doc=b["n"]))
        elif mode == "換話題":
            cur = (sw["rest"], f"dureader2-{sw_it['src']}:{sw_it['qid']}(其他搜尋結果)", sw_it["type"] or ty)
            turns.append(dict(mode=mode, question=sw_it["q"], retrieval="new_doc", doc=sw["doc"], question_src="real",
                              doc_src=f"dureader2-{sw_it['src']}:{sw_it['qid']}"))
        else:
            tpl = FOLLOW[cur[2]][mode][vi % 2]
            if mode == "追問細節": turns.append(dict(mode=mode, question=tpl, retrieval="same_doc", question_src="template"))
            elif mode == "換條件": turns.append(dict(mode=mode, question=tpl, retrieval="new_passage", doc=cur[0], doc_src=cur[1], question_src="template"))
            else: turns.append(dict(mode=mode, question=tpl, retrieval="none", question_src="template"))
        if mode == "要求整理": vi += 1
    f = dict(id=f"{TCODE[ty]}{LCODE[bin_]}_{ID_BASE + k:03d}", kind="longtext", type=ty, length=bin_, length_range=list(BINS[bin_]),
             system=RAG_SYS, source=f"dureader2-{it['src']}:{it['qid']}", switch_source=f"dureader2-{sw_it['src']}:{sw_it['qid']}",
             turns=turns, first_turn_tokens=b["n"],
             note="長文本 8 輪（DuReader 2.0）：第 1 輪和換話題是真實題目＋它自己的搜尋結果；換條件是同一題的其他搜尋結果；其餘追問句是研發部模板。")
    f["sha256"] = sha([f["system"], [(t["question"], t.get("doc", "")) for t in turns]])
    return f
progress = True
while progress and len(sessions) < N_SESS:
    progress = False
    for ty in TYPES:
        pool = unused(by_type[ty])
        if not pool or len(sessions) >= N_SESS: continue
        it = pool[0]; used.add(id(it)); progress = True
        for b_ in sorted(BINS, key=lambda b: counter[(ty, b)]):
            if (id(it), b_) in no_fit: continue
            b = turn_doc(it, b_)
            if not b: no_fit.add((id(it), b_)); continue
            f = make(it, b_, b, counter[(ty, b_)] + 1)
            if f and f["sha256"] not in seen_sha:
                counter[(ty, b_)] += 1; sessions.append(f); seen_sha.add(f["sha256"])
            break
    if len(sessions) % 100 == 0: print(f"sessions {len(sessions)}", file=sys.stderr)

# ---------------------------------------------------------------- 4. BFCL v4 single-turn sets
P = os.path.join(BFCL_PARENT, "bfcl_eval", "data")
def jl(p): return [json.loads(l) for l in open(p, encoding="utf-8")]
def to_schema(x):
    if isinstance(x, dict):
        y = {k: to_schema(v) for k, v in x.items() if k != "response"}
        t = y.get("type")
        if isinstance(t, str): y["type"] = {"dict": "object", "float": "number", "tuple": "array", "any": "string"}.get(t, t)
        return y
    return [to_schema(v) for v in x] if isinstance(x, list) else x
def tool_of(f):
    return {"type": "function", "function": {"name": f["name"], "description": f["description"], "parameters": to_schema(f["parameters"])}}
def fkey(names, user): return sha([sorted(names), user])
first_seen = set()
for p in glob.glob(os.path.join(OUT, "tool", "*.json")):
    f = json.load(open(p, encoding="utf-8"))
    first_seen.add(fkey([t["function"]["name"] for t in f["tools"]], f["turns"][0]["user"]))
SETS = {"simple_python": "單步查詢", "multiple": "單步查詢", "parallel": "單步查詢", "parallel_multiple": "單步查詢",
        "live_simple": "單步查詢", "live_parallel": "單步查詢", "live_parallel_multiple": "單步查詢", "live_relevance": "單步查詢",
        "irrelevance": "沒有對的工具", "live_irrelevance": "沒有對的工具"}
tool_extra, kc, tdup = [], {"單步查詢": 0, "沒有對的工具": 0}, 0
for s, ty in ({} if NO_TOOL else SETS).items():
    for t in jl(os.path.join(P, f"BFCL_v4_{s}.json")):
        q0 = t["question"][0]
        if not all(m["role"] == "user" for m in q0): continue
        user = [{"role": "user", "content": m["content"]} for m in q0]
        tools = [tool_of(f) for f in t["function"]]
        k_ = fkey([x["function"]["name"] for x in tools], user)
        if k_ in first_seen: tdup += 1; continue
        first_seen.add(k_)
        kc[ty] += 1; code = "T1" if ty == "單步查詢" else "T4"
        item = dict(id=f"{code}_{1000 + kc[ty]}", kind="tool", type=ty, bfcl_set=s, source=f"{s}:{t['id']}", system=TOOL_SYS,
                    tools=tools, tools_added_later={}, turns=[dict(user=user, add_tools=[], gt_tool_calls=[], tool_results=[])])
        item["sha256"] = sha([item["system"], item["tools"], item["turns"]])
        if item["sha256"] in seen_sha: tdup += 1; continue
        seen_sha.add(item["sha256"]); tool_extra.append(item)

# ---------------------------------------------------------------- 5. write + manifest
rows = []
def write(sub, f, tokens, src):
    json.dump(f, open(os.path.join(OUT, sub, f["id"] + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    rows.append(dict(file=f"{sub}/{f['id']}.json", kind=f["kind"], type=f["type"], length=f.get("length", ""),
                     tokens_A=tokens.get("A", ""), tokens_B=tokens.get("B", ""), tokens_C=tokens.get("C", ""),
                     turns=len(f.get("turns", [])) or 1, sha256=f["sha256"], source=src))
for f in a0: write("longtext_single", f, f["tokens"], f["source"])
for f in sessions: write("longtext", f, f["first_turn_tokens"], f["source"] + " | 換話題 " + f["switch_source"])
for f in tool_extra:
    ntk = {m: cpu_tok.ntok(m, [{"role": "system", "content": f["system"]}] + f["turns"][0]["user"], f["tools"]) for m in M3}
    write("tool", f, ntk, f["source"])
srcs = [r["source"] for r in old_rows] + [r["source"] for r in rows]
with open(man_path, "a", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=list(old_rows[0].keys())); w.writerows(rows)
supply = {"dureader2_items_read": len(raw), "dureader2_items_kept": len(items), "dureader2_dropped_repeats": dropped,
          "A0_4K": len(a0), "longtext_sessions_dureader2": {f"{t}/{b}": counter[(t, b)] for t in TYPES for b in BINS},
          "longtext_sessions_dureader2_total": len(sessions), "dureader2_items_used": len(used),
          "tool_extra": kc, "tool_extra_same_first_request_dropped": tdup}
json.dump(supply, open(os.path.join(OUT, SUPPLY), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(supply, ensure_ascii=False, indent=1))
