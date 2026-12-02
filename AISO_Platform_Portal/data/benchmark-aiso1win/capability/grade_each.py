import sys, json, os, subprocess
out = sys.argv[1]; d = os.path.abspath(f'{out}/grade'); ev = os.path.abspath('evcache')
rows = [json.loads(l) for l in open(f'{d}/mbpp.jsonl')]
all_t = {json.loads(l)['task_id']: l for l in open('evcache/sub_MbppPlus-v0.2.0.jsonl')}
res = {}
for i, r in enumerate(rows):
    sd = f'{d}/each/{i}'; os.makedirs(sd, exist_ok=True)
    open(f'{sd}/s.jsonl', 'w').write(json.dumps(r) + '\n')
    open(f'{sd}/sub.jsonl','w').write(all_t[r['task_id']])
    cmd = ['docker', 'run', '--rm', '--network', 'none', '--memory', '3g', '--cpus', '2', '-e', 'MBPP_OVERRIDE_PATH=/work/sub.jsonl',
           '-v', f'{ev}:/root/.cache/evalplus', '-v', f'{sd}:/work', '-w', '/work', 'aiso-evalplus:0.3.1', 'python', '-m', 'evalplus.evaluate', '--dataset', 'mbpp', '--samples', 's.jsonl', '--i-just-wanna-run']
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=240); rc = p.returncode; txt = p.stdout + p.stderr
    except subprocess.TimeoutExpired:
        rc, txt = 124, ''
    # pass/fail from result file if produced
    status = 'fail'; f = f'{sd}/s_eval_results.json'
    if rc == 0 and os.path.exists(f):
        e = json.load(open(f))['eval'][r['task_id']][0]; status = e['plus_status']
    res[r['task_id']] = {'plus': status, 'rc': rc}
    print(i + 1, r['task_id'], status, rc, flush=True)
json.dump(res, open(f'{d}/mbpp_each.json', 'w'), indent=1)
n = sum(v['plus'] == 'pass' for v in res.values()); print('MBPP+ pass', n, '/', len(res))
