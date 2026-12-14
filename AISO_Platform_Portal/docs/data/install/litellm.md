# LiteLLM 安裝文件

## 機器與版本
- PRO6000（後端 vLLM 或 llama.cpp），Mac 上做過閘道邏輯模擬
- 容器 `ghcr.io/berriai/litellm:main-stable`（模擬測試時為 v1.110.0）
- 後端：`vllm/vllm-openai:v0.29.0` 或 `ghcr.io/ggml-org/llama.cpp:server-cuda-b11561`

## 安裝步驟
```bash
docker pull ghcr.io/berriai/litellm:main-stable
```
`config.yaml`（每個後端一段，同一個 model_name 即可分流）：
```yaml
model_list:
  - model_name: gemma
    litellm_params:
      model: hosted_vllm/gemma
      api_base: http://127.0.0.1:<後端埠>/v1
router_settings:
  routing_strategy: least-busy
  num_retries: 2
  allowed_fails: 1
  cooldown_time: 30
```

## 啟動指令
```bash
docker run -d --network host -v $PWD/config.yaml:/app/config.yaml ghcr.io/berriai/litellm:main-stable \
  --config /app/config.yaml --host 127.0.0.1 --port 4000 --telemetry False
```
後端（vLLM）：
```bash
docker run -d --gpus device=<卡號> --network host -e HF_HUB_OFFLINE=1 -v <模型資料夾>:/model:ro vllm/vllm-openai:v0.29.0 \
  --model /model --served-model-name gemma --host 127.0.0.1 --port <後端埠> --gpu-memory-utilization 0.85 --enable-prefix-caching
```

## 怎麼確認有裝好
```bash
curl -s http://127.0.0.1:4000/v1/models
```

## 踩過的坑
- 一開始 tunnel 未開、金鑰變數名稱和設定檔不符，請求送不出去。
- 原本配對的 GPU 4、5 不可用，改用其他卡。
- 早期延遲與分流數字是 Mac 上的假後端，只驗證閘道邏輯，不能當 GPU 結果。
