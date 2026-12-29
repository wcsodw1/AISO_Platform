#!/usr/bin/env python3
"""PRO6000 即時 GPU 狀態收集（David 2026-12-21「Aiso平台上面要有及時的測試狀態dashboard」）。

每次執行：以唯讀 SSH 查 PRO6000 一次（nvidia-smi、docker ps、aiso_ 測試容器的 GPU 與 log 末段），
寫 data/live-status.json 與 docs/data/live-status.json。頁面：stress-test-pro6000-q4km.html 最上面（live-gpu.js）。

公開資料只放：GPU 編號、使用率、記憶體、狀態、我們的測試名稱（aiso_ 容器）與進度。
不放 IP、主機名稱、帳號、路徑、序號，也不放其他人的服務名稱（只寫「其他人使用」）。

用法：
  python3 tools/gpu_live_status.py            # 查一次、寫檔、印摘要
  python3 tools/gpu_live_status.py --push     # 另在獨立 worktree commit／push：內容有變才推；內容沒變時最多每 10 分鐘推一次心跳
  python3 tools/gpu_live_status.py --loop 300 --push   # 每 5 分鐘一次（launchd 或手動）

進度來源：aiso_ 容器的 stdout，以及 ~/.config/aiso/live_logs 列出的主機 log（每行「GPU|測試名稱|路徑」，路徑不進 repo、不公開）。
進度格式（研發部、測試部統一）：測試 log 一行一段「HH:MM:SS 段名: ...」，最後一行「TOTAL」。
段名若含「3/5」則以此為進度；否則以已完成段數表示。log 來源：容器 stdout（docker logs --tail 200）。
"""
import argparse, datetime, json, os, re, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REL = ["data/live-status.json", "docs/data/live-status.json"]
TZ = datetime.timezone(datetime.timedelta(hours=8))
HOST = os.environ.get("AISO_PRO6000_SSH") or open(os.path.expanduser("~/.config/aiso/pro6000_ssh_host")).read().strip()   # ssh alias kept outside the repo; never written to the JSON
SSH = ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=8", "-o", "RemoteCommand=none", "-o", "RequestTTY=no", "-T", "-n", HOST]
WT = os.path.expanduser(os.environ.get("AISO_LIVE_WT", "~/.aiso-live-status-wt"))   # own worktree, so the loop never touches anyone's working tree
HEARTBEAT_S = 600
PUSHING = False

# GPU 標註（研發部 12/21 更正）：我們能用的只有 GPU 7；2、3 自 12/21 10:13 起其他組使用；4 疑似已換卡待群聯確認
OURS = {7: ["New card 12/21, verified", "12/21 換新卡，驗證通過"]}
NOTE = {4: ["Possibly replaced; awaiting vendor confirmation", "疑似已換卡，待群聯確認"]}
IDLE_MIB = 1024
# 手動標註「同事借用」：~/.config/aiso/gpu_hold，每行 "gpu|English|中文"；列在這裡的卡一律顯示其他人使用，不顯示我們的測試
HOLD_FILE = os.path.expanduser("~/.config/aiso/gpu_hold")


def holds():
    try:
        rows = [l.strip().split("|", 2) for l in open(HOLD_FILE, encoding="utf-8") if l.strip() and not l.startswith("#")]
        return {int(r[0]): [r[1], r[2]] for r in rows if len(r) == 3 and r[0].strip().isdigit()}
    except OSError:
        return {}

REMOTE = r'''
echo "##GPU"; nvidia-smi --query-gpu=index,utilization.gpu,memory.used,memory.total,temperature.gpu --format=csv,noheader,nounits
echo "##UUID"; nvidia-smi --query-gpu=index,uuid --format=csv,noheader
echo "##AISO"
for n in $(docker ps --filter name=^aiso_ --format '{{.Names}}'); do
  echo "#C $n|$(docker inspect -f '{{.State.StartedAt}}|{{range .HostConfig.DeviceRequests}}{{join .DeviceIDs ","}}{{end}}' "$n")|$(docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$n" | grep -E '^(CUDA|NVIDIA)_VISIBLE_DEVICES=' | head -1)"
  docker logs --tail 200 "$n" 2>&1 | grep -E '^[0-9]{2}:[0-9]{2}:[0-9]{2} |^TOTAL' | tail -40 | sed 's/^/#L /'
done
'''
LOGS = os.path.expanduser("~/.config/aiso/live_logs")   # lines "gpu|test name|log path on the machine"; kept outside the repo, never published


