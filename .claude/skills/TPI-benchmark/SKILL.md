---
name: TPI-benchmark
description: The Inkling 2 Mini / Inkling vs Qwen3.8-27B benchmark task for the AISO Platform (PRO6000 and the AISO1-windows MiniPC). Fixed working method - first plan 3 steps, then execute, and report the current stage every time. Use when David says "TPI-benchmark", "Inkling", "Qwen3.8", "AISO1-windows", "MiniPC", or asks where this benchmark task stands.
---

# TPI-benchmark — Inkling 2 Mini benchmark task

Recorded 2026-12-02 at David's request (he confirmed this understanding is right).

## The task
Add **Inkling 2 Mini** and **Inkling 2 Mini vs Qwen3.8-27B** to the AISO Platform benchmark.
1. Measure first
   - Performance: TTFT, TPOT, TPS per user, aggregate throughput, peak VRAM.
   - Capability: the same question set on both models; who answers right, who finishes faster.
2. Then put it on the platform
   - Entry 1: Inkling single test = how much load it can support.
   - Entry 2: Inkling vs Qwen3.8 = under the same conditions, who is better.
3. Machines: **PRO6000** (first plan, GPU 7 only) and **AISO1-windows** (MiniPC, hostname MiniPC-XYZX, a benchmark host).

Open (ask David, do not guess): is AISO1-windows a split of the work or a replacement for PRO6000; should Qwen3.8 also run on it; who (this Mac session vs the Windows-side session) does which part.

## Working method (every time, David's rule)
1. **Plan three steps first** (show the three-step plan before any action).
2. **Execute** the steps.
3. **Report the current stage every time**: which step is done / running / next, what is verified, what is not, what is needed from David.

## Machines and access
- **AISO1-windows**: `ssh AISO1-windows` (entry in `~/.ssh/config`, key auth only, host key trusted 2026-12-02 after David matched the fingerprint). Remote shell is **PowerShell, not bash**; nested quoting breaks, so send scripts through stdin. Firewall only opens port 22; reach llama-server through an SSH tunnel. The IP is DHCP and may change; never put the IP or keys in Git, replies or logs.
- **PRO6000**: GPU 7 is registered to the Dev-machine test team ("Inkling 2 mini"); borrow only after its owner agrees. GPU 4 and GPU 5 are off limits. The root-owned vLLM (Laguna) on the host is never touched.

## Rules that apply
- Busy machine = read-only. Never start, stop or change anything while someone uses it.
- Baseline policy: Q4_K_M, KV f16, no NVFP4/MTP/QAT; only methods comparable with the baseline (skip methods needing another engine such as vLLM/NVFP4 on the platform). A method running over ~30 min is skipped and marked skipped.
- Downloads (model files) only after David approves filename, source, size. Record revision + SHA256.
- Only hardware may differ between machines; list every tunable parameter. Batch fixed at 1024.
- Never paste unverified links; secrets never in Git.

## Scope update (David, 2026-12-02)
- Compare **Inkling 2 Mini vs Gemma 4 26B A4B** (NOT Qwen3.8). Two tests: **Test 1 efficiency** (speed/load matrix) first, then **Test 2 capability** (same 100 questions, greedy, graded) - David 2026-12-02 "效率跟能力的測試". Keep them separate; efficiency says nothing about who answers better.
- Machine: AISO1-windows only, a **different machine from the platform's AISO1** (David 2026-12-02): own new machine page + registry entry, never mix into AISO1 data (David: **same hardware configuration as AISO1**, only the OS differs, Ubuntu vs Windows 11: record OS, backend and llama.cpp build for every run; AISO1's Gemma26 data is Q4_0, so not like-for-like until retested); unrelated to PRO6000 (PRO6000 plan on hold). Both models via llama.cpp Q4_K_M.
- Files: `gemma-4-26B-A4B-it-UD-Q4_K_M.gguf` (unsloth) and `thinkingmachines.Inkling-2-Mini.f16.gguf.Q4_K_M.gguf` (DevQuasar, third-party), in `D:\AISO_Models` on the machine.
- Windows gotchas: SSH kills child processes on logout, start long jobs with `Invoke-CimMethod Win32_Process Create`; remote PowerShell quoting breaks, copy a `.ps1` with scp and run `-File`; directory listings show 0 MB for files being written, read `(Get-Item).Length`.

