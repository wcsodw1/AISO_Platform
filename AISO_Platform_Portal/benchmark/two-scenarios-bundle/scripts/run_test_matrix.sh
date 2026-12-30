#!/bin/bash
# Step 3 (the test machine). POC retest v5 matrix. On every card in GPUS: models A B C side by side, llama.cpp b12887,
# run natively with LD_LIBRARY_PATH (no docker). Each model server is bound to the CPU socket of its card
# (numactl --cpunodebind/--membind = the card's NUMA node from /sys; fallback GPU 0-3 -> 0, 4-7 -> 1 on the test machine).
# For each cell: start the servers once (flags from run_one_test_cell.py plan; cache flag by the cell's cache rule), write
# <out>/<cell>/env.json (host, driver, engine, flags, model sha256, GPU UUID, model / KV / compute buffer per server),
# then run ROUNDS rounds without restarting. Checkpoint: a round with DONE is never run again; a cell whose rounds
# are all DONE is skipped without starting servers -> after a stop, run the same command again to go on.
# A card that someone else uses is never touched: checked before the start and before every cell.
# Stops ONLY our own llama-server processes (pid files in <out>/pids/g<GPUS>/). Stop rules: load failure (OOM / config),
# refused request or error (rc 4), cache rule broken (rc 5) -> stop this process; shortage (rc 3) -> stop this cell.
# Several processes (one per card or card group) may share one OUT, so that used_files.txt is shared (run_one_test_cell.py
# locks it with fcntl). Each process has its own pids/g<GPUS>/, progress_g<GPUS>.json, matrix_g<GPUS>.log; the
# combined progress.json is rebuilt from all progress_g*.json under a lock. A cell is CLAIMED by one process
# (atomic mkdir <cell>/.owner); the others skip it -> give all 8 single-card processes the same cell list and they
# share the work. A dead owner's claim is taken over on the next start. @c cells need 8 GPUs and are skipped otherwise.
# usage: RUN_ID=drv580196_cu1331 GPUS=1 run_test_matrix.sh A0@np1 B0@np1 A1@np1 ...
#        RUN_ID=drv580196_cu1331 GPUS=0,1,2,3,4,5,6,7 run_test_matrix.sh C-100@c100 C-100@c8 ...
set -u
D=$(cd "$(dirname "$0")" && pwd)
ENGINE=${ENGINE:-llama-b12887-cu1331}; E=${ENGINE_DIR:-./engines}/$ENGINE; MD=${MODELS_DIR:-./models}; ROUNDS=${ROUNDS:-3}
DRV=$(nvidia-smi --query-gpu=driver_version --format=csv,noheader | head -1)
RUN_ID=${RUN_ID:-drv${DRV//./}_${ENGINE#llama-b12887-}}; export RUN_ID
OUT=${OUT:-$D/out/$RUN_ID}; GT=g$(echo ${GPUS:-1} | tr ',' '_'); PD=$OUT/pids/$GT; mkdir -p $PD $OUT/srvlog
ME="$GT $$ $(hostname)"
export LD_LIBRARY_PATH=$E/bin:$E/cuda13:$E/cuda
declare -A G=([A]=gemma-4-26b-a4b-it/google_gemma-4-26B-A4B-it-Q4_K_M.gguf [B]=qwen3.6-35b-a3b/Qwen3.6-35B-A3B-UD-Q4_K_M.gguf [C]=qwen3.8-27b/Qwen3.8-27B-UD-Q4_K_M.gguf
                [D]=${INKLING_GGUF:-inkling-2-mini/Inkling-2-Mini-UD-Q4_K_M.gguf})     # D = Inkling 2 Mini, one-model cells only (12/30)
declare -A IDX=([A]=1 [B]=2 [C]=3 [D]=4)
GL=$(echo ${GPUS:-1} | tr ',' ' ')
CELLS=("$@"); TOTAL=$(( ${#CELLS[@]} * ROUNDS )); STEP=0
PORT_BASE=${PORT_BASE:-18100}; port() { echo $((PORT_BASE + 10 * $1 + ${IDX[$2]})); }
prog() { echo "{\"run_id\":\"$RUN_ID\",\"step\":$STEP,\"of\":$TOTAL,\"cell\":\"$1\",\"gpus\":\"${GPUS:-1}\",\"time\":\"$(date '+%F %T')\",\"state\":\"$2\"}" > $OUT/progress_$GT.json.tmp && mv $OUT/progress_$GT.json.tmp $OUT/progress_$GT.json
  # combined view for the platform: every group's line, plus step/of summed (rebuilt under a lock)
  ( flock 9; python3 - "$OUT" <<'PY'
import json, glob, os, sys
o = sys.argv[1]; g = []
for p in sorted(glob.glob(os.path.join(o, "progress_g*.json"))):
    try: g.append(json.load(open(p)))
    except Exception: pass
if g:
    last = max(g, key=lambda x: x["time"])
    c = dict(last, step=sum(x["step"] for x in g), of=sum(x["of"] for x in g), groups=g)
    json.dump(c, open(os.path.join(o, "progress.json.tmp"), "w"), ensure_ascii=False); os.replace(os.path.join(o, "progress.json.tmp"), os.path.join(o, "progress.json"))
PY
  ) 9>$OUT/.progress.lock; }
log() { echo "$(date '+%F %T') [$GT] $*" | tee -a $OUT/matrix_$GT.log; }
ours() { cat $PD/*.pid 2>/dev/null; }
# claim a cell for this process: atomic mkdir; a claim whose process is gone (or is this same group restarting) is taken over
claim() { local c=$1 o pid; mkdir -p $OUT/$c
  if mkdir $OUT/$c/.owner 2>/dev/null; then echo "$ME" > $OUT/$c/.owner/who; return 0; fi
  o=$(cat $OUT/$c/.owner/who 2>/dev/null); pid=$(echo $o | awk '{print $2}')
  if [ "$(echo $o | awk '{print $1}')" = $GT ] || ! kill -0 ${pid:-0} 2>/dev/null; then echo "$ME" > $OUT/$c/.owner/who; return 0; fi
  return 1; }
# fatal stop for EVERY process on this OUT: load fail, error (rc 4), cache rule (rc 5). Remove $OUT/STOP by hand after checking.
fatal() { echo "$(date '+%F %T') [$GT] $*" >> $OUT/STOP; log "FATAL: $* -> wrote $OUT/STOP, all processes stop"; prog ${CELL:-none} "stopped: $*"; exit 1; }
stopcheck() { if [ -f $OUT/STOP ]; then log "STOP file present ($(tail -1 $OUT/STOP)) -> exit"; prog ${CELL:-none} "stopped: STOP file"; exit 1; fi; }
unclaim() { [ "$(cat $OUT/$1/.owner/who 2>/dev/null)" = "$ME" ] && rm -rf $OUT/$1/.owner; }
uuid() { nvidia-smi -i $1 --query-gpu=uuid --format=csv,noheader; }
numa() { local b n; b=$(nvidia-smi -i $1 --query-gpu=pci.bus_id --format=csv,noheader | tr 'A-F' 'a-f')
  n=$(cat /sys/bus/pci/devices/${b#0000}/numa_node 2>/dev/null || cat /sys/bus/pci/devices/${b:4}/numa_node 2>/dev/null)
  if [ -n "$n" ] && [ "$n" -ge 0 ] 2>/dev/null; then echo $n; else echo $(( $1 < 4 ? 0 : 1 )); fi; }
# busy = a compute process on the card that is not ours and not the desktop, or > 500 MiB used while none of ours run
busy() {
  local g=$1 u; u=$(uuid $g)
  nvidia-smi --query-compute-apps=gpu_uuid,pid,process_name --format=csv,noheader | grep "$u" | grep -vE "gnome|Xorg|Xwayland" |
    awk -F', ' '{print $2}' | grep -vxF -f <(ours; echo none) | grep -q . && return 0
  [ -z "$(ours)" ] && [ "$(nvidia-smi -i $g --query-gpu=memory.used --format=csv,noheader,nounits)" -gt 500 ] && return 0
  return 1
}
# stop our servers with SIGINT (graceful: llama.cpp prints its memory breakdown model / context / compute at exit),
# wait up to 30 s, then TERM; then read the breakdown of the cell into <cell>/memory_breakdown.json
LASTCELL=""
stopall() {
  local p; for f in $PD/*.pid; do [ -f "$f" ] && kill -INT $(cat $f) 2>/dev/null; done
  for i in $(seq 1 30); do p=""; for f in $PD/*.pid; do [ -f "$f" ] && kill -0 $(cat $f) 2>/dev/null && p=1; done; [ -z "$p" ] && break; sleep 1; done
  for f in $PD/*.pid; do [ -f "$f" ] && kill $(cat $f) 2>/dev/null; rm -f "$f"; done; sleep 3
  [ -n "$LASTCELL" ] && python3 $D/record_test_environment.py --breakdown "$OUT" "$LASTCELL" >/dev/null 2>&1; LASTCELL=""
}
CURCELL=""
trap 'stopall; [ -n "$CURCELL" ] && unclaim $CURCELL' EXIT
command -v numactl >/dev/null && NUMACTL=1 || NUMACTL=0
# model sha256 once per run (4/4 checked 12/29 in the run log
( flock 8; [ -s $OUT/model_sha256.txt ] || (cd $MD && sha256sum $(for m in A B C D; do [ -f "${G[$m]}" ] && echo ${G[$m]}; done) > $OUT/model_sha256.txt.tmp && mv $OUT/model_sha256.txt.tmp $OUT/model_sha256.txt) ) 8>$OUT/.sha.lock
msha() { awk -v f="${G[$1]}" '$2==f{print $1}' $OUT/model_sha256.txt; }

stopcheck
for g in $GL; do if busy $g; then log "NOT STARTED: GPU $g in use by someone else"; prog none "not started: GPU $g busy"; exit 1; fi; done
log "run $RUN_ID engine $ENGINE driver $DRV numactl=$NUMACTL cells ${CELLS[*]} on GPUs $GL"
for CELL in "${CELLS[@]}"; do
  stopcheck
  ndone=0; for R in $(seq 1 $ROUNDS); do [ -f $OUT/$CELL/round$R/DONE ] && ndone=$((ndone+1)); done
  if [ $ndone = $ROUNDS ]; then log "$CELL: all $ROUNDS rounds DONE, skipped"; STEP=$((STEP+ROUNDS)); continue; fi
  if [[ $CELL == *@c* || $CELL == *-8gpu-* ]] && [ $(echo $GL | wc -w) -lt 8 ]; then log "$CELL: 8-card cell, this process has GPUs $GL -> skipped"; STEP=$((STEP+ROUNDS)); continue; fi
  if ! claim $CELL; then log "$CELL: taken by $(cat $OUT/$CELL/.owner/who 2>/dev/null) -> skipped"; STEP=$((STEP+ROUNDS)); continue; fi
  CURCELL=$CELL
  stopall
  for g in $GL; do if busy $g; then log "STOPPED before $CELL: GPU $g taken by someone else"; prog $CELL "stopped: GPU $g busy"; exit 1; fi; done
  PLAN=$(GPUS=${GPUS:-1} python3 $D/run_one_test_cell.py plan $CELL) || { log "$CELL: plan refused"; exit 1; }
  CACHE="--no-cache-prompt"; [ "$(echo "$PLAN" | awk '$1=="cache"{print $2}')" = on ] && CACHE=""
  declare -A NPAR=() CTX=()
  while read m n c; do NPAR[$m]=$n; CTX[$m]=$c; done < <(echo "$PLAN" | grep -v '^cache')
  MS=$(echo "$PLAN" | grep -v '^cache' | awk '{print $1}' | tr '\n' ' ')      # the models of this cell: "A B C", or one (12/30)
  for m in $MS; do [ -f "$MD/${G[$m]}" ] || fatal "$CELL: model file of $m not found (${G[$m]})"; done
  mkdir -p $OUT/$CELL
  for g in $GL; do nn=$(numa $g); echo $nn > $OUT/$CELL/numa_g${g}.txt; for m in $MS; do
    FL="--n-gpu-layers 999 --parallel ${NPAR[$m]} --ctx-size ${CTX[$m]} --kv-unified --batch-size 1024 --ubatch-size 512 --cache-type-k f16 --cache-type-v f16 --flash-attn on $CACHE --cache-ram 0 --no-context-shift --cont-batching --no-warmup --jinja --metrics"
    PRE=""; [ $NUMACTL = 1 ] && PRE="numactl --cpunodebind=$nn --membind=$nn"
    CUDA_VISIBLE_DEVICES=$g nohup $PRE $E/bin/llama-server --model $MD/${G[$m]} --alias m --host 127.0.0.1 --port $(port $g $m) $FL \
      > $OUT/srvlog/${CELL}_g${g}_$m.log 2>&1 &
    echo $! > $PD/g${g}_$m.pid; echo "$PRE $FL" > $OUT/$CELL/flags_g${g}_$m.txt; LASTCELL=$CELL
  done; done
  N=$(( $(echo $GL | wc -w) * $(echo $MS | wc -w) ))
  for i in $(seq 1 150); do ok=0; for g in $GL; do for m in $MS; do curl -s -m 2 localhost:$(port $g $m)/health | grep -q ok && ok=$((ok+1)); done; done; [ $ok = $N ] && break; sleep 3; done
  if [ $ok != $N ]; then
    grep -hiE "out of memory|error|failed" $OUT/srvlog/${CELL}_*.log | tail -5 >> $OUT/matrix_$GT.log
    fatal "$CELL LOAD_FAIL ($ok/$N up, OOM / config)"
  fi
  GLS="$GL" MODELS="$MS" NPS="$(for m in $MS; do printf '%s ' ${NPAR[$m]}; done)" CXS="$(for m in $MS; do printf '%s ' ${CTX[$m]}; done)" \
    SHA="$(for m in $MS; do printf '%s,' "$(msha $m)"; done)" \
    python3 $D/record_test_environment.py "$OUT" "$CELL" "$RUN_ID" "$ENGINE" "$DRV" || fatal "$CELL env.json failed"
  log "$CELL loaded: $(python3 -c "import json;e=json.load(open('$OUT/$CELL/env.json'));print(e['load_mib_total'])")"
  for R in $(seq 1 $ROUNDS); do
    STEP=$((STEP+1)); stopcheck
    if [ -f $OUT/$CELL/round$R/DONE ]; then log "$CELL r$R DONE, skipped"; continue; fi
    prog $CELL "running round $R"
    GPUS=${GPUS:-1} python3 $D/run_one_test_cell.py run $CELL $R $OUT >> $OUT/matrix_$GT.log 2>&1; rc=$?
    log "$CELL r$R rc=$rc mem_mib=$(nvidia-smi --query-gpu=index,memory.used --format=csv,noheader,nounits | tr '\n' ' ')"
    L1=$(python3 $D/summarize_results.py $OUT --line $CELL $R 2>/dev/null); ( flock 7; echo "[$GT] $L1" >> $OUT/lines.txt ) 7>$OUT/.lines.lock
    if [ $rc = 3 ]; then log "$CELL: input files ran out (shortage), stop this cell"; break; fi
    if [ $rc = 4 ]; then fatal "$CELL r$R refused / error (rc 4)"; fi
    if [ $rc = 5 ]; then fatal "$CELL r$R cache rule broken (rc 5, 作廢)"; fi
    if [ $rc != 0 ]; then fatal "$CELL r$R exit code $rc"; fi
  done
  stopall; CURCELL=""      # the claim stays (cell finished or short); DONE files decide what is left
done
stopall; prog done finished; log "ALL DONE"
