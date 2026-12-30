#!/usr/bin/env python3
"""Step 1f (Mac). v5: MORE tool sessions from glaive-function-calling-v2 (glaiveai, 112,960 conversations, sha256
e9b5d671...). Only conversations with at least one real function call AND its function response are used. Each one
becomes a tool session in the same format as 1c (inputs/tool/): the user turns, the conversation's own function calls
(gt_tool_calls) and their own responses (tool_results); the model's own answers are kept at run time.
  T1_5nnnn  單步查詢（一次呼叫＋回傳）   T2_5nnnn  多步任務（兩次以上呼叫）
Every conversation is used once; same tools + same first user message is dropped (also against files already there).
The glaive data is English, synthetic (generated) dialogues: noted in every file and in the README.
usage: build_inputs_chat_sessions_glaive.py <glaive-function-calling-v2.json> <inputs dir>     env N_GLAIVE (default 6000)
"""
import json, os, re, sys, glob, csv, random, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import count_tokens_on_cpu as cpu_tok
SRC, OUT = sys.argv[1:3]
N = int(os.environ.get("N_GLAIVE", "6000"))
random.seed(202612297)
TOOL_SYS = "你是企業內部的作業助理。請依使用者的要求，呼叫下面提供的工具完成任務；需要多個步驟時逐步呼叫，完成後用一段話說明結果。缺少必要資訊時先向使用者確認；沒有合適的工具時直接說明做不到。"
def sha(x): return hashlib.sha256(json.dumps(x, ensure_ascii=False, sort_keys=True).encode()).hexdigest()

def functions(system):
    body = system.split("-", 1)[1] if "Use them if required -" in system else ""
    out, dec, i = [], json.JSONDecoder(), 0
    body = body.strip()
    while i < len(body):
        while i < len(body) and body[i] in " \n\r\t,": i += 1
        if i >= len(body): break
        try: obj, j = dec.raw_decode(body, i)
        except Exception: return None
        out.append(obj); i = j
    return [{"type": "function", "function": {"name": f["name"], "description": f.get("description", ""), "parameters": f.get("parameters", {"type": "object", "properties": {}})}}
            for f in out if isinstance(f, dict) and "name" in f] or None

SEG = re.compile(r"(USER|ASSISTANT|FUNCTION RESPONSE):\s*")
CALL = re.compile(r'<functioncall>\s*\{"name":\s*"([^"]+)",\s*"arguments":\s*\'(.*?)\'\s*\}\s*(?:<\|endoftext\|>)?\s*$', re.S)
def parse(chat):
    parts = SEG.split(chat)[1:]
    segs = [(parts[k], parts[k + 1].replace("<|endoftext|>", "").strip()) for k in range(0, len(parts) - 1, 2)]
    turns, cur, n = [], None, 0
    for role, text in segs:
        if role == "USER":
            if cur: turns.append(cur)
            cur = dict(user=[{"role": "user", "content": text}], add_tools=[], gt_tool_calls=[], tool_results=[])
        elif role == "ASSISTANT" and cur is not None:
            if "<functioncall>" in text:
                m = CALL.search(text)
                if m:
                    try: args = json.loads(m.group(2))
                    except Exception: return None
                    name = m.group(1)
                else:                                        # v6: arguments written as a plain JSON object, e.g. "arguments": {}
                    try: c = json.loads(text[text.index("<functioncall>") + len("<functioncall>"):].strip())
                    except Exception: return None
                    if not isinstance(c, dict) or not isinstance(c.get("name"), str) or "arguments" not in c: return None
                    name, args = c["name"], c["arguments"]
                if not isinstance(args, dict): return None   # Gemma 4 template needs a JSON object (12/29: 3 files had a list)
                if cur["gt_tool_calls"]: return None        # one call per user turn in our replay format
                n += 1; cur["gt_tool_calls"].append({"id": f"call_{n}", "type": "function", "function": {"name": name, "arguments": json.dumps(args, ensure_ascii=False)}})
        elif role == "FUNCTION RESPONSE" and cur is not None:
            if not cur["gt_tool_calls"] or cur["tool_results"]: return None
            cur["tool_results"].append(text)
    if cur: turns.append(cur)
    if not turns or any(len(t["gt_tool_calls"]) != len(t["tool_results"]) for t in turns): return None
    return turns

# same check as run_one_test_cell.py schema_bad(): llama.cpp 500s on a tool schema whose type is not a string / list of strings
def schema_bad(node, path="parameters"):
    """llama.cpp refuses (HTTP 500 "type must be a string or an array of strings") a tool schema whose "type" is anything
    else, e.g. {} (12/29 23:01, ⑨ r2, inputs_v6/tool/T3_30041.json). Non-standard names such as "any", and required=True,
    are accepted by llama.cpp and are NOT blocked. Returns the bad path or None."""
    if not isinstance(node, dict): return None
    t = node.get("type")
    if "type" in node and not (isinstance(t, str) or (isinstance(t, list) and t and all(isinstance(x, str) for x in t))):
        return f"{path}.type={t!r}"
    subs = [(f"{path}.properties.{k}", v) for k, v in (node.get("properties") or {}).items()] if isinstance(node.get("properties"), dict) else []
    it = node.get("items")
    subs += [(f"{path}.items", v) for v in (it if isinstance(it, list) else [it] if isinstance(it, dict) else [])]
    for k in ("anyOf", "oneOf", "allOf"):
        subs += [(f"{path}.{k}", v) for v in (node.get(k) or []) if isinstance(node.get(k), list)]
    if isinstance(node.get("additionalProperties"), dict): subs.append((f"{path}.additionalProperties", node["additionalProperties"]))
    for sp, v in subs:
        e = schema_bad(v, sp)
        if e: return e
    return None
