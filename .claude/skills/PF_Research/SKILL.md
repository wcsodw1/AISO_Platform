---
name: PF_Research
description: The one layout every Research item page must follow (Architecture Without/With diagram, two-term headline, 2 phases x 3 steps, plain words). Read before creating or editing any research page (LiteLLM, Ray Serve, next ones). Use when David says "PF_Research", "research 頁", or asks for a new research/evaluation page.
---

# PF_Research - layout for every Research page (David, 2026-11-26)

Reference pages: `litellm-report.html` (original) and `rayserve-report.html` (+ `.js`, `.css`, `data/rayserve-phase2.json`). Copy the Ray Serve page for a new item. Read PF_UI first.

## 四項框架（David，2026-12-16，套用到所有 research 頁）
每一頁由上到下一定要有這四項，缺一項就不算完成：
1. **清楚標題**：一句話講結論，看標題就知道採不採用。
2. **測試情境配置（Scenario）**：標題下方一句，固定以「測試情境配置（Scenario）：」開頭（英文 Test scenario:）。依序寫：軟體＋版本、模型（精度）、硬體（廠牌型號、幾張卡）、負載（人數、輸入／輸出長度）、和誰比。大數字出自不同測試時分開寫清楚。只寫資料檔查得到的內容，查不到的不寫、不猜。
3. **效益**：帶正負號的數字（最重要的放第一個、最大），代價用紅色。
4. **視覺化呈現**：前後對照兩格（快的先到）＋架構圖；對照圖若只取某一格（例如差距最大者），情境句要寫明是哪一格。

**版面以 Dynamo 頁為準（David 2026-12-16「怎麼又變冗長了 看看 dynamo」）：**標題 → 測試情境（兩行內）→ 大數字＋前後兩格 → 架構圖。標題與大數字之間不放表格、備註或按鈕；服務人數表與測試條件收合在頁面方案區塊最後。

**大標題（David 2026-12-16）：**中文模式一律「中文類別＋英文名稱」（例：閘道 LiteLLM Gateway），寫法 `<h1><span class="h1-zh">閘道</span><span class="h1-en">LiteLLM Gateway</span></h1>`，樣式照現有研究頁。

情境句放在 `data/research-examples.json` 的 `story`（source 與 `docs/` 兩份），開頭標籤由 `research-examples.js` 自動加上，JSON 裡不要重複寫。圖表、架構圖與圖例文字要跟著中英切換，中文模式不可殘留英文標題。

## Page order (top to bottom, nothing else)
1. **Hero**: big ivory title (English + small Chinese) and one small gold line.
2. **Headline box**: TWO short terms, not a sentence. Example: "Auto-scaling request handling · Lower resource consumption" / 「自動增減處理請求・減少資源消耗」.
3. **1 Architecture 架構**: two panels side by side, **Without X** (orange) and **With X** (green), drawn as SVG like the LiteLLM page (clients -> LiteLLM -> machine). One bold-keyword caption under each (EN + 中文). Same machine and same boxes in both; only the new part differs. Classes `lr-vs lr-side lr-no lr-yes lr-svg lr-pt`.
4. **Phase 1 / Phase 2 tabs** (`lr-ptabs`). Each phase opens with ONE sentence: what was verified + what it means.
5. **3 steps per phase**, stacked top to bottom, full width (not side by side). Each step: numbered circle + name (EN large, 中文 small), **Meaning 意義** (one line), ONE big number with a caption, one line **The price 代價 / The benefit 效益**, status pill, then a **Data 數據** button that folds the test details. Colours: step 1 gold, 2 teal, 3 blue.
6. "Later" list folded at the bottom.

