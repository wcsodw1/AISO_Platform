#!/usr/bin/env python3
"""Rebuild data/input-token-category.json from the real Claude Code session logs of this project.

One row per genuine user prompt (typed prompts and prompts queued while Claude was working).
Only token COUNTS and a generic label are written: never message text, file contents, paths,
hostnames, IPs, names or session titles (the page note promises this).

Source: ~/.claude/projects/<slug of the main checkout>*/<session>.jsonl (main checkout + its worktrees).
Sub-agent logs (<session>/subagents/*.jsonl) are separate contexts and are not counted.

Per turn (prompt -> just before the next prompt), API usage is summed once per message.id:
  first call -> first_read (cache_read) / first_new (input + cache_creation)
  all calls  -> cum_read / cum_new / cum_input, calls, output, seconds (prompt time -> last reply time)
  harness    = first call total input - your text - your images
Estimated (scaled so the parts add up to the measured totals):
  user_text  = CJK chars x 1.5 + other chars x 0.3 (the page's rule of thumb)
  user_img   = per image (w x h / 750, long edge <= 1568, cap 1600)
  hp         = harness split: sys (system prompt + tool definitions, from the logged request shape) and
               mem (memory, skills, reminders) are anchored on the session's first call; the rest is split
               over conversation / web / API-MCP / shell-and-files by the size of what is in the context
  du_parts   = what was added after the first call (tool results by kind, tool calls, model text + thinking
               of all calls but the last), scaled to cum_new - first_new
  out_parts  = output split; thinking is MEASURED (usage.output_tokens_details.thinking_tokens) when the
               log has it, otherwise inferred as output minus the other estimates
Rows of sessions not in these logs (A and B in the existing JSON) are kept as they are.

Usage:  python3 scripts/build_input_token_samples.py [--dry-run]
Writes data/input-token-category.json and docs/data/input-token-category.json (same content).
"""
import argparse, base64, glob, json, os, re, struct, subprocess, sys, time
from datetime import datetime
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent          # AISO_Platform_Portal
OUT = [HERE / "data" / "input-token-category.json", HERE / "docs" / "data" / "input-token-category.json"]
LEGACY = ("A", "B")
IDLE = 1800                                             # seconds; a longer gap inside a turn counts as this much                                     # rows made earlier from logs that are not in this project
CJK = re.compile(r"[⺀-鿿가-힯豈-﫿＀-￯　-〿]")
SR = re.compile(r"<system-reminder>.*?</system-reminder>", re.S)


def tok(s):
    if not s: return 0.0
    c = len(CJK.findall(s)); return c * 1.5 + (len(s) - c) * 0.3


def img_tokens(block):
    """Image tokens from the real pixel size (PNG / JPEG / GIF / WEBP header); 1600 when unknown."""
    try:
        raw = base64.b64decode(block.get("source", {}).get("data", "")[:200000] + "==")
        w = h = None
        if raw[:8] == b"\x89PNG\r\n\x1a\n": w, h = struct.unpack(">II", raw[16:24])
        elif raw[:6] in (b"GIF87a", b"GIF89a"): w, h = struct.unpack("<HH", raw[6:10])
        elif raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
            if raw[12:16] == b"VP8X": w = 1 + int.from_bytes(raw[24:27], "little"); h = 1 + int.from_bytes(raw[27:30], "little")
        elif raw[:2] == b"\xff\xd8":
            i = 2
            while i < len(raw) - 9:
                if raw[i] != 0xFF: i += 1; continue
                m = raw[i + 1]
                if m in (0xC0, 0xC1, 0xC2): h, w = struct.unpack(">HH", raw[i + 5:i + 9]); break
                i += 2 + struct.unpack(">H", raw[i + 2:i + 4])[0]
        if not w or not h: return 1600
        s = min(1.0, 1568 / max(w, h)); w, h = w * s, h * s
        if w * h > 1_150_000: s = (1_150_000 / (w * h)) ** .5; w, h = w * s, h * s
        return max(1, min(1600, round(w * h / 750)))
    except Exception:
        return 1600


