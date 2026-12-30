#!/usr/bin/env python3
"""Step 1c (Mac, CPU only). Build the POC retest INPUT FILES (POC-input-files-design-20261229.md).

Nothing is written by us except: the system lines, the follow-up question templates (4 ways, one set per
document type, marked "template" in every file) and the BFCL "functions were added" line (BFCL's own text).

  inputs/longtext/<type>_<len>_<nnn>.json   長文本 session: real document + real first question + 7 follow-ups
                                             (8 turns, mtRAG 7.7), the 4 follow-up ways in turn:
                                             追問細節 -> 換條件 -> 要求整理 -> 換話題 -> 追問細節 -> 換條件 -> 要求整理
  inputs/longtext_single/<4.6K|16K>_<nnn>.json  one-shot long text (V1 4.6K, V3 16K): real question + its document
                                             + real retrieved passages up to the length
  inputs/tool/<type>_<nnn>.json              工具任務 session: real BFCL tools + user turns + ground-truth tool calls
                                             with their REAL results (replayed in BFCL's own simulators)
  inputs/tool_single/<4.6K|64K>_<nnn>.json   one-shot tool request with a long working history (V1 4.6K, V3 64K):
                                             real BFCL sessions + read_document steps returning real documents
                                             (LongBench v2) + a new real user request
  inputs/manifest.csv                        one row per file: kind, type, length, tokens (A/B/C), sha256, sources
  inputs/supply.json                         how many files exist per type x length

Rules: every source item (question, document, passage, BFCL task, long document) is used by ONE file only;
a file whose sha256 or source document repeats an earlier one is refused. Short supply is written down, never
filled with repeats.
usage: build_inputs_first_set_all_kinds.py <LongBench zh data dir> <bfcl_eval parent dir> <agent_pool.json> <out inputs dir>
"""
import json, os, re, sys, hashlib, random, csv, ast, copy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import count_tokens_on_cpu as cpu_tok

LB, BFCL_PARENT, AGENT, OUT = sys.argv[1:5]
sys.path.insert(0, BFCL_PARENT)
from bfcl_eval.eval_checker.multi_turn_eval.multi_turn_utils import execute_multi_turn_func_call
from bfcl_eval.constants.default_prompts import DEFAULT_USER_PROMPT_FOR_ADDITIONAL_FUNCTION_FC as ADDED_FUNCS

random.seed(20261229)
M3 = "ABC"
RAG_SYS = "你是企業內部的知識助理。只根據使用者提供的文件回答問題；條列重點，並在每一點後面註明出處文件編號，例如［文件2］。文件裡沒有的內容請直接說明找不到。"
TOOL_SYS = "你是企業內部的作業助理。請依使用者的要求，呼叫下面提供的工具完成任務；需要多個步驟時逐步呼叫，完成後用一段話說明結果。缺少必要資訊時先向使用者確認；沒有合適的工具時直接說明做不到。"
BINS = {"短": (1024, 2048), "中": (2048, 4096), "長": (4096, 8192)}
TYPES = ["操作步驟", "故障排除", "規格數字", "條件判斷", "紀錄整理"]
TCODE = {"操作步驟": "L1", "故障排除": "L2", "規格數字": "L3", "條件判斷": "L4", "紀錄整理": "L5"}
LCODE = {"短": "S", "中": "M", "長": "L"}
MODES = ["初問", "追問細節", "換條件", "要求整理", "換話題", "追問細節", "換條件", "要求整理"]

def sha(x):
    return hashlib.sha256((x if isinstance(x, str) else json.dumps(x, ensure_ascii=False, sort_keys=True)).encode()).hexdigest()
def rows(n):
    return [json.loads(l) for l in open(os.path.join(LB, n + ".jsonl"), encoding="utf-8")]
def sents(text):
    return [s for s in re.split(r"(?<=[。！？!?\n])", text) if s]
def shingles(t, k=13):
    t = re.sub(r"\s", "", t)[:6000]
    return {t[i:i + k] for i in range(0, max(0, len(t) - k), 7)}