seen = set()
# v6 (12/29 22:3x, 研發部 head: new never-used tool sessions in inputs_v6/): besides OUT/tool, also read OUT/tool_single and
# OUT/retired*/ so that every glaive conversation already used anywhere (as a session, a B0 request or a B0 tool list)
# is excluded, and no first user message repeats any existing tool file. ID_BASE keeps file names apart from v5.
# NOCALL_SHARE (0..1): share of 沒有對的工具 (T4) sessions taken from conversations that list functions but never call one.
ID_BASE = int(os.environ.get("ID_BASE", "5000")); NOCALL_SHARE = float(os.environ.get("NOCALL_SHARE", "0"))
used_idx, seen_first = set(), set()
for p in glob.glob(os.path.join(OUT, "tool", "*.json")) + glob.glob(os.path.join(OUT, "tool_single", "*.json")) + glob.glob(os.path.join(OUT, "retired*", "*.json")):
    f = json.load(open(p, encoding="utf-8"))
    for s_ in [f.get("source", "")] + list(f.get("history_sources") or []):
        if s_.startswith("glaive-v2:"): used_idx.add(int(s_.split(":")[1]))
    if f.get("turns") and f.get("tools"):
        seen.add(sha([sorted(t["function"]["name"] for t in f["tools"]), f["turns"][0]["user"]]))
        for t_ in f["turns"]:                                 # any user turn, not only the first (12/29: 4 hits on later turns)
            if t_.get("user"): seen_first.add(json.dumps(t_["user"], ensure_ascii=False, sort_keys=True))
    for m in f.get("messages") or []:
        if m.get("role") == "user": seen_first.add(json.dumps([{"role": "user", "content": m["content"]}], ensure_ascii=False, sort_keys=True))
man_path = os.path.join(OUT, "manifest.csv"); old = list(csv.DictReader(open(man_path, encoding="utf-8")))
sha_seen = {r["sha256"] for r in old}
data = json.load(open(SRC, encoding="utf-8")); idx = list(range(len(data))); random.shuffle(idx)
files, k = [], {"T1": 0, "T2": 0, "T3": 0, "T4": 0}; dup = bad = reused = 0
TYPE = {"T1": "單步查詢", "T2": "多步任務", "T3": "資料不完整", "T4": "沒有對的工具"}
n_nocall = int(N * NOCALL_SHARE)
for i in idx:
    if len(files) >= N: break
    if i in used_idx: reused += 1; continue
    d = data[i]
    has_call = "<functioncall>" in d["chat"] and "FUNCTION RESPONSE" in d["chat"]
    if not has_call:
        if not (NOCALL_SHARE and k["T4"] < n_nocall and "<functioncall>" not in d["chat"]): continue
    elif len(files) - k["T4"] >= N - n_nocall: continue
    tools = functions(d["system"]) if "Use them if required" in d["system"] else None
    if tools and any(schema_bad(t["function"].get("parameters")) for t in tools): bad += 1; continue
    turns = parse(d["chat"]) if tools else None
    if not tools or not turns: bad += 1; continue
    key = sha([sorted(t["function"]["name"] for t in tools), turns[0]["user"]])
    fk = json.dumps(turns[0]["user"], ensure_ascii=False, sort_keys=True)
    if key in seen or fk in seen_first: dup += 1; continue
    seen.add(key); seen_first.add(fk)
    ncall = sum(len(t["gt_tool_calls"]) for t in turns)
    if ncall == 0: code = "T4"
    elif not turns[0]["gt_tool_calls"]: code = "T3"        # assistant first asks for what is missing, then calls
    elif ncall >= 2: code = "T2"
    else: code = "T1"
    k[code] += 1
    item = dict(id=f"{code}_{ID_BASE + k[code]}", kind="tool", type=TYPE[code], bfcl_set="glaive-function-calling-v2",
                source=f"glaive-v2:{i}", system=TOOL_SYS, tools=tools, tools_added_later={}, turns=turns,
                note="glaive-function-calling-v2（英文、合成對話）：真實格式的工具呼叫與它自己的回傳；模型回答在測試時產生。" +
                     ("沒有呼叫：對話裡的工具都用不上（T4）。" if code == "T4" else "第一輪先問缺的資料，之後才呼叫（T3）。" if code == "T3" else ""))
    item["sha256"] = sha([item["system"], item["tools"], item["turns"]])
    if item["sha256"] in sha_seen: dup += 1; continue
    sha_seen.add(item["sha256"]); files.append(item)
rows = []
for f in files:
    json.dump(f, open(os.path.join(OUT, "tool", f["id"] + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    ntk = {m: cpu_tok.ntok(m, [{"role": "system", "content": f["system"]}] + f["turns"][0]["user"], f["tools"]) for m in "ABC"}
    rows.append(dict(file=f"tool/{f['id']}.json", kind="tool", type=f["type"], length="", tokens_A=ntk["A"], tokens_B=ntk["B"], tokens_C=ntk["C"],
                     turns=len(f["turns"]), sha256=f["sha256"], source=f["source"]))
with open(man_path, "a", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=list(old[0].keys())); w.writerows(rows)
sup = dict(glaive_files=len(files), by_code=k, dropped_same_first_request=dup, unparsable=bad, skipped_already_used_conversations=reused,
           id_base=ID_BASE, glaive_conversations_total=len(data))
json.dump(sup, open(os.path.join(OUT, os.environ.get("SUPPLY", "supply_glaive.json")), "w"), ensure_ascii=False, indent=1)
print(json.dumps(sup, ensure_ascii=False))
