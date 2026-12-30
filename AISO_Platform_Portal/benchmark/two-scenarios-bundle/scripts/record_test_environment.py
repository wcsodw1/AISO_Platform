#!/usr/bin/env python3
"""Called by run_test_matrix.sh after the servers of a cell are up: writes <out>/<cell>/env.json (checkpoint environment):
host, driver, engine, GPU UUID per card, and per server (g<card>_<model>): flags, model sha256, parallel, ctx,
ctx per slot, NUMA node, model / KV / compute buffer MiB (from the server's own load log), loaded memory per card."""
import json, sys, subprocess, socket, os, re, glob
if sys.argv[1] == "--breakdown":
    # after the servers of a cell stopped: llama.cpp's own table
    # "llama_memory_breakdown_print: |   - CUDA0 (...) | total = free + (self = model + context + compute) + unaccounted |"
    out, cell = sys.argv[2:4]; res = {}
    for lg in glob.glob(os.path.join(out, "srvlog", f"{cell}_g*_*.log")):
        key = os.path.basename(lg)[len(cell) + 1:-4]
        for l in open(lg, errors="ignore"):
            if "memory_breakdown" in l and "CUDA" in l:
                nums = [float(x) for x in re.findall(r"(?<![A-Za-z0-9])(\d+(?:\.\d+)?)(?![A-Za-z0-9])", l.split("|", 2)[2])]
                if len(nums) >= 7:
                    res[key] = dict(zip(["total", "free", "self", "model", "context", "compute", "unaccounted"], nums[:7]))
    json.dump(res, open(os.path.join(out, cell, "memory_breakdown.json"), "w"), indent=1); sys.exit(0)
out, cell, run, eng, drv = sys.argv[1:6]
cd = os.path.join(out, cell)
gl = os.environ["GLS"].split()
MS = os.environ.get("MODELS", "A B C").split()      # 12/30: "A B C" or one model (e.g. "D" = Inkling 2 Mini)
ms = dict(zip(MS, os.environ["SHA"].split(",")))
if "NPS" in os.environ:
    npar = dict(zip(MS, map(int, os.environ["NPS"].split()))); ctx = dict(zip(MS, map(int, os.environ["CXS"].split())))
else:
    npar = {"A": int(os.environ["NPA"]), "B": int(os.environ["NPB"]), "C": int(os.environ["NPC"])}
    ctx = {"A": int(os.environ["CXA"]), "B": int(os.environ["CXB"]), "C": int(os.environ["CXC"])}
def q(fields):
    o = subprocess.check_output(["nvidia-smi", f"--query-gpu={fields}", "--format=csv,noheader,nounits"]).decode()
    return [l.split(", ") for l in o.strip().splitlines()]
uu = {a: b for a, b in q("index,uuid")}
mem = {a: int(b) for a, b in q("index,memory.used")}
def mib(path, what):
    s = 0.0
    for l in open(path, errors="ignore"):
        m = re.search(r"CUDA0 %s buffer size\s*=\s*([0-9.]+) MiB" % what, l)
        if m: s += float(m.group(1))
    return round(s, 1)
def pid_of(g, m):
    import glob     # run_test_matrix.sh v5b: pids/<card group>/g<gpu>_<m>.pid (one folder per process)
    for f in glob.glob(os.path.join(out, "pids", "*", f"g{g}_{m}.pid")) + [os.path.join(out, "pids", f"g{g}_{m}.pid")]:
        try: return open(f).read().strip()
        except Exception: pass
    return None
o = subprocess.check_output(["nvidia-smi", "--query-compute-apps=pid,used_memory", "--format=csv,noheader,nounits"]).decode()
pidmem = {a: int(b) for a, b in (l.split(", ") for l in o.strip().splitlines() if l)}
servers = {}
for g in gl:
    for m in MS:
        lg = os.path.join(out, "srvlog", f"{cell}_g{g}_{m}.log")
        servers[f"g{g}_{m}"] = dict(flags=open(os.path.join(cd, f"flags_g{g}_{m}.txt")).read().strip(), model_sha256=ms[m],
                                    parallel=npar[m], ctx=ctx[m], ctx_per_slot=ctx[m] // npar[m],
                                    numa=open(os.path.join(cd, f"numa_g{g}.txt")).read().strip(),
                                    model_mib=mib(lg, "model") or None, kv_mib=mib(lg, "KV") or None, compute_mib=mib(lg, "compute") or None,
                                    used_mib_after_load=pidmem.get(pid_of(g, m)))
json.dump(dict(run_id=run, cell=cell, host=socket.gethostname(), driver=drv, engine=eng, gpu_uuid={g: uu.get(g) for g in gl},
               servers=servers, load_mib_total={g: mem.get(g) for g in gl}), open(os.path.join(cd, "env.json"), "w"), indent=1)
