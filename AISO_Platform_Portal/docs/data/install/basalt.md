# Basalt 安裝文件

## 機器與版本
- PRO6000 單卡，驅動 580.159.04（Blackwell）
- Basalt v0.7.3 Linux 版（MIT）；12/10 測 Gemma 用 v0.7.2
- 基底容器 `nvidia/cuda:13.0.0-runtime-ubuntu24.04`
- 模型為專用 `.basalt` 格式：Inkling 2 Mini NVFP4-MX8；Gemma 4 26B NVFP4-F8

## 安裝步驟
兩個版本分開記，指令只寫有紀錄的部分。

**A. v0.7.3（Inkling 2 Mini，常駐服務）**
- 下載 v0.7.3 壓縮檔與 Inkling 模型檔：無紀錄（機器上有 `basalt-v0.7.3-linux-x64.tar.gz` 與 `models/Inkling-2-Mini-NVFP4-MX8.basalt`，下載指令沒有留下）。
- 解壓後用下面的 Dockerfile 建映像（`basalt-inkling:0.7.3`）：
```dockerfile
FROM nvidia/cuda:13.0.0-runtime-ubuntu24.04
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip ca-certificates
WORKDIR /opt/basalt
COPY basalt-v0.7.3-linux-x64/ /opt/basalt/
RUN pip3 install --break-system-packages --no-cache-dir -r requirements.txt && chmod +x /opt/basalt/bin/*
ENTRYPOINT ["python3", "-m", "serve.server"]
```

**B. v0.7.2（12/10 Gemma 4 26B 基本測試）**
```bash
curl -sfL -o basalt.tar.gz https://github.com/jesdga95/basalt/releases/download/v0.7.2/basalt-v0.7.2-linux-x64.tar.gz
echo "2fea0afddfc95f6860628905c8001d6bb1e65e4514ff6e923c8cc241346aa04d  basalt.tar.gz" | sha256sum -c -
curl -sfL -o Gemma-4-26B-A4B-it-NVFP4-F8.basalt https://huggingface.co/jesdga/Gemma-4-Basalt/resolve/main/Gemma-4-26B-A4B-it-NVFP4-F8.basalt
echo "47b5c5a4fcabee663544a4a6b1f7551bfe780b4925b02b6f1cd0ff5ae8e2db9d  Gemma-4-26B-A4B-it-NVFP4-F8.basalt" | sha256sum -c -
```
v0.7.2 解壓後怎麼啟動：無紀錄（測試腳本直接呼叫，沒有獨立的啟動指令）。

## 啟動指令（A. v0.7.3）
`basalt_config.json`：
```json
{"version": 2, "models": [{"model": "models/Inkling-2-Mini-NVFP4-MX8.basalt", "alias": "inkling-2-mini-basalt", "gpu": 0, "kv": "fp8", "max-context": 262144, "fit-max-tokens": true}],
 "engine": {"resident-experts": true}, "server": {"host": "0.0.0.0", "port": 8080}}
```
```bash
docker compose up -d   # 啟動參數：--engine-bin /opt/basalt/bin/basalt --config /opt/basalt/basalt_config.json --max-running 2 --min-free-vram-mib 12288
```

## 怎麼確認有裝好
```bash
curl -s http://127.0.0.1:8080/v1/models
```
12/10 基本測試：單人 389 tok/s、5 題全對。

## 踩過的坑
- 模型只能用 `.basalt` 專用格式，不能直接用 GGUF，和 llama.cpp 不是同一基準。
