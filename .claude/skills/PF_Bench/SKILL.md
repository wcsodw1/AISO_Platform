---
name: PF_Bench
description: When David pastes complete benchmark results (TTFT/TPOT/TPS table for a machine + framework + model), validate them and add them to that machine's Stress Test benchmark data and page. Use when David pastes a results table, says "PF_Bench", "加入 benchmark", "把這組數據加進機器", or gives e.g. "Intel B60 壓力測試 Gemma4 31 ...".
---

# PF_Bench — ingest complete benchmark data into a machine's benchmark

Trigger: a paste that has **machine + framework + model + NP × Input rows with TTFT / TPOT / TPS**. Partial or smoke-test data → do not ingest; say what is missing.

## 1. Identify (never guess)
- **Machine** (B60 / B70 / AISO1 / ...): from the paste. Hostnames, container and image names beat `# Machine:` comments — a comment does not move the run to another host (the 2026-11 "AISO1 AMD" vLLM command actually ran on B60).
- **Framework** (SGLang / vLLM / llama.cpp), **model**, **fixed load** (NP / Input / Output / Repeat), **launch params** (TP, Context, Max seqs, Prefill, Memory fraction, Prefix/Radix cache). Mark anything not stated `UNVERIFIED`; never fill defaults (e.g. never label memory 0.90 unless stated).

## 1b. Model source — record it, show it (David 2026-12-02)
- Every dataset records where the weights came from, per model: Hugging Face repo + file name (+ sha256 when known) + quantization, e.g. `"model_source": {"gemma26": {"repo": "unsloth/gemma-4-26B-A4B-it-GGUF", "file": "gemma-4-26B-A4B-it-UD-Q4_K_M.gguf", "quant": "UD-Q4_K_M"}}`.
- **Default source = unsloth** (most used; e.g. `UD-Q4_K_M`). If unsloth has no file for a model, use **bartowski** (standard Q4_K_M) and say so. Official files are labelled as official: Google QAT Q4_0 (`google/gemma-4-*-qat-q4_0-gguf`), ggml-org (llama.cpp's own conversions: Q4_0 / Q8_0 / BF16).
- Results from different sources are **not compared directly** (e.g. the PRO6000 Q4_K_M baseline measured until 2026-12-02 is bartowski `google_gemma-4-26B-A4B-it-Q4_K_M.gguf`, sha256 a07f7222…; re-run with unsloth before comparing).
- Every benchmark page shows the source next to the weights (Key parameters / model table). No source known → write `UNVERIFIED`, never guess.
- Planned: compare Google QAT Q4_0 vs ggml-org Q4_0 (Q8_0 / BF16 as the accuracy reference) vs unsloth UD-Q4_K_M on speed and capability, same machine and protocol.

## 2. Validate
- Check `NP × Output ÷ (TTFT + (Output-1) × TPOT)` against the reported Aggregate TPS. Match within ~2% → fine. Larger gap → keep the reported value, add `consistency_note` on that row, and tell David.
- `decode_tps` field = `aggregate_tps ÷ NP` (Normalized, per request). Do not mix with decode-only values.
- `ttft_over_180s = ttft_s >= 180` (shown red, still Technical PASS).
- Failures: keep the original failed run in `failures`, retries separate (`retry`). Never overwrite, never claim a permanent fix.
- Do not compute cross-machine multipliers unless hardware/framework/quant parity is stated.

## 3. Write data (registry-driven)
- Dataset files: `AISO_Platform_Portal/data/benchmark-<machine>/AISO_<MACHINE>_<Framework>_<YYYYMMDD>.json` (schema: `dataset, evidence_until, note, profile, <machine>_runs, model_parity, failures, not_run, retry, protocol_notes`).
- **Register every dataset in `data/benchmark-registry.json`** (`datasets[]` = machine + framework + file + runs_key; also `machines[]`, `frameworks[]`, `models[]`). The machine page and the compare page both read this registry, so a registered dataset shows up everywhere automatically.
- If the paste is an **xlsx "Completed results"** sheet: `python3 AISO_Platform_Portal/tools/ingest_benchmark_xlsx.py <machine-key> <file.xlsx>` (stdlib only; replaces `<machine>_runs` per framework from the registry, keeps profile/failures/not_run/retry). Then read the xlsx **Protocol** sheet and copy its caveats into `protocol_notes`, `profile` and `not_run` (e.g. "historical PASS, not V4").
- Models/frameworks with no result stay in `not_run` ("待測" / reason) — never 0, never inferred.

## 4. Two things to update every time
1. **Machine's complete test page** (e.g. `stress-test-b60.js` → "完整測試" table): 3 frameworks (SGLang / vLLM / llama.cpp) × 4 models (Gemma26 / Gemma31 / Laguna / Nemotron) × TTFT, TPOT, TPS Normalized, TPS Aggregate. Missing combinations show 待測 / reason.
2. **Compare page** (`stress-test-compare.js`, B60 vs B70 vs AISO1): same framework + same model only, bar charts for TTFT / TPOT / TPS (Normalized); a machine with no data in that combination is left empty. Never put different frameworks on the same chart.
Machines are Mini-Workstation tier on the Stress Test landing. A new machine page needs its own html/js, exporter.py asset entries, and a registry row.

## 5. Ship (David's process)
Branch from main → `make export` → `make check` (54 tests) → commit (`Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`) → push → PR. If commit/push is denied, give David the exact command. Show working links and get UI confirmation **before** any merge; David merges.

## 6. Reply format
Every reply ends with: live HOME https://wcsodw1.github.io/AISO_Platform/ + changed pages (curl 200 first; "未上線" before merge), localhost + LAN link (`ipconfig getifaddr en0`, preview `portal` on 8765), PR link, next step. Report what was ingested, what is UNVERIFIED, and any consistency warnings.

## Links in every reply (David, 2026-11-11)
Curl-verify each link immediately before pasting it (localhost, current LAN IP, live site). Start the local server first if it is down (`preview_start launcher`). Never paste a link that has not returned 200. See CLAUDE.md "never paste an unverified link".
