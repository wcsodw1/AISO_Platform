#!/usr/bin/env python3
"""Live Tests 一個指令更新（David 2026-12-18「請每個完成都更新 live test」）。

live-tests.html 最上面的「今日排程」只讀 data/live-tests.json 的 today 欄位。
每次執行都會：改 today → 更新 date／updated 為台北現在時間 → 同時寫 data/ 與 docs/data/ 兩份；
加 --push 則 git pull、commit、push（只 add 這兩個檔）。

用法：
  python3 tools/live_tests.py show
  python3 tools/live_tests.py done 1 --end 10:20 --push          # 第 1 項完成，實際 10:20
  python3 tools/live_tests.py run 2 --start 10:21 --end 10:55 --push   # 第 2 項開始，預計 10:55
  python3 tools/live_tests.py set 4 --end 14:30 --note "64K 較慢" --push
  python3 tools/live_tests.py add --gpu 3 --zh "項目" --en "Item" --start 13:00 --end 15:00 --push
  python3 tools/live_tests.py new-day --push                    # 清空今日排程（換日）
狀態：done 完成（--end 為實際時間）／run 執行中／queue 排隊／hold 待決定（未核准）／skip 跳過（移到已完成並標「跳過」）；--end 在非完成狀態代表預計完成。
"""
import argparse, datetime, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = [os.path.join(ROOT, "data", "live-tests.json"), os.path.join(ROOT, "docs", "data", "live-tests.json")]
TZ = datetime.timezone(datetime.timedelta(hours=8))


def load():
    with open(FILES[1], encoding="utf-8") as f:
        return json.load(f)


def save(d):
    now = datetime.datetime.now(TZ)
    t = d.setdefault("today", {"rows": []})
    t["date"], t["updated"] = now.strftime("%Y-%m-%d"), now.strftime("%H:%M")
    for p in FILES:
        with open(p, "w", encoding="utf-8") as f:
            json.dump(d, f, ensure_ascii=False, indent=1)
            f.write("\n")
    return t


def row(t, n):
    for r in t["rows"]:
        if r["n"] == n:
            return r
    sys.exit(f"找不到第 {n} 項；先用 show 查看編號")


def show(t):
    print(f"今日排程 {t.get('date')} {t.get('updated')}")
    for r in sorted(t["rows"], key=lambda r: (r["gpu"], r["n"])):
        print(f"  {r['n']:>2}. GPU {r['gpu']}  {r['status']:<5} {r.get('start') or '-':>5} → {r.get('end') or '-':>5}  {r['zh']}")


def push(msg):
    rel = [os.path.relpath(p, ROOT) for p in FILES]
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0")
    run = lambda *a: subprocess.run(["git", "-C", ROOT, *a], check=True, env=env)
    run("add", *rel)
    run("commit", "-q", "-m", f"Live Tests：{msg}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>")
    run("pull", "-q", "--rebase", "--autostash", "origin", "main")
    run("push", "-q", "origin", "HEAD:main")
    print("已推上線；GitHub Pages 約 1～2 分鐘後生效：https://wcsodw1.github.io/AISO_Platform/live-tests.html")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["show", "done", "run", "queue", "skip", "hold", "set", "add", "new-day"])
    ap.add_argument("n", nargs="?", type=int)
    for a in ("--start", "--end", "--zh", "--en", "--note", "--note-en"):
        ap.add_argument(a)
    ap.add_argument("--gpu", type=int)
    ap.add_argument("--push", action="store_true")
    a = ap.parse_args()
    d = load()
    t = d.setdefault("today", {"rows": []})
    if a.cmd == "show":
        return show(t)
    if a.cmd == "new-day":
        t["rows"] = []
        msg = "換日，清空今日排程"
    elif a.cmd == "add":
        if not (a.gpu and a.zh):
            sys.exit("add 需要 --gpu 與 --zh")
        n = max([r["n"] for r in t["rows"]] or [0]) + 1
        t["rows"].append({"n": n, "gpu": a.gpu, "zh": a.zh, "en": a.en or a.zh, "status": "queue", "start": a.start or "", "end": a.end or ""})
        r = t["rows"][-1]
        msg = f"新增第 {n} 項 {a.zh}"
    else:
        if a.n is None:
            sys.exit("請給項目編號，例如 done 1 --end 10:20")
        r = row(t, a.n)
        if a.cmd in ("done", "run", "queue", "skip", "hold"):
            r["status"] = a.cmd
        msg = f"第 {a.n} 項 {r['zh']} → {r['status']}"
    if a.cmd not in ("new-day",):
        if a.start is not None: r["start"] = a.start
        if a.end is not None: r["end"] = a.end
        if a.zh and a.cmd != "add": r["zh"] = a.zh
        if a.en and a.cmd != "add": r["en"] = a.en
        if a.note is not None: r["note_zh"] = a.note
        if a.note_en is not None: r["note_en"] = a.note_en
        if a.gpu and a.cmd != "add": r["gpu"] = a.gpu
    t = save(d)
    show(t)
    if a.push:
        push(msg)


if __name__ == "__main__":
    main()