# ---- tool kinds --------------------------------------------------------------------------------------
WRITE_TOOLS = {"Edit", "Write", "NotebookEdit", "MultiEdit"}
READ_TOOLS = {"Read", "Grep", "Glob", "NotebookRead", "LS"}
CMD_TOOLS = {"Bash", "BashOutput", "KillShell", "Monitor"}
NEUTRAL = re.compile(r"^(mcp__ccd_turn__|mcp__ccd_session__mark_chapter|ToolSearch$|Skill$|Task(Create|Update|List|Get|Output|Stop)$|TodoWrite$|AskUserQuestion$|EnterPlanMode$|ExitPlanMode$|ScheduleWakeup$)")
WEB_RE = re.compile(r"^(WebSearch|WebFetch|mcp__Claude_Browser__|mcp__claude-in-chrome__|mcp__remote-devices__Claude_Browser__)")
OPS_RE = re.compile(r"(^|[\s;&|(])(ssh|scp|rsync|docker|kubectl|systemctl|nvidia-smi|launchctl|pkill|kill|gh\s+(pr|api|run|workflow)|git\s+(push|merge)|make\s+export|curl)\b")
REMOTE_RE = re.compile(r"(^|[\s;&|(])(ssh|scp|rsync|docker|kubectl|systemctl|nvidia-smi)\b")
PUBLISH_RE = re.compile(r"(gh\s+pr|git\s+push|git\s+merge|make\s+export)")
FILE_WRITE_RE = re.compile(r"(sed\s+-i|perl\s+-p?i|\bcat\s*>{1,2}(?!>|\s*(/tmp|/private/tmp|\"?\$|/dev/))|\bcp\s+[^;&|\n]*\sdocs/)")
FILE_EXT_RE = re.compile(r"(?<![\w$/])(?!/tmp|/private/tmp)[\w./-]*?[\w-]\.(html|css|js|mjs|svg|json|csv|tsv|yaml|yml|py|sh|bat|command|ps1|md|txt)\b")


def tool_kind(name, inp):
    """hp / du kind: code (shell + files), web, api (MCP, agents, other)."""
    if WEB_RE.match(name) or (name == "Agent" and (inp or {}).get("subagent_type") == "web-fetch"): return "web"
    if name in WRITE_TOOLS or name in READ_TOOLS or name in CMD_TOOLS or name.startswith("mcp__terminal__"): return "code"
    return "api"


def du_kind(name, inp):
    """built-during-the-turn kind of a tool RESULT: read / cmd / web / other."""
    if tool_kind(name, inp) == "web": return "web"
    if name in READ_TOOLS: return "read"
    if name in CMD_TOOLS or name.startswith("mcp__terminal__"): return "cmd"
    return "other"


def out_kind(name, inp):
    """output kind of a tool CALL: cmd / write / read / web / other."""
    if tool_kind(name, inp) == "web": return "web"
    if name in WRITE_TOOLS: return "write"
    if name in READ_TOOLS: return "read"
    if name in CMD_TOOLS or name.startswith("mcp__terminal__"): return "cmd"
    return "other"


ATT_CODE = {"edited_text_file", "file", "compact_file_reference", "pdf_reference", "directory", "read_truncation_notice"}


def block_text(c):
    if isinstance(c, str): return c
    if isinstance(c, list): return "".join(x.get("text", "") if isinstance(x, dict) else str(x) for x in c)
    return "" if c is None else json.dumps(c, ensure_ascii=False)


def result_size(block):
    c = block.get("content"); t = 0.0
    if isinstance(c, list):
        for x in c:
            if not isinstance(x, dict): continue
            t += img_tokens(x) if x.get("type") == "image" else tok(x.get("text", "") or "")
    else: t += tok(block_text(c))
    return t