def remote():
    out = REMOTE
    try:
        rows = [l.strip().split("|", 2) for l in open(LOGS, encoding="utf-8") if l.strip() and not l.startswith("#")]
    except OSError:
        rows = []
    for gpu, name, path in [r for r in rows if len(r) == 3]:
        path = '"$HOME/' + path[2:] + '"' if path.startswith("~/") else "'" + path.replace("'", "") + "'"
        if name.strip().startswith("chain:"):   # a test chain: <dir>/chain.log has "<date> <time> START <key>", <dir>/out/<key>/speed.jsonl gets one line per finished cell
            d = path
            spec = name.strip()[6:].replace('"', "")      # key=Name/cells[@file], file defaults to speed.jsonl
            files = {k: v.partition("@")[2] for k, _, v in (x.partition("=") for x in spec.split(",")) if k and "@" in v and re.fullmatch(r"[\w.-]+", v.partition("@")[2])}
            case = "".join('%s) b=%s;; ' % (k, f) for k, f in files.items() if re.fullmatch(r"\w+", k))
            out += ('if [ -f %s/chain.log ]; then L=$(grep -a " START " %s/chain.log | tail -1); k=${L##* }; b=speed.jsonl; case "$k" in %s*) ;; esac; f=%s/out/$k/$b; '
                    'n=$(cat "$f" 2>/dev/null | wc -l); echo "#K %s|%s|$(date +%%s)|$(date -d "${L%% START *}" +%%s 2>/dev/null)|$k|$n|$(stat -c %%Y "$f" 2>/dev/null)"; fi\n') % (d, d, case, d, gpu.strip(), spec)
            continue
        out += 'if [ -f %s ]; then echo "#F %s|%s|$(stat -c %%Y %s)"; grep -aE \'^[0-9]{2}:[0-9]{2}:[0-9]{2} |^TOTAL\' %s | tail -40 | sed \'s/^/#L /\'; fi\n' % (path, gpu.strip(), name.strip().replace('"', ""), path, path)
    return out + 'echo "##END"\n'

SEG = re.compile(r"^(\d{2}:\d{2}:\d{2}) ([^:]{1,80}):")


def query():
    r = subprocess.run(SSH + [remote()], capture_output=True, text=True, timeout=60)
    if "##END" not in r.stdout:
        raise RuntimeError("ssh failed: " + (r.stderr.strip().splitlines() or ["no output"])[-1][:200])
    return r.stdout


