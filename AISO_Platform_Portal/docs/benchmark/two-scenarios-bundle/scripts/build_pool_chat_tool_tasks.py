#!/usr/bin/env python3
"""Step 1b (inside a Python venv, CPU only). Build the pool for 一般對話（工具調用）.

Source: BFCL v4 multi-turn (Berkeley Function Calling Leaderboard, public, already on the machine):
  base, long_context, miss_param, miss_func - 200 tasks each. Every task = real tool definitions (file
  system, trading, travel booking, messaging, vehicle ...) + several user turns + the ground-truth tool calls.
We replay the ground-truth tool calls in BFCL's own simulated back-ends (in-memory Python classes, they do
not touch this machine) to get the REAL tool results. Nothing is typed by us except the system line.

  first_calls : T3 / T5  [system + tools + first user turn]                    (one per task)
  sessions    : T4 / T5  [system + tools + user / assistant tool call / tool result ... + next user turn]
                          several tasks chained as one long working session, cut to the target in step 2
Every task is used by exactly one request in the whole test.
usage: build_pool_chat_tool_tasks.py <out agent_pool.json>
"""
import ast, json, os, random, sys, copy
import bfcl_eval
from bfcl_eval.eval_checker.multi_turn_eval.multi_turn_utils import execute_multi_turn_func_call

OUT = sys.argv[1] if len(sys.argv) > 1 else "agent_pool.json"
P = os.path.join(os.path.dirname(bfcl_eval.__file__), "data")
SETS = ["multi_turn_base", "multi_turn_long_context", "multi_turn_miss_param", "multi_turn_miss_func"]
SYSTEM = "你是企業內部的作業助理。請依使用者的要求，呼叫下面提供的工具完成任務；需要多個步驟時逐步呼叫，完成後用一段話說明結果。"
CLASS_DOC = {"GorillaFileSystem": "gorilla_file_system", "MathAPI": "math_api", "MessageAPI": "message_api",
             "TwitterAPI": "posting_api", "TicketAPI": "ticket_api", "TradingBot": "trading_bot",
             "TravelAPI": "travel_booking", "VehicleControlAPI": "vehicle_control"}

def jl(path):
    return [json.loads(l) for l in open(path, encoding="utf-8")]

def to_schema(x):
    """BFCL uses 'dict' / 'float' / 'tuple'; OpenAI tool schema wants 'object' / 'number' / 'array'."""
    if isinstance(x, dict):
        y = {k: to_schema(v) for k, v in x.items() if k != "response"}
        t = y.get("type")
        if isinstance(t, str):
            y["type"] = {"dict": "object", "float": "number", "tuple": "array", "any": "string"}.get(t, t)
        return y
    return [to_schema(v) for v in x] if isinstance(x, list) else x

DOCS = {c: jl(os.path.join(P, "multi_turn_func_doc", f + ".json")) for c, f in CLASS_DOC.items()}

def tools_for(classes, excluded=()):
    out = []
    for c in classes:
        for f in DOCS[c]:
            if f["name"] in excluded: continue
            out.append({"type": "function", "function": {"name": f["name"], "description": f["description"],
                                                         "parameters": to_schema(f["parameters"])}})
    return out

def parse_call(s, params_order):
    node = ast.parse(s, mode="eval").body
    name = node.func.id if isinstance(node.func, ast.Name) else node.func.attr
    args = {k.arg: ast.literal_eval(k.value) for k in node.keywords}
    for i, a in enumerate(node.args):
        args[params_order.get(name, [])[i]] = ast.literal_eval(a)
    return name, args

