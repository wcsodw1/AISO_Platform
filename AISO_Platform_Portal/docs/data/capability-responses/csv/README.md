# 能力測試逐題「完整版」CSV（給 Claude 後續比對用，不截斷）

- `responses.csv`：所有回答，共 10,080 列（套件 × 題 × 模型 × 原題/新題）。
  - 包含完整的 output、reasoning（Inkling 的思考）、tool_calls、對錯、分數，以及評分細節：rule_pass、base_status、plus_status、fail_tests。
- `questions_<set>.csv`：每套的題目，原題和新題都有，包含完整的 input、工具定義、標準答案、規則，以及新題改了什麼。

## 比對方式
- 兩個檔用 `set + question_id + version` 對接（join）。
- 同一題的兩個模型、或原題對新題：用 `key` = `set|question_id|model|orig/new`。

## 驗證
- 用 `responses.csv` 重算 correct 的平均，和線上分數完全一致。
- RULER 用 `score_0_100` 的平均。

## 測試條件
- llama.cpp b12887，Q4_K_M，KV f16，temperature 0。
- 輸出上限 4,096 token（Inkling 的 HumanEval+、BFCL 為 16,384）。
- 原題：12/16 能力測試。新題：12/17 背題檢查（version = new_1217）；HumanEval+、MBPP+、RULER 8K／64K 於 12/18 重測（version = new_1218）。
- RULER 64K 新題以新種子出題，cwe 有 2 題編號與原題不同（cwe/2、cwe/4 只有新題，cwe/5、cwe/7 只有原題）。
- HumanEval+／MBPP+ 的 correct＝base 與 plus 皆通過；wrote_old_name＝回答定義了原函式名稱（背題訊號）。
