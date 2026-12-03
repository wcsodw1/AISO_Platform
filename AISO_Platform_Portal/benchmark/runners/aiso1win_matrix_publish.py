#!/usr/bin/env python3
"""Turn the runner's manifest.json into the page data file for the AISO1-Windows output-1024 matrix.
Usage: aiso1win_matrix_publish.py manifest.json out.json alive(0|1)"""
import datetime
import json
import sys

src, out, alive = sys.argv[1], sys.argv[2], sys.argv[3] == "1"
m = json.load(open(src, encoding="utf-8-sig"))
p = m["params"]
cells, running_marked = [], False
for model in p["models"]:
    for np_ in p["nps"]:
        for size in p["inputs"]:
            ws = [m["waves"].get(f"{model}|np{np_}|in{size}|R{r}") for r in range(1, p["repeats"] + 1)]
            have = [w for w in ws if w]
            c = dict(model=model, np=np_, input=size, repeats_done=len(have), status="waiting")
            if len(have) == p["repeats"]:
                c["status"] = "pass" if all(w["status"] == "PASS" for w in have) else "fail"
                if c["status"] == "pass":
                    mean = lambda k: sum(w[k] for w in have) / len(have)
                    c.update(ttft_s=mean("ttft_ms") / 1000, tpot_ms=mean("tpot_ms"), tps_aggregate=mean("tps_aggregate"),
                             tps_normalized=mean("tps_normalized"), decode_tps=mean("decode_tps"))
            elif alive and not running_marked:
                c["status"], running_marked = "running", True
            cells.append(c)
data = dict(machine="AISO1-Windows", output_tokens=p["output"], repeats=p["repeats"], alive=alive,
            updated=datetime.datetime.now().isoformat(timespec="minutes"), params=p, profile=m["profile"],
            models=m["models"], cells=cells, waves=m["waves"])
for w in data["waves"].values():
    w.pop("result_path", None)
json.dump(data, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(sum(c["status"] in ("pass", "fail") for c in cells), "/", len(cells))