# ---------------------------------------------------------------- follow-up templates (研發部 wrote these)
FOLLOW = {
 "操作步驟": {"追問細節": ["上面的步驟裡，哪一步最容易出錯？要注意什麼？", "第二步具體要怎麼做？需要先準備什麼？"],
          "換條件": ["如果是另一種情況（例如換了設備、環境或身分），步驟要怎麼調整？請參考下面新查到的資料。", "如果第一個方法行不通，還有別的做法嗎？下面是新查到的資料。"],
          "要求整理": ["把上面的步驟整理成表格：步驟、做什麼、注意事項。", "把剛才的說明濃縮成五點以內的操作清單。"]},
 "故障排除": {"追問細節": ["你說的第一個可能原因，要怎麼確認是不是它？要檢查哪裡？", "這個問題最常見的原因是哪一個？為什麼？"],
          "換條件": ["如果照做之後還是一樣，下一步該查什麼？下面是新查到的資料。", "如果是在另一台設備或另一個版本上發生，處理方式一樣嗎？請參考下面新查到的資料。"],
          "要求整理": ["整理成排查清單：現象、可能原因、處理方式。", "把剛才的處理方法依先後順序整理成表格。"]},
 "規格數字": {"追問細節": ["這個數字在文件哪一段？前後有什麼條件或單位？", "這個數字是怎麼算出來的？文件裡有沒有說明依據？"],
          "換條件": ["如果換成另一個項目或另一個時間點，數字是多少？請參考下面新查到的資料。", "下面是新查到的資料，裡面的相關數字和剛才的一樣嗎？"],
          "要求整理": ["把文件裡提到的主要數字整理成表格：項目、數值、單位、出處。", "把剛才提到的所有數字整理成一張對照表。"]},
 "條件判斷": {"追問細節": ["你的判斷依據是文件哪一句？有沒有例外情況？", "要符合哪些條件才成立？請逐條列出。"],
          "換條件": ["如果條件改變（例如對象、時間或金額不同），結論還一樣嗎？請參考下面新查到的資料。", "下面是新查到的資料，加上這些資訊後，判斷會改變嗎？"],
          "要求整理": ["整理成判斷表：條件、可以／不可以、依據。", "用三句話總結剛才的判斷和理由。"]},
 "紀錄整理": {"追問細節": ["第一個決議是誰提出的？有沒有提到負責人或時程？", "會議中有沒有意見不同的地方？各方的理由是什麼？"],
          "換條件": ["下面是同一場會議的後續內容，加上這段之後，重點和待辦有什麼變化？", "下面是會議的另一段紀錄，這一段的重點是什麼？和前面有關嗎？"],
          "要求整理": ["把待辦事項整理成表格：事項、負責人、期限（沒有寫的標「未提及」）。", "把整場討論濃縮成給主管看的五行摘要。"]},
}

# ---------------------------------------------------------------- 1. real questions + documents (LongBench zh)
def classify(q, src):
    if src == "vcsum": return "紀錄整理"
    if re.search(r"是否|能不能|能否|可不可以|可以.*吗|能.*吗|会不会|要不要|一定要|是不是|还是.*[？?]?$|吗[？?]?$|有用吗|有害|适用于|支持.*吗|如果", q): return "條件判斷"
    if re.search(r"打不开|不了|无法|出错|错误|故障|异常|突然|太小|变成|叹号|没速度|不正确|怎么办|原因|为什么|为何|不舒服|红红|危害|副作用|不良反应|变得", q): return "故障排除"
    if re.search(r"多少|几|何时|什么时候|哪一年|哪年|时间|日期|金额|价格|费用|比例|率是|多久|多大|多长|排名|规格|密度|门票|增长|面积|频率|分辨率|利率|天数|人数", q): return "規格數字"
    if re.search(r"怎么|怎样|如何|方法|流程|步骤|做法|办理|操作|使用|攻略|技巧|制作|设置|查询|申报|安装|下载|清洁|清洗", q): return "操作步驟"
    return None

items = []
for r in rows("multifieldqa_zh"):
    ans = [a.strip().rstrip("。") for a in r.get("answers", []) if a.strip()]
    items.append(dict(src="multifieldqa_zh", qid=r["_id"], q=r["input"].strip(), parts=[r["context"].strip()], answers=ans))
