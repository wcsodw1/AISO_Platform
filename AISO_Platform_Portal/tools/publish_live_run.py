#!/usr/bin/env python3
"""Publish a test's live files to Benchmark Hub (David 2026-12-29「完成後自動更新平台」).

Reads a folder written by the test team:  <src>/progress.json  and  <src>/<stage>/requests.jsonl  (optional <src>/tokens/<qid>.json)
Copies them to data/live-run/ and docs/data/live-run/, adds the stages to history.json under one group, and with --push commits only those files.
Nothing is pushed when nothing changed, so it is safe to run every few minutes.

  python3 tools/publish_live_run.py <src> --group abcuniq --name-en "Three models on one GPU · unique inputs" --name-zh "三模型同卡・每筆輸入不同" \
      --model "Gemma 4 26B + Qwen3.6 35B + Qwen3.8 27B" --push
"""
import argparse, datetime, hashlib, json, os, re, shutil, statistics as S, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTS = [os.path.join(ROOT, "data", "live-run"), os.path.join(ROOT, "docs", "data", "live-run")]
BAD = re.compile(r"\bVIS\b|/Users/|\b(?:\d{1,3}\.){3}\d{1,3}\b")   # public pages: no customer abbreviation, host paths or IPs (127.0.0.1 is dropped below too)


def clean(s):
    return BAD.sub("—", s)


def rows_of(p):
    out = []
    for l in open(p, encoding="utf-8"):
        l = l.strip()
        if l:
            try:
                out.append(json.loads(l))
            except ValueError:
                pass
    return out


def summary(st, rows):
    tps = [r["tok_s"] for r in rows if r.get("tok_s")]
    tt = [r["ttft_s"] for r in rows if r.get("ttft_s") is not None]
    ctx = sorted({r.get("ctx") for r in rows if r.get("ctx")}, key=lambda c: int(re.sub(r"\D", "", c) or 0))
    return {"id": st, "name": [st, st], "date": datetime.date.today().isoformat(), "time": [rows[0].get("time"), rows[-1].get("time")] if rows else [],
            "n": len(rows), "ctx": ctx, "np": sorted({r["np"] for r in rows if r.get("np")}), "modes": [],
            "tok_s": [round(min(tps), 1), round(S.median(tps), 1)] if tps else None, "ttft_s": [round(S.median(tt), 1), round(max(tt), 1)] if tt else None}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("--group", required=True); ap.add_argument("--name-en", required=True); ap.add_argument("--name-zh", required=True)
    ap.add_argument("--model", default=""); ap.add_argument("--machine", default="RTX PRO 6000"); ap.add_argument("--push", action="store_true")
    a = ap.parse_args()
    src = os.path.abspath(a.src)
    if not os.path.isfile(os.path.join(src, "progress.json")):
        sys.exit("no progress.json in " + src)
    stages = sorted(d for d in os.listdir(src) if os.path.isfile(os.path.join(src, d, "requests.jsonl")))
    files = []
    for out in OUTS:
        for st in stages:
            os.makedirs(os.path.join(out, st), exist_ok=True)
            t = clean(open(os.path.join(src, st, "requests.jsonl"), encoding="utf-8").read())
            dst = os.path.join(out, st, "requests.jsonl"); open(dst, "w", encoding="utf-8").write(t); files.append(dst)
        tk = os.path.join(src, "tokens")
        if os.path.isdir(tk):
            os.makedirs(os.path.join(out, "tokens"), exist_ok=True)
            for f in os.listdir(tk):
                if f.endswith(".json"):
                    dst = os.path.join(out, "tokens", f); open(dst, "w", encoding="utf-8").write(clean(open(os.path.join(tk, f), encoding="utf-8").read())); files.append(dst)
        dst = os.path.join(out, "progress.json"); shutil.copyfile(os.path.join(src, "progress.json"), dst); files.append(dst)
        hp = os.path.join(out, "history.json")
        h = json.load(open(hp, encoding="utf-8")) if os.path.exists(hp) else {"groups": []}
        g = next((x for x in h["groups"] if x["id"] == a.group), None)
        if not g:
            g = {"id": a.group, "name": [a.name_en, a.name_zh], "machine": a.machine, "model": a.model, "dates": datetime.date.today().isoformat(), "stages": []}
            h["groups"].insert(0, g)
        old = {s["id"]: s for s in g.get("stages", [])}
        g["stages"] = [dict(summary(st, rows_of(os.path.join(src, st, "requests.jsonl"))), name=old.get(st, {}).get("name", [st, st])) for st in stages]
        h["updated"] = datetime.date.today().isoformat()
        open(hp, "w", encoding="utf-8").write(json.dumps(h, ensure_ascii=False, indent=1) + "\n"); files.append(hp)
    print(f"{len(stages)} stages, {len(files)} files")
    if a.push:
        rel = [os.path.relpath(f, os.path.dirname(ROOT)) for f in files]
        git = lambda *c: subprocess.run(["git", "-C", os.path.dirname(ROOT), *c], capture_output=True, text=True)
        git("add", "--", *rel)
        if not git("diff", "--cached", "--quiet").returncode:
            print("no change"); return
        git("commit", "-q", "-m", f"Live run: {a.group} ({len(stages)} stages)\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>")
        env = dict(os.environ, GIT_TERMINAL_PROMPT="0")
        subprocess.run(["git", "-C", os.path.dirname(ROOT), "pull", "-q", "--rebase", "--autostash", "origin", "main"], env=env)
        r = subprocess.run(["git", "-C", os.path.dirname(ROOT), "push", "-q", "origin", "HEAD:main"], env=env)
        print("pushed" if r.returncode == 0 else "push failed")


if __name__ == "__main__":
    main()