def parse(out, now):
    gpus, tests, cur, sec, uuid = {}, [], None, None, {}
    for line in out.splitlines():
        if line.startswith("##"):
            sec = line[2:]; continue
        if sec == "GPU" and line.strip():
            p = [x.strip() for x in line.split(",")]
            try:
                gpus[int(p[0])] = {"index": int(p[0]), "util": int(p[1]), "mem_gb": round(int(p[2]) / 1024, 1), "mem_total_gb": round(int(p[3]) / 1024, 1), "temp": int(p[4])}
            except (ValueError, IndexError):
                pass
        elif sec == "UUID" and "," in line:
            i, u = [x.strip() for x in line.split(",", 1)]
            if i.isdigit(): uuid[u] = int(i)
        elif sec == "AISO" and line.startswith("#C "):
            f = (line[3:].split("|") + ["", "", "", ""])[:4]
            name, started = f[0], f[1]
            raw = [x.strip() for x in (f[2] or f[3].partition("=")[2]).split(",") if x.strip()]
            ids = [int(x) if x.isdigit() else uuid.get(x) for x in raw if x != "all"]
            ids = [x for x in ids if x is not None]
            cur = {"name": name[len("aiso_"):] if name.startswith("aiso_") else name, "gpus": ids, "started": started[:19], "segs": [], "total": False}
            tests.append(cur)
        elif sec == "AISO" and line.startswith("#F "):
            f = (line[3:].split("|") + ["", "", ""])[:3]
            cur = {"name": f[1], "gpus": [int(f[0])] if f[0].isdigit() else [], "started": "", "segs": [], "total": False,
                   "age_min": (now.timestamp() - int(f[2])) / 60 if f[2].isdigit() else 9999}
            tests.append(cur)
        elif sec == "AISO" and line.startswith("#K "):
            f = (line[3:].split("|") + [""] * 7)[:7]
            spec = dict((k, v.partition("@")[0].rpartition("/")) for k, _, v in (x.partition("=") for x in f[1].split(",")) if k)
            name, _, of = spec.get(f[4], (f[4], "", ""))
            hn, st, n, mt = [int(x) if x.strip().isdigit() else None for x in (f[2], f[3], f[5], f[6])]
            of = int(of) if of.isdigit() else None
            if n is None or hn is None:
                cur = None; continue
            keys = list(spec)
            done = bool(of and n >= of)
            last = done and keys and f[4] == keys[-1]
            age = (hn - mt) / 60 if mt else ((hn - st) / 60 if st else 0)
            cur = None
            if last and age > 15:
                continue
            prog = {"seg": n, "of": of, "pct": round(n / of * 100) if of else None}
            eta = None
            if st and n and of and not done:
                eta = (now + datetime.timedelta(seconds=(hn - st) * (of - n) / n)).strftime("%H:%M")
            tests.append({"name": name, "gpus": [int(f[0])] if f[0].isdigit() else [], "chain": True, "prog": prog, "eta": eta,
                          "segment": f"{name} {n}/{of}" if of else f"{name} {n}", "total": bool(last)})
        elif sec == "AISO" and line.startswith("#L ") and cur is not None:
            t = line[3:]
            if t.startswith("TOTAL"):
                cur["total"] = True
            else:
                m = SEG.match(t)
                if m:
                    cur["segs"].append([m.group(1), m.group(2).strip()])
    by_gpu = {}
    for t in tests:
        if t.get("age_min", 0) > (30 if not t["total"] else 15):
            continue      # a host log that stopped growing: the test is over (or abandoned)
        if t.get("chain"):
            info = {"test": t["name"], "segment": t["segment"], "progress": t["prog"], "eta": t["eta"], "done": t["total"]}
            for g in t["gpus"]:
                by_gpu[g] = info     # a running chain wins over a bare container on the same card
            continue
        prog = None
        if t["segs"]:
            last = t["segs"][-1][1]
            m = re.search(r"(\d+)\s*/\s*(\d+)", last)
            if m and int(m.group(2)):
                prog = {"seg": int(m.group(1)), "of": int(m.group(2)), "pct": round(int(m.group(1)) / int(m.group(2)) * 100)}
            else:
                prog = {"seg": len(t["segs"]), "of": None, "pct": None}
        if t["total"]:
            prog = dict(prog or {}, pct=100)
        eta = None
        try:
            if t["started"]:
                st = datetime.datetime.fromisoformat(t["started"]).replace(tzinfo=datetime.timezone.utc).astimezone(TZ)
            else:
                h, mi, se = map(int, t["segs"][0][0].split(":")) if t["segs"] else (None, None, None)
                st = now.replace(hour=h, minute=mi, second=se, microsecond=0)
            if prog and prog.get("pct") and 0 < prog["pct"] < 100:
                eta = (st + (now - st) * 100 / prog["pct"]).strftime("%H:%M")
        except (ValueError, TypeError):
            pass
        info = {"test": t["name"], "segment": t["segs"][-1][1][:60] if t["segs"] else None, "progress": prog, "eta": eta, "done": t["total"]}
        for g in t["gpus"]:
            if g not in by_gpu or (t["segs"] and not by_gpu[g]["segment"] and not by_gpu[g].get("chain")):   # a log with segments wins over a bare container
                by_gpu[g] = info
    rows, hold = [], holds()
    for i in range(8):
        g = gpus.get(i)
        if not g:
            rows.append({"index": i, "state": "down"}); continue
        row = dict(g)
        if i in hold:
            row.update(state="other", note=hold[i]); rows.append(row); continue
        if i in by_gpu:
            row.update(state="test", **by_gpu[i])
        elif i in OURS:
            row["state"] = "idle" if g["mem_gb"] * 1024 < IDLE_MIB else "ours_busy"
        else:
            row["state"] = "other"
        if i in OURS: row["note"] = OURS[i]
        elif i in NOTE: row["note"] = NOTE[i]
        rows.append(row)
    return rows


