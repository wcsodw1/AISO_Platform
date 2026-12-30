#!/usr/bin/env python3
"""Step 1e (Mac, CPU only). v5 one-shot TOOL files (replaces inputs/tool_single/ of 1c).
  B0  tool_single/4K_nnn   real BFCL task histories (their tool calls + real simulator results, whole tasks only) +
                           a new real user request (BFCL live_multiple), <= 4,096 tokens on all 3 tokenizers. No documents.
  B2  tool_single/32K_nnn  壓力級距: the user asks the agent to read ONE company document (read_document returns a real
  B3  tool_single/64K_nnn  LongBench v2 document, cut at a line end to fit) and then asks THAT document's own LongBench v2
                           question (4 choices). <= 32,768 / 65,536 tokens. Tools: read_document + the tools of one unused
                           live_multiple request. The document is in English for most items (LongBench v2).
Every pad task, live request and LongBench v2 document is used by ONE file only. Removes the old tool_single files and
their manifest rows, appends the new rows, writes inputs/supply_tool_single.json.
usage: build_inputs_chat_oneshot_4k_32k_64k.py <tool_pool.json from 1c DUMP_POOL> <LongBench v2 data.json> <inputs dir>
"""
import json, os, sys, glob, csv, random, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import count_tokens_on_cpu as cpu_tok

POOL, LB2, OUT = sys.argv[1:4]
random.seed(202612296)
M3 = "ABC"
TOOL_SYS = "你是企業內部的作業助理。請依使用者的要求，呼叫下面提供的工具完成任務；需要多個步驟時逐步呼叫，完成後用一段話說明結果。缺少必要資訊時先向使用者確認；沒有合適的工具時直接說明做不到。"
READ_DOC = {"type": "function", "function": {"name": "read_document", "description": "讀取公司文件庫中的一份文件（SOP、規範、紀錄、報表），回傳全文。",
            "parameters": {"type": "object", "properties": {"doc_id": {"type": "string", "description": "文件編號"}}, "required": ["doc_id"]}}}
def sha(x): return hashlib.sha256(json.dumps(x, ensure_ascii=False, sort_keys=True).encode()).hexdigest()
def cnt(mm, tt): return max(cpu_tok.ntok(m, mm, tt) for m in M3)

pool = json.load(open(POOL, encoding="utf-8")); pads, lives = pool["pad_tasks"], pool["live_first"]
lcur = [0]
def next_live():
    x = lives[lcur[0]]; lcur[0] += 1; return x

def flat(item, n0):
    msgs, n = [], n0
    for tr in item["turns"]:
        msgs += tr["user"]
        if tr["gt_tool_calls"]:
            tcs = []
            for tc in tr["gt_tool_calls"]:
                n += 1; tcs.append(dict(tc, id=f"call_{n}"))
            msgs.append({"role": "assistant", "content": "", "tool_calls": tcs})
            msgs += [{"role": "tool", "tool_call_id": tc["id"], "content": r} for tc, r in zip(tcs, tr["tool_results"])]
        else:
            msgs.append({"role": "assistant", "content": "好的。"})
    return msgs, n

def add_tools(tools, names, ts):
    for t in ts:
        if t["function"]["name"] not in names: names.add(t["function"]["name"]); tools.append(t)

# ---------------------------------------------------------------- B0 4K
# one real task per file: its first k whole turns (the longest prefix that fits), then the new real request
b0, pi, b0_skip = [], 0, 0
for it in pads:
    if lcur[0] >= len(lives): break
    pi += 1
    best = None
    for k_ in range(len(it["turns"]), 0, -1):
        part = dict(it, turns=it["turns"][:k_])
        h, _ = flat(part, 0)
        tools, names = [], set(); add_tools(tools, names, it["tools"] + list(it["tools_added_later"].values()))
        nxt = lives[lcur[0]]; add_tools(tools, names, nxt["tools"])
        mm = [{"role": "system", "content": TOOL_SYS}] + h + nxt["turns"][0]["user"]
        if cnt(mm, tools) <= 4096: best = (k_, mm, tools); break
    if not best: b0_skip += 1; continue
    nxt = next_live(); k_, mm, tools = best
    ntk = {m: cpu_tok.ntok(m, mm, tools) for m in M3}
    b0.append(dict(id=f"4K_{len(b0) + 1:03d}", kind="tool_single", type="工具單次", length="4K", system=TOOL_SYS, source=nxt["source"],
                   history_sources=[it["source"]], history_turns=f"{k_}/{len(it['turns'])}", doc_sources=[], messages=mm, tools=tools,
                   tokens=ntk, sha256=sha([mm, tools]),
                   note="B0：一個真實 BFCL 任務的前幾輪（工具呼叫＋模擬器真實結果，整輪不切）＋一個新的真實要求；不含文件。"))

