#!/usr/bin/env python3
"""Step 4 (Mac or the test machine). POC retest v5 summary. Numbers only: no pass / fail verdict (負責人 has not decided whether the
first-token 5 s line stays; 研發部 12/29). Speed grade per request is listed: >= 20, 12-20, < 12 tok/s.
Checks over the WHOLE run (all cells, rounds, cards together):
  - every request's prompt sha256 is unique
  - every input file belongs to ONE session only (same file never in two sessions, cells, rounds or cards)
  - cache off rows: cache_n = 0;  own-session rows: first request cache_n <= template header + 2, later cache_n <= own previous input + output
Per cell, per round and all rounds: whole machine and each card: requests, failures, first token (from send, queue
included) p50 / p95 / max, slowest decode tok/s and p5, grade counts, peak VRAM; continuing cases also the "full load"
subset (requests sent while the number in flight was at the level); A2 / W also input per turn P50 / P90 / last / max.
usage: summarize_results.py <run out dir> [--json summary.json]
       summarize_results.py <run out dir> --line <cell> <round>     -> the one line for 研發部 after each round
"""
import json, glob, os, sys, statistics as st

OUT = sys.argv[1]
def p(xs, q):
    xs = sorted(xs)
    if not xs: return None
    k = (len(xs) - 1) * q; f = int(k); c = min(f + 1, len(xs) - 1)
    return round(xs[f] + (xs[c] - xs[f]) * (k - f), 3)
def load(cell=None, rnd=None):
    rows, rounds = [], []
    pat = os.path.join(OUT, cell or "*", f"round{rnd}" if rnd else "round*")
    for d in sorted(glob.glob(pat)):
        if ".aborted." in d: continue
        f = os.path.join(d, "requests.jsonl")
        if os.path.exists(f): rows += [json.loads(l) for l in open(f, encoding="utf-8")]
        if os.path.exists(os.path.join(d, "round.json")): rounds.append(json.load(open(os.path.join(d, "round.json"))))
    return rows, rounds

def block(rs, target=None):
    ok = [r for r in rs if r.get("ok")]
    # full load = sent while at least 95 % of the level was in flight (between two turns of a session there is a short
    # gap on our side, so exactly N is rare); the subset is listed next to all requests, not instead of them
    use = [r for r in ok if (r.get("requests_inflight") or 0) >= 0.95 * target] if target else ok
    tt = [r["ttft_client_s"] for r in use if r.get("ttft_client_s") is not None]
    tps = [r["decode_tps"] for r in use if r.get("generated_tokens")]
    pk = {}
    for r in rs: pk[r["gpu"]] = max(pk.get(r["gpu"], 0), r.get("peak_vram_mib") or 0)
    return dict(requests=len(rs), counted=len(use), failed=sum(not r.get("ok") for r in rs),
                ttft_p50=p(tt, .5), ttft_p95=p(tt, .95), ttft_max=max(tt) if tt else None, ttft_n=len(tt),
                tok_s_min=min(tps) if tps else None, tok_s_p5=p(tps, .05), tok_s_p50=p(tps, .5),
                grade_ge20=sum(x >= 20 for x in tps), grade_12_20=sum(12 <= x < 20 for x in tps), grade_lt12=sum(x < 12 for x in tps),
                in_max=max((r.get("input_tokens") or 0) for r in use) if use else None,
                out_avg=round(st.mean(o), 1) if (o := [r["generated_tokens"] for r in use if r.get("generated_tokens") is not None]) else None,
                cache_n_total=sum(r.get("cache_n") or 0 for r in use), in_total=sum(r.get("input_tokens") or 0 for r in use),
                queued_max=max((r.get("requests_queued") or 0) for r in rs) if rs else None,
                peak_vram_gb_card_max=round(max(pk.values()) * 1048576 / 1e9, 1) if pk else None)

def checks(rows):
    out = {}
    s = [r["prompt_sha256"] for r in rows]; out["repeated_requests"] = len(s) - len(set(s))
    fs = {}
    for r in rows: fs.setdefault(r["file"], set()).add(r["session_id"])
    out["files_in_two_sessions"] = sorted(f for f, v in fs.items() if len(v) > 1)[:10]
    out["cache_off_nonzero"] = sum(1 for r in rows if r.get("ok") and r.get("cache_mode") == "off" and (r.get("cache_n") or 0) != 0)
    # same rule as run_one_test_cell.py (研發部 head 20:3x own_kv): first request cache_n <= template header before the
    # session's own tag + 2 (shared_header_tokens; 10 when it was not recorded); later cache_n <= the session's own
    # previous request input + generated tokens (recomputed here from the rows, so rows written before the fix count right)
    bad = 0; last = {}
    for r in sorted(rows, key=lambda r: (r.get("session_id") or "", r.get("t_send") or 0)):
        if r.get("cache_mode") != "own-session" or not r.get("session_id"): continue
        sid = r["session_id"]
        if r.get("ok"):
            c = r.get("cache_n") or 0
            if r["turn_id"] == 1 and r["step"] == 1:
                h = r.get("shared_header_tokens")
                if c > ((h + 2) if h is not None else 10): bad += 1
            elif sid in last and last[sid] is not None and c > last[sid]: bad += 1
        last[sid] = ((r.get("input_tokens") or 0) + (r.get("generated_tokens") or 0)) if r.get("input_tokens") is not None else None
    out["cache_own_violations"] = bad
    return out

