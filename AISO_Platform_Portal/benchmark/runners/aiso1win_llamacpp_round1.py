#!/usr/bin/env python3
"""AISO1-windows llama.cpp runner (Windows 11, Vulkan, Radeon 8060S). Owned by the platform; copied to the machine by hand/scp.

Same protocol as the AISO1 B1024 runner (V4 HTTP measurement, same server flags: Q4_K_M GGUF, KV f16, flash-attn on (David 2026-12-06; runs before that date used off), batch 1024 / ubatch 512,
prefix cache OFF, per-slot context 18432, ctx-size = NP x 18432) with the platform conventions of the PRO6000 runner:
  - pinned llama.cpp build (refuses another build), model file size + SHA256 pinned (verified against the source on 2026-12-02)
  - one llama-server per (model, NP), restarted for each model, refuses to start if another llama-server is already running
  - writes ONLY into its own folder  D:\\AISO_Models\\runs\\round1_<stamp>\\
  - manifest.json is updated atomically after EVERY wave (parameters, model file + SHA256, request count, result path);
    --resume <folder> continues from the first unfinished wave
  - progress lines on stdout (same shape the platform reads for PRO6000):
      STANDARD_PLAN: {...} | llamacpp/<model> NP=<n> input=<i> R=<r> PASS|FAIL agg=<tok/s> ttft_ms=<ms> tpot_ms=<ms> | STANDARD_STATUS: {...}
Metrics (AISO1 v4 definitions): TTFT = first nonempty content - start; TPOT = 1000*(stream_done-first_content)/(output_tokens-1);
aggregate = sum output tokens / (last stream_done - first start); normalized = aggregate / NP. The server-reported TPOT
(predicted_ms / predicted_n, used by the PRO6000 runner) is recorded next to it as tpot_server_ms, so both definitions are available.

Usage (round 1, David 2026-12-02): runner.py --models gemma26,inkling --nps 1,4 --inputs 4096,16384 --output 256 --repeats 3
"""
import argparse
import concurrent.futures
import csv
import datetime
import hashlib
import json
import os
import platform
import re
import shutil
import socket
import statistics
import subprocess
import sys
import threading
import time
import traceback
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(r"D:\AISO_Models")
RUNS = ROOT / "runs"
LOCK = ROOT / "runner.lock"
PER_SLOT_CTX = 18432
FLASH_ATTN = "on"  # baseline since 2026-12-06 (David)
EXPECT_BUILD = 12887
REQUEST_LIMIT_S = 1800          # one request; a wave over 30 minutes counts as FAIL (slow methods are skipped, David 2026-11-30)
UNIT = ("Mini workstation inference benchmark. Measure latency throughput "
        "scheduling memory correctness and repeatability.")
MODELS = {   # sha256 = value verified equal to the Hugging Face x-linked-etag on 2026-12-02
    "gemma26": dict(name="Gemma 4 26B A4B", file="gemma-4-26B-A4B-it-UD-Q4_K_M.gguf", bytes=16947541728,
                    sha256="f2c28b3dc4776931ac6f879e11f203dec637ea0f14267a86ec8f6165f63f293f",
                    source="unsloth/gemma-4-26B-A4B-it-GGUF (UD-Q4_K_M)"),
    "inkling": dict(name="Inkling 2 Mini", file="thinkingmachines.Inkling-2-Mini.f16.gguf.Q4_K_M.gguf", bytes=17478094304,
                    sha256="d729a5526c54de7aff5eb9445fe9e159ac7abf2a6905f4fb22120b6563e90ba8",
                    source="DevQuasar/thinkingmachines.Inkling-2-Mini-GGUF (Q4_K_M, third-party quantization)"),
}


def say(s):
    print(s, flush=True)


def stamp():
    return datetime.datetime.now().strftime("%Y%m%d_%H%M%S")


