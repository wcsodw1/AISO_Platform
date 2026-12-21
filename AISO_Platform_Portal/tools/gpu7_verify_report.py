#!/usr/bin/env python3
"""GPU 7 replacement verify data -> pro6000-gpu7-report.html (David 2026-12-21「平台結論下面要放實驗數據」「1.smoke test 2.目前測試」「描述進行中的」).

Reads R&D's requests.csv / gpu-health.csv (no IP, host name, path or serial), copies CSV + JSON to docs/data/gpu7-verify-20261221/,
and rewrites the block between <!--gpu7-data--> and <!--/gpu7-data--> in both copies of the report.
Stats per segment: answered, input mean/max, output mean/max, first word median/max, ECC (from gpu-health after the segment).
tok_s_per_user stays in the CSV only (thinking time makes it misleading).
Usage: python3 tools/gpu7_verify_report.py <data folder>
"""
import csv, json, os, shutil, statistics as S, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = "data/gpu7-verify-20261221"
PAGES = ["pro6000-gpu7-report.html", "docs/pro6000-gpu7-report.html"]
SEGS = 5
PENDING = {5: ("8 users, about 65K", "8 人、約 65K 長文",
               "8 users send about 65K-token documents at once, filling the whole card's KV memory to check every region of the new card; expected before 11:55.",
               "8 人同時送約 65K token 長文，填滿整張卡的 KV 記憶體，確認新卡每個區域皆無錯誤；預計 11:55 前完成。")}


def b(en, zh):
    return f'{en}<br><small class="zhs">{zh}</small>'


def n(x):
    return f"{x:,.0f}"


