#!/usr/bin/env python3
"""Step 8 (read-only, 12/30). How many input files of each kind were NEVER used by any run (every out/*/used_files.txt,
path + sha256), for ⑩ N-100 / ⑪ X-100. Prints counts only (no file content, no paths outside this folder).
usage: INPUTS_DIR=inputs_v6 python3 count_unused_inputs.py [out dir, default out/]"""
import os, sys, glob, json, collections
D = os.path.dirname(os.path.abspath(__file__))
INP = os.environ.get("INPUTS_DIR", "inputs_v6"); INP = INP if os.path.isabs(INP) else os.path.join(D, INP)
OUTS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(D, "out")
used = set()
for f in glob.glob(os.path.join(OUTS, "*", "used_files.txt")): used.update(open(f).read().split())
KINDS = {"⑩ 長文本 4K（A0）": ("longtext_single", lambda b: b.startswith("4K_")),
         "⑩ 一般對話 4K（B0）": ("tool_single", lambda b: b.startswith("4K_")),
         "⑪ 長文本 16K 流程（A2，長 files）": ("longtext", lambda b: len(b) > 2 and b[2] == "L"),
         "⑪ 一般對話 64K（B3）": ("tool_single", lambda b: b.startswith("64K_"))}
res = {}
for name, (sub, pred) in KINDS.items():
    tot = new = 0
    for p in glob.glob(os.path.join(INP, sub, "*.json")):
        b = os.path.basename(p)[:-5]
        if not pred(b): continue
        tot += 1; rel = os.path.relpath(p, INP)
        if rel in used: continue
        if json.load(open(p, encoding="utf-8")).get("sha256") in used: continue
        new += 1
    res[name] = dict(in_folder=tot, never_used=new)
print(json.dumps(dict(registers=len(glob.glob(os.path.join(OUTS, "*", "used_files.txt"))), counts=res), ensure_ascii=False, indent=1))
