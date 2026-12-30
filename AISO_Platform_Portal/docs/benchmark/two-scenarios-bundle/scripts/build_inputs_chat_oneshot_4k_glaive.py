#!/usr/bin/env python3
"""Step 1g (Mac). v5: more ④ B0 4K files, from glaive-function-calling-v2 conversations that 1f did NOT use.
A B0 file = one real first user request (glaive) + its own tools + the tool lists of other unused glaive conversations,
whole lists added until 3,000-4,096 tokens on the largest tokenizer; no document, no padding text.
Each glaive conversation is used by one file only (for its request or its tools), never again (also not by 1f).
usage: build_inputs_chat_oneshot_4k_glaive.py <glaive-function-calling-v2.json> <inputs dir>    env N_B0G (default 120)
writes inputs/tool_single/4K_5nn.json, appends manifest rows, writes inputs/supply_b0_glaive.json
"""
import json, os, sys, glob, csv, random, hashlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import count_tokens_on_cpu as cpu_tok
SRC, OUT = sys.argv[1:3]
N = int(os.environ.get("N_B0G", "120")); LO, HI = 3000, 4096
random.seed(202612298)
src = open(os.path.join(HERE, "build_inputs_chat_sessions_glaive.py"), encoding="utf-8").read()
ns = {"json": json, "re": __import__("re"), "hashlib": hashlib}; exec(src[src.index("TOOL_SYS ="):src.index("seen = set()")], ns)
TOOL_SYS, functions, parse = ns["TOOL_SYS"], ns["functions"], ns["parse"]
def sha(x): return hashlib.sha256(json.dumps(x, ensure_ascii=False, sort_keys=True).encode()).hexdigest()

used = set()
for p in glob.glob(os.path.join(OUT, "tool", "*.json")) + glob.glob(os.path.join(OUT, "tool_single", "*.json")):
    f = json.load(open(p, encoding="utf-8"))
    for s in [f.get("source", "")] + f.get("history_sources", []):
        if s.startswith("glaive-v2:"): used.add(int(s.split(":")[1]))
man_path = os.path.join(OUT, "manifest.csv"); old = list(csv.DictReader(open(man_path, encoding="utf-8")))
seen_sha = {r["sha256"] for r in old}
data = json.load(open(SRC, encoding="utf-8"))
pool = []
seen_first = set()
for i in random.sample(range(len(data)), len(data)):
    if i in used: continue
    d = data[i]; tools = functions(d["system"]) if "Use them if required" in d["system"] else None
    if not tools: continue
    turns = parse(d["chat"])
    if not turns: continue
    first = turns[0]["user"][0]["content"]
    if first in seen_first: continue
    seen_first.add(first); pool.append((i, tools, first))
reqs, toolsets = pool[:len(pool) // 4], pool[len(pool) // 4:]
files, ti = [], 0
for i, tools, first in reqs:
    if len(files) >= N or ti >= len(toolsets): break
    mm = [{"role": "system", "content": TOOL_SYS}, {"role": "user", "content": first}]
    tl, names, hist = list(tools), {t["function"]["name"] for t in tools}, []
    n = max(cpu_tok.ntok(m, mm, tl) for m in "ABC")
    while n < LO and ti < len(toolsets):
        j, t2, _ = toolsets[ti]; ti += 1
        t2 = [t for t in t2 if t["function"]["name"] not in names]
        if not t2: continue
        n2 = max(cpu_tok.ntok(m, mm, tl + t2) for m in "ABC")
        if n2 > HI: break
        tl += t2; names |= {t["function"]["name"] for t in t2}; hist.append(f"glaive-v2:{j}"); n = n2
    if not (LO <= n <= HI): continue
    random.shuffle(tl)
    ntk = {m: cpu_tok.ntok(m, mm, tl) for m in "ABC"}
    f = dict(id=f"4K_{501 + len(files)}", kind="tool_single", type="工具單次", length="4K", system=TOOL_SYS, source=f"glaive-v2:{i}",
             history_sources=hist, history_turns="0", doc_sources=[], messages=mm, tools=tl, tokens=ntk, sha256=sha([mm, tl]),
             note="B0：一個真實要求（glaive-function-calling-v2，英文、合成對話）＋其他未用過的 glaive 對話的工具清單，整組加入到 3,000-4,096；不含文件。")
    if f["sha256"] in seen_sha: continue
    seen_sha.add(f["sha256"]); files.append(f)
rows = []
for f in files:
    json.dump(f, open(os.path.join(OUT, "tool_single", f["id"] + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    rows.append(dict(file=f"tool_single/{f['id']}.json", kind=f["kind"], type=f["type"], length=f["length"], tokens_A=f["tokens"]["A"],
                     tokens_B=f["tokens"]["B"], tokens_C=f["tokens"]["C"], turns=1, sha256=f["sha256"], source=f["source"]))
with open(man_path, "a", newline="", encoding="utf-8") as fh:
    csv.DictWriter(fh, fieldnames=list(old[0].keys())).writerows(rows)
mx = [max(f["tokens"].values()) for f in files]
sup = dict(B0_glaive=len(files), toolsets_used=ti, tokens_max_minmax=[min(mx), max(mx)] if mx else None)
json.dump(sup, open(os.path.join(OUT, "supply_b0_glaive.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps(sup, ensure_ascii=False))