def canonical(x):
    return json.dumps(x, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def hash_obj(x):
    return hashlib.sha256(canonical(x).encode()).hexdigest()


def dump(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    os.replace(tmp, path)


def api(url, payload=None, timeout=20):
    req = urllib.request.Request(url, data=None if payload is None else json.dumps(payload).encode(),
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)


def llama_exe():
    exe = shutil.which("llama-server")
    if not exe:
        raise RuntimeError("llama-server not found on PATH")
    return exe


def build_of(exe):
    p = subprocess.run([exe, "--version"], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=60)
    m = re.search(r"build\s+(\d+)", p.stdout)
    return (int(m.group(1)) if m else None), p.stdout.strip().splitlines()[0] if p.stdout.strip() else ""


def other_llama_running():
    out = subprocess.run(["tasklist", "/FI", "IMAGENAME eq llama-server.exe", "/NH"], stdout=subprocess.PIPE, text=True).stdout
    return "llama-server.exe" in out


class Server:
    def __init__(self, exe, key, np_, dest, port):
        self.key, self.model, self.np = key, MODELS[key], np_
        self.url, self.port = f"http://127.0.0.1:{port}", port
        self.dest = Path(dest)
        self.dest.mkdir(parents=True, exist_ok=True)
        self.slots, self.proc, self.log = [], None, None
        self.command = [exe, "--model", str(ROOT / self.model["file"]), "--device", "Vulkan0", "--n-gpu-layers", "999",
                        "--parallel", "10", "--ctx-size", str(np_ * PER_SLOT_CTX), "--kv-unified", "--kv-unified-per-slot", str(PER_SLOT_CTX),
                        "--batch-size", "1024", "--ubatch-size", "512", "--threads", "20", "--threads-batch", "20",
                        "--flash-attn", FLASH_ATTN, "--cache-ram", "0", "--cache-type-k", "f16", "--cache-type-v", "f16",
                        "--no-context-shift", "--cont-batching", "--fit", "off", "--slots",
                        "--host", "127.0.0.1", "--port", str(port), "--split-mode", "layer"]

    def healthy(self):
        try:
            return api(self.url + "/health", timeout=5).get("status") == "ok"
        except Exception:
            return False

    def start(self):
        if other_llama_running():
            raise RuntimeError("Another llama-server is already running; refusing to start (shared machine)")
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", self.port)) == 0:
                raise RuntimeError("PORT_BUSY")
        dump(self.dest / "command.json", self.command)
        self.log = (self.dest / "server.log").open("w")
        self.proc = subprocess.Popen(self.command, stdout=self.log, stderr=subprocess.STDOUT,
                                     creationflags=getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0))
        deadline, beat = time.monotonic() + 1800, 0
        while time.monotonic() < deadline:
            if self.proc.poll() is not None:
                raise RuntimeError("Server exited; inspect " + str(self.dest / "server.log"))
            if self.healthy():
                self.slots = api(self.url + "/slots")
                dump(self.dest / "slots.json", self.slots)
                if len(self.slots) != 10 or any(int(s.get("n_ctx", 0)) < PER_SLOT_CTX for s in self.slots):
                    raise RuntimeError("Runtime slots/context mismatch")
                dump(self.dest / "properties.json", api(self.url + "/props"))
                return
            if time.monotonic() > beat:
                say(f"LOADING: {self.model['name']} NP={self.np}")
                beat = time.monotonic() + 30
            time.sleep(2)
        raise RuntimeError("Startup timeout")

    def tokens(self, size):
        ids = api(self.url + "/tokenize", dict(content=UNIT * max(128, size // 10), add_special=True)).get("tokens")
        if not isinstance(ids, list) or len(ids) < size or any(not isinstance(x, int) for x in ids):
            raise RuntimeError("Invalid tokenizer response")
        return ids[:size]

    def close(self):
        if self.proc is not None and self.proc.poll() is None:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=30)
            except subprocess.TimeoutExpired:
                self.proc.kill()
                self.proc.wait(timeout=10)
        if self.log:
            self.log.close()


def request(server, ids, rid, gate, out):
    row = dict(request=rid, status="FAIL", error="", input_tokens=None, output_tokens=None, start_s=None, first_content_s=None,
               stream_done_s=None, ttft_s=None, tpot_ms=None, tpot_server_ms=None, decode_tps=None, e2e_s=None, content_chunks=0)
    payload = dict(prompt=ids, id_slot=server.slots[rid - 1]["id"], n_predict=out, stream=True,
                   cache_prompt=False, ignore_eos=True, temperature=0, seed=42)
    final = None
    try:
        gate.wait(timeout=30)
        row["start_s"] = time.perf_counter()
        req = urllib.request.Request(server.url + "/completion", data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=REQUEST_LIMIT_S) as response:
            for line in response:
                if not line.startswith(b"data:"):
                    continue
                data = line[5:].strip()
                if data == b"[DONE]":
                    break
                event = json.loads(data)
                now = time.perf_counter()
                if event.get("error"):
                    raise RuntimeError(str(event["error"]))
                if event.get("content"):
                    if row["first_content_s"] is None:
                        row["first_content_s"] = now
                    row["content_chunks"] += 1
                if event.get("stop"):
                    final = event
        row["stream_done_s"] = time.perf_counter()
        if final is None:
            raise RuntimeError("Missing final SSE")
        timing = final.get("timings") or {}
        count = int(final.get("tokens_predicted", timing.get("predicted_n", 0)))
        input_count = int(timing.get("prompt_n", 0))
        row.update(input_tokens=input_count, output_tokens=count)
        if final.get("truncated"):
            raise RuntimeError("Prompt/context truncated")
        if input_count != len(ids) or count != out:
            raise RuntimeError(f"Token mismatch: {input_count}/{len(ids)}, {count}/{out}")
        if int(timing.get("cache_n", 0)):
            raise RuntimeError("Unexpected prompt cache reuse")
        if row["first_content_s"] is None:
            raise RuntimeError("Missing first nonempty content")
        start, first, done = row["start_s"], row["first_content_s"], row["stream_done_s"]
        if not start <= first < done:
            raise RuntimeError("Invalid timing order")
        pn = timing.get("predicted_n") or count
        row.update(status="PASS", ttft_s=first - start, e2e_s=done - start,
                   tpot_ms=1000 * (done - first) / (count - 1), decode_tps=(count - 1) / (done - first),
                   tpot_server_ms=(timing.get("predicted_ms") / pn) if timing.get("predicted_ms") else None,
                   prompt_ms_server=timing.get("prompt_ms"))
    except Exception as e:
        row["error"] = f"HTTP {e.code}: " + e.read(2000).decode(errors="replace") if isinstance(e, urllib.error.HTTPError) else str(e)
    finally:
        if row["stream_done_s"] is None:
            row["stream_done_s"] = time.perf_counter()
    return row


def wave(server, ids, np_, repeat, out):
    gate = threading.Barrier(np_ + 1)
    with concurrent.futures.ThreadPoolExecutor(max_workers=np_) as pool:
        jobs = [pool.submit(request, server, ids, i, gate, out) for i in range(1, np_ + 1)]
        gate.wait(timeout=30)
        rows = [j.result() for j in jobs]
    for r in rows:
        r["repeat"] = repeat
    ok = len(rows) == np_ and all(r["status"] == "PASS" for r in rows)
    res = dict(repeat=repeat, status="PASS" if ok else "FAIL", successful_requests=sum(r["status"] == "PASS" for r in rows),
               wall_s=None, tps_aggregate=None, tps_normalized=None)
    if ok:
        elapsed = max(r["stream_done_s"] for r in rows) - min(r["start_s"] for r in rows)
        agg = sum(r["output_tokens"] for r in rows) / elapsed
        res.update(wall_s=elapsed, tps_aggregate=agg, tps_normalized=agg / np_)
    return rows, res


def summarize(manifest):
    p = manifest["params"]
    out = []
    for key in p["models"]:
        for n in p["nps"]:
            for i in p["inputs"]:
                ws = [manifest["waves"].get(f"{key}|np{n}|in{i}|R{r}") for r in range(1, p["repeats"] + 1)]
                row = dict(model=key, np=n, input_tokens=i, output_tokens=p["output"], expected_requests=n * p["repeats"], status="PENDING",
                           ttft_ms=None, tpot_ms=None, tpot_server_ms=None, tps_aggregate=None, tps_normalized=None, decode_tps=None, e2e_s=None)
                if all(ws) and all(w["status"] == "PASS" for w in ws):
                    row["status"] = "PASS"
                    for k in ("ttft_ms", "tpot_ms", "tpot_server_ms", "tps_aggregate", "tps_normalized", "decode_tps", "e2e_s"):
                        vals = [w[k] for w in ws if w.get(k) is not None]
                        row[k] = statistics.mean(vals) if vals else None
                elif any(w and w["status"] == "FAIL" for w in ws):
                    row["status"] = "FAIL"
                out.append(row)
    return out


def save_manifest(folder, manifest):
    manifest["updated"] = datetime.datetime.now().isoformat(timespec="seconds")
    dump(folder / "manifest.json", manifest)
    rows = summarize(manifest)
    with (folder / "results.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    return rows


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--models", default="gemma26,inkling")
    a.add_argument("--nps", default="1,4")
    a.add_argument("--inputs", default="4096,16384")
    a.add_argument("--output", type=int, default=256)
    a.add_argument("--repeats", type=int, default=3)
    a.add_argument("--port", type=int, default=18084)
    a.add_argument("--resume")
    args = a.parse_args()
    models = [m for m in args.models.split(",") if m]
    nps = [int(x) for x in args.nps.split(",")]
    inputs = [int(x) for x in args.inputs.split(",")]
    for k in models:
        if k not in MODELS:
            raise SystemExit("unknown model " + k)
        st = (ROOT / MODELS[k]["file"]).stat()
        if st.st_size != MODELS[k]["bytes"]:
            raise SystemExit(f"{k}: file size {st.st_size} != pinned {MODELS[k]['bytes']}")
    exe = llama_exe()
    build, version = build_of(exe)
    if build != EXPECT_BUILD:
        raise SystemExit(f"llama.cpp build {build} != pinned {EXPECT_BUILD}; refusing")
    RUNS.mkdir(parents=True, exist_ok=True)
    folder = Path(args.resume) if args.resume else RUNS / ("round1_" + stamp())
    folder.mkdir(parents=True, exist_ok=True)
    params = dict(models=models, nps=nps, inputs=inputs, output=args.output, repeats=args.repeats, per_slot_ctx=PER_SLOT_CTX)
    mpath = folder / "manifest.json"
    if mpath.is_file():
        manifest = json.loads(mpath.read_text(encoding="utf-8"))
        if canonical(manifest["params"]) != canonical(params):
            raise SystemExit("Resume parameters differ from the manifest; refusing")
        if manifest.get("profile", {}).get("flash_attention") != FLASH_ATTN:
            raise SystemExit("Resume would mix flash attention settings; start a new run folder")
    else:
        h = hashlib.sha256()
        with open(exe, "rb") as f:
            for chunk in iter(lambda: f.read(8 * 1024 * 1024), b""):
                h.update(chunk)
        manifest = dict(version=1, machine="AISO1-windows", params=params, waves={},
                        profile=dict(framework="llama.cpp", backend="Vulkan", device="Vulkan0 AMD Radeon 8060S", build=build, version=version,
                                     binary_sha256=h.hexdigest(), os=platform.platform(), python=platform.python_version(),
                                     weights="Q4_K_M (file per model, see models)", kv_cache="f16", flash_attention=FLASH_ATTN, batch=1024, ubatch=512,
                                     prefix_cache="OFF", threads=20, gpu_layers=999, split="layer", metrics_version="v4-pdf-e2e"),
                        models={k: {kk: MODELS[k][kk] for kk in ("name", "file", "bytes", "sha256", "source")} for k in models})
    save_manifest(folder, manifest)
    if LOCK.exists():
        raise SystemExit(f"Lock {LOCK} exists: another run, or a stale lock after a crash (delete it only if no runner is running)")
    LOCK.write_text(str(os.getpid()))
    say("RESULT_DIR: " + str(folder))
    say("STANDARD_PLAN: " + json.dumps(params))
    try:
        for key in models:
            for n in nps:
                pending = [(i, r) for i in inputs for r in range(1, args.repeats + 1)
                           if manifest["waves"].get(f"{key}|np{n}|in{i}|R{r}", {}).get("status") != "PASS"]
                if not pending:
                    continue
                server = None
                try:
                    server = Server(exe, key, n, folder / key / f"load_np{n}_{stamp()}", args.port)
                    server.start()
                    for i in inputs:
                        todo = [r for (ii, r) in pending if ii == i]
                        if not todo:
                            continue
                        ids = server.tokens(i)
                        for r in todo:
                            if not server.healthy():
                                raise RuntimeError("Server not healthy; see server.log")
                            rows, res = wave(server, ids, n, r, args.output)
                            wd = folder / key / f"np{n}_in{i}_R{r}.json"
                            dump(wd, dict(result=res, requests=rows))
                            ok = res["status"] == "PASS"
                            entry = dict(status=res["status"], requests=n, result_path=str(wd), wall_s=res["wall_s"],
                                         tps_aggregate=res["tps_aggregate"], tps_normalized=res["tps_normalized"])
                            if ok:
                                for k2, f2 in (("ttft_ms", lambda x: 1000 * x["ttft_s"]), ("tpot_ms", lambda x: x["tpot_ms"]),
                                               ("tpot_server_ms", lambda x: x["tpot_server_ms"]), ("decode_tps", lambda x: x["decode_tps"]),
                                               ("e2e_s", lambda x: x["e2e_s"])):
                                    vals = [f2(x) for x in rows if f2(x) is not None]
                                    entry[k2] = statistics.mean(vals) if vals else None
                            else:
                                entry["error"] = "; ".join(x["error"] for x in rows if x["status"] != "PASS")[:500]
                            manifest["waves"][f"{key}|np{n}|in{i}|R{r}"] = entry
                            save_manifest(folder, manifest)
                            say(f"llamacpp/{key} NP={n} input={i} R={r} {res['status']} agg={res['tps_aggregate']} "
                                f"ttft_ms={entry.get('ttft_ms')} tpot_ms={entry.get('tpot_ms')}")
                except Exception:
                    err = traceback.format_exc()
                    say("MODEL_SCOPE_FAILED: " + key + f" NP={n} " + err.splitlines()[-1])
                    (folder / key).mkdir(parents=True, exist_ok=True)
                    (folder / key / f"error_np{n}_{stamp()}.log").write_text(err, encoding="utf-8")
                finally:
                    if server:
                        server.close()
    finally:
        rows = save_manifest(folder, manifest)
        LOCK.unlink(missing_ok=True)
    status = {f"{r['model']}|NP{r['np']}|{r['input_tokens']}": r["status"] for r in rows}
    say("STANDARD_STATUS: " + json.dumps(status))
    say("DONE_ALL_PASS" if all(v == "PASS" for v in status.values()) else "DONE_WITH_GAPS")
    return 0 if all(v == "PASS" for v in status.values()) else 1


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except SystemExit:
        raise
    except Exception:
        traceback.print_exc()
        raise SystemExit(2)