def write(rows, now, err=None):
    d = {"machine": "PRO6000 · 8 × RTX PRO 6000 Blackwell 96 GB", "checked_at": now.strftime("%Y-%m-%d %H:%M"), "stale_min": 15,
         "ok": err is None, "gpus": rows}
    if err:
        d["error"] = "No answer from the machine"
    body = json.dumps(d, ensure_ascii=False, indent=1) + "\n"
    for base in ([] if PUSHING else [ROOT]) + ([os.path.join(WT, "AISO_Platform_Portal")] if os.path.isdir(WT) else []):   # with --push only the own worktree is written, so the shared working tree stays clean
        for rel in REL:
            p = os.path.join(base, rel)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, "w", encoding="utf-8") as f:
                f.write(body)
    return d


# ---- Live test run (Benchmark "Running now"): published only when a round finishes ----
LR_CFG = os.path.expanduser("~/.config/aiso/live-run.json")   # {"prompts": dir, "out": dir}; local only
LR_REL = "docs/data/live-run"
LR_STEPS = ["aidsmoke", "aidstd1", "aidstd2", "aidstd3", "aidstd3b", "aidans", "aidwarm3b", "aidwarm7b", "aidstd1o256", "aidstd2o256", "aidstd3o256"]
LR_REPORT = "AISO_PRO6000_aiDAPTIV3051_Muse15_live.json"   # R&D's summary for the 3.05.1 result page (numbers only)
LR_REPORT_REL = ["data/benchmark-pro6000/" + LR_REPORT, "docs/data/benchmark-pro6000/" + LR_REPORT]


def lr_sig():
    """Changes only when a round (cell) finishes or a step ends."""
    try:
        p = json.load(open(os.path.join(json.load(open(LR_CFG))["out"], "progress.json")))
        try:
            p7 = json.load(open(os.path.join(json.load(open(LR_CFG))["out"], "progress_gpu7.json")))
        except (OSError, ValueError):
            p7 = {}
    except (OSError, ValueError, KeyError):
        return ""
    try:
        rep = json.load(open(os.path.join(json.load(open(LR_CFG))["out"], LR_REPORT))).get("pro6000_runs")   # R&D rewrites every 10 min; push only when the numbers change
    except (OSError, ValueError):
        rep = None
    return json.dumps([p.get("step"), p.get("cells_done"), p.get("state") == "step done", rep, p7.get("step"), p7.get("cells_done"), p7.get("state")])


def lr_mark(rows, now):
    """A2 runs write progress files on the Mac; a card with a fresh running progress file is our test."""
    try:
        out = json.load(open(LR_CFG))["out"]
    except (OSError, ValueError, KeyError):
        return rows
    for fn, gpu in (("progress.json", 3), ("progress_gpu7.json", 7)):
        try:
            p = json.load(open(os.path.join(out, fn)))
            t = datetime.datetime.strptime(p["time"], "%Y-%m-%d %H:%M:%S").replace(tzinfo=TZ)
        except (OSError, ValueError, KeyError):
            continue
        g = p.get("gpu", gpu)
        if p.get("state") != "running" or (now - t).total_seconds() > 900:
            continue
        for r in rows:
            if r.get("index") == g and r.get("state") in ("other", "idle", "ours_busy"):
                n, of = p.get("cells_done") or 0, p.get("cells_total")
                r.update(state="test", test="A2b Muse aiDAPTIV output 256" if str(p.get("stage", "")).endswith("o256") else "A2 Muse aiDAPTIV", segment="step %s/%s" % (p.get("step"), p.get("of")),
                         progress={"seg": n, "of": of, "pct": round(n / of * 100) if of else None}, eta=None, done=False)
                r.pop("note", None)
    return rows


def lr_publish(base):
    """Copy progress, outputs and the prompts actually sent into the worktree. Returns True if copied."""
    import shutil
    try:
        c = json.load(open(LR_CFG)); out, pr = c["out"], c["prompts"]
    except (OSError, ValueError, KeyError):
        return False
    dst = os.path.join(base, LR_REL); os.makedirs(os.path.join(dst, "tokens"), exist_ok=True)
    try:
        shutil.copyfile(os.path.join(out, "progress.json"), os.path.join(dst, "progress.json"))
        if os.path.exists(os.path.join(out, "progress_gpu7.json")):
            shutil.copyfile(os.path.join(out, "progress_gpu7.json"), os.path.join(dst, "progress_gpu7.json"))
        shutil.copyfile(os.path.join(pr, "index.json"), os.path.join(dst, "index.json"))
    except OSError:
        return False
    qids = set()
    for s in LR_STEPS:
        src = os.path.join(out, s, "requests.jsonl")
        if not os.path.exists(src): continue
        os.makedirs(os.path.join(dst, s), exist_ok=True); shutil.copyfile(src, os.path.join(dst, s, "requests.jsonl"))
        for l in open(src):
            try: r = json.loads(l); qids.add(r.get("prompt_id") or r.get("qid"))
            except ValueError: pass
    for q in qids:
        t = os.path.join(pr, "tokens", "%s.json" % q)
        if q and os.path.exists(t) and not os.path.exists(os.path.join(dst, "tokens", "%s.json" % q)):
            shutil.copyfile(t, os.path.join(dst, "tokens", "%s.json" % q))
    rp = os.path.join(out, LR_REPORT)
    if os.path.exists(rp):
        for rel in LR_REPORT_REL:
            os.makedirs(os.path.dirname(os.path.join(base, rel)), exist_ok=True); shutil.copyfile(rp, os.path.join(base, rel))
    return True


