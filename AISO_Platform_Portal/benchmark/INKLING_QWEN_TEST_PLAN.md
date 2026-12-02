# Inkling 2 Mini vs Gemma 4 26B A4B — 效能比較測試計畫 v4 (AISO1-windows, llama.cpp Q4_K_M)

Status: PROPOSAL 2026-12-02. Replaces the v3 vLLM / PRO6000 / Qwen3.8 plan (kept in Git history; PRO6000 plan is on hold, GPU 7 untouched).
Scope decided by David 2026-12-02: compare the two models on **performance** only. Capability (answer quality) is out of scope for now. The compared model is **Gemma 4 26B A4B**, not Qwen3.8.

## 0b. First-round reduced matrix (David, 2026-12-02: 「精簡 NP 1/4、4K/16K、輸出 256，之後再補」)
Round 1 runs only: **NP 1 and 4 x Input 4K and 16K x Output 256 x Repeat 3** = 4 cells, 12 waves per model. The full matrix in section 1 (NP 1/2/4/5 x 4K/8K/16K x Output 1024) is added later; the page marks the missing cells 待補 (to be added), never 0. All other parameters unchanged.

## 1. Machine and spec source
- Machine: AISO1-windows (host MiniPC-XYZX), AMD Ryzen AI MAX+ 395 / Radeon 8060S, Windows reports 64 GB RAM.
- Spec = the current platform Stress Test standard used by `data/benchmark-aiso1/AISO_AISO1_llamacpp_B1024_20261111.json`, so the numbers sit next to B60 / B70 / AISO1:
  NP 1, 2, 4, 5 x Input 4096, 8192, 16384 x Output 1024 x Repeat 3. batch 1024, ubatch 512, per-slot context 18432 (ctx-size = NP x 18432), KV f16, flash attention off, prefix cache off, context shift off, continuous batching on, gpu layers 999, seed fixed.
- Metrics (v4 definitions): TTFT = first_content - start (s); TPOT = 1000 x (stream_done - first_content) / (actual_output_tokens - 1) (ms/token); Aggregate = sum output tokens / (last stream_done - first request_start); Normalized = Aggregate / NP.
- Check each row: `NP x Output / (TTFT + (Output-1) x TPOT)` within ~2% of Aggregate, else `consistency_note`.
- NOT adopted: the older Aug 2026 consumer-AMD spec (1 slot, output 300) and the PRO6000 vLLM matrix.

## 2. Models (exact files, UNVERIFIED items marked)
| Model | File | Source | Size |
|---|---|---|---|
| Gemma 4 26B A4B | `gemma-4-26B-A4B-it-UD-Q4_K_M.gguf` | unsloth (Apache 2.0). Same file as the existing AI MAX395 / TUF392 baseline | 16.95 GB |
| Inkling 2 Mini | `thinkingmachines.Inkling-2-Mini.f16.gguf.Q4_K_M.gguf` | DevQuasar, third-party quantization (official card: 26.4B total / 5.4B active, Apache 2.0) | 17.48 GB |
Both in `D:\AISO_Models`, text only (no mmproj). Record revision + SHA256 (not verifiable against the source yet). Label on the platform: "UD-Q4_K_M (unsloth)" vs "Q4_K_M (DevQuasar, third-party)"; they are not the same quantizer, so say so.

## 3. Parity (only the model differs)
Same llama-server binary (build 12887; record SHA256 and backend, backend UNVERIFIED) and the same flags above. Thinking/reasoning mode: same setting for both (off for the headline numbers), chat template recorded. UNVERIFIED: whether this llama.cpp build runs Inkling's looped layers correctly; the smoke gate checks it.

## 4. Run order and gates (each model, same day, one after the other)
| Gate | Run | Pass to continue |
|---|---|---|
| G0 | start llama-server, health check, 1 request | serves and answers |
| G1 | NP 1, 1K in -> 128 out | no error, TTFT/TPOT reported |
| G2 | NP 5, 16K in -> 1024 out | no OOM/timeout; otherwise record as Overload 超負載 (as AISO1 NP5) |
| G3 | formal matrix (section 1) | every row validated |
Fail a gate -> stop that model, record in `failures`, no silent retry, tell David. A run over 30 minutes is skipped and marked skipped. Restart the server per model; discard one warm-up wave. Ask David before using the GPU (he is using the machine). Gemma first, then Inkling.

