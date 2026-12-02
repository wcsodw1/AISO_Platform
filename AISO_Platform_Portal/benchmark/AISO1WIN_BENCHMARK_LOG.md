# AISO1-Win benchmark log

Machine: AISO1-Win (Radeon 8060S, Windows 11, host MiniPC-XYZX). llama.cpp 1.1.0-dev build 12887, Vulkan, Q4_K_M, KV f16, per-slot context 18432, batch 1024 / ubatch 512.
Models: Gemma 4 26B A4B (unsloth UD-Q4_K_M) and Inkling 2 Mini (DevQuasar Q4_K_M).
Raw data: `D:\AISO_Models\runs\round1_20261202_131629\` on the machine (results.csv, manifest.json, per-run JSON, server logs).

## Round 1 (2026-12-02): efficiency, NP 1/4 x 4K/16K, output 256, 3 repeats

All 24 runs finished (status PASS = the request returned). PASS does not mean the load was usable, see the NP4 note.

| Model | NP | Input | TTFT s (R1 / R2 / R3) | TPOT ms (R1 / R2 / R3) |
|---|---|---|---|---|
| Gemma 4 26B | 1 | 4K | 3.5 / 3.5 / 3.5 | 35 / 35 / 35 |
| Gemma 4 26B | 1 | 16K | 20.6 / 20.5 / 20.5 | 83 / 80 / 82 |
| Gemma 4 26B | 4 | 4K | 14.9 / 21.2 / 18.2 | 152 / 186 / 151 |
| Gemma 4 26B | 4 | 16K | 122 / 675 / 684 | 508 / 1091 / 1054 |
| Inkling 2 Mini | 1 | 4K | 11.2 / 10.2 / 10.2 | 41 / 41 / 41 |
| Inkling 2 Mini | 1 | 16K | 79 / 79 / 79 | 72 / 72 / 72 |
| Inkling 2 Mini | 4 | 4K | 55 / 85 / 80 | 263 / 261 / 217 |
| Inkling 2 Mini | 4 | 16K | 558 / 1513 / 1536 | 2490 / 3258 / 3211 |

## Finding: NP4 is not usable on this machine (David, 2026-12-02: record it, do not get stuck)

- NP4 at 16K: first request is slow, repeats 2 and 3 are 4x to 5x worse (Gemma TTFT 122 s -> about 680 s; Inkling 558 s -> about 1520 s, close to the 1800 s per-request cap). Mean TPS is 2.05 (Gemma) and 0.58 (Inkling) in total, 0.51 and 0.14 per user.
- NP4 at 4K: works but slow (Gemma 18 s TTFT, Inkling 73 s).
- Same pattern as the earlier AISO1-Ubu NP5 overload. Cause NOT investigated (memory pressure is a guess, unverified). Not investigated further on purpose.
- Page treatment: NP4 / 16K is shown as Overload 超負載 with the numbers kept in the note (numbers exist, but the load is not usable). NP4 / 4K stays normal data with a note.
- Not run: NP 2 and 5, 8K input, output 1024 (full matrix). Cells stay 待補. NP5 is expected to be worse than NP4; not attempted.

## Caveats

- Output is 256 tokens, not the standard 1024, so these numbers do not compare directly with the AISO1-Ubu data.
- A local user is logged in on the console; whether the GPU was used by someone else during the run was not checked.
- Windows reports 64 GB RAM, another session said 128 GB; unresolved.

## Next

Test 2 capability (same questions, greedy, thinking off, one slot). Full matrix later, only if David asks.