for r in rows("dureader"):
    arts = [a.strip() for a in re.split(r"(?=文章\d+\n)", r["context"]) if a.strip()]
    items.append(dict(src="dureader", qid=r["_id"], q=r["input"].strip(), parts=arts, answers=[]))
for r in rows("vcsum"):
    items.append(dict(src="vcsum", qid=r["_id"], q="請閱讀上面的會議記錄，條列整理會議的重點、決議和待辦事項。", parts=[r["context"].strip()], answers=[]))

# drop repeats: same question text, or a document that overlaps an earlier one (same source document)
seen_q, kept, sh_list, dropped = set(), [], [], []
for it in items:
    s = shingles("".join(it["parts"]))
    dup = it["q"] in seen_q and it["src"] != "vcsum"
    if not dup:
        for s2 in sh_list:
            if s and len(s & s2) / max(1, min(len(s), len(s2))) > 0.3: dup = True; break
    if dup: dropped.append(f"{it['src']}:{it['qid']}"); continue
    seen_q.add(it["q"]); sh_list.append(s); kept.append(it)
items = kept
for it in items:
    it["type"] = classify(it["q"], it["src"])
random.shuffle(items)

# passage pool for padding (V1/V3 one-shot) and for 換條件 when a document has no remaining part
passages = []
for name in ["lsht", "passage_retrieval_zh"]:
    for r in rows(name):
        cur = ""
        for s in sents(r["context"]):
            cur += s
            if len(cur) >= 800: passages.append(dict(src=name, text=cur.strip())); cur = ""
pseen, pp = set(), []
for p in passages:
    h = sha(p["text"])
    if h not in pseen: pseen.add(h); pp.append(p)
passages = pp; random.shuffle(passages)
pcur = [0]
def take_passage():
    if pcur[0] >= len(passages): raise SystemExit("passage pool exhausted")
    p = passages[pcur[0]]; pcur[0] += 1; return p

def doc_text(parts):
    return "\n\n".join(parts)

def ntok_first(m, doc, q, sysmsg=RAG_SYS):
    return cpu_tok.ntok(m, [{"role": "system", "content": sysmsg}, {"role": "user", "content": f"［文件1］\n{doc}\n\n問題：{q}"}])

def fit_doc(it, lo, hi):
    """Cut the item's real text (whole articles / whole sentences) so the FIRST TURN prompt is in [lo, hi] tokens
    for all three tokenizers. Keeps the answer sentence when the source gives one. Returns (doc, rest) or None."""
    full = doc_text(it["parts"])
    ss = sents(full)
    start = 0
    for a in it["answers"]:                     # start the window before the answer if a plain prefix would lose it
        k = full.find(a[:12]) if len(a) >= 4 else -1
        if k > 0:
            acc = 0
            for i, s in enumerate(ss):
                acc += len(s)
                if acc > k: start = max(0, i - 3); break
            break
    target = random.uniform(lo * 1.1, hi * 0.92)
    # binary search number of sentences (CPU tokenizer B as proxy), then verify all three
    lo_i, hi_i = start + 1, len(ss)
    while lo_i < hi_i:
        mid = (lo_i + hi_i + 1) // 2
        if ntok_first("B", "".join(ss[start:mid]), it["q"]) <= target: lo_i = mid
        else: hi_i = mid - 1
    end = lo_i
    for _ in range(40):
        doc = "".join(ss[start:end]).strip()
        n = [ntok_first(m, doc, it["q"]) for m in M3]
        if max(n) > hi: end -= 1; continue
        if min(n) < lo: return None
        if it["answers"] and not any(a[:12] in doc for a in it["answers"] if len(a) >= 4) and any(a[:12] in full for a in it["answers"] if len(a) >= 4):
            return None
        return doc, "".join(ss[end:]).strip(), dict(zip(M3, n))
    return None

def rest_passage(rest):
    """換條件: the next real part of the same source (more search results / rest of the document / rest of the meeting)."""
    out = ""
    for s in sents(rest):
        out += s
        if len(out) >= 900: break
    out = out[:1200]                                  # a source paragraph without sentence ends: hard cap
    return out.strip() if len(out.strip()) >= 200 else None

