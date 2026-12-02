# AISO1-Win 能力測試：在測什麼、怎麼測、數字代表什麼

日期 2026-12-02。機器 AISO1-Win（Radeon 8060S、Windows 11、llama.cpp build 12887 Vulkan）。模型 Gemma 4 26B A4B（unsloth UD-Q4_K_M）與 Inkling 2 Mini（DevQuasar Q4_K_M）。

## 1. 這個 benchmark 在回答什麼

效率測試回答「多快、能撐多少人」，能力測試回答「答得對不對」。兩者要一起看，因為速度快但答錯沒有用。

能力測試只測一件事：**寫程式與讀程式的能力**（給題目，產生 Python 程式，跑測試看對不對）。它不測聊天、翻譯、摘要、中文能力。

## 2. 題目（共 100 題，分三組）

| 組 | 題數 | 來源 | 測什麼 |
|---|---|---|---|
| HumanEval+ | 50 | 公開題庫（v0.1.10，共 164 題）抽樣 | 給函式說明，寫出函式 |
| MBPP+ | 30 | 公開題庫（v0.2.0，共 378 題）抽樣 | 基礎 Python 題，寫出函式 |
| 自編 | 20 | AISO 自己出 | 修 bug 12 題、長文件問答 8 題 |

- 抽樣用固定亂數種子 1202，兩個模型題目完全相同（抽到哪些題記在 `selection.json`）。
- 自編 20 題是因為沒收到 Diana 的原題。收到後要取代。
- 修 bug 12 題：12 個小 Python 模組，各埋一個 bug（二分搜尋邊界、可變預設參數、LRU 沒更新順序、CSV 引號、區間合併、business days 差一天等）。題目附上測試檔，模型要回完整修好的檔案。出題時已確認「有 bug 版本會失敗、參考解答會通過」。
- 長文件問答 8 題：把 Python 標準庫 `fractions.py`（38,062 字元，約 1 萬多 token）整份貼進去，問 8 個有唯一短答案的問題（例如某參數預設值、某個錯誤訊息）。出題時已確認每題答案都在原始碼裡。

## 3. 怎麼問

- 每題問一次（pass@1），temperature 0（貪婪解碼，沒有隨機）。
- 輸出上限 2048 token，單題逾時 600 秒。
- HumanEval+ / MBPP+ 提示詞：「Please provide a self-contained Python script that solves the following problem in a markdown code block」加題目。
- 同一台機器、同樣的 llama-server 參數，一次一個請求（等同 NP1）。
- 思考模式：Gemma 關閉。Inkling 用 `reasoning_effort: none`，**但它關不掉思考，只是縮短**，79 / 80 個答案仍有推理文字。

## 4. 怎麼評分

- 取出回答裡第一個 python 程式碼區塊。
- HumanEval+ / MBPP+：用 evalplus 0.3.1 跑官方測試，基本測試加額外測試全過才算對（表上的百分比是 plus 版）。
- 自編修 bug：跑題目附的測試。自編長文件：答案必須包含預先寫好的關鍵字串。
- 所有生成的程式碼都在 Docker 沙盒（python:3.12-slim + evalplus）裡執行：沒有網路、記憶體上限。不會在 Mac 上直接跑。
- 沒有答案、被截斷、逾時、沙盒記憶體爆掉，一律算失敗（EvalPlus 做法）。

## 5. 結果

| | Gemma 4 26B A4B | Inkling 2 Mini |
|---|---|---|
| HumanEval+（50） | 49 / 50（98%） | 42 / 50（84%） |
| MBPP+（30） | 24 / 30（80%） | 23 / 30（77%） |
| 自編 20（修 bug 12 + 長文件 8） | 20 / 20 | 20 / 20 |
| 每題平均時間（HumanEval+ / MBPP+） | 18 秒 | 32 秒 |
| 每題平均時間（自編 20） | 4.4 秒 | 17.2 秒 |

## 6. 怎麼解讀（以及不能怎麼解讀）

- **HumanEval+ 的差距（98% vs 84%）有一部分是 Inkling 想太久。** 8 題失敗是因為被 2048 token 上限截斷（7 題）或逾時（1 題），模型還在推理就沒空間寫答案。這不完全等於「不會寫」。
- **MBPP+ 兩邊只差 1 題，只能算持平。**
- **自編 20 題兩個都全對，代表太簡單，分不出差距。** 它只說明兩個模型都不會在基本修 bug、讀 1 萬 token 文件上失敗。
- **這是抽樣，不是完整題庫。** 完整是 542 題（164 + 378），照這次速度全測約 7.5 小時，目前沒做。
- **這是 Q4_K_M 量化版的結果，不是模型官方分數**，不能和網上公布的 HumanEval+ 分數直接比。
- 80 題以內的差距有雜訊，頁面上應把小差距視為持平。

## 7. 已知限制與公平性

1. Inkling 思考關不掉：對它不利（耗 token）。公平的做法是調高輸出上限，或找到真正關閉思考的方法，再重測。
2. Inkling 的 MBPP+ 是逐題單獨評分（有一題答案吃光沙盒記憶體，整批評分被殺掉）；Gemma 是整批評分。測試內容相同，方法不同。
3. Inkling 第一次跑時 SSH 隧道斷線，61 題變成連線錯誤；連線錯誤的記錄已清掉重問，逾時的保留算失敗。
4. 這台機器使用者仍登入 console，沒檢查跑測期間 GPU 是否被別人同時使用。
5. 自編題由 AISO 出，可能偏簡單；要換成 Diana 的原題才有說服力。

## 8. 檔案位置

`AISO_Platform_Portal/data/benchmark-aiso1win/capability/`：
- `capability_20261202.json` 彙總。
- `gemma/`、`inkling/` 每題原始回答與 evalplus 評分結果。
- `self_made_20/` 自編題目（`q20.json`）、出題腳本、跑測與評分腳本、兩個模型的結果。
- `gen.py`、`grade.py`、`grade_each.py`、`Dockerfile`、`selection.json` 跑測與評分腳本。