# ---- Extra machines (David 12/29「下載狀況也在UI上面分享」「請標注清楚 PRO6000-HPE-2」「未來還會有 PRO6000-HPE-1」) ----
# ~/.config/aiso/extra_machines: one line "slug|public label|ssh alias"; the alias stays outside the repo and never reaches the JSON.
# Each machine writes data/live-status-<slug>.json (GPU use + model downloads); data/live-machines.json lists them for live-gpu.js.
EXTRA_FILE = os.path.expanduser("~/.config/aiso/extra_machines")
M2_LAST = None


def extra_machines():
    try:
        return [l.strip().split("|") for l in open(EXTRA_FILE, encoding="utf-8") if l.strip() and not l.startswith("#") and len(l.strip().split("|")) == 3]
    except OSError:
        return []


def extra_rel(slug):
    return ["data/live-status-%s.json" % slug, "docs/data/live-status-%s.json" % slug]


def extra_files():
    return ["data/live-machines.json", "docs/data/live-machines.json"] + [r for m in extra_machines() for r in extra_rel(m[0])]


def m_query(label, host, now):
    """Read-only: nvidia-smi and the download status file. Public JSON keeps model, file name, sizes, %, state only."""
    cmd = 'nvidia-smi --query-gpu=index,utilization.gpu,memory.used,memory.total --format=csv,noheader,nounits; echo "##DL"; cat ~/aiso_team/models/download_status.json 2>/dev/null; echo "##END"'
    d = {"machine": label + " · 8 × RTX PRO 6000 Blackwell 96 GB", "label": label, "checked_at": now.strftime("%Y-%m-%d %H:%M"), "stale_min": 15, "ok": True, "gpus": []}
    try:
        r = subprocess.run(["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=8", "-o", "RemoteCommand=none", "-o", "RequestTTY=no", "-T", "-n", host, cmd],
                           capture_output=True, text=True, timeout=60)
        if "##END" not in r.stdout:
            raise RuntimeError("no answer")
        gp, _, dl = r.stdout.partition("##DL")
        for l in gp.strip().splitlines():
            i, u, used, tot = [x.strip() for x in l.split(",")]
            d["gpus"].append({"index": int(i), "util": int(u), "mem_gb": round(int(used) / 1024, 1), "mem_total_gb": round(int(tot) / 1024, 1),
                              "state": "idle" if int(used) < IDLE_MIB and int(u) < 5 else "ours_busy"})
        try:
            j = json.loads(dl.replace("##END", "").strip())
            st = lambda x: "ok" if "✅" in x else "bad" if "❌" in x else "dl"
            d["downloads"] = {"done": j.get("done"), "of": j.get("of"), "updated": str(j.get("updated", ""))[11:16],
                              "items": [{"model": it.get("model"), "file": os.path.basename(str(it.get("file", ""))), "gb": round((it.get("bytes") or 0) / 1e9, 1),
                                         "total_gb": round((it.get("total") or 0) / 1e9, 1), "pct": it.get("percent"), "mbs": it.get("speed_mb_s"), "state": st(str(it.get("state", "")))}
                                        for it in j.get("items", [])]}
        except ValueError:
            pass
    except Exception:
        d["ok"] = False; d["error"] = "No answer from the machine"
    return d