def replay(task, gt, set_name):
    """Return the full message list of one task with real simulated tool results."""
    classes = task["involved_classes"]
    order = {f["name"]: list(f["parameters"].get("properties", {}).keys()) for c in classes for f in DOCS[c]}
    msgs, n = [], 0
    for turn, calls in zip(task["question"], gt):
        for m in turn:
            msgs.append({"role": m["role"], "content": m["content"]})
        if not calls: continue
        res, _ = execute_multi_turn_func_call(calls, task["initial_config"], classes, "aiso_rd", task["id"],
                                              long_context=("long_context" in set_name))
        tcs = []
        for c in calls:
            name, args = parse_call(c, order); n += 1
            tcs.append({"id": f"call_{n}", "type": "function", "function": {"name": name, "arguments": json.dumps(args, ensure_ascii=False)}})
        msgs.append({"role": "assistant", "content": "", "tool_calls": tcs})
        for tc, r in zip(tcs, res):
            msgs.append({"role": "tool", "tool_call_id": tc["id"], "content": str(r)})
    return msgs

tasks = []
for s in SETS:
    gts = {r["id"]: r["ground_truth"] for r in jl(os.path.join(P, "possible_answer", f"BFCL_v4_{s}.json"))}
    for t in jl(os.path.join(P, f"BFCL_v4_{s}.json")):
        if t["id"] not in gts or any(c not in DOCS for c in t["involved_classes"]): continue
        tasks.append((s, t, gts[t["id"]]))

random.seed(20261229); random.shuffle(tasks)
first_calls, sessions, failed = [], [], 0
for s, t, gt in tasks:
    tools = tools_for(t["involved_classes"], t.get("excluded_function", []))
    first = [{"role": "system", "content": SYSTEM}] + [{"role": m["role"], "content": m["content"]} for m in t["question"][0]]
    try:
        hist = replay(t, gt, s)
    except Exception:
        failed += 1; continue
    item = dict(src=s, qid=t["id"], classes=t["involved_classes"], tools=tools, first=first, history=hist)
    (first_calls if len(first_calls) < 100 else sessions).append(item)   # 100 multi-turn first calls, the rest are sessions

# more real first calls: BFCL v4 live_multiple (real user queries contributed to BFCL, real tool definitions)
live = jl(os.path.join(P, "BFCL_v4_live_multiple.json")); random.shuffle(live)
for t in live:
    tools = [{"type": "function", "function": {"name": f["name"], "description": f["description"],
              "parameters": to_schema(f["parameters"])}} for f in t["function"]]
    first = [{"role": "system", "content": SYSTEM}] + [{"role": m["role"], "content": m["content"]} for m in t["question"][0]]
    first_calls.append(dict(src="live_multiple", qid=t["id"], classes=[], tools=tools, first=first, history=[]))
random.shuffle(first_calls)

# real documents an agent reads with read_document: LongBench v2 (THUDM) contexts - single / multi document QA and
# long structured data (tables). Cut at line ends into about 30K characters (about 8K tokens); each piece used once.
LB2 = os.environ.get("LONGBENCH_V2_JSON", "longbench_v2_data.json")   # LongBench v2 data.json (download it yourself)
docs = []
for x in json.load(open(LB2, encoding="utf-8")):
    if x["domain"] not in ("Single-Document QA", "Multi-Document QA", "Long Structured Data Understanding"): continue
    t, i = x["context"], 0
    while len(t) - i > 20000 and len(docs) < 4000:
        j = t.rfind("\n", i + 24000, i + 30000); j = j if j > 0 else i + 30000
        docs.append(dict(src=x["_id"], sub=x["sub_domain"], text=t[i:j])); i = j
random.shuffle(docs)

json.dump(dict(docs=docs, source="BFCL v4 multi-turn (gorilla-llm), tool results replayed in BFCL simulators", system=SYSTEM,
               first_calls=first_calls, sessions=sessions), open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
chars = sum(len(json.dumps(x["history"], ensure_ascii=False)) for x in sessions)
print(f"tasks {len(tasks)}  replay failed {failed}  first_calls {len(first_calls)}  sessions {len(sessions)}  docs {len(docs)} "
      f"(about {chars / 3.5 / 1000:.0f}K tokens of history) -> {OUT}")
