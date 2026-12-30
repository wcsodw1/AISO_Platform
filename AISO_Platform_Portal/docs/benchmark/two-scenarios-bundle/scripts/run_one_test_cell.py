#!/usr/bin/env python3
"""Step 2 (the test machine). POC retest v5 (研發部 2026-12-29; ChatGPT v2 case IDs). One round of one cell.

Three models on every card, side by side: A Gemma 4 26B / B Qwen3.6 35B / C Qwen3.8 27B (llama.cpp b12887, Q4_K_M, KV f16).
Cell name  <case>[_off]@<level>
  case   ①  A0          長文本・單次 4K       one-shot: real question + its own retrieved documents, 3,800-4,096 tokens
         ②  A1          長文本・連續追問      sessions, 8 turns, re-retrieval every turn, history keeps only Q + A
         ③  A2-16K      長文本・整個流程 16K  sessions (長 files), history KEEPS every retrieved block; the last turn grows
                                             naturally (reported as measured, never padded)
         ④  B0          一般對話・單次 4K     one-shot: real BFCL task history + a new real request (no documents)
         ⑤  B1          一般對話・完整任務    sessions: BFCL tasks replayed step by step (real simulator results)
         ⑥  B2-32K / B3-64K  一般對話・32K／64K  one-shot stress: real task + read_document of ONE LongBench v2 document +
                                             that document's own question (壓力級距)
         ⑦  C-100       巔峰（整台）          sessions, 70 % 長文本 A1 + 30 % 工具 B1, closed loop (a finished session is
                                             replaced at once, the number in flight stays at the level)
         ⑧  R-staggered 日常使用              the same mix, start spread over 120 s, 30-120 s pause between a person's
                                             turns (規劃值), 0 s between tool steps, one session per person
         ⑨  W-aligned   最壞情況              one session per person (長文本 中/長 files in A2 + multi-step tools), everyone waits at the last turn and
                                             all last turns are sent together; only those last turns are scored
         ⑩  N-100       一般情境（整台，12/30）  closed loop, 70 % 長文本 ① A0 one-shot 4K + 30 % 一般對話 ④ B0 one-shot 4K;
                                             a finished request is replaced at once by a NEW file (100 in flight)
         ⑪  X-100       極端情境（整台，12/30）  closed loop, 70 % 長文本 ③ A2-16K sessions (長 files, every retrieved block
                                             kept) + 30 % 一般對話 ⑥ B3-64K one-shot 64K; same replacement rule
                     (⑩ ⑪: cache off, every request cache_n = 0; a round ends when every person finished at least one unit
                      = one one-shot request or one whole session, like ⑦)
  readable names (12/30) for ⑩ ⑪: <models>-<typical|extreme>-<N>users-8gpu-chat<4k|64k>-long<4k|16k>
         <models> 3models      = A B C on every card (= N-100@c<N> / X-100@c<N>)
                  gemma26b / qwen36-35b / qwen38-27b / inkling = ONE model on all 8 cards (100 people all on it)
         e.g. 3models-typical-100users-8gpu-chat4k-long4k, inkling-extreme-100users-8gpu-chat64k-long16k
  _off   cache-off control for the continuing cases (A1, B1, C-100, R-staggered)
  level  np<n>  one card (GPUS has 1 card): n requests per model on it (n = 1..5), 3n in flight
         c<N>   whole machine (GPUS has 8 cards): N in flight in total; models N//3 (+1 to A, then B); 工具 = N - round-half-up(0.7N)
                spread evenly over the models (100 -> A 24+10, B 23+10, C 23+10); every session goes to the card that
                has the fewest of that model's sessions of its kind (at most 5 per model per card at 100)
Cache rule (負責人 12/29 「記得kv cache reuse 要避開(除非延續的harness)」):
  one-shot cases, A2-16K, W-aligned and every _off cell: server --no-cache-prompt --cache-ram 0, request cache_prompt false,
    every request must have cache_n = 0
  continuing cases (A1 B1 C-100 R-staggered): server without --no-cache-prompt, --cache-ram 0, cache_prompt true; every
    session starts its system line with its own id (no two sessions share a prefix); a session's first request must have
    cache_n <= 10 and every later one cache_n <= its own previous input -> otherwise the cell is void (作廢)
Inputs: inputs/ (1c / 1d / 1e). A file is used ONCE in the whole test (out/<run>/used_files.txt, path + sha256), every
request sha256 is registered (used_requests_sha256.txt) and a repeat is refused, across cells, rounds and cards.
Short supply stops the worker and the round says so (exit 3); never reused.
Checkpoint: <out>/<cell>/round<R>/ {requests.jsonl, round.json, DONE}; DONE is written last (atomic rename).

usage: run_one_test_cell.py plan <cell>                  -> "<model> <parallel> <ctx>" for run_test_matrix.sh (same on every card)
       run_one_test_cell.py run  <cell> <round> <outdir>
       run_one_test_cell.py dry  <cell> <round> <outdir>  (Mac, CPU tokenizer, no server, simulated timing)
"""
import json, sys, os, time, random, threading, http.client, subprocess, hashlib, glob, socket, re