# assign items: session files (5 types x 3 lengths, as balanced as supply allows), topic-switch docs, one-shot files
by_type = {t: [it for it in items if it["type"] == t] for t in TYPES}
others = [it for it in items if it["type"] is None]
longtext, lt_files, used_items = [], [], set()
os.makedirs(os.path.join(OUT, "longtext"), exist_ok=True)

def build_turn_doc(it, bin_):
    f = fit_doc(it, *BINS[bin_])
    if not f: return None
    doc, rest, n = f
    rp = rest_passage(rest)
    if rp is None:
        p = take_passage(); rp = p["text"]; rsrc = p["src"]
    else:
        rsrc = it["src"] + ":" + it["qid"] + "(後段)"
    return dict(doc=doc, rest=rp, rest_src=rsrc, first_tokens=n)

# one-shot files get questions reserved first (from the questions with no type); the rest of those are topic-switch docs
N_SINGLE_RES = int(os.environ.get("N_SINGLE_RES", "60"))
single_reserved = others[:N_SINGLE_RES]
switch_pool = others[N_SINGLE_RES:]
def unused(t): return [it for it in by_type[t] if id(it) not in used_items]
def take_switch(bin_, ty):
    while switch_pool:
        it = switch_pool.pop()
        if id(it) in used_items: continue
        b = build_turn_doc(it, bin_)
        if b:
            used_items.add(id(it)); return it, b
    # then spare questions of the type that has the most left (never the session's own type, never twice)
    for t in sorted([t for t in TYPES if t != ty], key=lambda t: -len(unused(t))):
        for it in unused(t)[::-1]:
            b = build_turn_doc(it, bin_)
            if b: used_items.add(id(it)); return it, b
            used_items.add(id(it)); dropped.append("no-fit:" + it["qid"])
    return None, None

def make_session(it, bin_, b, k):
    ty = it["type"]
    sw_it, sw = take_switch(bin_, ty)
    if not sw_it: return None
    turns, cur_doc, cur_rest, cur_ty = [], b["doc"], (b["rest"], b["rest_src"]), ty
    vi = 0
    for mi, mode in enumerate(MODES):
        if mode == "初問":
            turns.append(dict(mode=mode, question=it["q"], retrieval="new_doc", doc=cur_doc, question_src="real", tokens_doc=b["first_tokens"]))
        elif mode == "換話題":
            cur_doc, cur_rest, cur_ty = sw["doc"], (sw["rest"], sw["rest_src"]), sw_it["type"] or ty
            turns.append(dict(mode=mode, question=sw_it["q"], retrieval="new_doc", doc=cur_doc, question_src="real",
                              doc_src=f"{sw_it['src']}:{sw_it['qid']}"))
        else:
            tpl = FOLLOW[cur_ty if cur_ty in FOLLOW else ty][mode][vi % 2]
            if mode == "追問細節":
                turns.append(dict(mode=mode, question=tpl, retrieval="same_doc", question_src="template"))
            elif mode == "換條件":
                turns.append(dict(mode=mode, question=tpl, retrieval="new_passage", doc=cur_rest[0], doc_src=cur_rest[1], question_src="template"))
            else:
                turns.append(dict(mode=mode, question=tpl, retrieval="none", question_src="template"))
        if mode == "要求整理": vi += 1
    fid = f"{TCODE[ty]}{LCODE[bin_]}_{k:03d}"
    f = dict(id=fid, kind="longtext", type=ty, length=bin_, length_range=list(BINS[bin_]), system=RAG_SYS,
             source=f"{it['src']}:{it['qid']}", switch_source=f"{sw_it['src']}:{sw_it['qid']}", turns=turns,
             first_turn_tokens=b["first_tokens"],
             note="長文本 8 輪：第 1 輪和換話題是真實題目，其餘追問句是研發部依 4 種方式寫的模板；A1：每輪重新檢索、歷史只留問答。")
    f["sha256"] = sha([f["system"], [(t["question"], t.get("doc", "")) for t in turns]])
    return f

