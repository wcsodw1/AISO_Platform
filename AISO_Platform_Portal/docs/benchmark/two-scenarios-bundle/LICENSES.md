# 來源資料集與授權

輸入檔的內容全部來自下面的公開資料集。我們只加了系統提示、追問模板（每個檔案裡有標記），以及「工具已加入」這類 BFCL 原本的句子。
授權依各資料集頁面所寫（2026-12-30 查）。

| 資料集 | 用在哪 | 授權 | 範例檔 |
|---|---|---|---|
| DuReader 2.0（search、zhidao） | 長文本 4K、長文本 16K 流程 | Apache-2.0（Baidu，GitHub baidu/DuReader README） | 有 |
| BFCL v4（live_multiple、multi_turn） | 一般對話 4K（任務紀錄＋新要求）、64K 的工具清單 | Apache-2.0（Hugging Face gorilla-llm/Berkeley-Function-Calling-Leaderboard） | 有 |
| glaive-function-calling-v2 | 一般對話 4K | Apache-2.0（Hugging Face glaiveai/glaive-function-calling-v2 的授權標籤） | 有 |
| LongBench v2 | 一般對話 64K 的長文件與題目 | Apache-2.0（Hugging Face THUDM/LongBench-v2 的授權標籤） | 有 |
| VCSum（經 LongBench v1 vcsum） | 部分長文本 16K 流程 | MIT（GitHub hahahawu/VCSum） | 沒有 |
| LongBench v1（dureader、multifieldqa_zh） | 部分長文本 16K 流程 | 資料集頁面沒有寫授權 | **沒有**，只列在清單 |

- 範例檔只挑來源授權寫清楚的檔案。用到 LongBench v1 子集（multifieldqa_zh、dureader）或 VCSum 的檔案，只列在 `manifest.csv`，不放內容。
- 引用：
  - LongBench v2：Bai et al., 2024, arXiv:2412.15204。
  - BFCL：Berkeley Function Calling Leaderboard, 2024。
  - VCSum：Wu et al., Findings of ACL 2023。
- 範例檔裡出現的人名（例如公眾人物、論文作者）是資料集原文。