def main(src):
    rows = list(csv.DictReader(open(os.path.join(src, "requests.csv"), encoding="utf-8")))
    health = list(csv.DictReader(open(os.path.join(src, "gpu-health.csv"), encoding="utf-8")))
    dst = os.path.join(ROOT, "docs", OUT)
    os.makedirs(dst, exist_ok=True)
    for name in ("requests", "gpu-health"):
        shutil.copy(os.path.join(src, name + ".csv"), os.path.join(dst, name + ".csv"))
        items = [json.loads(l) for l in open(os.path.join(src, name + ".jsonl"), encoding="utf-8") if l.strip()]
        json.dump(items, open(os.path.join(dst, name + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    groups = {}
    for r in rows:
        groups.setdefault((r["test"], r["stage"]), []).append(r)

    def ecc(test):
        pts = [h for h in health if h["point"].startswith(test.split("_")[0])]
        return max((int(h["ecc_uncorr_vol"] or 0) for h in pts), default=0) if pts else "—"

    def stat(L):
        a = [r for r in L if r["answered"] == "True"]
        f = lambda k: [float(r[k]) for r in a]
        cap = sum(1 for r in a if r["output_tokens"] == r["max_output"])
        return {"ans": f"{len(a)}/{len(L)}", "in": f"{n(S.mean(f('input_tokens')))} / {n(max(f('input_tokens')))}",
                "out": f"{n(S.mean(f('output_tokens')))} / {n(max(f('output_tokens')))}", "cap": cap,
                "ttft": f"{S.median(f('ttft_s')):.2f} / {max(f('ttft_s')):.2f}", "tot": f"{S.median(f('total_s')):.2f} / {max(f('total_s')):.2f}"}

    def hw(test):
        pt = {h["point"].split("_", 1)[1]: h for h in health if h["point"].startswith(test + "_")}
        if not pt: return ""
        bf, ld, af = pt.get("before"), pt.get("loaded"), pt.get("after")
        en = "Hardware: " + (f"before ECC {bf['ecc_uncorr_vol']}, {bf['temp_c']}°C, {float(bf['power_w']):.0f} W; " if bf else "") + (f"loaded {int(ld['mem_mib'])/1000:.1f} GB; " if ld else "") + \
             (f"after {int(af['mem_mib'])/1000:.1f} GB, ECC {af['ecc_uncorr_vol']}, remapped rows {af['remap_uncorr']}, Xid {af['xid']}, {af['temp_c']}°C, {float(af['power_w']):.0f} W." if af else "")
        zh = "硬體：" + (f"測前 ECC {bf['ecc_uncorr_vol']}、{bf['temp_c']}°C、{float(bf['power_w']):.0f} W；" if bf else "") + (f"載入後 {int(ld['mem_mib'])/1000:.1f} GB；" if ld else "") + \
             (f"測後 {int(af['mem_mib'])/1000:.1f} GB、ECC {af['ecc_uncorr_vol']}、換列 {af['remap_uncorr']}、Xid {af['xid']}、{af['temp_c']}°C、{float(af['power_w']):.0f} W。" if af else "")
        return f'<p class="kv-fine">{en}<small class="zhs">{zh}</small></p>'

    cols = ('<th>Answered<small>回答</small></th><th>Input mean / max<small>平均／最大</small></th><th>Output mean / max<small>平均／最大</small></th>'
            '<th>First word median / max (s)<small>首字中位／最大（秒）</small></th><th>Total time median / max (s)<small>總時間中位／最大（秒）</small></th>')
    tr = lambda first, st, extra="": (f"<tr>{first}<td><b>{st['ans']}</b></td><td>{st['in']}</td><td>{st['out']}" + (f'<br><small class="zhs">{st["cap"]} at the cap · {st["cap"]} 題到上限</small>' if st["cap"] else "") +
                                      f"</td><td>{st['ttft']}</td><td>{st['tot']}</td>{extra}</tr>")
    h = '<!--gpu7-data-->\n'
    h += '<h3 style="font-size:21px;margin:22px 0 4px">Experiment data (every request, same-condition re-run 11:44–11:51)<small class="zhs">實驗數據（逐筆紀錄，11:44–11:51 同條件重跑）</small></h3>'
    h += ('<p style="font-size:16px">Verification finished at 11:32; this re-run repeats the same conditions only to record every request.'
          '<small class="zhs">驗證已於 11:32 完成；本次為同條件重跑，僅為逐筆記錄。</small></p>')
    smoke = [r for r in rows if r["test"] == "t1_smoke"]
    if smoke:
        h += '<h3 style="font-size:19px;margin:16px 0 6px">1 · Smoke test<small class="zhs">冒煙測試</small></h3>'
        h += ('<p style="font-size:16px">llama.cpp b11561 · Gemma 4 26B Q4_K_M · 4 users at once · output cap 512.'
              '<small class="zhs">llama.cpp b11561・Gemma 4 26B Q4_K_M・4 人同時・輸出上限 512。</small></p>')
        kinds = [("short", "Short questions (arithmetic, place names, reversing)", "短題（算術、地名、倒寫）"), ("long", "Long documents (about 7.4K shipping records)", "長文（約 7.4K 出貨紀錄）")]
        body = "".join(tr(f"<td>{b(en, zh)}</td>", stat([r for r in smoke if r['kind'] == k])) for k, en, zh in kinds if any(r["kind"] == k for r in smoke))
        body += tr(f"<td><b>{b('Total', '合計')}</b></td>", stat(smoke))
        h += '<div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead><tr><th>Type<small>題型</small></th>' + cols + "</tr></thead><tbody>" + body + "</tbody></table></div>" + hw("t1")
    full = {int(k[1].split(":")[0]): v for k, v in groups.items() if k[0] == "t2_full" and k[1].split(":")[0].isdigit()}
    if full:
        h += '<h3 style="font-size:19px;margin:20px 0 6px">2 · Full-load re-run<small class="zhs">滿載重現測試</small></h3>'
        h += ('<p style="font-size:16px">vLLM nightly · Gemma 4 26B BF16 · GPU memory 90% (86.7 GB) · same command as the 12/16 failure · output cap 256.'
              '<small class="zhs">vLLM nightly・Gemma 4 26B BF16・記憶體 90%（86.7 GB）・指令與 12/16 出錯時相同・輸出上限 256。</small></p>')
        lab = {1: b("Re-run of 12/16", "重現 12/16"), SEGS: b("Long documents", "長文")}
        body = "".join(tr(f"<td>{i}/{SEGS}{'<span style=\"display:block\">' + lab[i] + '</span>' if i in lab else ''}</td><td>{full[i][0]['concurrency']}</td>", stat(full[i]), f"<td>{ecc('t2_full')}</td>") for i in sorted(full))
        h += ('<div class="table-wrap"><table class="v2-table v2-sc wq-tab"><thead><tr><th>Segment<small>段</small></th><th>Users<small>同時人數</small></th>' + cols +
              "<th>ECC</th></tr></thead><tbody>" + body + "</tbody></table></div>" + hw("t2"))
    h += ('<p class="kv-fine" style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:baseline">Data<small class="zhs">數據</small> '
          f'<span>requests (every request): <a class="v2-dl" href="{OUT}/requests.csv" download>Download .CSV</a> <a class="v2-dl" href="{OUT}/requests.json" download>Download .JSON</a></span>'
          f'<span>gpu-health (before / after each segment): <a class="v2-dl" href="{OUT}/gpu-health.csv" download>Download .CSV</a> <a class="v2-dl" href="{OUT}/gpu-health.json" download>Download .JSON</a></span></p>\n<!--/gpu7-data-->')
    for page in PAGES:
        p = os.path.join(ROOT, page)
        t = open(p, encoding="utf-8").read()
        a, z = t.index("<!--gpu7-data-->"), t.index("<!--/gpu7-data-->") + len("<!--/gpu7-data-->")
        open(p, "w", encoding="utf-8").write(t[:a] + h + t[z:])
    print("segments:", sorted(full), "smoke rows:", len(smoke))


if __name__ == "__main__":
    main(sys.argv[1])