counter = {}
progress = True
while progress:                                   # the 5 types take turns, so no type is used up as topic-switch docs
    progress = False
    for ty in TYPES:
        pool = unused(ty)
        if not pool: continue
        it = pool[0]; used_items.add(id(it)); progress = True
        for b_ in sorted(BINS, key=lambda b: counter.get((ty, b), 0)):   # the length with the fewest files first
            b = build_turn_doc(it, b_)
            if not b: continue
            k = counter.get((ty, b_), 0) + 1
            f = make_session(it, b_, b, k)
            if f: counter[(ty, b_)] = k; lt_files.append(f)
            break

# ---------------------------------------------------------------- 2. one-shot long text (V1 4.6K, V3 16K)
def single_rag(it, target, k, label):
    docs = [doc_text(it["parts"])]
    def msgs(ds):
        body = "".join(f"［文件{i + 1}］\n{d}\n\n" for i, d in enumerate(ds))
        return [{"role": "system", "content": RAG_SYS}, {"role": "user", "content": body + "問題：" + it["q"]}]
    srcs = [f"{it['src']}:{it['qid']}"]
    while max(cpu_tok.ntok(m, msgs(docs)) for m in M3) <= target:
        p = take_passage(); docs.append(p["text"]); srcs.append(p["src"])
    ss = sents(docs[-1]); lo, hi = 0, len(ss)
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if max(cpu_tok.ntok(m, msgs(docs[:-1] + ["".join(ss[:mid])])) for m in M3) <= target: lo = mid
        else: hi = mid - 1
    docs[-1] = "".join(ss[:lo]).strip()
    if not docs[-1]: docs.pop()
    mm = msgs(docs)
    n = {m: cpu_tok.ntok(m, mm) for m in M3}
    return dict(id=f"{label}_{k:03d}", kind="longtext_single", type=it["type"] or "其他", length=label, system=RAG_SYS,
                source=srcs[0], padding_sources=srcs[1:], messages=mm, tools=None, tokens=n, sha256=sha([mm, None]))

singles = []
rest_items = [it for it in single_reserved if id(it) not in used_items] + [it for it in items if id(it) not in used_items and it not in single_reserved]
random.shuffle(rest_items)
SINGLE_PLAN = [("4.6K", 4600), ("16K", 16384)]
si = {l: 0 for l, _ in SINGLE_PLAN}
for i, it in enumerate(rest_items):
    label, target = SINGLE_PLAN[i % 2]
    si[label] += 1
    singles.append(single_rag(it, target - 16, si[label], label)); used_items.add(id(it))

# ---------------------------------------------------------------- 3. tool sessions (BFCL v4) and one-shot tool requests
P = os.path.join(BFCL_PARENT, "bfcl_eval", "data")
def jl(p): return [json.loads(l) for l in open(p, encoding="utf-8")]
CLASS_DOC = {"GorillaFileSystem": "gorilla_file_system", "MathAPI": "math_api", "MessageAPI": "message_api",
             "TwitterAPI": "posting_api", "TicketAPI": "ticket_api", "TradingBot": "trading_bot",
             "TravelAPI": "travel_booking", "VehicleControlAPI": "vehicle_control"}
DOCS = {c: jl(os.path.join(P, "multi_turn_func_doc", f + ".json")) for c, f in CLASS_DOC.items()}
def to_schema(x):
    if isinstance(x, dict):
        y = {k: to_schema(v) for k, v in x.items() if k != "response"}
        t = y.get("type")
        if isinstance(t, str): y["type"] = {"dict": "object", "float": "number", "tuple": "array", "any": "string"}.get(t, t)
        return y
    return [to_schema(v) for v in x] if isinstance(x, list) else x
def tool_of(f):
    return {"type": "function", "function": {"name": f["name"], "description": f["description"], "parameters": to_schema(f["parameters"])}}
def parse_call(s, order):
    node = ast.parse(s, mode="eval").body
    name = node.func.id if isinstance(node.func, ast.Name) else node.func.attr
    args = {k.arg: ast.literal_eval(k.value) for k in node.keywords}
    for i, a in enumerate(node.args): args[order.get(name, [])[i]] = ast.literal_eval(a)
    return name, args

TOOL_TYPES = {"multi_turn_base": ("多步任務", "T2"), "multi_turn_miss_param": ("資料不完整", "T3"),
              "multi_turn_miss_func": ("沒有對的工具", "T4"), "multi_turn_long_context": ("工具回傳很長", "T5")}