def m2_query(now):
    ms = extra_machines()
    if not ms:
        return None
    out = {m[0]: m_query(m[1], m[2], now) for m in ms}
    files = {"data/live-machines.json": {"machines": [{"slug": m[0], "label": m[1]} for m in ms]}}
    for slug, d in out.items():
        files["data/live-status-%s.json" % slug] = d
    for base in ([] if PUSHING else [ROOT]) + ([os.path.join(WT, "AISO_Platform_Portal")] if os.path.isdir(WT) else []):
        for rel, d in files.items():
            for r in (rel, "docs/" + rel):
                q = os.path.join(base, r); os.makedirs(os.path.dirname(q), exist_ok=True); open(q, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
    return out


def m2_sig(d):
    if not d: return ""
    return json.dumps({k: [v["gpus"], v["ok"], v.get("downloads")] for k, v in d.items()}, sort_keys=True)


def sig(d):
    return json.dumps([{k: v for k, v in g.items() if k not in ("temp", "eta")} for g in d["gpus"]] + [d["ok"]], sort_keys=True)


def git(*a):
    return subprocess.run(["git", "-C", WT] + list(a), capture_output=True, text=True)


def push(d):
    if not os.path.isdir(WT):
        r = subprocess.run(["git", "-C", ROOT, "worktree", "add", "--detach", WT, "origin/main"], capture_output=True, text=True)
        if r.returncode: print("worktree add failed:", r.stderr.strip()); return
    state = os.path.expanduser("~/.config/aiso/live-status-state.json")
    try:
        st = json.load(open(state))
    except (OSError, ValueError):
        st = {"sig": "", "t": 0}
    m2s = m2_sig(M2_LAST)
    changed = sig(d) != st["sig"] or (bool(m2s) and m2s != st.get("m2", ""))
    lrs = lr_sig(); lr_changed = bool(lrs) and lrs != st.get("lr", "")
    if not changed and not lr_changed and time.time() - st["t"] < HEARTBEAT_S:
        print("no change, heartbeat not due; not pushed"); return
    sub = "AISO_Platform_Portal/"
    git("fetch", "-q", "origin", "main"); git("checkout", "-q", "-f", "--detach", "origin/main")
    write(d["gpus"], datetime.datetime.strptime(d["checked_at"], "%Y-%m-%d %H:%M").replace(tzinfo=TZ))
    git("add", *[sub + r for r in REL])
    if M2_LAST:
        m2_query(datetime.datetime.strptime(d["checked_at"], "%Y-%m-%d %H:%M").replace(tzinfo=TZ)); git("add", *[sub + r for r in extra_files()])
    if lr_changed and lr_publish(os.path.join(WT, "AISO_Platform_Portal")):
        git("add", sub + LR_REL, *[sub + r for r in LR_REPORT_REL])
    if git("diff", "--cached", "--quiet").returncode == 0:
        print("nothing to commit"); return
    msg = "Live GPU status " + d["checked_at"] + (" (change)" if changed else " (live run)" if lr_changed else " (heartbeat)") + "\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
    git("commit", "-q", "-m", msg)
    r = subprocess.run(["git", "-C", WT, "push", "-q", "origin", "HEAD:main"], capture_output=True, text=True, env=dict(os.environ, GIT_TERMINAL_PROMPT="0"))
    if r.returncode:
        print("push failed:", r.stderr.strip()[:300]); return
    json.dump({"sig": sig(d), "t": time.time(), "lr": lrs if lr_changed else st.get("lr", ""), "m2": m2s}, open(state, "w"))
    print("pushed", git("rev-parse", "--short", "HEAD").stdout.strip())


def once(do_push):
    now = datetime.datetime.now(TZ)
    try:
        rows, err = lr_mark(parse(query(), now), now), None
    except Exception as e:      # keep the last good GPU rows, mark the board as not answering
        err = str(e)
        try:
            rows = json.load(open(os.path.join(os.path.join(WT, "AISO_Platform_Portal") if PUSHING else ROOT, REL[1])))["gpus"]
        except (OSError, ValueError, KeyError):
            rows = [{"index": i, "state": "down"} for i in range(8)]
    d = write(rows, now, err)
    global M2_LAST
    M2_LAST = m2_query(now)
    print(d["checked_at"], "ok" if not err else "ERROR " + err, " ".join("%d:%s" % (g["index"], g["state"]) for g in rows))
    if do_push:
        push(d)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--push", action="store_true")
    ap.add_argument("--loop", type=int, default=0, help="seconds between runs (0 = once)")
    a = ap.parse_args()
    global PUSHING
    PUSHING = a.push
    while True:
        once(a.push)
        if not a.loop:
            break
        time.sleep(a.loop)


if __name__ == "__main__":
    main()
