# LMCache 安裝文件

## 機器與版本
- PRO6000 單卡（GPU 3），驅動 580
- 容器 `lmcache/vllm-openai:latest`（vLLM＋LMCache）
- 模型：Gemma 4 26B A4B BF16

## 安裝步驟
```bash
docker pull lmcache/vllm-openai:latest
```

## 啟動指令
先起 LMCache 伺服器，再起 vLLM：
```bash
lmcache server --l1-size-gb 80 --eviction-policy LRU
vllm serve /model --served-model-name gemma --max-model-len 20000 --gpu-memory-utilization 0.75 \
  --port 8000 --enable-prefix-caching \
  --kv-transfer-config '{"kv_connector": "LMCacheMPConnector", "kv_role": "kv_both"}'
```
（容器內執行，路徑 `/opt/venv/bin/`；12/08 用 `docker run --gpus '"device=3"' --network none --shm-size 16g` 包起來）

## 怎麼確認有裝好
```bash
curl -s http://127.0.0.1:8000/v1/models
```
同一段長文重送兩次，第二次首字明顯變短（12/06：0.37→0.13 秒）。

## 踩過的坑
- LMCache 伺服器要先起，約等 40 秒再起 vLLM。
- 文件換順序後第一次重用率 0%（只認相同開頭）。
- 記憶體配額要大於會回頭讀的文件總量，否則被淘汰。