# the rest of B0: one new real request (live_multiple) + the tool sets of other real requests (an agent that offers
# many tools), added whole until the next set would pass 4,096; every request / tool set used by one file only
N_B0 = int(os.environ.get("N_B0", "150"))
while len(b0) < N_B0 and lcur[0] < len(lives) - 170:
    nxt = next_live(); tools, names, srcs_ = [], set(), []
    add_tools(tools, names, nxt["tools"])
    mm = [{"role": "system", "content": TOOL_SYS}] + nxt["turns"][0]["user"]
    while lcur[0] < len(lives) - 170:
        cand = lives[lcur[0]]; t2, n2 = list(tools), set(names); add_tools(t2, n2, cand["tools"])
        if cnt(mm, t2) > 4096: break
        tools, names = t2, n2; srcs_.append(cand["source"]); lcur[0] += 1
    ntk = {m: cpu_tok.ntok(m, mm, tools) for m in M3}
    if max(ntk.values()) < 3000: continue
    b0.append(dict(id=f"4K_{len(b0) + 1:03d}", kind="tool_single", type="工具單次", length="4K", system=TOOL_SYS, source=nxt["source"],
                   history_sources=srcs_, history_turns="0", doc_sources=[], messages=mm, tools=tools, tokens=ntk, sha256=sha([mm, tools]),
                   note="B0：一個真實要求（BFCL live_multiple）＋其他真實要求的工具清單（代理程式提供很多工具），整組加入到 4,096 以內；不含文件。"))

# ---------------------------------------------------------------- B2 32K / B3 64K
lb = [x for x in json.load(open(LB2, encoding="utf-8")) if x["domain"] in ("Single-Document QA", "Multi-Document QA", "Long Structured Data Understanding")]
random.shuffle(lb)
def doc_file(x, target, label, k):
    t = x["context"]; ratio = cpu_tok.ntext("A", t[:20000]) / max(1, len(t[:20000]))
    if len(t) * ratio < target * 0.9: return None                      # too short for this level: not used, not counted
    nxt = lives[lcur[0]] if lcur[0] < len(lives) else None                # the tools of one more real request (if any left)
    tools, names = [READ_DOC], {"read_document"}
    if nxt: add_tools(tools, names, nxt["tools"])
    did = f"DOC-{hashlib.sha256(x['_id'].encode()).hexdigest()[:6]}"
    q = (f"根據剛才讀取的文件 {did} 回答：{x['question']}\nA. {x['choice_A']}\nB. {x['choice_B']}\nC. {x['choice_C']}\nD. {x['choice_D']}\n"
         "請先說明依據，再給出選項。")
    head = [{"role": "system", "content": TOOL_SYS}, {"role": "user", "content": f"請先讀取文件 {did}，我等一下要問裡面的內容。"},
            {"role": "assistant", "content": "", "tool_calls": [{"id": "call_1", "type": "function",
             "function": {"name": "read_document", "arguments": json.dumps({"doc_id": did})}}]}]
    def mm(text): return head + [{"role": "tool", "tool_call_id": "call_1", "content": text}, {"role": "user", "content": q}]
    # binary search on characters with the max of the three tokenizers
    hi_c = min(len(t), int(target / ratio * 1.15)); lo_c = 0
    if cnt(mm(t[:hi_c]), tools) <= target and hi_c == len(t): cut = len(t)
    else:
        while hi_c - lo_c > 2000:
            mid = (lo_c + hi_c) // 2
            if cnt(mm(t[:mid]), tools) <= target: lo_c = mid
            else: hi_c = mid
        cut = t.rfind("\n", 0, lo_c); cut = cut if cut > lo_c * 0.9 else lo_c
    m_ = mm(t[:cut]); ntk = {m: cpu_tok.ntok(m, m_, tools) for m in M3}
    if max(ntk.values()) > target or max(ntk.values()) < target * 0.85: return None
    if nxt: lcur[0] += 1
    return dict(id=f"{label}_{k:03d}", kind="tool_single", type="讀長文件後回答", length=label, system=TOOL_SYS, source=f"longbench_v2:{x['_id']}",
                history_sources=[], doc_sources=[x["_id"]], live_tools_from=nxt["source"] if nxt else None, doc_whole=cut >= len(t),
                doc_chars_used=cut, doc_chars_total=len(t), messages=m_, tools=tools, tokens=ntk, sha256=sha([m_, tools]),
                note=f"{label} 壓力級距：讀一份 LongBench v2 真實文件（{'全文' if cut >= len(t) else '前段截取，答案可能不在截取範圍'}）後問該文件自己的題目。")
