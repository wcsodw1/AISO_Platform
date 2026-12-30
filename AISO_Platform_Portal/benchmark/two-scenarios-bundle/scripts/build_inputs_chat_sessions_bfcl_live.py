#!/usr/bin/env python3
"""v6 (12/29 22:5x, 研發部 head: new never-used tool sessions for inputs_v6/): BFCL v4 live_multiple items that no file in
OUT uses anywhere (as a session, as the "new user request" of a one-shot file, or in any other user message) become
單步查詢 (T1) sessions, same format as build_inputs_first_set_all_kinds.py makes them. Nothing is padded or repeated:
  - an item whose first user text appears in any user message of any OUT file (tool, tool_single, longtext*, retired*) is skipped
  - same first request (tool names + first user turn) twice inside this pass: kept once
  - every replayed call must have JSON-object arguments (there are none to replay here: one user turn, no ground truth)
usage: build_inputs_chat_sessions_bfcl_live.py <BFCL_PARENT (folder that holds bfcl_eval/)> <OUT=inputs_v6>   env ID_BASE (default 50000)
"""
import json, os, sys, glob, csv, hashlib
import count_tokens_on_cpu as cpu_tok

BFCL_PARENT, OUT = sys.argv[1], sys.argv[2]
ID_BASE = int(os.environ.get("ID_BASE", "50000"))
TOOL_SYS = "你是企業內部的作業助理。請依使用者的要求，呼叫下面提供的工具完成任務；需要多個步驟時逐步呼叫，完成後用一段話說明結果。缺少必要資訊時先向使用者確認；沒有合適的工具時直接說明做不到。"
P = os.path.join(BFCL_PARENT, "bfcl_eval", "data")

def sha(x):
    return hashlib.sha256((x if isinstance(x, str) else json.dumps(x, ensure_ascii=False, sort_keys=True)).encode()).hexdigest()
def jl(p): return [json.loads(l) for l in open(p, encoding="utf-8")]
def to_schema(x):                                    # same as build_inputs_first_set_all_kinds.py
    if isinstance(x, dict):
        y = {k: to_schema(v) for k, v in x.items() if k != "response"}
        t = y.get("type")
        if isinstance(t, str): y["type"] = {"dict": "object", "float": "number", "tuple": "array", "any": "string"}.get(t, t)
        return y
    return [to_schema(v) for v in x] if isinstance(x, list) else x
def tool_of(f):
    return {"type": "function", "function": {"name": f["name"], "description": f["description"], "parameters": to_schema(f["parameters"])}}
def text(c): return c if isinstance(c, str) else json.dumps(c, ensure_ascii=False, sort_keys=True)

used_user, used_src = set(), set()
for p in glob.glob(os.path.join(OUT, "*", "*.json")):
    f = json.load(open(p, encoding="utf-8"))
    used_src.add(f.get("source", ""))
    for s_ in f.get("history_sources") or []: used_src.add(s_)
    for t in f.get("turns") or []:
        for m in t.get("user") or []: used_user.add(text(m["content"]))
    for m in f.get("messages") or []:
        if m.get("role") == "user": used_user.add(text(m["content"]))
man_path = os.path.join(OUT, "manifest.csv"); old = list(csv.DictReader(open(man_path, encoding="utf-8")))
sha_seen = {r["sha256"] for r in old}

live = [t for t in jl(os.path.join(P, "BFCL_v4_live_multiple.json")) if all(m["role"] == "user" for m in t["question"][0])]
files, seen, skip_used, skip_dup = [], set(), 0, 0
for t in live:
    user = [{"role": m["role"], "content": m["content"]} for m in t["question"][0]]
    if f"live_multiple:{t['id']}" in used_src or any(text(m["content"]) in used_user for m in user): skip_used += 1; continue
    fk = sha([sorted(f["name"] for f in t["function"]), user])
    if fk in seen: skip_dup += 1; continue
    seen.add(fk)
    item = dict(id=f"T1_{ID_BASE + len(files) + 1}", kind="tool", type="單步查詢", bfcl_set="live_multiple", source=f"live_multiple:{t['id']}",
                system=TOOL_SYS, tools=[tool_of(f) for f in t["function"]], tools_added_later={},
                turns=[dict(user=user, add_tools=[], gt_tool_calls=[], tool_results=[])],
                note="BFCL v4 live_multiple（真實使用者的單步請求）：v6 補題，這一題在 v5 任何檔案裡都沒用過。")
    item["sha256"] = sha([item["system"], item["tools"], item["turns"]])
    if item["sha256"] in sha_seen: skip_dup += 1; continue
    sha_seen.add(item["sha256"]); files.append(item)

rows = []
for f in files:
    json.dump(f, open(os.path.join(OUT, "tool", f["id"] + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    ntk = {m: cpu_tok.ntok(m, [{"role": "system", "content": f["system"]}] + f["turns"][0]["user"], f["tools"]) for m in "ABC"}
    rows.append(dict(file=f"tool/{f['id']}.json", kind="tool", type=f["type"], length="", tokens_A=ntk["A"], tokens_B=ntk["B"], tokens_C=ntk["C"],
                     turns=1, sha256=f["sha256"], source=f["source"]))
with open(man_path, "a", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=list(old[0].keys())); w.writerows(rows)
sup = dict(live_multiple_files=len(files), skipped_already_used=skip_used, skipped_same_first_request=skip_dup, live_multiple_total=len(live), id_base=ID_BASE)
json.dump(sup, open(os.path.join(OUT, "supply_live_v6.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps(sup, ensure_ascii=False))