# ---- turn splitting ------------------------------------------------------------------------------------
def project_slug():
    try:
        common = subprocess.check_output(["git", "-C", str(HERE), "rev-parse", "--git-common-dir"], text=True).strip()
        main = Path(common if os.path.isabs(common) else HERE / common).resolve().parent
    except Exception:
        main = HERE.parent
    return re.sub(r"[^A-Za-z0-9]", "-", str(main))


def project_dirs(scope="all"):
    """scope "project": this repo + its worktrees; "all": every Claude Code project on this computer."""
    pat = f"{project_slug()}*" if scope == "project" else "*"
    return sorted(d for d in glob.glob(os.path.expanduser(f"~/.claude/projects/{pat}")) if os.path.isdir(d))


class Turn:
    def __init__(self, sess, ts, text, images):
        self.sess, self.ts, self.user_text, self.images = sess, ts, round(tok(text)), len(images)
        self.user_img = sum(img_tokens(b) for b in images)
        self.calls = []                       # [usage, ts, think]
        self.hp_est = None                    # context parts at the first call
        self.du = Counter(); self.out = Counter(); self.tools = Counter(); self.edit_ext = Counter()
        self.ops = Counter(); self.last_stop = None; self.last_ts = ts; self.pending = Counter(); self.active = 0.0

    def seen_at(self, ts):
        """active time: gaps longer than IDLE (waiting, app closed, resumed days later) count as IDLE."""
        try:
            a = datetime.fromisoformat(self.last_ts.replace("Z", "+00:00")); b = datetime.fromisoformat(ts.replace("Z", "+00:00"))
            self.active += min(IDLE, max(0.0, (b - a).total_seconds()))
        except Exception: pass
        self.last_ts = ts


