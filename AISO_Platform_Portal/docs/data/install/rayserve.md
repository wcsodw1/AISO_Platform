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

`app.py`（11/22 實際跑的版本）：
```python
"""Ray Serve POC on ONE GPU (GPU6): gateway + 2 models + autoscaling.

  client --HTTP--> Gateway(deployment) --handle--> LLM-nemotron (1..2 replicas, autoscale)
                                         \--handle--> LLM-qwen  (1 replica)
All replicas share the same physical GPU via fractional num_gpus.
"""
import time
import uuid

from ray import serve
from starlette.requests import Request
from starlette.responses import JSONResponse


class _Engine:
    """vLLM async engine wrapper (used inside each replica)."""

    def __init__(self, path: str, name: str, util: float, max_len: int):
        from vllm.engine.arg_utils import AsyncEngineArgs
        from vllm.v1.engine.async_llm import AsyncLLM

        self.name = name
        self.replica = serve.get_replica_context().replica_id.unique_id
        t0 = time.time()
        self.engine = AsyncLLM.from_engine_args(
            AsyncEngineArgs(model=path, served_model_name=name,
                            gpu_memory_utilization=util, max_model_len=max_len,
                            trust_remote_code=True)
        )
        print(f"[{name}/{self.replica}] engine ready in {time.time()-t0:.0f}s", flush=True)

    async def complete(self, prompt: str, max_tokens: int) -> dict:
        from vllm import SamplingParams

        t0 = time.time()
        text, ntok = "", 0
        async for out in self.engine.generate(
            prompt, SamplingParams(temperature=0.0, max_tokens=max_tokens), str(uuid.uuid4())
        ):
            text = out.outputs[0].text
            ntok = len(out.outputs[0].token_ids)
        dt = time.time() - t0
        return {"model": self.name, "replica": self.replica, "text": text,
                "tokens": ntok, "seconds": round(dt, 2)}


@serve.deployment(
    ray_actor_options={"num_gpus": 0.27},
    max_ongoing_requests=16,
    autoscaling_config={
        "min_replicas": 1, "max_replicas": 2,
        "target_ongoing_requests": 3,      # avg in-flight requests per replica
        "upscale_delay_s": 2, "downscale_delay_s": 20, "look_back_period_s": 3,
    },
)
class Nemotron(_Engine):
    def __init__(self):
        super().__init__("/models/nemotron-9b", "nemotron-9b", 0.25, 4096)


@serve.deployment(ray_actor_options={"num_gpus": 0.15}, max_ongoing_requests=16)
class Qwen(_Engine):
    def __init__(self):
        super().__init__("/work/models/qwen-1.5b", "qwen-1.5b", 0.13, 4096)


@serve.deployment
class Gateway:
    """The single HTTP entry. Picks the model deployment by the 'model' field."""

    def __init__(self, nemotron, qwen):
        self.models = {"nemotron-9b": nemotron, "qwen-1.5b": qwen}

    async def __call__(self, request: Request):
        body = await request.json()
        h = self.models.get(body.get("model"))
        if h is None:
            return JSONResponse({"error": f"unknown model; have {list(self.models)}"}, 404)
        return JSONResponse(await h.complete.remote(body["prompt"], int(body.get("max_tokens", 48))))


app = Gateway.bind(Nemotron.bind(), Qwen.bind())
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
