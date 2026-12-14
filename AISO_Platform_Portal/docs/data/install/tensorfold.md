# TensorFold 安裝文件

## 機器與版本
- PRO6000 單卡（GPU 3），驅動 580（需求 R580 以上）
- TensorFold v1.3.10 官方 Linux 執行檔（ashhart/TensorFold，Apache 2.0；網路上同名複本很多，認明此來源）
- 模型：Qwen3.6-35B-A3B MLX 4-bit（含 MTP）

## 安裝步驟
```bash
V=1.3.10; F=tensorfold-$V-linux-x86_64.tar.gz; B=https://github.com/ashhart/TensorFold/releases/download/v$V
curl -fsSLO $B/$F; curl -fsSLO $B/$F.sha256; sha256sum -c $F.sha256; tar -xzf $F
hf download TensorFold/Qwen3.6-35B-A3B-MLX-4bit-MTP --revision 81169a9bc511a27c1b4eedb77a2cd98ced431847 --local-dir models/qwen36-mlx4
```

## 啟動指令
```bash
docker run -d --gpus device=3 --network none -v $PWD/tensorfold-1.3.10-linux-x86_64:/tf:ro -v $PWD/models/qwen36-mlx4:/m:ro \
  --entrypoint /tf/bin/tensorfold-native lmsysorg/sglang:qwen38-27b \
  serve /m --host 127.0.0.1 --port 8995 --no-update-check --backend cuda --context 8192
```

## 怎麼確認有裝好
```bash
curl -s http://127.0.0.1:8995/v1/models
```
問「17 + 25」回 42；12/06 冒煙約 181 tok/s。

## 踩過的坑
- 量化格式和 llama.cpp 不同（MLX 4-bit 對 GGUF），速度比較要註明。
- 加 `--no-update-check`，離線容器才不會卡住。
