#!/usr/bin/env python3
"""Inkling 2 Mini vs Gemma 4 26B on llama.cpp b12887 -> data/benchmark-pro6000/AISO_PRO6000_inkling_standard_20261208.json

Input: runner manifests (platform_runs/<run_id>/manifest.json). Each case has model, np, input, repeat, status, aggregate_tps, ttft_ms, tpot_ms.
A cell = median of its PASS repeats. Usage: export_inkling_standard.py manifest.json[:model:key:label:source] ...
Nothing is estimated; a cell without a PASS repeat is left out."""
import json, statistics, sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data/benchmark-pro6000/AISO_PRO6000_inkling_standard_20261208.json"

def cells(manifest, model):
    by = {}
    for c in manifest["cases"]:
        if c["model"] != model or c.get("status") != "PASS":
            continue
        by.setdefault((c["np"], c["input"]), []).append(c)
    rows = []
    for (np_, inp), cs in sorted(by.items()):
        med = lambda k: statistics.median(x[k] for x in cs)
        agg = med("aggregate_tps")
        rows.append({"model": model, "np": np_, "input": inp, "output": 1024, "status": "PASS", "repeats": len(cs),
                     "ttft_s": round(med("ttft_ms") / 1000, 3), "tpot_ms": round(med("tpot_ms"), 3),
                     "aggregate_tps": round(agg, 3), "normalized_tps": round(agg / np_, 3)})
    return rows

def main(args):
    groups, meta = [], {}
    for a in args:
        path, model, key, label, source = a.split("|")
        m = json.load(open(path))
        meta = {"engine": "llama.cpp b12887 (local source build, CUDA arch 120)", "text_mode": m.get("text"), "protocol": m.get("protocol"), "gpu": "PRO6000 GPU " + str(m.get("gpu")), "weights": "Q4_K_M", "kv": "f16", "batch": "1024 / 512", "repeats": 3}
        groups.append({"key": key, "label": label, "gguf_source": source, "run_id": m.get("run_id"), "rows": cells(m, model)})
    OUT.write_text(json.dumps({**meta, "groups": groups}, ensure_ascii=False, indent=1) + "\n")
    print(OUT, [(g["key"], len(g["rows"])) for g in groups])

if __name__ == "__main__":
    main(sys.argv[1:])
