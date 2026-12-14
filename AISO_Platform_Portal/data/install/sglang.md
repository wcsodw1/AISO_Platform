# SGLang 安裝文件

## 機器與版本
- PRO6000 單卡（GPU 2），驅動 580
- 容器 `lmsysorg/sglang:qwen38-27b`（開發版映像）
- 模型：Gemma 4 26B A4B BF16（原始權重）

## 安裝步驟
```bash
docker pull lmsysorg/sglang:qwen38-27b
```

## 啟動指令
```bash
docker run --rm --gpus '"device=2"' --network none --shm-size 16g --ipc private -e HF_HUB_OFFLINE=1 \
  -v <模型資料夾>:/model:ro lmsysorg/sglang:qwen38-27b \
  python3 -m sglang.launch_server --model-path /model --served-model-name gemma \
  --context-length 20000 --mem-fraction-static 0.85 --enable-cache-report --host 127.0.0.1 --port 8000
```
12/08 調校另試過：`--chunked-prefill-size 8192`、`--enable-mixed-chunk`、`--schedule-policy lpm`。關閉快取對照：加 `--disable-radix-cache`。

## 怎麼確認有裝好
```bash
curl -s http://127.0.0.1:8000/v1/models
```

## 踩過的坑
- 要用開發版映像才跑得起 Gemma 4 26B。
- 和 vLLM 比合計輸出差 6% 以內、首字較晚；不可與 llama.cpp Q4_K_M 基準直接比。
