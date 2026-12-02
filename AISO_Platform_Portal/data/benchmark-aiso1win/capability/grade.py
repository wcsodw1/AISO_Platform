import sys, json, re, os, subprocess, glob
out = sys.argv[1]
sel = json.load(open('selection.json'))
recs = [json.loads(l) for l in open(f'{out}/raw.jsonl')]
def code(c):
    b = re.findall(r"```(?:python|py)?\n(.*?)```", c, re.S)
    return (b[0] if b else c).strip()
os.makedirs(f'{out}/grade', exist_ok=True)
for ds, key, ids in (('humaneval', 'HumanEval', sel['humaneval_plus']), ('mbpp', 'Mbpp', sel['mbpp_plus'])):
    rows = [{'task_id': r['task_id'], 'solution': code(r['content'])} for r in recs if r['task_id'] in ids]
    with open(f'{out}/grade/{ds}.jsonl', 'w') as f:
        for r in rows: f.write(json.dumps(r) + '\n')
    json.dump(ids, open(f'{out}/grade/{ds}_ids.json', 'w'))
    d = os.path.abspath(f'{out}/grade')
    cmd = ['docker', 'run', '--rm', '--network', 'none', '--memory', '4g', '-e', f'{ds.upper()}_OVERRIDE_PATH=/root/.cache/evalplus/sub_'+('HumanEvalPlus-v0.1.10.jsonl' if ds=='humaneval' else 'MbppPlus-v0.2.0.jsonl'), '--cpus', '2', '-v', f'{os.path.abspath("evcache")}:/root/.cache/evalplus', '-v', f'{d}:/work', '-w', '/work', 'aiso-evalplus:0.3.1',
           'python', '-m', 'evalplus.evaluate', '--dataset', ds, '--samples', f'{ds}.jsonl', '--i-just-wanna-run', '--parallel', '2']
    p = subprocess.run(cmd, capture_output=True, text=True)
    open(f'{d}/{ds}_eval.log', 'w').write(p.stdout + p.stderr)
    print(ds, p.returncode, (p.stdout + p.stderr)[-600:])