D = os.path.dirname(os.path.abspath(__file__))
INP = os.environ.get("INPUTS_DIR") or os.environ.get("INPUTS", os.path.join(D, "inputs"))      # INPUTS_DIR=inputs_v6 (12/29 22:4x); relative = next to this script
if not os.path.isabs(INP): INP = os.path.join(D, INP)
GPUS = [int(g) for g in os.environ.get("GPUS", "1").split(",")]
NAME = {"A": "Gemma 4 26B", "B": "Qwen3.6 35B", "C": "Qwen3.8 27B", "D": "Inkling 2 Mini"}
OUT_MAX, KW = 512, {"enable_thinking": False}
# LiteLLM (研發部 12/29): BASE_URL set -> every chat request goes to that one entry point (5_litellm.py proxy) with
# model gemma26 / qwen36 / qwen38, the proxy's Bearer key (file LITELLM_KEY_FILE, default <OUT>/litellm.key; never
# printed or logged) and metadata.session_id (for its session_affinity check). The card LiteLLM chose is read from the
# response header x-litellm-model-id ("g<gpu>-<name>") and recorded as gpu / gpu_uuid; our own pick is gpu_client_pick.
# Token counting (/apply-template, /tokenize) still goes straight to a llama-server of the same model (no slot use).
BASE_URL = os.environ.get("BASE_URL", "").rstrip("/")
LNAME = {"A": "gemma26", "B": "qwen36", "C": "qwen38", "D": "inkling2mini"}
L_SESS = int(os.environ.get("L_SESS", "16384"))      # per-session budget 長文本 A1 (8K document + 7 turns of Q/A)
A2_SESS = int(os.environ.get("A2_SESS", "32768"))    # 長文本 A2: every retrieved block stays in the history
T_SESS = int(os.environ.get("T_SESS", "49152"))      # 工具 session: BFCL long_context reaches 47K
PER_CARD_MAX = 5
CASES = {
    "A0":          dict(no="①", title="長文本・單次 4K",        mode="single", kinds="L", L=("longtext_single", "4K", 4096)),
    "A1":          dict(no="②", title="長文本・連續追問",        mode="closed", kinds="L", hist="A1", cont=True),
    "A2-16K":      dict(no="③", title="長文本・整個流程 16K",    mode="closed", kinds="L", hist="A2", Llen="長"),
    "B0":          dict(no="④", title="一般對話・單次 4K",       mode="single", kinds="T", T=("tool_single", "4K", 4096)),
    "B1":          dict(no="⑤", title="一般對話・完整任務",      mode="closed", kinds="T", cont=True),
    "B2-32K":      dict(no="⑥", title="一般對話・整個流程 32K",  mode="single", kinds="T", T=("tool_single", "32K", 32768), stress=True),
    "B3-64K":      dict(no="⑥", title="一般對話・整個流程 64K",  mode="single", kinds="T", T=("tool_single", "64K", 65536), stress=True),
    "C-100":       dict(no="⑦", title="巔峰（整台）",            mode="closed", kinds="LT", hist="A1", cont=True),
    "N-100":       dict(no="⑩", title="一般情境（整台）",        mode="mixed",  kinds="LT",
                        L=("longtext_single", "4K", 4096), T=("tool_single", "4K", 4096)),
    "X-100":       dict(no="⑪", title="極端情境（整台）",        mode="mixed",  kinds="LT", hist="A2", Llen="長",
                        T=("tool_single", "64K", 65536), stress=True),
    "R-staggered": dict(no="⑧", title="日常使用",                mode="daily",  kinds="LT", hist="A1", cont=True),
    "W-aligned":   dict(no="⑨", title="最壞情況",                mode="aligned", kinds="LT", hist="A2", Llen="中",
                        Ttypes=("工具回傳很長", "多步任務", "資料不完整", "沒有對的工具"), stress=True),
}

PORT_BASE = int(os.environ.get("PORT_BASE", "18100"))      # tests only; real runs 18100 (5_litellm.py / 6_monitor.py assume it)
def port(g, m): return PORT_BASE + 10 * g + "ABCD".index(m) + 1     # D (Inkling) = +4, used only by one-model cells
def sha(x): return hashlib.sha256(json.dumps(x, ensure_ascii=False, sort_keys=True).encode()).hexdigest()

MODEL_PREFIX = {"3models": "ABC", "gemma26b": "A", "qwen36-35b": "B", "qwen38-27b": "C", "inkling": "D"}
SCEN = {"typical": ("N-100", "chat4k", "long4k"), "extreme": ("X-100", "chat64k", "long16k")}
def parse_cell(c):
    """-> case, off, level, cfg (cfg["models"] = the models on every card)"""
    n = re.fullmatch(r"(3models|gemma26b|qwen36-35b|qwen38-27b|inkling)-(typical|extreme)-(\d+)users-8gpu-(chat\d+k)-(long\d+k)", c)
    if n:
        case, ch, lo = SCEN[n.group(2)]
        if (n.group(4), n.group(5)) != (ch, lo): raise SystemExit(f"{c}: {n.group(2)} is {ch}-{lo}")
        cfg = dict(CASES[case]); cfg["cache"] = False; cfg["models"] = MODEL_PREFIX[n.group(1)]
        return case, False, f"c{n.group(3)}", cfg
    m = re.fullmatch(r"(.+?)(_off)?@(np\d+|c\d+)", c)
    if not m or m.group(1) not in CASES: raise SystemExit(f"unknown cell {c}")
    case, off, lev = m.group(1), bool(m.group(2)), m.group(3)
    cfg = dict(CASES[case]); cfg["models"] = "ABC"
    if off and not cfg.get("cont"): raise SystemExit(f"{c}: _off only for continuing cases")
    cfg["cache"] = bool(cfg.get("cont")) and not off
    return case, off, lev, cfg

