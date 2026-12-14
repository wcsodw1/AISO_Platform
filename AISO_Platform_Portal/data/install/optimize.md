# Optimize（llama.cpp 微調設定）安裝文件

## 機器與版本
- PRO6000 單卡（GPU 2），NVIDIA 驅動 580
- llama.cpp 官方容器 `ghcr.io/ggml-org/llama.cpp:server-cuda-b11561`
- 模型：Gemma 4 26B Q4_K_M（GGUF），MTP 草稿模型另一檔

## 安裝步驟
不需安裝，直接用官方容器：
```bash
docker pull ghcr.io/ggml-org/llama.cpp:server-cuda-b11561
```

## 啟動指令（12/08 最佳設定：批次 4096、把握度 0.3）
```bash
docker run -d --gpus '"device=2"' -p 127.0.0.1:18222:8080 -v <模型資料夾>:/models2:ro \
  ghcr.io/ggml-org/llama.cpp:server-cuda-b11561 \
  --model /models2/<主模型>.gguf --batch-size 4096 --ubatch-size 2048 \
  --spec-type draft-mtp --spec-draft-model /models2/<草稿模型>.gguf \
  --spec-draft-ngl 999 --spec-draft-n-max 3 --spec-draft-p-min 0.3 \
  --host 0.0.0.0 --port 8080 --n-gpu-layers 999 --parallel 4 --ctx-size 73728 --kv-unified \
  --cache-type-k f16 --cache-type-v f16 --flash-attn on --no-cache-prompt --cache-ram 0 \
  --no-context-shift --cont-batching --no-warmup --metrics
```
對照組（基準）：`--batch-size 1024 --ubatch-size 512`，不加 `--spec-*`。

## 怎麼確認有裝好
```bash
curl -s http://127.0.0.1:18222/v1/models
```
有回模型名稱即可；`/metrics` 可看草稿接受率。

## 踩過的坑
- 開跑前先確認該卡沒有其他程式（`nvidia-smi -i 2 --query-compute-apps=pid --format=csv,noheader` 要是空的）。
- 其餘無紀錄。
