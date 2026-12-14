# EAGLE-4（草稿模型加速）安裝文件

## 機器與版本
- PRO6000 單卡（GPU 2），驅動 580
- 容器 `ghcr.io/eagle-hq/eagle-4-sglang:0.1.3`（SGLang 內建 EAGLE-4）
- 主模型 Qwen3.8-27B；草稿模型 `EAGLE-Corp/Qwen3.8-27B-EAGLE4`

## 安裝步驟
```bash
docker pull ghcr.io/eagle-hq/eagle-4-sglang:0.1.3
hf download EAGLE-Corp/Qwen3.8-27B-EAGLE4
```

## 啟動指令（12/08 調校後建議：草稿 8 步、12 字）
```bash
docker run --rm --gpus '"device=2"' --network none --shm-size 16g --ipc private -e HF_HUB_OFFLINE=1 \
  -v <主模型資料夾>:/model:ro -v <草稿模型資料夾>:/draft:ro ghcr.io/eagle-hq/eagle-4-sglang:0.1.3 \
  sglang serve --model-path /model --served-model-name m --host 127.0.0.1 --port 30000 \
  --mem-fraction-static 0.90 --max-running-requests 8 --disable-radix-cache \
  --disable-overlap-schedule --speculative-algorithm EAGLE_HARNESS --speculative-draft-model-path /draft \
  --speculative-num-steps 8 --speculative-eagle-topk 4 --speculative-num-draft-tokens 12 \
  --speculative-algorithm-config '{}'
```

## 怎麼確認有裝好
```bash
curl -s http://127.0.0.1:30000/v1/models
```
送一題，記錄每秒輸出；12/06 單人由 26.9 提高到 84.7 tok/s。

## 踩過的坑
- 同時請求上限要降到 8 才放得下，設 85／48／32 起不來（顯存不足）。
- 首字等待沒有變快，只有輸出速度變快。