## 5. Runner and Manifest
Reuse the existing AISO1 llama.cpp runner approach (`runners/`, `manifests/`; runner to identify). After every wave update the Manifest atomically (parameters, model file + SHA256, request count, result path) so a restart resumes from the first unfinished wave. Archive Runner + Manifest when done. Note: SSH sessions on this Windows host kill child processes, so long jobs must be started with `Win32_Process.Create` (see the TPI-benchmark skill).

## 6. Platform
Register both models and the dataset (`data/benchmark-registry.json`, `data/benchmark-aiso1/` or a new machine key, see open question 1). Entries: Inkling 2 Mini single page (what load it supports) and Inkling vs Gemma 4 26B A4B pair page (same machine, same framework). Empty cells = 待測 / reason. Read PF_UI before any page change. Sync with the TPI pro6000 session before pushing.

## 6b. Test 2 — Capability (added back by David 2026-12-02: "efficiency and capability")
Order: Test 1 (efficiency) first, then Test 2, same machine, one model at a time (GPU is shared with the user).
- **Question set (100, same for both models):** HumanEval+ 50, MBPP+ 30, repo bug fix/feature 12, long-document QA 8. Original questions from Diana, when received, go in first. Dataset versions recorded (MBPP+ v0.2.0 = 378 tasks).
- **Settings:** same llama-server flags as Test 1, one slot, greedy (temperature 0), thinking off, one sample per question, same token limit and time limit for both. Timeout/OOM = fail (EvalPlus method). Q4_K_M quantization may lower scores versus BF16: the page says "Q4_K_M result", not "model score".
- **Where the grader runs:** the harness runs on the Mac and talks to llama-server over an SSH tunnel (port 22 is the only open port). Generated code is untrusted: run it only in a sandbox (container or throw-away directory with timeouts), never directly on the Mac.
- **Output:** pass rate per group with 95% interval, list of questions only one model passes, full answer time, pass rate within 120 s if 2 minutes is a delivery bar. Every reply saved as one file per question; Run Log tabs as in the OrientAI report layout (Summary / Test Plan / Stability Matrix / Run Log / Findings). 100 questions cannot show small gaps: below the noise band the page says 持平 and shows the question count.
- **Optional second column:** thinking ON with the vendor-recommended temperature, 3 repeats, kept apart from the headline.
- UNVERIFIED: how long 100 questions take at this machine's speed (known only after Test 1); whether Python/EvalPlus is available on the Mac.

## 7. Open questions for David
1. RESOLVED 2026-12-02 (David): AISO1-windows is a **different machine** from the platform's "AISO1" (David: the platform's AISO1 runs **Ubuntu**; this one runs **Windows 11**, so OS and llama.cpp backend/build may differ and must be recorded, never compared as if identical). Results are filed under a **new machine entry**, never under AISO1 (new machine page: html + js, exporter.py asset entries, registry row, see PF_Bench). Machine display name still to confirm (working name: "AISO1-windows / MiniPC-XYZX"). David confirmed the **hardware configuration is the same as AISO1** (only the OS differs: Ubuntu vs Windows 11), so the AISO1 spec is the right one to follow and the two machines can later be compared as "same hardware, different OS". Still record OS, llama.cpp backend and build per run; any gap in the numbers is then OS/backend/build, not hardware. The existing AISO1 Gemma26 data is Q4_0 (not UD-Q4_K_M), so it is not a like-for-like pair until AISO1 is retested.
2. The existing AISO1 Gemma26 data is GGUF Q4_0 (to be retested as Q4_K_M): should the Gemma run here also replace that?
3. Inkling third-party quantization acceptable, or quantize the official weights ourselves later?
