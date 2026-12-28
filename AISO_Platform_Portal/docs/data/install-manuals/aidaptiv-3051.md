# aiDAPTIV Middleware NXUNA305.1 Install Manual 安裝手冊

> 研發部 2026-12-24。依 12/23 實裝與 12/23–12/24 Muse 測試整理。可公開版本：不含 IP、主機路徑、序號、人名。
> 給誰看：要在一台 NVIDIA 機器上裝好 aiDAPTIV、能起服務並驗證的人。照順序做即可。

## 0. 一句話
只換 docker 映像檔就能升級：不重開機、不動驅動、只用 1 張 GPU。全程約 1 小時，下載約佔 15 分鐘。

## 1. 適用環境（實測過的組合）
| 項目 | 需求 | 實測值 |
|---|---|---|
| GPU | NVIDIA，單卡 96 GB 以上建議 | RTX PRO 6000 Blackwell 96 GB |
| 驅動／CUDA | 580 系列、CUDA 13.0 | 580.159.04、13.0 |
| OS | Ubuntu | Ubuntu 26.04 |
| Docker | docker＋NVIDIA container toolkit | docker 29.1.3 |
| 磁碟 | 映像檔約 24 GB；KV 用的 NVMe 依 SSD 大小（見第 6 節） | 資料碟 5.6 TB |
| 模型 | vLLM 支援的原始權重（safetensors） | Muse-Glimmer-1.5-30B BF16、Gemma 4 26B |

## 2. 不要做
- 原廠手冊 2.1.2「裝驅動＋重開機」：主機已有 580 系列驅動，不用做。
- 原廠手冊 2.2「wipefs／mkfs 重建磁碟」：會清掉資料碟上所有資料。
- 不用 `--gpus all`，只指定要用的那張卡。
- 停容器不可 `kill -9`；KV 還在寫，要用 `docker stop -t 90`。
- 不要刪舊版的 KV 資料夾和舊映像檔：回退要用。

## 3. 安裝前檢查（5 分鐘）
| # | 檢查 | 指令 | 通過條件 |
|---|---|---|---|
| 1 | 驅動版本 | `nvidia-smi --query-gpu=driver_version --format=csv,noheader` | 580.x |
| 2 | Docker 與 toolkit | `docker version; dpkg -l nvidia-container-toolkit` | 都有版本號 |
| 3 | 磁碟空間 | `df -h /var/lib/docker` | 剩 30 GB 以上 |
| 4 | 要用的卡是空的 | `nvidia-smi -i <GPU> --query-gpu=memory.used --format=csv,noheader` | 接近 0 MiB，且沒人在用 |
| 5 | 記錄回退依據 | `{ uname -r; nvidia-smi; docker images; lsblk; cat /etc/fstab; } > rollback.txt` | 檔案有內容 |

## 4. 安裝步驟（約 40 分鐘）
| # | 步驟 | 指令 | 通過條件 |
|---|---|---|---|
| 1 | 下載映像檔（約 6.2 GB，網址見原廠手冊 2.5 節） | `wget -c -O aiDAPTIV_NXUNA305.1.tar.gz <網址>` | 檔案大小和原廠一致 |
| 2 | 載入 | `docker load < aiDAPTIV_NXUNA305.1.tar.gz` | 出現 `aidaptiv:NXUNA305.1` |
| 3 | 確認新舊映像檔都在 | `docker images \| grep aidaptiv` | 兩個版本都在 |
| 4 | 建新的空 KV 資料夾 | `mkdir -p $KVDIR` | 資料夾是空的 |
| 5 | 用 1 張卡啟動容器 | 見第 5 節 | `docker ps` 看到容器 |
| 6 | 容器內補裝套件 | `sudo pip install --no-cache-dir -r /aiDAPTIV2/requirements-nvidia-cutlass.txt` | 裝好 cutlass 4.8.0 |
| 7 | 確認版本 | 容器內 `aidaptiv2 -v` | vNXUNA_305.1 |
| 8 | 存成可直接啟動的映像檔（選用） | `docker commit <容器名> aidaptiv:NXUNA305.1-ready` | 下次不用再補裝套件 |

## 5. 啟動容器與起服務
### 5.1 啟動容器（只用 1 張卡）
```bash
GPU=3
UUID=$(nvidia-smi -i $GPU --query-gpu=uuid --format=csv,noheader)
docker run -d --name aidaptiv3051-gpu$GPU \
  --gpus "\"device=$GPU\"" -e CUDA_VISIBLE_DEVICES="$UUID" -e PHISON_ZMQ_PORT=5550 \
  --ipc=host --privileged=true --ulimit memlock=-1 --ulimit stack=67108864 \
  -p 127.0.0.1:8085:8085 \
  -v $MODELS:/app:ro -v $KVDIR:/mnt/nvme0 -v /dev/mapper:/dev/mapper \
  aidaptiv:NXUNA305.1 sleep infinity
```
- `--privileged` 會讓容器看到所有卡，所以要用 UUID 鎖住 `CUDA_VISIBLE_DEVICES`。
- 兩張卡同時跑 aiDAPTIV：每張卡用不同的容器名、埠、`PHISON_ZMQ_PORT` 和 KV 資料夾。

