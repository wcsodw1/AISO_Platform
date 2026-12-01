# PRO6000 per-GPU NP limit (for Customize sizing)

Owner: the "TPI - PRO6000" session runs it. The Customize page reads the result.
Asked by David on 2026-12-01: "8 卡 500 人，每卡預估要承受 60–70 request". Fill in the real data.

## Why
Customize sizes an RTX PRO 6000 8-GPU machine as one model per GPU, with LiteLLM in front.
It needs to know how many requests one GPU holds while every request still gets >= 20 tok/s.
Today's data stops at NP 5 (`data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_20261123.json`).
So "5+" is a floor, and Qwen3.6 / Qwen3.8 have no data at all.
500 people on 8 GPUs = about 62 per GPU when everyone is active, so the test must reach NP 64-72.

## Rules (do not change)
- One model per GPU. Never two models on one GPU in this test.
- Baseline settings, the same as the 2026-11-23 run: llama.cpp CUDA, Q4_K_M, KV f16, B1024/ub512, prefix cache off, output 1024, median of 3.
- `-np N` and `-c N x input` so every slot holds the full input.
- Do not use GPU4 or GPU5 (gemma4-thinking-b/c). If someone else uses a GPU, read only and skip it.
- One cell longer than 30 min: skip it and mark it `skipped`.
- Stop raising NP for a model/input when a request drops below 20 tok/s, or on OOM. Record the failure, then stop.

## Matrix
Models: Gemma 4 26B A4B, Gemma 4 31B, Qwen3.6-35B-A3B, Qwen3.8-27B (all Q4_K_M, bartowski GGUF).
Input: 4K, 8K, 16K, plus one mixed run (inputs spread over 4K-16K, not all the same).
NP: 1, 8, 16, 32, 48, 64, 72, 96. Skip the NP values the memory ceiling below rules out.

Memory ceiling (Customize arithmetic: weights + KV f16 + 5 GB runtime, x 1.15, 90% of 96 GB):

| Model | 4K | 8K | 16K |
|---|---|---|---|
| Gemma 4 26B A4B | 180 | 140 | 97 |
| Gemma 4 31B | 43 | 33 | 23 |
| Qwen3.6-35B-A3B | 321 | 205 | 119 |
| Qwen3.8-27B | 124 | 76 | 42 |

Gemma 4 31B cannot hold 60-70 requests on one GPU with KV f16 at any input. Test it up to its ceiling.
Optional extra row: Gemma 4 31B with KV q8_0, to see if it reaches 64.

## Output
Same shape as `AISO_PRO6000_llamacpp_Q4KM_20261123.json` (`kv_types[key=baseline].rows`):
`model, np, input, output, status, repeats, ttft_s, tpot_ms, aggregate_tps, normalized_tps`.
Also add P95 TTFT and P95 TPOT per cell. Add `mixed` as the input value for the mixed run.
Model keys: `gemma26`, `gemma31`, `qwen36`, `qwen38`.
File: `data/benchmark-pro6000/AISO_PRO6000_llamacpp_Q4KM_NPlimit_<date>.json`.

## After the data lands (Customize session)
- `customize.js`: `MEAS_FILE` / `MEAS_ID` read the new file and add `qwen36`, `qwen38`, so the "estimated" warning goes away.
- "5+" becomes the real limit. The machine count for 500 people is recomputed.

## Later, separate (not this run)
- Q8_0 (David 2026-12-01: "Q8_0 資料再補即可"): the same matrix with Q8_0 weights (KV f16), after the Q4_K_M run. Until then Customize shows Q8_0 speed as "not measured yet". File: `AISO_PRO6000_llamacpp_Q8_NPlimit_<date>.json`, same shape.
- vLLM on the same GPUs, as a comparison (continuous batching usually holds more requests). Label it as another engine. Only compare with the llama.cpp baseline.
- Co-located test: 2-3 models on one GPU (plain or MIG 2 x 48 GB). Measure the interference ratio (TPS alone vs co-located), P95 TTFT / TPOT and failures.
