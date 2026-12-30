# scripts：測試與建題腳本

依用途排列：先建題，再跑測試，最後算結果。

| 檔名 | 做什麼 | 怎麼跑 |
|---|---|---|
| `build_pool_longtext_sources.py` | 建題第 1 步：從 LongBench v1 中文子集取真實問題和文件，做成長文本的素材池 | `python3 build_pool_longtext_sources.py <LongBench 資料夾> <輸出 pool.json>` |
| `build_pool_chat_tool_tasks.py` | 建題第 2 步：從 BFCL v4 multi-turn 取真實工具任務（工具定義、使用者每輪要求、正確的工具呼叫與回傳），做成一般對話的素材池 | `LONGBENCH_V2_JSON=<data.json> python3 build_pool_chat_tool_tasks.py（需要 bfcl_eval 套件）` |
| `build_inputs_first_set_all_kinds.py` | 建第一批輸入檔：長文本追問、長文本單次、一般對話追問、一般對話單次 | `python3 build_inputs_first_set_all_kinds.py <LongBench zh> <bfcl_eval 上層> <agent_pool.json> <輸出 inputs>` |
| `build_inputs_longtext_sessions_extra.py` | 補長文本：用 DuReader 2.0 的問題和它自己的搜尋結果，做長文本追問檔與 4K 單次檔 | `python3 build_inputs_longtext_sessions_extra.py <DuReader 2.0> <inputs>（環境變數見檔頭）` |
| `build_inputs_chat_oneshot_4k_32k_64k.py` | 做一般對話單次檔：4K（任務紀錄＋新要求）、32K／64K（讀一份 LongBench v2 長文件再回答） | `python3 build_inputs_chat_oneshot_4k_32k_64k.py <tool_pool.json> <LongBench v2 data.json> <inputs>` |
| `build_inputs_chat_sessions_glaive.py` | 補一般對話追問檔：glaive-function-calling-v2 裡有真實工具呼叫和回傳的對話 | `python3 build_inputs_chat_sessions_glaive.py <glaive json> <inputs>` |
| `build_inputs_chat_oneshot_4k_glaive.py` | 補一般對話 4K 單次檔：glaive 的真實要求＋它自己的工具清單 | `python3 build_inputs_chat_oneshot_4k_glaive.py <glaive json> <inputs>` |
| `build_inputs_chat_sessions_bfcl_live.py` | 補一般對話追問檔：BFCL v4 live_multiple 裡還沒用過的要求 | `python3 build_inputs_chat_sessions_bfcl_live.py <bfcl_eval 上層> <inputs>` |
| `count_unused_inputs.py` | 數每類輸入檔還有幾份沒用過（只讀，不改任何檔） | `INPUTS_DIR=<inputs> python3 count_unused_inputs.py [out 資料夾]` |
| `run_one_test_cell.py` | 跑一個格子的一輪：送請求（做完一個補一個）、記錄首字時間和每個字的到達時間、檢查快取、登記用過的題目 | `python3 run_one_test_cell.py plan|run|dry <格子> [輪 out]` |
| `run_test_matrix.sh` | 依序跑多個格子：每格開 llama-server（每張卡一個或三個模型）、跑 3 輪、關掉；有人用卡就不開始 | `GPUS=0,1,2,3,4,5,6,7 RUN_ID=<名稱> ./run_test_matrix.sh <格子> ...` |
| `record_test_environment.py` | 由 run_test_matrix.sh 呼叫：記下驅動、引擎、每個 server 的設定和顯存 | （不用自己跑） |
| `summarize_results.py` | 從 requests.jsonl 算結果：首字 p50／p95、每人 tok/s 分級、各卡分到的量、顯存高峰 | `python3 summarize_results.py out/<名稱>` |
| `count_tokens_on_cpu.py` | 沒有 GPU 時，用各模型官方 tokenizer 數 token（試跑 dry 用） | （由其他腳本 import；tokenizer 放在 tok/） |

路徑一律用參數或環境變數：`ENGINE_DIR`（llama.cpp）、`MODELS_DIR`（模型檔）、`INPUTS_DIR`（輸入檔）、`INKLING_GGUF`（Inkling 模型檔名）。
