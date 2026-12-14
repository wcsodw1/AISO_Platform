# NVIDIA Dynamo 安裝文件

## 機器與版本
- PRO6000 兩張卡（GPU 2、3），驅動 580
- 自建容器 `aiso/dynamo-poc:1.7.1` = `vllm/vllm-openai:v0.29.0` + `ai-dynamo==1.7.1`
- 模型：Gemma 4 26B A4B BF16

## 安裝步驟
Dockerfile：
```dockerfile
FROM vllm/vllm-openai:v0.29.0
RUN pip install --no-cache-dir ai-dynamo==1.7.1
```
```bash
docker build -t aiso/dynamo-poc:1.7.1 .
```

## 啟動指令
每張卡一個 worker，再起前端（路由）：
```bash
python3 -m dynamo.vllm --model /model --served-model-name gemma --max-model-len 20000 \
  --gpu-memory-utilization 0.85 --enable-prefix-caching \
  --kv-events-config '{"enable_kv_cache_events": true, "publisher": "zmq", "topic": "kv-events", "endpoint": "tcp://*:20700"}'
# 第二張卡同上，endpoint 改 tcp://*:20701
python3 -m dynamo.frontend --http-port 8000 --router-mode kv    # 對照：--router-mode round-robin
```

## 怎麼確認有裝好
```bash
curl -s http://127.0.0.1:8000/v1/models
```
同一段長文重送，路由會送到已讀過的那張卡（12/05：首字平均 116→78 ms）。

## 踩過的坑
- 不支援 llama.cpp，只能用 vLLM／SGLang，所以不能和 llama.cpp Q4_K_M 基準比。
- 四個以上同時請求時看不出快取路由的差異。