tool_files, pad_tasks, failed = [], [], 0
first_seen, first_dup = set(), []          # BFCL reuses one base task in several sets (base / miss_param / long_context ...):
def first_key(classes, q0):                # same first user turn + same tools -> same first request -> keep only one
    return sha([sorted(classes), q0])
for s, (tname, code) in TOOL_TYPES.items():
    gts = {r["id"]: r["ground_truth"] for r in jl(os.path.join(P, "possible_answer", f"BFCL_v4_{s}.json"))}
    # BFCL's 4 multi-turn sets are the same 200 scenarios (id suffix) in 4 variants that share the first user turn:
    # each scenario goes to ONE set only (scenario number mod 4), so no two files share a scenario or a first request
    pos = list(TOOL_TYPES).index(s)
    tasks = [t for t in jl(os.path.join(P, f"BFCL_v4_{s}.json")) if t["id"] in gts and all(c in DOCS for c in t["involved_classes"])
             and int(t["id"].rsplit("_", 1)[1]) % 4 == pos]
    random.shuffle(tasks)
    k = 0
    for ti, t in enumerate(tasks):
        classes = t["involved_classes"]; missed = t.get("missed_function", {}) or {}
        fk = first_key(classes, t["question"][0])
        if fk in first_seen: first_dup.append(f"{s}:{t['id']}"); continue
        first_seen.add(fk)
        held = {n for v in missed.values() for n in v}
        excl = set(t.get("excluded_function", []))
        order = {f["name"]: list(f["parameters"].get("properties", {}).keys()) for c in classes for f in DOCS[c]}
        alltools = {f["name"]: tool_of(f) for c in classes for f in DOCS[c] if f["name"] not in excl}
        turns, n = [], 0
        try:
            for i, (q, calls) in enumerate(zip(t["question"], gts[t["id"]])):
                add = sorted(missed.get(str(i), []))
                user = [{"role": m["role"], "content": m["content"]} for m in q] or [{"role": "user", "content": ADDED_FUNCS}]
                tcs, res = [], []
                if calls:
                    res, _ = execute_multi_turn_func_call(calls, t["initial_config"], classes, "aiso_rd_bench", t["id"],
                                                          long_context=("long_context" in s))
                    for c in calls:
                        name, args = parse_call(c, order); n += 1
                        tcs.append({"id": f"call_{n}", "type": "function", "function": {"name": name, "arguments": json.dumps(args, ensure_ascii=False)}})
                    res = [str(r) for r in res]
                turns.append(dict(user=user, add_tools=add, gt_tool_calls=tcs, tool_results=res))
        except Exception:
            failed += 1; continue
        tools0 = [v for nm, v in alltools.items() if nm not in held]
        added = {nm: alltools[nm] for nm in held if nm in alltools}
        item = dict(kind="tool", type=tname, bfcl_set=s, source=f"{s}:{t['id']}", system=TOOL_SYS, tools=tools0,
                    tools_added_later=added, turns=turns)
        if ti % 10 < 6:                                     # 60 % of each set -> session files, 40 % -> history for one-shot files
            k += 1; item["id"] = f"{code}_{k:03d}"; item["sha256"] = sha([item["system"], item["tools"], item["turns"]])
            tool_files.append(item)
        else:
            pad_tasks.append(item)

live = [t for t in jl(os.path.join(P, "BFCL_v4_live_multiple.json")) if all(m["role"] == "user" for m in t["question"][0])]
random.shuffle(live)   # the 37 items that carry their own system message are left out (our system line comes first)
live_first, k = [], 0
live_seen = set()
for i, t in enumerate(live):
    fk = first_key([f["name"] for f in t["function"]], t["question"][0])
    if fk in live_seen: first_dup.append(f"live_multiple:{t['id']}"); continue
    live_seen.add(fk)
    tools = [tool_of(f) for f in t["function"]]
    user = [{"role": m["role"], "content": m["content"]} for m in t["question"][0]]
    item = dict(kind="tool", type="單步查詢", bfcl_set="live_multiple", source=f"live_multiple:{t['id']}", system=TOOL_SYS,
                tools=tools, tools_added_later={}, turns=[dict(user=user, add_tools=[], gt_tool_calls=[], tool_results=[])])
    if i % 2 == 0:
        k += 1; item["id"] = f"T1_{k:03d}"; item["sha256"] = sha([item["system"], item["tools"], item["turns"]]); tool_files.append(item)
    else:
        live_first.append(item)                             # the "new user request" at the end of one-shot tool files

