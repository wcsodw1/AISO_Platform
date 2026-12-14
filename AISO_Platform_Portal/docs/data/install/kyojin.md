# Kyojin 安裝文件

## 機器與版本
- 預定：PRO6000 單卡
- Kyojin（Yamz-Labs/kyojin，MIT，v1.9.3），基於 ExLlamaV3，需 PyTorch 與編譯
- 模型：turboderp/gemma-4-26B-A4B-it-exl3，分支 4.10bpw（12 個檔、16.98 GB，Apache 2.0）

## 安裝步驟
只做了模型下載（12/11，David 同意）：
```bash
hf download turboderp/gemma-4-26B-A4B-it-exl3 --revision 4.10bpw --local-dir <模型資料夾>/gemma-4-26B-A4B-it-exl3-4.10bpw
```
Kyojin 本身尚未安裝：無紀錄。

## 啟動指令
無紀錄（尚未起跑）。

## 怎麼確認有裝好
模型檔：兩個權重檔大小 8,345,193,978 與 8,579,448,430 bytes，與來源一致。Kyojin 本身：無紀錄。

## 踩過的坑
- 原筆記寫模型約 123 MB，實際 17 GB，下載前要再核對大小。
- Kyojin 主打 Strix Halo（ROCm），NVIDIA 路徑只在 RTX 3090 測過，能否載入 Gemma 4 待基本測試。