## Writing rules (David was angry about these)
- **Plain words, no AI jargon.** A manager must understand it. Never "worth it with 2 GPUs"; say what happens ("a 2nd GPU is added when many people use it").
- **Short.** One line per point. No paragraphs on the main view; long notes go in the folded Data.
- **The big number must be the benefit**, not a pass flag. "0 failed" is not a benefit; "-41% GPU hours per week" is. A drop in speed is a price, not a benefit (label it "The price").
- **Show the benefit in the reader's units** (GPU-hours per day/week/month, users served, seconds). If it needs an assumed usage pattern, show it as a table (day / week / month) and label it "Our assumption, not measured"; keep the measured part separate.
- **Number colours = good / bad, same idea as the benchmark pages** (David 2026-11-26): green (`var(--green)`) for a benefit, red (`var(--red)`) for a cost or downside. Set `tone: "good"|"bad"` on each step in the JSON (class `rs-big t-good` / `t-bad`). Whenever a research item has both pros and cons, colour every big number this way and put benefits before costs (a cost like "-1.3% speed" is red and goes last).
- **A scenario or calculation = exactly THREE lines, never more** (David 2026-11-26: attention drifts after three): line 1 method (and what is assumed), line 2 the calculation, line 3 the benefit. Put it in the JSON as `proof.notes` (3 items).
- Data folded: "What we tested" in 5 plain lines (start, load, result up, result down, check). Never only a test code with criteria.
- **English first; the Chinese appears on mouse-over** of its block (David 2026-11-26: less crowded); on hover the Chinese REPLACES the English, it is not shown next to it. Text-heavy spots (hover notes, bullet lists) get NO heading. Done in the page CSS (`small.zhs` / `.zh-i` hidden under `@media (hover:hover)`, shown on `:hover` of the block while the English is wrapped in `span.en` by `wrapEn()` and hidden; phones show both). This replaces "Chinese always beside it" on research pages.
- English large, Chinese small beside it; type >= 16 px; flat square frames; no decorative chips.

## Data and registration
- All text lives in `data/<name>-phase2.json` (`headline`, `phases.1/2.meaning_*`, `steps[]` with `mean_*`, `big`, `big_*`, `sum_*`, `label_*`, `tests`, optional `proof` (+`proof_open`) and `story`). Edit the JSON after every run; nothing is hard-coded in the JS.
- Register the item in `data/rd-list.json` with `href`, `owner` (David) and `status`; the Research list row is then clickable.
- Add the html/js/css and the json copy to `exporter.py` (asset tuple + data copy) and run `make export`.
- Every result goes onto the page in the same round it is produced.

## Publishing
- "推" / "合併" = do it, do not ask again. Never publish from the stale working checkout (it can be hundreds of commits behind): `git worktree add` a `release/<date>-<topic>` branch from `origin/main`, copy only the changed page files + their `docs/` copies, PR, merge, then curl the live URL.
- Ship only web files; never backend `benchmark/*.py`, tests, skills, secrets.
- Every reply ends with the verified AISO home links (local, LAN, live) + the page link, Terminal status, two workstreams, NT notes (see CLAUDE.md and `reply-links`).

## Research 清單版型（David，2026-12-16，五類全部套用）

- **總覽**：一類一列；實測結果用條列「技術：效益」，一句話，下面一行基準。
- **各分類清單**：三欄＝① 名稱（金色）② 主要功能與效益（功能一句 → 速度一行 → 品質一行（100 題答對，沒測寫「未測」）→ 基準）③ 支援與測試環境（條列：硬體／框架／模型／精度；灰標籤、象牙白內容、金色項目符號）。
- 「導入／暫不導入」、限制與備註放點開後的「描述」。
- 新增項目時在 `shared-list.js` 的 `EC` 補一筆（功能、負載、基準、環境），只寫查得到依據的內容。