### 5.2 起服務（容器內）
```bash
cd /aiDAPTIV2/script
VLLM_USE_V1=1 VLLM_WORKER_MULTIPROC_METHOD=spawn python3 vllm_api_server.py \
  --model /app/<模型資料夾> --nvme_path /mnt/nvme0 \
  --gpu-memory-utilization 0.9 --max-model-len 20000 --tensor-parallel-size 1 \
  --enable-chunked-prefill --enable-prefix-caching --disable-custom-all-reduce \
  --ssd-kv-offload-gb 500 --dram-kv-offload-gb 0 --no-resume-kv-cache --port 8085
```
| 參數 | 用法 |
|---|---|
| `--ssd-kv-offload-gb` | 要存多少題的 KV 就開多大，見第 6 節。實測 100 GB 不夠存 30 人 × 3 長度，改 500 GB 才全部讀回 |
| `--dram-kv-offload-gb` | 這版必須是 0 |
| `--no-resume-kv-cache` | 第一次問（冷）：啟動時會**清空**自己的 KV 資料夾 |
| `--resume-kv-cache` | 讀回（暖）：保留 KV 資料夾，重啟後同一份文件可直接讀回 |
| `--disable-kv-cache-offload` | 等同 aiDAPTIV 關，做對照組用 |
| Gemma 4 等滑動視窗模型 | 另加 `--no-disable-hybrid-kv-cache-manager` |
| 主機沒有 CUDA 工具 | 容器內裝 CUDA 13.0（原廠手冊 Note 2），或加 `-e VLLM_USE_FLASHINFER_SAMPLER=0` |

## 6. SSD 要開多大（研發部依實測估算）
- 只存輸入的 KV，不存輸出。SSD 分 4 組，每組可用約 98%。
- Muse-Glimmer-1.5-30B：100 GB ≈ 196 萬 tokens；500 GB ≈ 980 萬 tokens。
- 算法：要讀回的文件總 token 數 × 1.2（保留餘裕）< 容量。裝不下時會把舊的擠掉，讀回就變成重跑一次。
- 例：30 人 × (1K＋4K＋16K) 約 263 萬 tokens → 100 GB 不夠，500 GB 夠。

## 7. 驗證（10 分鐘）
| # | 驗證 | 怎麼看 | 通過條件 |
|---|---|---|---|
| 1 | 服務起來 | 伺服器 log | 出現「Phison warm-up successful」 |
| 2 | 回應正常 | `curl -s localhost:8085/v1/models` 後送 1 題 | HTTP 200、有回答 |
| 3 | SSD 有寫入 | `du -sh $KVDIR` | 送完題目後變大 |
| 4 | 讀回有命中 | 用 `--resume-kv-cache` 重啟，送同一題，看 `*_cache_hits.log` | `aiDAPTIVCache hit` 接近題目 token 數，首字明顯變快 |

## 8. 停止
```bash
docker stop -t 90 <容器名>   # 給 90 秒讓 KV 寫完，不可 kill -9
```

## 9. 回退
| # | 步驟 | 指令 |
|---|---|---|
| 1 | 停掉並移除新版容器 | `docker stop -t 90 <容器名> && docker rm <容器名>` |
| 2 | 用舊版映像檔啟動 | 第 5.1 節最後一行改成舊版映像檔名，KV 資料夾指回舊的 |
| 3 | 主機 | 驅動、核心、磁碟設定都沒動，不用回退 |

## 10. 常見問題
| 狀況 | 原因 | 解法 |
|---|---|---|
| 讀回命中 0 | SSD 太小，舊的被擠掉 | 加大 `--ssd-kv-offload-gb`（見第 6 節），冷暖整組重跑 |
| 重啟後讀不到上次的 KV | 用了 `--no-resume-kv-cache`，啟動時清空了 | 讀回要用 `--resume-kv-cache` |
| 容器看到所有 GPU | `--privileged` | 用 UUID 設 `CUDA_VISIBLE_DEVICES` |
| 啟動報 dram 參數錯 | `--dram-kv-offload-gb` 不是 0 | 改成 0 |
| 主機斷電中斷 | — | 關的資料可沿用；冷暖要整組重跑（冷啟動會清 SSD） |

## 11. 實測結果在哪
- 報告：stress-test-pro6000-3051.html（Muse，輸出 1024 與 256，關／冷／暖）。
- 結論一句：讀回同一份文件時首字快 35–96%，一張卡 16K 從 1 人變 15 人；第一次問（冷）比關慢 2–7%。