N_DOC = int(os.environ.get("N_DOC", "160"))
b2, b3 = [], []
for x in lb:
    if len(b2) >= N_DOC // 2 and len(b3) >= N_DOC // 2: break
    want = "64K" if (len(b3) < N_DOC // 2 and len(x["context"]) > 260000) else ("32K" if len(b2) < N_DOC // 2 else None)
    if not want: continue
    f = doc_file(x, 65536 if want == "64K" else 32768, want, (len(b3) if want == "64K" else len(b2)) + 1)
    if f: (b3 if want == "64K" else b2).append(f)
    if (len(b2) + len(b3)) % 20 == 0: print(f"B2 {len(b2)} B3 {len(b3)}", file=sys.stderr)

# ---------------------------------------------------------------- write (replace tool_single)
d = os.path.join(OUT, "tool_single")
for p in glob.glob(os.path.join(d, "*.json")): os.remove(p)
os.makedirs(d, exist_ok=True)
man = os.path.join(OUT, "manifest.csv"); old = [r for r in csv.DictReader(open(man, encoding="utf-8")) if not r["file"].startswith("tool_single/")]
srcs = {r["source"] for r in old}; seen = {r["sha256"] for r in old}; rows = []
for f in b0 + b2 + b3:
    if f["sha256"] in seen: raise SystemExit(f"REFUSED same sha256 {f['id']}")
    seen.add(f["sha256"])
    json.dump(f, open(os.path.join(d, f["id"] + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    rows.append(dict(file=f"tool_single/{f['id']}.json", kind=f["kind"], type=f["type"], length=f["length"], tokens_A=f["tokens"]["A"],
                     tokens_B=f["tokens"]["B"], tokens_C=f["tokens"]["C"], turns=1, sha256=f["sha256"],
                     source=f"{f['source']} + {len(f['history_sources'])} tasks + {len(f['doc_sources'])} docs"))
allsrc = [s for f in b0 + b2 + b3 for s in [f["source"]] + f["history_sources"] + f["doc_sources"] + ([f["live_tools_from"]] if f.get("live_tools_from") else [])]
if len(allsrc) != len(set(allsrc)): raise SystemExit("REFUSED: a source used twice")
with open(man, "w", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=list(old[0].keys())); w.writeheader(); w.writerows(old + rows)
sup = dict(B0_4K=len(b0), B2_32K=len(b2), B3_64K=len(b3), B2_whole_doc=sum(f["doc_whole"] for f in b2), B3_whole_doc=sum(f["doc_whole"] for f in b3),
           pad_tasks_used=pi, pad_tasks_too_long=b0_skip, pad_tasks_total=len(pads), live_used=lcur[0], live_total=len(lives), longbench_v2_docs_candidates=len(lb),
           B0_tokens_max_minmax=[min(max(f["tokens"].values()) for f in b0), max(max(f["tokens"].values()) for f in b0)] if b0 else None)
json.dump(sup, open(os.path.join(OUT, "supply_tool_single.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps(sup, ensure_ascii=False, indent=1))