def split(n_total, kinds, ms="ABC"):
    """-> {model: [kind, ...]} for the whole level (8-card: over all cards; one card: on that card).
    ms = the models (ABC, or one model for the one-model cells: then it gets everyone)."""
    k = len(ms)
    nm = {m: n_total // k for m in ms}
    for m in ms[: n_total % k]: nm[m] += 1
    if kinds == "L": return {m: ["L"] * nm[m] for m in ms}
    if kinds == "T": return {m: ["T"] * nm[m] for m in ms}
    nt = n_total - int(0.7 * n_total + 0.5); tm = {m: nt // k for m in ms}
    for m in ms[: nt % k]: tm[m] += 1
    return {m: ["L"] * (nm[m] - tm[m]) + ["T"] * tm[m] for m in ms}

def one_shot(cfg, k): return cfg["mode"] == "single" or (cfg["mode"] == "mixed" and k in cfg)   # ⑩ ⑪: per kind
def budget(cfg, k):
    if one_shot(cfg, k): return cfg[k][2] + OUT_MAX + 64
    if k == "L": return A2_SESS if cfg.get("hist") == "A2" else L_SESS
    return T_SESS

CELL = sys.argv[2]; CASE, OFF, LEVEL, CFG = parse_cell(CELL)
NCARD = 1 if LEVEL.startswith("np") else len(GPUS)
N_TOTAL = 3 * int(LEVEL[2:]) if LEVEL.startswith("np") else int(LEVEL[1:])
MODELS = CFG["models"]
SPLIT = split(N_TOTAL, CFG["kinds"], MODELS)
# per card capacity, per model and kind (sessions spread evenly; a card never gets more than its share)
CAP = {m: {k: -(-SPLIT[m].count(k) // NCARD) for k in "LT"} for m in MODELS}
if len(MODELS) == 1: PER_CARD_MAX = 16          # one model on the card: 100 people / 8 cards = 13 slots

if sys.argv[1] == "plan":
    if LEVEL.startswith("c") and any(sum(CAP[m].values()) > PER_CARD_MAX for m in MODELS):
        raise SystemExit(f"{CELL}: more than {PER_CARD_MAX} per model per card")
    print("cache", "on" if CFG["cache"] else "off")
    for m in MODELS:
        par = max(1, sum(CAP[m].values())); ctx = sum(CAP[m][k] * budget(CFG, k) for k in CFG["kinds"]) or budget(CFG, CFG["kinds"][0])
        print(m, par, (ctx + 255) // 256 * 256)
    sys.exit(0)

MODE_RUN = sys.argv[1]; DRY = MODE_RUN == "dry"
R, OUT = int(sys.argv[3]), sys.argv[4]
if DRY:
    GPUS = GPUS if len(GPUS) == NCARD else list(range(NCARD))
    import count_tokens_on_cpu as cpu_tok
elif LEVEL.startswith("np") and len(GPUS) != 1: raise SystemExit(f"{CELL} is a one-card cell, GPUS={GPUS}")
elif LEVEL.startswith("c") and len(GPUS) < 2: raise SystemExit(f"{CELL} is a whole-machine cell, GPUS={GPUS}")
RUN_ID = os.environ.get("RUN_ID", "dry" if DRY else "run")
os.makedirs(OUT, exist_ok=True)
RDIR = os.path.join(OUT, CELL, f"round{R}")
if os.path.exists(os.path.join(RDIR, "DONE")): print(json.dumps(dict(cell=CELL, round=R, skipped="DONE"))); sys.exit(0)
if os.path.exists(RDIR):                                       # an interrupted round: keep it aside, run it again with NEW files
    os.rename(RDIR, RDIR + f".aborted.{int(time.time())}")
os.makedirs(RDIR)
ENV = json.load(open(os.path.join(OUT, CELL, "env.json"))) if os.path.exists(os.path.join(OUT, CELL, "env.json")) else {}
if BASE_URL:
    from urllib.parse import urlparse
    _u = urlparse(BASE_URL); LHOST, LPORT = _u.hostname, _u.port or 80
    LPATH = (_u.path or "") if (_u.path or "").endswith("/v1") else (_u.path or "") + "/v1"
    _kf = os.environ.get("LITELLM_KEY_FILE", os.path.join(OUT, "litellm.key"))
    if not DRY:
        try: LKEY = open(_kf).read().strip()
        except OSError: sys.exit(f"BASE_URL set but no LiteLLM key file ({_kf}); start 5_litellm.py first or set LITELLM_KEY_FILE")
    else: LKEY = ""
lock = threading.Lock()
USED_F, USED_R = os.path.join(OUT, "used_files.txt"), os.path.join(OUT, "used_requests_sha256.txt")
import fcntl
class Register:
    """A text file of used ids shared by every process on this OUT (8 cards at once): each check-and-add runs under an
    fcntl lock on the file, after reading what other processes appended since our last read (offset)."""
    def __init__(self, path):
        self.path, self.ids, self.off = path, set(), 0
        open(path, "a").close()
    def _refresh(self, fh):
        fh.seek(self.off); t = fh.read(); self.off = fh.tell(); self.ids.update(t.split())
    def __contains__(self, x):
        with open(self.path, "r") as fh:
            fcntl.flock(fh, fcntl.LOCK_SH)
            try: self._refresh(fh)
            finally: fcntl.flock(fh, fcntl.LOCK_UN)
        return x in self.ids
    def claim(self, ids, check=None):
        """under the lock: re-read; if any id is already used return False; else (check() must pass) append all, True"""
        with open(self.path, "a+") as fh:
            fcntl.flock(fh, fcntl.LOCK_EX)
            try:
                self._refresh(fh)
                if any(i in self.ids for i in ids): return False
                if check and not check(): return False
                fh.seek(0, 2); fh.write("".join(i + "\n" for i in ids)); fh.flush(); os.fsync(fh.fileno())
                self.off = fh.tell(); self.ids.update(ids); return True
            finally: fcntl.flock(fh, fcntl.LOCK_UN)
used_files, used_req = Register(USED_F), Register(USED_R)

# ---------------------------------------------------------------- input queues (each file once in the whole test)
def files(sub, pred=None):
    def key(p):
        b = os.path.basename(p)[:-5]; pre, num = b.rsplit("_", 1); return (int(num), pre)
    fs = [p for p in glob.glob(os.path.join(INP, sub, "*.json")) if pred is None or pred(os.path.basename(p)[:-5])]
    return sorted(fs, key=key)

def args_ok(f):
    """every replayed tool call must have JSON-object arguments: Gemma 4's chat template raises (HTTP 500) on anything
    else (12/29 21:34, glaive T1_5387 had arguments = a JSON list). Such a file is skipped, never claimed (3 glaive files)."""
    calls = [c for t in f.get("turns", []) for c in t.get("gt_tool_calls", [])]
    calls += [c for m in f.get("messages") or [] for c in (m.get("tool_calls") or [])]
    for c in calls:
        a = c.get("function", {}).get("arguments")
        try: v = json.loads(a) if isinstance(a, str) else a
        except Exception: return False
        if not isinstance(v, dict): return False
    return True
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
def schema_ok(f):
    tools = list(f.get("tools") or []) + list((f.get("tools_added_later") or {}).values())
    for t in tools:
        fn = t.get("function", t) if isinstance(t, dict) else {}
        e = schema_bad(fn.get("parameters"), f"{fn.get('name')}.parameters")
        if e: return False
    return True
skipped_bad_args = []; skipped_bad_schema = []; skipped_too_long = []
class Queue:
    """Files in order; with bucket=f(name), draws from the bucket that has the largest share left, so every cell and
    round gets about the same mix of lengths / task types (whatever order the cells run in)."""
    def __init__(self, paths, filt=None, bucket=None):
        self.filt = filt; self.bucket = bucket or (lambda b: "")
        self.b = {}
        for p in paths: self.b.setdefault(self.bucket(os.path.basename(p)[:-5]), []).append(p)
        self.n0 = {k: len(v) for k, v in self.b.items()}; self.i = {k: 0 for k in self.b}
    def _next(self):
        live_ = [k for k in self.b if self.i[k] < len(self.b[k])]
        if not live_: return None
        k = max(sorted(live_), key=lambda k: (len(self.b[k]) - self.i[k]) / self.n0[k])
        p = self.b[k][self.i[k]]; self.i[k] += 1; return p
    def take(self):
        with lock:
            while True:
                p = self._next()
                if p is None: return None, None
                rel = os.path.relpath(p, INP)
                if rel in used_files: continue                      # cheap pre-check (re-reads the tail)
                f = json.load(open(p, encoding="utf-8"))
                if self.filt and not self.filt(f): continue
                if not args_ok(f): skipped_bad_args.append(rel); continue
                if not schema_ok(f): skipped_bad_schema.append(rel); continue
                if used_files.claim([rel, f["sha256"]]): return rel, f
                if rel not in used_files.ids: raise SystemExit(f"REFUSED: {rel} content already used")
                # another card took this file between the pre-check and the lock -> next file
    def left(self): return sum(len(v) - self.i[k] for k, v in self.b.items())

LCODE = {"短": "S", "中": "M", "長": "L"}
lens = {LCODE[x] for x in CFG.get("Llen", "短中")}          # 長 files are kept for ③ A2-16K, ⑨ W-aligned and ⑪ X-100
if one_shot(CFG, "L"): QL = Queue(files(CFG["L"][0], lambda b: b.startswith(CFG["L"][1] + "_"))) if "L" in CFG else None
else: QL = Queue(files("longtext", lambda b: b[2] in lens), bucket=lambda b: b[2])
if one_shot(CFG, "T"): QT = Queue(files(CFG["T"][0], lambda b: b.startswith(CFG["T"][1] + "_"))) if "T" in CFG else None
else: QT = Queue(files("tool"), (lambda f: f["type"] in CFG["Ttypes"]) if CFG.get("Ttypes") else None, bucket=lambda b: b[:2])

# ---------------------------------------------------------------- servers: load metrics, dispatch
SERV = [(g, m) for g in GPUS for m in MODELS]
live = {s: dict(L=0, T=0, req=0) for s in SERV}                  # our sessions / requests per server
metrics = {s: dict(running=0, queued=0) for s in SERV}
inflight = [0]; rows = []; shortage = []; violations = []
def poll_metrics():
    while not done_all[0]:
        for s in SERV:
            if DRY: metrics[s] = dict(running=live[s]["req"], queued=0); continue
            try:
                c = http.client.HTTPConnection("127.0.0.1", port(*s), timeout=2); c.request("GET", "/metrics"); t = c.getresponse().read().decode()
                v = {k: float(x) for k, x in re.findall(r"^llamacpp:(requests_processing|requests_deferred)\s+([0-9.e+]+)", t, re.M)}
                metrics[s] = dict(running=int(v.get("requests_processing", 0)), queued=int(v.get("requests_deferred", 0)))
            except Exception: pass
        time.sleep(1.0)
def pick(m, k):
    """the card with the fewest of this model's sessions of this kind; ties -> fewest requests, then lowest index"""
    with lock:
        cand = [g for g in GPUS if live[(g, m)][k] < CAP[m][k]] or list(GPUS)
        g = min(cand, key=lambda g: (live[(g, m)][k], live[(g, m)]["req"], g)); live[(g, m)][k] += 1
        return g
def release(g, m, k):
    with lock: live[(g, m)][k] -= 1

def header_tokens(g, m, msgs, tools, tag):
    """tokens before the first place the session's own tag appears = the most another session can share"""
    if DRY: p = cpu_tok.render(tk(m), msgs, tools)
    else:
        body = {"messages": msgs, "chat_template_kwargs": KW}
        if tools: body["tools"] = tools
        c = http.client.HTTPConnection("127.0.0.1", port(g, m), timeout=120)
        c.request("POST", "/apply-template", json.dumps(body), {"Content-Type": "application/json"}); p = json.loads(c.getresponse().read())["prompt"]
    i = p.find(tag)
    if i < 0: return None
    if DRY: return cpu_tok.ntext(tk(m), p[:i])
    c.request("POST", "/tokenize", json.dumps({"content": p[:i], "add_special": True}), {"Content-Type": "application/json"})
    return len(json.loads(c.getresponse().read())["tokens"])
def tk(m): return m if m in cpu_tok.DIRS else "C"   # dry run only: Inkling has no tokenizer on the Mac -> Qwen3.8's stands in
def count_tokens(g, m, msgs, tools):
    if DRY: return cpu_tok.ntok(tk(m), msgs, tools)
    body = {"messages": msgs, "chat_template_kwargs": KW}
    if tools: body["tools"] = tools
    c = http.client.HTTPConnection("127.0.0.1", port(g, m), timeout=120)
    c.request("POST", "/apply-template", json.dumps(body), {"Content-Type": "application/json"}); p = json.loads(c.getresponse().read())["prompt"]
    c.request("POST", "/tokenize", json.dumps({"content": p, "add_special": True}), {"Content-Type": "application/json"})
    return len(json.loads(c.getresponse().read())["tokens"])

STAND_IN = {"L": "（dry run 代替回答）" + "根據文件內容整理如下：" * 34, "T": "（dry run 代替回答）工具已完成。"}
DRY_SCALE = float(os.environ.get("DRY_SCALE", "0.004"))
UUID = ENV.get("gpu_uuid", {})
def model_env(g, m): return ENV.get("servers", {}).get(f"g{g}_{m}", {})

def chat(g, m, msgs, tools, meta):
    rid = sha([msgs, tools])
    if CFG["cache"] and meta.get("turn_id") == 1 and meta.get("step") == 1 and meta.get("session_id"):
        meta["shared_header_tokens"] = header_tokens(g, m, msgs, tools, tagtext(meta["session_id"]))
    with lock:
        if not used_req.claim([rid]): raise SystemExit(f"REFUSED: repeated request {meta.get('file')}")
        inflight[0] += 1; at_send = inflight[0]; live[(g, m)]["req"] += 1
        run_now = sum(v["running"] for v in metrics.values()); q_now = sum(v["queued"] for v in metrics.values())
    se = model_env(g, m)
    r = dict(run_id=RUN_ID, case_id=CASE, case_no=CFG["no"], case_title=CFG["title"], cell=CELL, level=LEVEL, repeat=R,
             host=ENV.get("host", socket.gethostname() if not DRY else "dry"), gpu=g, gpu_uuid=UUID.get(str(g)), model=NAME[m],
             model_sha256=se.get("model_sha256"), engine_build=ENV.get("engine"), all_flags=se.get("flags"),
             profile="max512 natural EOS", mode=CFG["mode"], cache_mode="own-session" if CFG["cache"] else "off",
             stress=bool(CFG.get("stress")), endpoint="/v1/chat/completions", prompt_sha256=rid,
             context_limit=se.get("ctx_per_slot"), kv_pool_mib=se.get("kv_mib"), weight_buffer_mib=se.get("model_mib"),
             compute_buffer_mib=se.get("compute_mib"), requests_inflight=at_send, requests_running=run_now, requests_queued=q_now,
             server_inflight_at_send=live[(g, m)]["req"], n_messages=len(msgs), n_tools=len(tools or []),
             input=json.dumps(msgs, ensure_ascii=False), out_max=OUT_MAX, ok=False, status="FAIL", error=None,
             started_at=time.strftime("%Y-%m-%dT%H:%M:%S"), t_send=round(time.time(), 3), **meta)
    content, tcs = "", {}
    if DRY:
        k = meta["kind"]; content = f"{STAND_IN[k]}［{meta['file']} {g}/{m}/{meta['session_id']} t{meta['turn_id']}.{meta['step']}］"
        n = cpu_tok.ntok(tk(m), msgs, tools); out_n = 300 if k == "L" else 40
        time.sleep(DRY_SCALE * (n / 6000 + out_n / 22))
        r.update(ok=True, status="OK", input_tokens=n, prompt_n=n, cache_n=0, generated_tokens=out_n, output=content,
                 ttft_client_s=0.0, decode_tps=0.0)
    else:
        body = {"messages": msgs, "max_tokens": OUT_MAX, "temperature": 0, "stream": True, "cache_prompt": CFG["cache"],
                "chat_template_kwargs": KW, "stream_options": {"include_usage": True}}   # usage survives LiteLLM, timings do not
        if tools: body["tools"] = tools
        hd = {"Content-Type": "application/json"}
        if BASE_URL:
            body["model"] = LNAME[m]; body["metadata"] = {"session_id": meta.get("session_id") or f"{CELL}-{R}-{meta.get('file')}"}
            hd["Authorization"] = "Bearer " + LKEY
        t0 = time.time(); first = None; last_tok = None; tim = {}; usage = {}; fin = None; out = []; tt = []; r["route"] = "litellm" if BASE_URL else "direct"
        try:
            if BASE_URL:
                c = http.client.HTTPConnection(LHOST, LPORT, timeout=3600); c.request("POST", LPATH + "/chat/completions", json.dumps(body), hd)
            else:
                c = http.client.HTTPConnection("127.0.0.1", port(g, m), timeout=3600); c.request("POST", "/v1/chat/completions", json.dumps(body), hd)
            resp = c.getresponse()
            if BASE_URL:
                r["litellm_attempted_retries"] = resp.getheader("x-litellm-attempted-retries")
                mid = resp.getheader("x-litellm-model-id"); r.update(litellm_model_id=mid, gpu_client_pick=g, endpoint="LiteLLM " + LPATH + "/chat/completions")
                mg = re.match(r"g(\d+)-", mid or "")
                if mg:
                    ga = int(mg.group(1)); se2 = model_env(ga, m)
                    r.update(gpu=ga, gpu_uuid=UUID.get(str(ga)), context_limit=se2.get("ctx_per_slot"), all_flags=se2.get("flags"))
            if resp.status != 200: raise RuntimeError(f"HTTP {resp.status} {resp.read()[:300]!r}")
            for line in resp:
                if not line.startswith(b"data:") or line.strip() == b"data: [DONE]": continue
                x = json.loads(line[5:])
                for ch in x.get("choices", []):
                    d = ch.get("delta", {}); fin = ch.get("finish_reason") or fin
                    if d.get("reasoning_content"): r["reasoning_seen"] = True      # thinking must stay off (also via LiteLLM)
                    piece = (d.get("content") or "") + (d.get("reasoning_content") or "")
                    for tc in d.get("tool_calls") or []:
                        t = tcs.setdefault(tc.get("index", 0), {"name": "", "arguments": ""})
                        fn = tc.get("function", {}); t["name"] += fn.get("name") or ""; t["arguments"] += fn.get("arguments") or ""
                        piece += (fn.get("name") or "") + (fn.get("arguments") or "")
                    if piece:
                        last_tok = time.time()
                        if first is None: first = last_tok
                        out.append(piece); tt.append(round(last_tok - t0, 4))   # per-chunk arrival time (12/30: real-time stalls)
                    content += d.get("content") or ""
                if x.get("timings"): tim = x["timings"]
                if x.get("usage"): usage = x["usage"]
                if x.get("error"): raise RuntimeError(str(x["error"])[:300])
            t1 = time.time()
            if not tim and usage and BASE_URL:
                # LiteLLM drops llama.cpp's timings; rebuild them from usage (prompt_tokens_details.cached_tokens is
                # llama.cpp's cache_n, checked equal on the direct path 12/29) and client-side token times for tok/s.
                ut = usage.get("prompt_tokens") or 0; uc = (usage.get("prompt_tokens_details") or {}).get("cached_tokens")
                gn = usage.get("completion_tokens") or 0
                dt = (last_tok - first) if (first and last_tok and last_tok > first) else 0
                if uc is not None:
                    tim = {"prompt_n": ut - uc, "cache_n": uc, "predicted_n": gn,
                           "predicted_per_second": (gn - 1) / dt if dt and gn > 1 else 0, "prompt_per_second": 0}
                    r["timings_source"] = "usage+client"
            elif tim: r["timings_source"] = "server"
            if usage and tim and r.get("timings_source") == "server":
                uc = (usage.get("prompt_tokens_details") or {}).get("cached_tokens")
                if uc is not None and uc != tim.get("cache_n"): r["usage_cache_mismatch"] = [uc, tim.get("cache_n")]
            pn, cn = tim.get("prompt_n"), tim.get("cache_n")
            r.update(ok=bool(tim), status="OK" if tim else "FAIL", ttft_client_s=round(first - t0, 3) if first else None,
                     ttft_server_s=round(tim.get("prompt_ms", 0) / 1000, 3) if tim.get("prompt_ms") else None, total_s=round(t1 - t0, 2),
                     prompt_n=pn, cache_n=cn, input_tokens=(pn or 0) + (cn or 0), generated_tokens=tim.get("predicted_n"),
                     decode_tps=round(tim.get("predicted_per_second", 0), 2), prefill_tps=round(tim.get("prompt_per_second", 0), 1),
                     finish_reason=fin, model_tool_calls=list(tcs.values()), output="".join(out))
            if len(tt) > 1:                                    # inter-token gaps seen by the client (ITL): p95, longest stall, stalls > 1 s
                gp = sorted(y - x for x, y in zip(tt, tt[1:]))
                r.update(token_times=tt, itl_p50_s=round(gp[len(gp) // 2], 4), itl_p95_s=round(gp[min(len(gp) - 1, int(0.95 * len(gp)))], 4),
                         itl_max_s=round(gp[-1], 3), itl_gaps_over_1s=sum(1 for v in gp if v > 1.0))
            if not tim: r["error"] = "no timings in stream"
            if fin == "length" and (tim.get("predicted_n") or 0) < OUT_MAX: r.update(ok=False, status="FAIL", error="cut short")
        except Exception as e:
            r["error"] = repr(e)[:500]
    r["ended_at"] = time.strftime("%Y-%m-%dT%H:%M:%S")
    # cache checks
    cn = r.get("cache_n") or 0
    if r["ok"]:
        if not CFG["cache"] and cn != 0: violations.append(f"cache off but cache_n={cn} {meta['session_id']} t{meta['turn_id']}")
        if CFG["cache"]:
            if meta["turn_id"] == 1 and meta["step"] == 1:
                hdr = meta.get("shared_header_tokens")
                lim = (hdr + 2) if hdr is not None else 10     # template header (+2 for token boundary); tag missing -> 10
                if cn > lim: violations.append(f"first request cache_n={cn} > header {hdr}+2 {meta['session_id']}")
            if meta.get("prev_input") is not None and cn > meta["prev_input"]: violations.append(f"cache_n {cn} > own previous input+output {meta['prev_input']} {meta['session_id']}")
    with lock:
        inflight[0] -= 1; live[(g, m)]["req"] -= 1; r["requests_inflight_at_done"] = inflight[0]; rows.append(r)
    return r, content

# ---------------------------------------------------------------- request patterns
rng = random.Random(f"{RUN_ID}-{CELL}-{R}")
def pause(lo, hi, r):
    s = rng.uniform(lo, hi); r["pause_before_next_s"] = round(s, 1)
    if not DRY: time.sleep(s)
def tagtext(sid): return f"{hashlib.sha256(sid.encode()).hexdigest()[:8]} 會話編號 {sid}"
def sysline(f, sid):
    if not CFG["cache"] and CFG["mode"] == "single": return f["system"]
    return f"{tagtext(sid)}\n{f['system']}"     # own prefix per session
def tag_tools(tools, sid):
    """Qwen3.6/3.8 templates render the tool list BEFORE the system text, so with cache on the session tag also goes at
    the front of the first tool's description: two sessions with the same tools then share only the template header."""
    if not (CFG["cache"] and tools): return list(tools or [])
    t0 = json.loads(json.dumps(tools[0])); fn = t0["function"]
    fn["description"] = f"[{tagtext(sid)}] " + (fn.get("description") or "")
    return [t0] + list(tools[1:])

def run_single(m, slot, k, s_no=None):
    """one one-shot request; s_no set = ⑩ ⑪ closed loop (the n-th unit of this person). False = no file left."""
    rel, f = (QL if k == "L" else QT).take()
    if not f: shortage.append(f"{m}/{slot}/{k}"); return False
    g = pick(m, k)
    try:
        target = CFG[k][2]; n = count_tokens(g, m, f["messages"], f["tools"])
        if n > target + 64 and m == "D":                 # files were sized on the A/B/C tokenizers; on Inkling's own
            skipped_too_long.append(f"{rel} {n}"); return None    # tokenizer one can be longer -> skip it (it stays used)
        if n > target + 64: raise SystemExit(f"REFUSED: {rel} has {n} tokens > {target} on {NAME[m]}")
        chat(g, m, f["messages"], f["tools"], dict(kind=k, file=rel, type=f["type"], length=f["length"], slot=slot,
                                                   session_id=f"{CELL}-r{R}-{m}{slot}" + (f"-s{s_no}" if s_no else ""),
                                                   turn_id=1, step=1, turn_mode="單次", in_tokens_check=n))
    finally: release(g, m, k)
    return True

def own_kv(r):
    # what this session already has in its slot: its previous prompt + the answer it generated (負責人 12/29: a follow-up may
    # reuse only its own conversation; the own answer is part of it). Fixed 20:3x after A1@np1 r1 was voided wrongly.
    return (r.get("input_tokens") or 0) + (r.get("generated_tokens") or 0) if r.get("input_tokens") is not None else None

def longtext_session(g, m, slot, rel, f, sid, daily, aligned):
    sysm = {"role": "system", "content": sysline(f, sid)}; hist, cur = [], None; prev = None; a2 = CFG.get("hist") == "A2"
    for i, t in enumerate(f["turns"]):
        if t["retrieval"] == "new_doc": cur = t["doc"]; block = f"［文件1］\n{cur}\n\n"
        elif t["retrieval"] == "same_doc": block = "" if a2 else f"［文件1］\n{cur}\n\n"      # A2: already in the history
        elif t["retrieval"] == "new_passage": block = f"［新查到的資料］\n{t['doc']}\n\n"
        else: block = ""
        q = "問題：" + t["question"]
        last = i == len(f["turns"]) - 1
        meta = dict(kind="L", file=rel, type=f["type"], length=f["length"], slot=slot, session_id=sid, turn_id=i + 1, step=1,
                    turn_mode=t["mode"], question_src=t["question_src"], prev_input=prev, aligned_final=aligned and last)
        if stop[0] and not (daily or aligned): return False
        if aligned and last: wait_barrier(meta)
        r, ans = chat(g, m, [sysm] + hist + [{"role": "user", "content": block + q}], None, meta)
        prev = own_kv(r)
        hist += [{"role": "user", "content": (block + q) if a2 else q}, {"role": "assistant", "content": ans}]
        if daily and not last: pause(30, 120, r)
    return True

def tool_session(g, m, slot, rel, f, sid, daily, aligned):
    sysm = {"role": "system", "content": sysline(f, sid)}; tools = tag_tools(f["tools"], sid); hist = []; prev = None
    for i, tr in enumerate(f["turns"]):
        for nm in tr["add_tools"]:
            if nm in f["tools_added_later"]: tools.append(f["tools_added_later"][nm])
        hist += tr["user"]; last = i == len(f["turns"]) - 1
        meta = dict(kind="T", file=rel, type=f["type"], length="", slot=slot, session_id=sid, turn_id=i + 1, step=1,
                    turn_mode="使用者交辦", prev_input=prev, aligned_final=aligned and last)
        if stop[0] and not (daily or aligned): return False
        if aligned and last: wait_barrier(meta)
        r, ans = chat(g, m, [sysm] + hist, tools, meta); prev = own_kv(r)
        if tr["gt_tool_calls"]:
            hist.append({"role": "assistant", "content": "", "tool_calls": tr["gt_tool_calls"]})
            hist += [{"role": "tool", "tool_call_id": tc["id"], "content": res} for tc, res in zip(tr["gt_tool_calls"], tr["tool_results"])]
            if stop[0] and not (daily or aligned): return False
            r, ans = chat(g, m, [sysm] + hist, tools, dict(meta, step=2, turn_mode="讀工具結果", prev_input=prev)); prev = own_kv(r)
        hist.append({"role": "assistant", "content": ans})
        if daily and not last: pause(30, 120, r)
    return True

barrier = None
def wait_barrier(meta):
    try: barrier.wait(timeout=None if not DRY else 600)
    except threading.BrokenBarrierError: meta["aligned_final"] = False

stop = [False]; finished = {}
def worker(m, slot, k):
    wid = f"{m}/{slot}"
    if CFG["mode"] == "single": return run_single(m, slot, k)
    if CFG["mode"] == "mixed": return worker_mixed(m, slot, k)
    daily, aligned = CFG["mode"] == "daily", CFG["mode"] == "aligned"
    if daily and not DRY: time.sleep(rng.uniform(0, 120))
    s_no = 0
    while not stop[0]:
        rel, f = (QL if k == "L" else QT).take()
        if not f:
            shortage.append(f"{wid}/{k}")
            if aligned and barrier: barrier.abort()
            break
        s_no += 1; sid = f"{CELL}-r{R}-{m}{slot}-s{s_no}"
        g = pick(m, k)
        try: done = (longtext_session if k == "L" else tool_session)(g, m, slot, rel, f, sid, daily, aligned)
        finally: release(g, m, k)
        if done: unit_done(wid)
        if daily or aligned: break                              # one session per person

def unit_done(wid):
    with lock:
        finished[wid] = finished.get(wid, 0) + 1
        if len(finished) == NW: stop[0] = True                  # every worker finished at least one unit (session / request)

def worker_mixed(m, slot, k):
    """⑩ N-100 / ⑪ X-100: closed loop; a one-shot kind sends one request per unit, a session kind one whole session"""
    wid = f"{m}/{slot}"; s_no = 0
    while not stop[0]:
        s_no += 1
        if one_shot(CFG, k):
            ok = run_single(m, slot, k, s_no)
            if ok is False: break
            if ok: unit_done(wid)
            continue
        rel, f = (QL if k == "L" else QT).take()
        if not f: shortage.append(f"{wid}/{k}"); break
        sid = f"{CELL}-r{R}-{m}{slot}-s{s_no}"; g = pick(m, k)
        try: done = (longtext_session if k == "L" else tool_session)(g, m, slot, rel, f, sid, False, False)
        finally: release(g, m, k)
        if done: unit_done(wid)

slots = [(m, i, k) for m in MODELS for i, k in enumerate(SPLIT[m])]
NW = len(slots)
if CFG["mode"] == "aligned": barrier = threading.Barrier(NW)

# ---------------------------------------------------------------- memory sampler, run, write
peak = {g: 0 for g in GPUS}
def gpu_mem():
    if DRY or os.environ.get("NO_NVSMI"): return {g: 0 for g in GPUS}
    o = subprocess.check_output(["nvidia-smi", "--query-gpu=index,memory.used", "--format=csv,noheader,nounits"]).decode()
    return {int(a): int(b) for a, b in (l.split(", ") for l in o.strip().splitlines()) if int(a) in GPUS}
def sampler():
    while not done_all[0]:
        try:
            for g, v in gpu_mem().items(): peak[g] = max(peak[g], v)
        except Exception: pass
        time.sleep(0.5)
done_all = [False]; base = gpu_mem()
threading.Thread(target=sampler, daemon=True).start(); threading.Thread(target=poll_metrics, daemon=True).start()
t_start = time.time(); errors = []
def guarded(*a):
    try: worker(*a)
    except BaseException as e:
        errors.append(f"{a[0]}/{a[1]}: {e}"); stop[0] = True
        if barrier: barrier.abort()
ts = [threading.Thread(target=guarded, args=s) for s in slots]
[t.start() for t in ts]; [t.join() for t in ts]
done_all[0] = True; time.sleep(0.6)
with open(os.path.join(RDIR, "requests.jsonl"), "w", encoding="utf-8") as fh:
    for r in sorted(rows, key=lambda r: r["t_send"]):
        r.update(gpu_mem_before_mib=base.get(r["gpu"]), peak_vram_mib=peak.get(r["gpu"]))
        fh.write(json.dumps(r, ensure_ascii=False) + "\n")
summ = dict(run_id=RUN_ID, inputs_dir=os.path.relpath(INP, D), cell=CELL, case=CASE, case_no=CFG["no"], level=LEVEL, round=R, gpus=GPUS, in_flight_target=N_TOTAL,
            models=MODELS, split={m: {k: SPLIT[m].count(k) for k in "LT"} for m in MODELS}, cap_per_card=CAP, cache="own-session" if CFG["cache"] else "off",
            requests=len(rows), ok=sum(r["ok"] for r in rows), seconds=round(time.time() - t_start, 1),
            skipped_bad_tool_args=sorted(set(skipped_bad_args)), skipped_bad_tool_schema=sorted(set(skipped_bad_schema)), skipped_too_long_on_model=skipped_too_long, sessions_finished=sum(finished.values()), workers=NW, shortage=shortage, errors=errors, cache_violations=violations,
            peak_mib=peak, files_left_L=QL.left() if QL else None, files_left_T=QT.left() if QT else None)
if DRY:
    bud = {}
    for r in rows: bud[r["kind"]] = max(bud.get(r["kind"], 0), r["input_tokens"] + OUT_MAX)
    summ["max_input_plus_output_by_kind"] = bud
    summ["budget"] = {k: budget(CFG, k) for k in CFG["kinds"]}
    summ["over_budget"] = sum(1 for r in rows if r["input_tokens"] + OUT_MAX > budget(CFG, r["kind"]))
json.dump(summ, open(os.path.join(RDIR, "round.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in summ.items() if k not in ("cap_per_card",)}, ensure_ascii=False))
n_failed = sum(1 for r in rows if not r.get("ok"))
if n_failed and not errors: errors.append(f"{n_failed} failed requests")   # never DONE a round with failed requests
if errors:
    try:
        sp = os.path.join(RDIR, "round.json"); d = json.load(open(sp)); d["errors"] = errors; d["n_failed"] = n_failed
        json.dump(d, open(sp, "w"), ensure_ascii=False, indent=1)
    except Exception: pass
    sys.exit(4)
if violations: sys.exit(5)
if shortage: sys.exit(3)
open(os.path.join(RDIR, "DONE.tmp"), "w").write(time.strftime("%F %T")); os.rename(os.path.join(RDIR, "DONE.tmp"), os.path.join(RDIR, "DONE"))