## Three-step plan for the whole task
1. Prepare: download both models; SHA256 + NP1 smoke on both; fix the method (v4 plan).
2. Execute: performance matrix per model (NP 1/2/4/5 x 4K/8K/16K x 1024 out x 3 repeats, spec of `AISO_AISO1_llamacpp_B1024_20261111.json`), manifest per wave.
3. Platform + archive: registry, Inkling single page and Inkling vs Gemma pair page, archive Runner/Manifest, report, sync with the TPI pro6000 session, publish.

## Test design
Full design in `AISO_Platform_Portal/benchmark/INKLING_QWEN_TEST_PLAN.md` (v3, vLLM/PRO6000 version). It conflicts with the baseline rule above; the proposed fix is a llama.cpp / Q4_K_M version for AISO1-windows. Pending David's decision.

## Status log (newest last)
- 2026-12-02: Mac -> AISO1-windows SSH works (hostname MiniPC-XYZX). Nothing benchmarked yet. Inkling 2 Mini model file not on the machine (source, format, size, license unknown). Read-only inventory (2026-12-02): Windows 11, AMD Ryzen AI MAX+ 395 with Radeon 8060S (same class as the Consumer/AMD AI MAX395 data already in the repo), Windows reports 64 GB RAM (the Windows-side session said 128 GB; unresolved, probably BIOS memory split, verify), disks C 116 GB free / D 681 GB free, llama-server installed via winget, no llama/ollama/vllm/python process running. A local user is logged in on the console (since 10:04), so treat as possibly in use: read-only until confirmed free.
- 2026-12-02: Benchmark Result page: AISO1 split into **AISO1-Ubu** (original, id aiso1) and **AISO1-Win** (id aiso1win, no result yet). Test status shows on the page from `AISO_Platform_Portal/data/test-status.json` (edit that file at every stage change, then `make export`). Local only, NOT pushed: machine-picker.js and exporter.py also hold another session's uncommitted edits, sync with the TPI pro6000 session before committing.
- 2026-12-02: Both models downloaded to D:\AISO_Models on AISO1-windows and verified against the source: Gemma `gemma-4-26B-A4B-it-UD-Q4_K_M.gguf` 16,947,541,728 bytes SHA256 f2c28b3d...f293f; Inkling `thinkingmachines.Inkling-2-Mini.f16.gguf.Q4_K_M.gguf` 17,478,094,304 bytes SHA256 d729a552...e90ba8 (both equal the Hugging Face x-linked-etag). Next: NP1 smoke test (needs David's OK, he uses the machine).
- 2026-12-02: David reduced round 1 to **NP 1/4 x 4K/16K x output 256 x 3 repeats** (full matrix NP 1/2/4/5 x 4K/8K/16K x 1024 to be added later; missing cells = 待補).
- 2026-12-02 smoke test (NP1, ~1K in, 128 out, ctx 18432, raw /completion): Gemma OK (952 prompt tokens in 1.94 s, 25.64 ms/token, 38.99 tps). Inkling OK (1141 prompt tokens in 3.22 s, 29.52 ms/token, 33.88 tps); raw output coherent. NOTE Inkling is a reasoning model: in chat mode the answer goes to `reasoning_content` first and `content` stays empty until thinking ends, so thinking mode must be controlled the same way for both models in Test 2 (how to turn it off for Inkling: UNVERIFIED).
- 2026-12-02: **Test 2 capability DONE (80 questions: HumanEval+ 50 + MBPP+ 30, seed 1202, greedy, max 2048 tokens).** Gemma 49/50 + 24/30, 18 s/question; Inkling 42/50 + 23/30, 32 s/question (7 answers cut at the token limit, 1 timeout, 1 sandbox OOM, all count as fail). Inkling thinking cannot be turned off (reasoning_effort none only shortens it). Archive + method in `AISO_Platform_Portal/data/benchmark-aiso1win/capability/`; page section "Efficiency + Capability" on `stress-test-aiso1win.html`. NP4 recorded as not usable in `benchmark/AISO1WIN_BENCHMARK_LOG.md`. Not done: 12 repo + 8 long-document questions (need Diana's originals), full efficiency matrix, pair page.
