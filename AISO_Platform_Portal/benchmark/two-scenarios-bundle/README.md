# 兩種情境測試：腳本與輸入文件（公開包）

一台 8 卡 RTX PRO 6000 Blackwell 機器，同時 100 人使用時，每人每秒拿到多少字。

| 情境 | 30% 一般對話 | 70% 長文本 |
|---|---|---|
| **一般**（typical） | 4K：真實工具任務的對話紀錄＋一個新要求 | 4K：真實問題＋它的搜尋結果 |
| **極端**（extreme） | 64K：助理先讀一份完整的長文件，再回答問題 | 16K：同一件事追問 8 輪，每輪查到的文件都留著 |

「4K／16K／64K」指最後一次送給模型的完整輸入長度。

## 實際使用情境

- **一般對話：** 承辦人請 AI 助理用工具辦事，例如查資料、填表、排行程。
  - 4K：一般長度的一來一往。
  - 64K：助理先讀一份完整的文件，例如規章或合約，再回答問題。
- **長文本：** 承辦人丟一個問題，AI 先查資料，再根據查到的文件回答。
  - 4K：一次查詢。
  - 16K：同一件事追問幾輪，前面查到的文件都留著。
- 測試時不等人打字，沒有停頓：做完一個馬上補下一個，100 個請求一直在跑。**這是壓力上限，不是平常的節奏。**

## 格子（每個格子跑 3 輪）

格子名稱格式：`<模型>-<情境>-<人數>users-<卡數>gpu-chat<長度>-long<長度>`。輸出資料夾和報告都用同一個名字。

| 格子 | 情境 | 模型放法 |
|---|---|---|
| `3models-typical-100users-8gpu-chat4k-long4k` | 一般 | 每張卡同時放 Gemma 4 26B、Qwen3.6 35B、Qwen3.8 27B（實際配置） |
| `3models-extreme-100users-8gpu-chat64k-long16k` | 極端 | 每張卡同時放 Gemma 4 26B、Qwen3.6 35B、Qwen3.8 27B（實際配置） |
| `gemma26b-typical-100users-8gpu-chat4k-long4k` | 一般 | 8 張卡都放 Gemma 4 26B |
| `gemma26b-extreme-100users-8gpu-chat64k-long16k` | 極端 | 8 張卡都放 Gemma 4 26B |
| `qwen36-35b-typical-100users-8gpu-chat4k-long4k` | 一般 | 8 張卡都放 Qwen3.6 35B |
| `qwen36-35b-extreme-100users-8gpu-chat64k-long16k` | 極端 | 8 張卡都放 Qwen3.6 35B |
| `qwen38-27b-typical-100users-8gpu-chat4k-long4k` | 一般 | 8 張卡都放 Qwen3.8 27B |
| `qwen38-27b-extreme-100users-8gpu-chat64k-long16k` | 極端 | 8 張卡都放 Qwen3.8 27B |
| `inkling-typical-100users-8gpu-chat4k-long4k` | 一般 | 8 張卡都放 Inkling 2 Mini |
| `inkling-extreme-100users-8gpu-chat64k-long16k` | 極端 | 8 張卡都放 Inkling 2 Mini |

## 固定條件

- 模型都是 Q4_K_M，KV f16，llama.cpp b12887，不開思考模式，每段回答最多 512 token。
- 100 人裡 30% 一般對話、70% 長文本，平均分到 8 張卡：
  - 3 個模型同卡：每卡每模型最多 5 人。
  - 一個模型：每卡 12～13 人。
- 快取全部關掉：每筆請求的 cache_n 必須是 0，不是 0 就作廢。
- 題目不重複：每份輸入檔在同一次測試只用一次，用檔名和 sha256 登記。題目不夠就停下，不重複使用。
- 每一輪在每個人都至少做完一件事（一筆單次請求，或一整段追問）時結束。

## 資料夾

| 檔名 | 做什麼 | 怎麼用 |
|---|---|---|
| `scripts/` | 建題、跑測試、算結果的腳本（說明見 `scripts/README.md`） | 先 dry 試跑，再在 8 卡機器上正式跑 |
| `inputs_examples/` | 每類 2～3 份完整的輸入檔（說明見各資料夾的 README.md） | 直接打開看內容 |
| `manifest.csv` | 四類全部 775 份輸入檔：新 id、原 id、類型、長度、三個模型的 token 數、來源資料集、sha256、範例檔名 | 用 sha256 核對檔案 |
| `LICENSES.md` | 來源資料集與授權 | 公開前先看 |

- 完整的 775 份輸入檔在測試機上，要的話請向研發部索取。
- manifest 的 token 數：單次檔是整個輸入；16K 追問檔是第一輪的文件本身，最後一輪連同歷史約 15K～20K。

## 怎麼跑

```bash
# 試跑：沒有 GPU 也可以。三個模型的 tokenizer 要放在 scripts/tok/，見 count_tokens_on_cpu.py
INPUTS_DIR=<輸入檔資料夾> GPUS=0,1,2,3,4,5,6,7 python3 scripts/run_one_test_cell.py dry inkling-typical-100users-8gpu-chat4k-long4k 1 out/dry
# 正式：8 張卡，每格 3 輪
ENGINE_DIR=<llama.cpp 目錄> MODELS_DIR=<模型目錄> INPUTS_DIR=<輸入檔資料夾> RUN_ID=<名稱> GPUS=0,1,2,3,4,5,6,7 \
  ./scripts/run_test_matrix.sh 3models-typical-100users-8gpu-chat4k-long4k 3models-extreme-100users-8gpu-chat64k-long16k
python3 scripts/summarize_results.py out/<名稱>
```

## 新名 ← 原名（測試機上仍用原名，對得上 12/29 的結果和指令）

| 新名（公開包） | 原名（測試機） |
|---|---|
| `build_pool_longtext_sources.py` | `1_build_pool.py` |
| `build_pool_chat_tool_tasks.py` | `1b_build_agent.py` |
| `build_inputs_first_set_all_kinds.py` | `1c_build_inputs.py` |
| `build_inputs_longtext_sessions_extra.py` | `1d_build_extra.py` |
| `build_inputs_chat_oneshot_4k_32k_64k.py` | `1e_build_tool_single.py` |
| `build_inputs_chat_sessions_glaive.py` | `1f_build_glaive.py` |
| `build_inputs_chat_oneshot_4k_glaive.py` | `1g_build_b0_glaive.py` |
| `build_inputs_chat_sessions_bfcl_live.py` | `1h_build_live_v6.py` |
| `count_unused_inputs.py` | `8_count_supply.py` |
| `run_one_test_cell.py` | `2_run_cell.py` |
| `run_test_matrix.sh` | `3_matrix.sh` |
| `record_test_environment.py` | `write_env.py` |
| `summarize_results.py` | `4_summarize.py` |
| `count_tokens_on_cpu.py` | `cpu_tok.py` |

- 格子：`3models-typical-100users-8gpu-chat4k-long4k` ← `N-100@c100`。
- 格子：`3models-extreme-100users-8gpu-chat64k-long16k` ← `X-100@c100`。
- 兩種寫法在原腳本裡都能用。
- 範例檔：`<情境>_<類型>_<長度>_<編號>.json` ← 原 id，例如 `extreme_chat_64k_001.json` ← `tool_single/64K_001`。對照在 `manifest.csv` 的「新id」「原id」兩欄。