if os.environ.get("DUMP_POOL"):                 # v5: build_inputs_chat_oneshot_4k_32k_64k.py builds the one-shot tool files from this pool
    json.dump(dict(pad_tasks=pad_tasks, live_first=live_first), open(os.environ["DUMP_POOL"], "w", encoding="utf-8"), ensure_ascii=False)
    print(f"pool dumped: pad_tasks {len(pad_tasks)} live_first {len(live_first)}"); sys.exit(0)

# one-shot tool requests: history = real BFCL sessions (their tool calls + real results) + read_document steps that
# return a real document (LongBench v2, about 8K tokens each), then a new real user request (live_multiple)
AG = json.load(open(AGENT, encoding="utf-8")); LDOCS = AG["docs"]; dcur = [0]
READ_DOC = {"type": "function", "function": {"name": "read_document", "description": "讀取公司文件庫中的一份文件（SOP、規範、紀錄），回傳全文。",
            "parameters": {"type": "object", "properties": {"doc_id": {"type": "string", "description": "文件編號"}}, "required": ["doc_id"]}}}
def flat_history(item, n0):
    msgs, n = [], n0
    for tr in item["turns"]:
        msgs += tr["user"]
        if tr["gt_tool_calls"]:
            ids = {}
            tcs = []
            for tc in tr["gt_tool_calls"]:
                n += 1; ids[tc["id"]] = f"call_{n}"; tcs.append(dict(tc, id=f"call_{n}"))
            msgs.append({"role": "assistant", "content": "", "tool_calls": tcs})
            for tc, r in zip(tcs, tr["tool_results"]):
                msgs.append({"role": "tool", "tool_call_id": tc["id"], "content": r})
    return msgs, n

pcur_t, lcur = [0], [0]
def single_tool(target, k, label):
    nxt = live_first[lcur[0]]; lcur[0] += 1
    final = nxt["turns"][0]["user"]
    tools, names = [READ_DOC], {"read_document"}
    def add_tools(ts):
        for t in ts:
            if t["function"]["name"] not in names: names.add(t["function"]["name"]); tools.append(t)
    add_tools(nxt["tools"])
    msgs, n, used, docs_used = [{"role": "system", "content": TOOL_SYS}], 0, [], []
    def cnt(mm, tt): return max(cpu_tok.ntok(m, mm, tt) for m in M3)
    while True:
        if pcur_t[0] < len(pad_tasks) and len(used) < 1:       # one real task history per file, the rest are document reads
            it = pad_tasks[pcur_t[0]]; pcur_t[0] += 1
            h, n2 = flat_history(it, n)
            keep_tools, keep_names = list(tools), set(names)
            add_tools(it["tools"] + list(it["tools_added_later"].values()))
            if cnt(msgs + h + final, tools) <= target: msgs += h; n = n2; used.append(it["source"])
            else: tools[:] = keep_tools; names.clear(); names.update(keep_names)
        if cnt(msgs + final, tools) > target - 600: break
        d = LDOCS[dcur[0]]; dcur[0] += 1; n += 1; docs_used.append(d["src"])
        msgs += [{"role": "user", "content": "請先查閱相關的作業文件再繼續。"},
                 {"role": "assistant", "content": "", "tool_calls": [{"id": f"call_{n}", "type": "function",
                  "function": {"name": "read_document", "arguments": json.dumps({"doc_id": f"DOC-{dcur[0]}"})}}]},
                 {"role": "tool", "tool_call_id": f"call_{n}", "content": d["text"]}]
        if cnt(msgs + final, tools) > target: break
    # cut the last message (a tool result / document) so the prompt is just under the target for all three models
    last = msgs[-1]; text = last["content"]
    lo, hi = 0, len(text)
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if cnt(msgs[:-1] + [dict(last, content=text[:mid])] + final, tools) <= target: lo = mid
        else: hi = mid - 1
    msgs[-1] = dict(last, content=text[:lo])
    mm = msgs + final
    ntk = {m: cpu_tok.ntok(m, mm, tools) for m in M3}
    return dict(id=f"{label}_{k:03d}", kind="tool_single", type="長任務最後一步", length=label, system=TOOL_SYS,
                source=nxt["source"], history_sources=used, doc_sources=docs_used, messages=mm, tools=tools, tokens=ntk,
                sha256=sha([mm, tools]))

