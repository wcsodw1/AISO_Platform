# Ray Serve 安裝文件

## 機器與版本
- PRO6000（11/22 單卡 GPU 6 版；後續用 GPU 1＋6 重跑自動增減）
- 容器 `vllm/vllm-openai:v0.29.0`（內含 Ray）
- 模型：Nemotron、Qwen 各一（同一張卡用分數 GPU 分配）

## 安裝步驟
不另裝，直接用 vLLM 容器內的 Ray。程式兩支：
- `app.py`：入口 Gateway＋兩個模型部署；Nemotron 1–2 個副本自動增減（`num_gpus: 0.27`、`target_ongoing_requests: 3`），Qwen 1 個副本（`num_gpus: 0.15`）。
- `run.py`：
```python
import ray
from ray import serve
from app import app
ray.init(address="auto")
serve.start(http_options={"host": "0.0.0.0", "port": 8000})
serve.run(app, name="poc", route_prefix="/", blocking=False)
```

## 啟動指令
```bash
ray start --head
python3 run.py
```

## 怎麼確認有裝好
```bash
curl -s http://127.0.0.1:8000/
```
看 log 出現 `Started Serve` 與各副本 `engine ready`。自動增減（GPU 1＋6 重跑）：負載開始 15 秒後啟動第 2 個副本，106 秒後可用；停止 76 秒後縮回 1 個；8385 個請求 0 失敗。

## 踩過的坑
- 第一次第 2 個副本出現 CUDA 錯誤；關掉編譯快取後才正常。
- `look_back_period_s` 要大於 `metrics_interval_s`，否則會出警告（未來版本會報錯）。
