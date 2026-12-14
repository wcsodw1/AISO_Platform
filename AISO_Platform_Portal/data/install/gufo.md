# gufo 安裝文件

## 機器與版本
- AISO1-Windows（AMD Radeon 8060S）
- gufo v0.40.0 Windows zip（下載後核對 sha256）
- 模型：Gemma 4 26B Q4_K_M（lmstudio-community，約 17.1 GB），經 gufo Loom 載入

## 安裝步驟
無紀錄（12/04 解壓 zip、核對 sha256；確切指令沒有留下）。

## 啟動指令
無紀錄。

## 怎麼確認有裝好
12/04 冒煙通過：單人、輸入 864、輸出 128，有回答並記到速度。

## 踩過的坑
- Windows 版 zip 只含官方 extension，不含 Gemma；Gemma 4 只有社群 extension 且只登記 Linux，所以改走 gufo Loom。
- 有草稿組幾乎猜不中（6/18412），16K 輸入全部失敗。
- AISO1-Windows 目前連不上，無法補抓指令。