- **清單保持簡潔**（David 2026-12-16「又搞複雜了」）：列上品質只寫一行分數、基準一行。右欄分兩段：「速度測試」寫硬體、推論框架、模型、精度；「品質測試」寫題庫（例：HumanEval+ 等 100 題）。題庫內容、基準分數、版本與日期放點開後的「描述」。
- 清單的速度與品質各限一行（David 2026-12-16）：數字＋短標籤＋負載；前後數值、各測試格等細節放「描述」（`shared-list.js` 的 `SP`、`QA`）。
- 分頁上方結論區文字最多三行（David 2026-12-16）：標題、情境一行、數字下的短標籤；照「加速組合」版型（大數字＋基準卡 → 新方案卡）。長說明放「計算方式與備註」。
- **速度和能力一起看**（David 2026-12-16）：任何比較（引擎、模型、加速、部署）都同時列速度與答對數，沒測就寫未測。每個分頁上方放「基準組合 → 使用組合」比較卡；各項功能與測試條件放在圖表下方，直接展開（不收摺疊）。
- **推薦一定附限制**（David 2026-12-16）：推薦某框架／技術時寫清楚硬體限制（例：Basalt 僅支援 NVIDIA Blackwell），並列其他廠牌（AMD、Intel）實測首選，沒測寫未測。
- **同一資訊只呈現一次**（David 2026-12-16「功能效益重疊的可除去」「可擇一」）：Research 只留比較卡／比較表；不再另做名稱清單＋面板重複速度與答對。卡片下只補：功能一句、測試條件、研究報告連結。
- **圖和表不要各放一份**（David 2026-12-16「上面跟下面同樣的」要合併）：推論能力分頁只留各題庫長條圖；加圖就拿掉同資料的表格／清單。**推論優化例外**：散點圖＋排名表要一起留（David「圖是指」指的就是這一組）。
- **合併不是刪掉**（David 2026-12-16「圖二不要移掉」）：合併重複時，功能效益、速度測試條件（硬體・框架・模型・精度）、題庫、研究報告／實測數據連結要保留，放在該項比較卡下面；只省掉卡片上已有的速度、答對、基準。
- **每項的排法**（David 2026-12-16「名稱最左邊，功能效益、參數右邊，下面點擊或滑動是報告跟數據」）：第一列＝名稱（最左）｜功能效益＋建議｜參數（速度測試條件、品質題庫），和下面比較卡同欄對齊 → 比較卡 → 報告／數據按鈕滑過或點一下才出現（保留位置，不跳動）。推論優化三塊裡，這些項目統一放在圖表下方「各項功能與測試條件」，每列排法不變。
- **推論能力＝兩個模型並列**（David 2026-12-17「推論能力目前呈現的很不清楚」「兩個不同model的比較」）：一張圖，每個測試集兩條長條（一個模型固定一種顏色、寫出各自分數），分數高的模型一律亮色、低的暗色，同分兩條都亮（David「統ㄧ領先的model亮」）；右欄一律寫領先者與差距，差 3 分內加註相當，依測試類型分組。不要只畫相減後的差距，也不要再放同資料的分組卡片。中英文每段各包一層元素，不可和固定文字混在同一元素（`lang-switch.js` 會把非中文部分全當英文）。
- **推論優化三個按鈕區塊**（David 2026-12-16「推論優化裡面要有三個按鈕區塊」「每一頁都有自己的圖」「呈現方式要先一致」）：一、框架引擎｜二、加速技術｜三、記憶體。每塊同一順序：標題一句＋測試情境 → 前後對照 → 速度與能力圖表＋排名表 → 各項功能與測試條件。沒測能力的寫「待測」，不補數字。廠牌建議表放三塊下方。要改這個版型先問 David。
- **共用的表放最後一塊**（David 2026-12-16「這部分每頁都重複出現就移動到最後一塊 四」）：推論優化的各廠牌建議配置不放在一～三每塊下面，獨立成第四個按鈕「四、各廠牌建議配置」。
- **部署分頁同一版型＋待測軌道**（David 2026-12-17「這邊也要有圖」「參考圖二」）：部署分頁和推論優化每塊一樣（標題＋情境 → 前後對照 → 速度與能力圖＋排名表 → 各項條件），共用 `shared-list.js` 的 `mkBlock()`。沒測答題能力的項目畫在圖下方「待測」軌道（位置＝實測速度倍數），不放猜的分數；全部未測時軌道只畫有數據的範圍。各列模型不同時，答對寫「前 → 後」、綜合＝速度倍數×答對保留比例，不標跨模型的「能力最強」。