def turn_lengths(rs):
    by = {}
    for r in rs:
        if r.get("ok"): by.setdefault(r["session_id"], []).append(r)
    allin = [r.get("input_tokens") or 0 for v in by.values() for r in v]
    last = [max(v, key=lambda r: (r["turn_id"], r["step"])).get("input_tokens") or 0 for v in by.values()]
    return dict(per_turn_p50=p(allin, .5), per_turn_p90=p(allin, .9), last_turn_p50=p(last, .5), last_turn_max=max(last) if last else None,
                max=max(allin) if allin else None, sessions=len(by))

def line(cell, rnd):
    rs, rd = load(cell, rnd)
    if not rs: return f"{cell} r{rnd}: 沒有資料"
    tgt = rd[0]["in_flight_target"] if rd and rd[0].get("mode") != "single" else None
    b = block(rs); f = block(rs, tgt) if tgt and rs[0]["mode"] in ("closed", "mixed") else None
    r0 = rs[0]; s = rd[0] if rd else {}
    t = (f"{r0['case_no']} {r0['case_title']} {cell} 第{rnd}輪：{b['requests']} 筆，失敗 {b['failed']}，首字 p50/p95/最大 "
         f"{b['ttft_p50']}/{b['ttft_p95']}/{b['ttft_max']} 秒，最慢 {b['tok_s_min']} tok/s（≥20：{b['grade_ge20']}，12–20：{b['grade_12_20']}，"
         f"<12：{b['grade_lt12']}），顯存高峰 {b['peak_vram_gb_card_max']} GB/卡")
    if f: t += f"；滿載（≥95% 在途）時 {f['counted']} 筆：p95 {f['ttft_p95']} 秒、最慢 {f['tok_s_min']} tok/s"
    if s.get("shortage"): t += f"；缺檔 {len(s['shortage'])}"
    if s.get("cache_violations"): t += f"；cache 違規 {len(s['cache_violations'])}"
    return t

if "--line" in sys.argv:
    i = sys.argv.index("--line"); print(line(sys.argv[i + 1], int(sys.argv[i + 2]))); sys.exit(0)

rows, _ = load()
chk = checks(rows)
print(f"run {OUT}: requests {len(rows)}, failed {sum(not r.get('ok') for r in rows)} | checks {json.dumps(chk, ensure_ascii=False)}")
summary = dict(checks=chk, cells={})
for cell in sorted({r["cell"] for r in rows}):
    rs, rd = load(cell)
    tgt = rd[0]["in_flight_target"] if rd else None; mode = rs[0]["mode"]
    whole = block(rs); full = block(rs, tgt) if mode in ("closed", "mixed") else None   # ⑩ ⑪ mixed = closed loop too
    cards = {g: block([r for r in rs if r["gpu"] == g]) for g in sorted({r["gpu"] for r in rs})}
    rounds = {r_: block([x for x in rs if x["repeat"] == r_]) for r_ in sorted({r["repeat"] for r in rs})}
    by = {}
    for r in rs: by.setdefault(f"{r['model']} {r['kind']} {r.get('type') or ''}", []).append(r)
    summary["cells"][cell] = dict(case=rs[0]["case_id"], no=rs[0]["case_no"], title=rs[0]["case_title"], level=rs[0]["level"],
                                  cache=rs[0]["cache_mode"], stress=rs[0].get("stress"), whole=whole, full_load=full, cards=cards,
                                  rounds=rounds, turns=turn_lengths(rs), by_model_kind_type={k: block(v) for k, v in sorted(by.items())},
                                  shortage=[s for x in rd for s in x.get("shortage", [])], aligned_final=block([r for r in rs if r.get("aligned_final")]) if mode == "aligned" else None)
    c = summary["cells"][cell]
    for nm in ("env.json", "memory_breakdown.json"):
        fp = os.path.join(OUT, cell, nm)
        if os.path.exists(fp): c[nm[:-5]] = json.load(open(fp))
    print(f"\n== {c['no']} {c['title']}  {cell}  cache {c['cache']}{'  壓力級距' if c['stress'] else ''}  rounds {list(rounds)}")
    def pl(name, d):
        print(f"  {name:8s} n={d['counted']:5d}/{d['requests']:5d} fail {d['failed']} | 首字 p50 {d['ttft_p50']} p95 {d['ttft_p95']} max {d['ttft_max']} s "
              f"(n={d['ttft_n']}) | 最慢 {d['tok_s_min']} p5 {d['tok_s_p5']} tok/s | ≥20 {d['grade_ge20']} 12-20 {d['grade_12_20']} <12 {d['grade_lt12']} "
              f"| in max {d['in_max']} out avg {d['out_avg']} | queued max {d['queued_max']} | peak {d['peak_vram_gb_card_max']} GB/卡")
    pl("整台", whole)
    if full: pl(f"滿載≥{int(0.95 * tgt + 0.999)}", full)
    if c["aligned_final"]: pl("末輪對齊", c["aligned_final"])
    for g, d in cards.items(): pl(f"GPU {g}", d)
    print(f"  每輪輸入 P50 {c['turns']['per_turn_p50']} P90 {c['turns']['per_turn_p90']} 末輪 P50 {c['turns']['last_turn_p50']} 末輪最大 {c['turns']['last_turn_max']} 最大 {c['turns']['max']}")
    if c["shortage"]: print(f"  缺檔 {len(c['shortage'])}")
    for k, v in sorted((c.get("memory_breakdown") or {}).items()):
        print(f"  {k}: model {v['model']} + context(KV) {v['context']} + compute {v['compute']} = {v['self']} MiB")
if "--json" in sys.argv: json.dump(summary, open(sys.argv[sys.argv.index("--json") + 1], "w"), ensure_ascii=False, indent=1)
