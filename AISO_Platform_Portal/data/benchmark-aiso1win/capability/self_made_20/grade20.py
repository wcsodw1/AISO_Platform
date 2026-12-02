import sys, json, re, os, subprocess, tempfile
out = sys.argv[1]
items = {x['id']: x for x in json.load(open('q20.json'))}
res = {}
for l in open(f'{out}/raw.jsonl'):
    r = json.loads(l); it = items[r['task_id']]; ok = False
    if it['kind'] == 'bugfix':
        b = re.findall(r"```(?:python|py)?\n(.*?)```", r['content'], re.S)
        if b:
            with tempfile.TemporaryDirectory(dir=os.path.abspath('.')) as d:
                open(d + '/solution.py', 'w').write(b[0]); open(d + '/test_t.py', 'w').write(it['test'])
                try:
                    p = subprocess.run(['docker', 'run', '--rm', '--network', 'none', '--memory', '1g', '--cpus', '1', '-v', f'{d}:/work', '-w', '/work', 'aiso-evalplus:0.3.1', 'python', 'test_t.py'], capture_output=True, text=True, timeout=90)
                    ok = p.returncode == 0
                except subprocess.TimeoutExpired:
                    ok = False
    else:
        c = r['content'].lower(); ok = all(a.lower() in c for a in it['answers'])
    res[r['task_id']] = {'kind': it['kind'], 'pass': ok, 'finish': r['finish'], 'seconds': r['seconds']}
json.dump(res, open(f'{out}/grade.json', 'w'), indent=1)
for k in ('bugfix', 'longdoc'):
    v = [x for x in res.values() if x['kind'] == k]; print(k, sum(x['pass'] for x in v), '/', len(v))
