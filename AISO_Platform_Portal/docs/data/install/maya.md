# Project Maya 安裝文件

## 機器與版本
- PRO6000 單卡（GPU 3），驅動 580，Blackwell（CUDA 架構 120）
- Project Maya v1.2.0（官方 mw00/project-maya，MIT）
- 編譯用容器 `lmsysorg/sglang:qwen38-27b`（主機不裝 CUDA 工具鏈）
- 模型：Inkling 2 Mini UD-Q4_K_XL（GGUF）

## 安裝步驟
```bash
git clone --depth 1 --branch v1.2.0 https://github.com/mw00/project-maya maya
hf download unsloth/Inkling-2-Mini-GGUF Inkling-2-Mini-UD-Q4_K_XL.gguf --local-dir models/inkling2mini
docker run --rm --user $(id -u):$(id -g) -e HOME=/tmp -v $PWD/maya:/w -w /w --entrypoint bash lmsysorg/sglang:qwen38-27b -c \
 'cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DMAYA_ENABLE_CUDA=ON -DMAYA_BUILD_TESTS=OFF -DCMAKE_CUDA_ARCHITECTURES=120 && cmake --build build --target maya-ik2 -j 32'
```
產生分詞器：
```bash
python3 tools/strata_tokenizer.py --gguf /m/Inkling-2-Mini-UD-Q4_K_XL.gguf --out /run_dir/ik2 --chat-template tools/ik2/chat_template.jinja
```

## 啟動指令
設定檔 `ik2-mini.json`：
```json
{"exe": "build/maya-ik2", "args": ["--model", "/m/Inkling-2-Mini-UD-Q4_K_XL.gguf", "--max-context", "8192"], "tokenizer": "/run_dir/ik2/tokenizer", "model_name": "inkling-2-mini"}
```
```bash
docker run -d --gpus device=3 --network none -v $PWD/maya:/w -v $PWD/models/inkling2mini:/m -v $PWD/maya_run:/run_dir -w /w \
  --entrypoint bash lmsysorg/sglang:qwen38-27b -c 'exec python3 serve/server.py --engine maya --config /run_dir/ik2-mini.json --port 8994'
```

## 怎麼確認有裝好
```bash
curl -s http://127.0.0.1:8994/v1/models
```
問「17 + 25」回 42；12/06 冒煙約 172–178 tok/s。

## 踩過的坑
- 支援清單沒有 Qwen3.6；Qwen4 引擎另有署名授權，先不用。
- 要從原始碼編譯，用容器內的 CUDA 工具鏈。
- 顯存比 llama.cpp 多用約 1.8 GiB。
