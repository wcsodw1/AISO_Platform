# 極端情境的範例輸入

| 檔名 | 做什麼 | 怎麼用／原本的 id |
|---|---|---|
| `extreme_longtext_16k_017.json` | 長文本 16K 追問 8 輪（操作步驟），來源 DuReader 2.0 (search) + DuReader 2.0 (zhidao) | 原 id `longtext/L1L_502`；sha256 `d3b96889a295…` |
| `extreme_longtext_16k_016.json` | 長文本 16K 追問 8 輪（操作步驟），來源 DuReader 2.0 (zhidao) | 原 id `longtext/L1L_501`；sha256 `c9bdaeebfb1b…` |
| `extreme_longtext_16k_048.json` | 長文本 16K 追問 8 輪（故障排除），來源 DuReader 2.0 (search) | 原 id `longtext/L2L_2012`；sha256 `ef841d51156b…` |
| `extreme_chat_64k_001.json` | 一般對話 64K 單次（讀長文件後回答），來源 LongBench v2 + BFCL v4 (tools of one live_multiple request) | 原 id `tool_single/64K_001`；sha256 `6bda1000f148…` |
| `extreme_chat_64k_002.json` | 一般對話 64K 單次（讀長文件後回答），來源 LongBench v2 + BFCL v4 (tools of one live_multiple request) | 原 id `tool_single/64K_002`；sha256 `4549704d1ec3…` |

怎麼用：測試腳本直接讀這些檔。單次檔送一次 `messages`；追問檔照 `turns` 一輪一輪送，每輪保留前面的問答和查到的文件。