def parse_file(path, seen_prompt, seen_msg, shapes, recent):
    sess = os.path.basename(path)[:8]
    turns, cur = [], None
    ctx = Counter()                          # running context estimate: sys mem conv web api code
    anchored = False; shape_tok = None; last_stop = "end_turn"; tool_names = {}
    msgs = {}                                 # message.id -> {usage, ts, blocks}
    order = []

    def take_blocks(m, blocks):
        """register the content blocks of an assistant entry as they arrive (a message is logged in several entries)."""
        for b in blocks:
            t = b.get("type")
            if t == "text": x = tok(b.get("text", "")); m["text"] += x; m["est"]["text"] += x
            elif t == "tool_use":
                nm, inp = b.get("name", ""), b.get("input") or {}
                tool_names[b.get("id")] = (nm, inp)
                x = tok(json.dumps(inp, ensure_ascii=False)) + 8; m["call"] += x
                m["est"][out_kind(nm, inp)] += x; ctx[tool_kind(nm, inp)] += x
                tr = m["turn"]
                if tr is not None:
                    tr.tools[nm] += 1
                    if nm in WRITE_TOOLS:
                        tr.edit_ext[os.path.splitext(str(inp.get("file_path") or inp.get("notebook_path") or ""))[1].lower()] += 1
                    if nm == "Bash":
                        cmd = str(inp.get("command", ""))
                        for mm in OPS_RE.finditer(cmd): tr.ops[mm.group(2).split()[0]] += 1
                        if REMOTE_RE.search(cmd): tr.ops["@remote"] += 1
                        if PUBLISH_RE.search(cmd): tr.ops["@publish"] += 1
                        if FILE_WRITE_RE.search(cmd) and not REMOTE_RE.search(cmd):     # a local file edited by a shell command
                            tr.edit_ext["@shell"] += 1
                            for e in FILE_EXT_RE.findall(cmd): tr.edit_ext["." + e.lower()] += 1
                    if nm == "Agent": tr.ops["@agent"] += 1

    def flush_msg(mid):
        """a message is complete: thinking into the context, output split into the turn."""
        m = msgs.pop(mid, None)
        if m is None: return
        u = m["usage"]; th = (u.get("output_tokens_details") or {}).get("thinking_tokens")
        ctx["conv"] += m["text"] + (th or 0)
        tr = m["turn"]
        if tr is None: return
        out_total = u.get("output_tokens", 0) or 0
        parts = {k: m["est"][k] for k in ("text", "write", "cmd", "read", "web", "other")}
        s = sum(parts.values())
        if th is not None:
            rest = max(0, out_total - th); f = rest / s if s else 0
            for k in parts: tr.out[k] += parts[k] * f
            if not s: tr.out["text"] += rest
            tr.out["think"] += min(th, out_total)
        elif s <= out_total:
            for k in parts: tr.out[k] += parts[k]
            tr.out["think"] += out_total - s
        else:
            for k in parts: tr.out[k] += parts[k] * out_total / s
        # model text + thinking + tool calls of this call are re-sent to the NEXT call of the same turn
        tr.pending["out"] += m["text"] + (th or 0); tr.pending["call"] += m["call"]

    def start_turn(ts, text, images):
        nonlocal cur
        cur = Turn(sess, ts, text, images); turns.append(cur)

    for line in open(path, errors="ignore"):
        if not line.startswith("{"): continue
        try: d = json.loads(line)
        except Exception: continue
        t = d.get("type")
        if t == "api-request-shape":
            sh = d.get("shape") or {}
            shapes[d.get("shapeHash")] = tok(json.dumps(sh.get("system", ""), ensure_ascii=False)) + tok(json.dumps(sh.get("tools", ""), ensure_ascii=False))
            continue
        if t == "api-request":
            if d.get("shapeHash") in shapes: shape_tok = shapes[d["shapeHash"]]
            continue
        if t == "attachment":
            a = d.get("attachment") or {}; at = a.get("type")
            if at == "queued_command":
                o = (a.get("origin") or {}).get("kind") if isinstance(a.get("origin"), dict) else None
                p = a.get("prompt"); txt = p if isinstance(p, str) else block_text([x for x in p if isinstance(x, dict) and x.get("type") == "text"]) if isinstance(p, list) else ""
                imgs = [x for x in p if isinstance(x, dict) and x.get("type") == "image"] if isinstance(p, list) else []
                if o == "human" and a.get("commandMode", "prompt") == "prompt" and (txt.strip() or imgs):
                    key = a.get("source_uuid") or d.get("uuid")
                    for mid in list(msgs): flush_msg(mid)
                    if key in seen_prompt: cur = None
                    else:
                        seen_prompt.add(key); clean = SR.sub("", txt)
                        ctx["mem"] += tok(txt) - tok(clean); start_turn(a.get("timestamp") or d.get("timestamp"), clean, imgs)
                        ctx["conv"] += cur.user_text + cur.user_img
                else:
                    x = tok(txt); ctx["api"] += x
                    if cur is not None: cur.pending["other"] += x
                continue
            # most attachment entries are snapshots / records written every turn, not new context; only file
            # contents (edited or re-attached files) are counted. sys + mem are anchored on the first call instead.
            if at in ATT_CODE:
                r = d.get("rendered"); x = tok(block_text([y for y in r if isinstance(y, dict)]) if isinstance(r, list) else "")
                ctx["code"] += x
                if cur is not None: cur.pending["read"] += x
            continue
        if d.get("isSidechain"): continue
        if t == "assistant":
            m = d.get("message") or {}; mid = m.get("id"); u = m.get("usage")
            if not mid or not u or m.get("model") == "<synthetic>": continue
            if mid not in msgs:
                if mid in seen_msg: continue
                for old in list(msgs): flush_msg(old)
                seen_msg.add(mid)
                if cur is not None:
                    # a new API call: what was added since the previous call of this turn was "built during the turn"
                    if not cur.calls: cur.hp_est = dict(ctx)
                    else: cur.du.update(cur.pending)
                    cur.pending = Counter(); cur.calls.append([u, d.get("timestamp")])
                if not anchored:
                    # anchor sys + mem on the first call of the file: measured total = sys + mem + everything else
                    anchored = True
                    tot = (u.get("input_tokens", 0) or 0) + (u.get("cache_read_input_tokens", 0) or 0) + (u.get("cache_creation_input_tokens", 0) or 0)
                    ctx["sys"] = (shape_tok or 0) + ctx["sys"] if shape_tok else (ctx["sys"] or (sorted(shapes.values())[len(shapes) // 2] if shapes else 45000))
                    other = sum(v for k2, v in ctx.items() if k2 not in ("sys", "mem"))
                    resid = tot - ctx["sys"] - other
                    if resid >= 0: ctx["mem"] = max(ctx["mem"], resid)
                    else:
                        f = max(0.2, (tot - other) / max(1, ctx["sys"] + ctx["mem"])); ctx["sys"] *= f; ctx["mem"] *= f
                    if cur is not None and len(cur.calls) == 1: cur.hp_est = dict(ctx)
                msgs[mid] = {"usage": u, "turn": cur, "text": 0.0, "call": 0.0, "est": Counter()}
            else:
                msgs[mid]["usage"] = u
            take_blocks(msgs[mid], [b for b in (m.get("content") or []) if isinstance(b, dict)])
            last_stop = m.get("stop_reason") or last_stop
            tr = msgs[mid]["turn"]
            if tr is not None: tr.seen_at(d.get("timestamp")); tr.last_stop = m.get("stop_reason") or tr.last_stop
            continue
        if t != "user": continue
        m = d.get("message") or {}; c = m.get("content")
        if isinstance(c, list) and any(isinstance(x, dict) and x.get("type") == "tool_result" for x in c):
            for x in c:
                if not isinstance(x, dict): continue
                if x.get("type") == "tool_result":
                    nm, inp = tool_names.get(x.get("tool_use_id"), ("", {}))
                    sz = result_size(x); ctx[tool_kind(nm, inp)] += sz
                    if cur is not None: cur.pending[du_kind(nm, inp)] += sz
                elif x.get("type") == "image":
                    sz = img_tokens(x); ctx["code"] += sz
                    if cur is not None: cur.pending["read"] += sz
                elif x.get("type") == "text":
                    sz = tok(x.get("text", "")); ctx["mem"] += sz
                    if cur is not None: cur.pending["other"] += sz
            continue
        for mid in list(msgs): flush_msg(mid)
        origin = (d.get("origin") or {}).get("kind")
        txt = block_text([x for x in c if isinstance(x, dict) and x.get("type") == "text"]) if isinstance(c, list) else (c if isinstance(c, str) else "")
        imgs = [x for x in c if isinstance(x, dict) and x.get("type") == "image"] if isinstance(c, list) else []
        if d.get("isCompactSummary") or txt.lstrip().startswith("This session is being continued from a previous conversation"):
            keep = {k: ctx[k] for k in ("sys", "mem")}; ctx.clear(); ctx.update(keep); ctx["conv"] += tok(txt)
            continue
        if "origin" not in d and not d.get("isMeta"):         # older logs have no origin field: infer it
            lt = txt.lstrip()
            if lt.startswith(("<task-notification", "<cross-session-message", "Another Claude session")): origin = "task-notification"
            elif not lt.startswith(("[Request interrupted", "Caveat:", "The app was quit", "[Image")): origin = "human"
        human = origin == "human" and not d.get("isMeta")
        clean = SR.sub("", txt).strip()
        if human and clean.startswith(("<bash-input", "<bash-stdout", "<local-command", "<command-name")): human = False
        if human and (clean or imgs):
            key = d.get("uuid")
            if key in seen_prompt: cur = None; ctx["conv"] += tok(txt); continue
            seen_prompt.add(key)
            ctx["mem"] += tok(txt) - tok(clean)
            start_turn(d.get("timestamp"), clean, imgs)
            ctx["conv"] += cur.user_text + cur.user_img
            continue
        # everything else (meta, skills, task notifications, peer messages, local command echoes)
        x = tok(txt) + sum(img_tokens(b) for b in imgs)
        if txt.lstrip().startswith(("[Image", "[Request interrupted")): continue
        if origin in ("peer", "task-notification") or "<task-notification>" in txt or "<cross-session-message" in txt:
            ctx["api"] += x
            if cur is not None:
                if last_stop == "end_turn": cur = None      # a new model turn that no human started: not a row
                else: cur.pending["other"] += x
        else:
            ctx["mem"] += x
            if cur is not None: cur.pending["other"] += x
    for mid in list(msgs): flush_msg(mid)
    if os.environ.get("ITC_DEBUG") and turns:
        for t in turns[:3] + turns[-2:]:
            if t.calls and t.hp_est:
                u = t.calls[0][0]; tot = sum(u.get(k, 0) or 0 for k in ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"))
                print(sess, "tot", tot, {k: int(v) for k, v in t.hp_est.items()}, file=sys.stderr)
    if turns and recent and turns[-1].last_stop not in ("end_turn", "stop_sequence"): turns.pop()   # still running
    return turns


# ---- category + label ------------------------------------------------------------------------------------
def classify(tr):
    tools = {k: v for k, v in tr.tools.items() if not NEUTRAL.match(k)}
    writes = sum(v for k, v in tools.items() if k in WRITE_TOOLS) + tr.edit_ext.get("@shell", 0)
    web = sum(v for k, v in tools.items() if WEB_RE.match(k))
    ops = sum(v for k, v in tr.ops.items() if not k.startswith("@"))
    publish = tr.ops.get("@publish", 0) > 0
    if writes:
        ext = Counter()
        for e, n in tr.edit_ext.items():
            if e == "@shell": continue
            g = "page" if e in (".html", ".css", ".js", ".svg") else "data" if e in (".json", ".csv", ".tsv", ".yaml", ".yml") else "script" if e in (".py", ".sh", ".bat", ".command", ".ps1") else "notes" if e in (".md", ".txt") else "other"
            ext[g] += n
        g = ext.most_common(1)[0][0] if ext else "other"
        en, zh = {"page": ("Page change", "網頁修改"), "data": ("Data update", "資料更新"), "script": ("Script / backend", "腳本／後端"),
                  "notes": ("Notes & rules", "筆記與規則"), "other": ("Code change", "程式修改")}[g]
        if publish: en, zh = en + " + publish", zh + "＋發布"
        return "coding", [en, zh]
    if web or ops:
        if web >= ops:
            if any(k.startswith(("WebSearch", "WebFetch")) for k in tools): return "web", ["Web search / fetch", "網路搜尋／擷取"]
            return "web", ["Check a page in the browser", "瀏覽器檢查頁面"]
        if tr.ops.get("@remote"): return "ops", ["Remote machine (SSH)", "遠端機器（SSH）"]
        if publish: return "ops", ["Publish (PR / merge)", "發布（PR／合併）"]
        if tr.ops.get("curl"): return "ops", ["Check links / service", "確認連結／服務"]
        return "ops", ["Local service", "本機服務"]
    if tools:
        if tr.images: return "analysis", ["Read a screenshot", "看截圖判讀"]
        if tr.ops.get("@agent"): return "analysis", ["Delegated search", "子代理搜尋"]
        return "analysis", ["Read code / data", "讀程式／資料"]
    if tr.images: return "chat", ["Screenshot question", "截圖提問"]
    if tr.user_text < 15: return "chat", ["Short reply", "簡短回覆"]
    return "chat", ["Question / planning", "問答／規劃"]


SESSION_KIND = [(re.compile(r"bench|pro6000|aiso1|gb10|b60|b70|ink|lmcache|ray|litellm|edge|spare|測", re.I), ("Benchmark & research session", "Benchmark 與研究 session")),
                (re.compile(r"ui|customize|platform|admin|手機|page|網頁|頁|category", re.I), ("Platform UI coding session", "平台 UI coding session"))]


def split_parts(total, est, keys):
    s = sum(est.get(k, 0) for k in keys)
    if total <= 0: return {k: 0 for k in keys}
    if s <= 0: return {k: (total if k == keys[0] else 0) for k in keys}
    o = {k: int(round(est.get(k, 0) * total / s)) for k in keys}
    big = max(keys, key=lambda k: o[k]); o[big] += total - sum(o.values()); return o


def row_of(tr, key):
    us = [c[0] for c in tr.calls]
    g = lambda u, f: u.get(f, 0) or 0
    first = us[0]
    first_read, first_new = g(first, "cache_read_input_tokens"), g(first, "input_tokens") + g(first, "cache_creation_input_tokens")
    cum_read = sum(g(u, "cache_read_input_tokens") for u in us)
    cum_new = sum(g(u, "input_tokens") + g(u, "cache_creation_input_tokens") for u in us)
    harness = max(0, first_read + first_new - tr.user_text - tr.user_img)
    e = tr.hp_est or {}
    # sys + mem are anchored estimates; the history parts take the rest of the measured harness
    hist = ("conv", "web", "api", "code"); sm = e.get("sys", 0) + e.get("mem", 0)
    if 0 < sm < harness and sum(e.get(k, 0) for k in hist) > 0:
        hp = split_parts(harness - int(round(sm)), e, list(hist)); hp["sys"] = int(round(e.get("sys", 0))); hp["mem"] = harness - sum(hp.values())
    else:
        hp = split_parts(harness, e, ["sys", "mem", "conv", "web", "api", "code"])
    hp = {k: hp.get(k, 0) for k in ("sys", "mem", "conv", "web", "api", "code")}
    du_total = cum_new - first_new
    du = split_parts(max(0, du_total), tr.du, ["read", "cmd", "web", "other", "out", "call"])
    out_total = sum(g(u, "output_tokens") for u in us)
    op = split_parts(out_total, tr.out, ["think", "text", "cmd", "write", "read", "web", "other"])
    cat, sub = classify(tr)
    return {"session": key, "user_text": tr.user_text, "user_img": tr.user_img, "images": tr.images, "harness": harness,
            "cum_input": cum_read + cum_new, "calls": len(us), "output": out_total, "seconds": round(tr.active),
            "cat": cat, "sub": sub, "hp": hp, "cum_read": cum_read, "cum_new": cum_new, "first_read": first_read, "first_new": first_new,
            "du_parts": {k: du[k] for k in ("read", "cmd", "web", "other", "out", "call")},
            "out_parts": {k: op[k] for k in ("text", "write", "cmd", "read", "web", "other", "think")}}


def letters(i):
    s = ""; i += 2                           # 0 -> "C" (A and B are the legacy sessions)
    while True:
        s = chr(65 + i % 26) + s; i = i // 26 - 1
        if i < 0: return s


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--scope", choices=["all", "project"], default="all", help="all = every session on this computer (default); project = this repo only")
    a = ap.parse_args()
    data = json.loads(OUT[0].read_text())
    legacy = [r for r in data["rows"] if r.get("session") in LEGACY]
    legacy_keys = {(r.get("first_read"), r.get("first_new")) for r in legacy if r.get("first_read") is not None}
    slug = os.path.expanduser(f"~/.claude/projects/{project_slug()}")
    files = []
    for d in project_dirs(a.scope):
        for f in glob.glob(os.path.join(d, "*.jsonl")):
            first_ts, title, sdk = None, None, False
            with open(f, errors="ignore") as fh:
                for line in fh:
                    if '"entrypoint":"sdk-cli"' in line: sdk = True
                    if first_ts is None and '"timestamp"' in line:
                        m = re.search(r'"timestamp":\s*"([^"]+)"', line); first_ts = m and m.group(1)
                    if '"custom-title"' in line:
                        try: title = json.loads(line).get("customTitle") or title
                        except Exception: pass
            files.append((first_ts or "9", f, "@sdk" if sdk else title if d.startswith(slug) else None))
    files.sort()
    seen_prompt, seen_msg, shapes = set(), set(), {}
    sessions = {k: data["sessions"][k] for k in LEGACY if k in data["sessions"]}
    rows, kinds, n, dup = [], Counter(), 0, 0
    for ts, f, title in files:
        recent = time.time() - os.path.getmtime(f) < 3600
        turns = [t for t in parse_file(f, seen_prompt, seen_msg, shapes, recent) if t.calls]
        k0 = len(turns)
        turns = [t for t in turns if (t.calls[0][0].get("cache_read_input_tokens", 0) or 0, (t.calls[0][0].get("input_tokens", 0) or 0) + (t.calls[0][0].get("cache_creation_input_tokens", 0) or 0)) not in legacy_keys]
        dup += k0 - len(turns)                  # already in the legacy rows
        if not turns: continue
        key = letters(n); n += 1
        kind = (("Automated one-shot session", "自動化單次 session") if title == "@sdk"
                else next((v for r, v in SESSION_KIND if r.search(title)), ("Other task session", "其他任務 session")) if title is not None
                else ("Other project session", "其他專案 session"))
        kinds[kind] += 1
        sessions[key] = [f"{kind[0]} {kinds[kind]}", f"{kind[1]} {kinds[kind]}"]
        rows.extend(row_of(t, key) for t in turns)
    data["rows"] = legacy + rows
    data["sessions"] = sessions
    data["updated"] = time.strftime("%Y-%m-%d")
    cats = Counter(r["cat"] for r in rows)
    total = len(legacy) + len(rows)
    data["note"] = [
        f"Token counts of real Claude Code turns, one row per prompt ({total:,} prompts, {len(sessions)} sessions: every Claude Code session on this computer, rebuilt from the logs by scripts/build_input_token_samples.py). Harness, whole-turn input and output are measured API usage; your text/images and the splits are estimates scaled to the measured totals. No message text is stored. The last reply of a turn is not counted as built during the turn. Thinking is measured where the log has it. Sub-agent calls are not included.",
        f"真實 Claude Code 互動的 token 統計，每個提問一列（{total:,} 個提問、{len(sessions)} 個 session：這台電腦上所有 Claude Code session，由 scripts/build_input_token_samples.py 讀取紀錄檔重建）。Harness、整輪輸入、輸出為實測 API 用量；你的文字／圖片與各項拆分為估算，並按實測總量調整。不存任何訊息內容。每輪最後一則回覆不計入本輪新增。紀錄檔有思考 token 時直接採用實測值。不含子代理（sub-agent）的呼叫。"]
    print(f"scope {a.scope}: sessions {len(sessions)} (new {n}), rows legacy {len(legacy)} + new {len(rows)} ({dup} skipped, already in legacy rows); new by category {dict(cats)}; by kind {dict(kinds)}")
    if a.dry_run: return
    # readable diffs: the header is indented, every row is one line
    head = json.dumps({**data, "rows": "@ROWS@"}, ensure_ascii=False, indent=2)
    body = "[\n" + ",\n".join("    " + json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in data["rows"]) + "\n  ]"
    txt = head.replace('"@ROWS@"', body)
    for p in OUT: p.parent.mkdir(parents=True, exist_ok=True); p.write_text(txt + "\n")
    print("wrote", ", ".join(str(p.relative_to(HERE)) for p in OUT))


if __name__ == "__main__":
    main()