N_TOOL_SINGLE = int(os.environ.get("N_TOOL_SINGLE", "60"))       # per length
tool_singles = []
for k in range(1, N_TOOL_SINGLE + 1):
    for label, target in [("4.6K", 4600), ("64K", 65536)]:
        if pcur_t[0] >= len(pad_tasks) or dcur[0] >= len(LDOCS) - 10: break
        tool_singles.append(single_tool(target - 16, k, label))

# ---------------------------------------------------------------- 4. write, refuse repeats, manifest
for d in ["longtext", "longtext_single", "tool", "tool_single"]:
    os.makedirs(os.path.join(OUT, d), exist_ok=True)
seen, man, refused = set(), [], []
def write(sub, f, tokens, srcs):
    if f["sha256"] in seen:                 # same content as an earlier file: refused, not written, counted
        refused.append(f["id"]); return
    seen.add(f["sha256"])
    json.dump(f, open(os.path.join(OUT, sub, f["id"] + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    man.append(dict(file=f"{sub}/{f['id']}.json", kind=f["kind"], type=f["type"], length=f.get("length", ""),
                    tokens_A=tokens.get("A", ""), tokens_B=tokens.get("B", ""), tokens_C=tokens.get("C", ""),
                    turns=len(f.get("turns", [])) or 1, sha256=f["sha256"], source=srcs))
for f in lt_files: write("longtext", f, f["first_turn_tokens"], f["source"] + " | 換話題 " + f["switch_source"])
for f in singles: write("longtext_single", f, f["tokens"], f["source"] + f" +{len(f['padding_sources'])} passages")
for f in tool_files:
    ntk = {m: cpu_tok.ntok(m, [{"role": "system", "content": f["system"]}] + f["turns"][0]["user"], f["tools"]) for m in M3}
    write("tool", f, ntk, f["source"])
for f in tool_singles: write("tool_single", f, f["tokens"], f"{f['source']} + {len(f['history_sources'])} tasks + {len(f['doc_sources'])} docs")
# source-level repeat check: every source document used once
srcs = [f["source"] for f in lt_files] + [f["switch_source"] for f in lt_files] + [f["source"] for f in singles] + \
       [f["source"] for f in tool_files] + [f["source"] for f in tool_singles] + [s for f in tool_singles for s in f["history_sources"]]
dups = {s for s in srcs if srcs.count(s) > 1}
if dups: raise SystemExit(f"REFUSED: source used twice {sorted(dups)[:5]}")
with open(os.path.join(OUT, "manifest.csv"), "w", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=list(man[0].keys())); w.writeheader(); w.writerows(man)
supply = {"longtext": {f"{t}/{b}": counter.get((t, b), 0) for t in TYPES for b in BINS},
          "longtext_single": {l: si[l] for l, _ in SINGLE_PLAN},
          "tool": {t: sum(1 for f in tool_files if f["type"] == t and f["id"] not in refused) for t in ["單步查詢"] + [v[0] for v in TOOL_TYPES.values()]},
          "tool_single": {l: sum(1 for f in tool_singles if f["length"] == l) for l in ["4.6K", "64K"]},
          "dropped_repeated_sources": len(dropped), "refused_same_sha256": refused, "bfcl_replay_failed": failed, "bfcl_same_first_turn_dropped": len(first_dup),
          "unclassified_questions_used_for_topic_switch_or_one_shot": len(others),
          "passages_used": pcur[0], "passages_total": len(passages), "longbench_v2_docs_used": dcur[0]}
json.dump(supply, open(os.path.join(OUT, "supply.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(supply, ensure_ascii=False, indent=1))
