# 一般情境的範例輸入

| 檔名 | 做什麼 | 怎麼用／原本的 id |
|---|---|---|
| `typical_chat_4k_001.json` | 一般對話 4K 單次（工具單次），來源 BFCL v4 live_multiple | 原 id `tool_single/4K_001`；sha256 `252877acb26f…` |
| `typical_chat_4k_002.json` | 一般對話 4K 單次（工具單次），來源 BFCL v4 live_multiple | 原 id `tool_single/4K_002`；sha256 `92cc4535a6b5…` |
| `typical_chat_4k_084.json` | 一般對話 4K 單次（工具單次），來源 glaive-function-calling-v2 | 原 id `tool_single/4K_501`；sha256 `c7210d37c73b…` |
| `typical_longtext_4k_001.json` | 長文本 4K 單次（其他），來源 DuReader 2.0 (zhidao) | 原 id `longtext_single/4K_001`；sha256 `68a1a4836c6c…` |
| `typical_longtext_4k_004.json` | 長文本 4K 單次（條件判斷），來源 DuReader 2.0 (zhidao) | 原 id `longtext_single/4K_004`；sha256 `1518356749be…` |
| `typical_longtext_4k_002.json` | 長文本 4K 單次（條件判斷），來源 DuReader 2.0 (search) | 原 id `longtext_single/4K_002`；sha256 `febb9fed6126…` |

怎麼用：測試腳本直接讀這些檔。單次檔送一次 `messages`；追問檔照 `turns` 一輪一輪送，每輪保留前面的問答和查到的文件。
