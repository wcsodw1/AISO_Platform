import sys, json, random, time, re, os, urllib.request
from evalplus.data import get_human_eval_plus, get_mbpp_plus
model, out = sys.argv[1], sys.argv[2]
SEED, NH, NM = 1202, 50, 30
h, m = get_human_eval_plus(), get_mbpp_plus()
rnd = random.Random(SEED)
hs = sorted(rnd.sample(sorted(h), NH)); ms = sorted(rnd.sample(sorted(m), NM))
tasks = [(k, h[k]['prompt']) for k in hs] + [(k, m[k]['prompt']) for k in ms]
json.dump({'seed': SEED, 'humaneval_plus': hs, 'mbpp_plus': ms}, open('selection.json', 'w'))
kw = {'gemma': {'enable_thinking': False}, 'inkling': {'reasoning_effort': 'none'}}[model]
os.makedirs(out, exist_ok=True)
done = {json.loads(l)['task_id'] for l in open(f'{out}/raw.jsonl')} if os.path.exists(f'{out}/raw.jsonl') else set()
for i, (tid, prompt) in enumerate(tasks):
    if tid in done: continue
    body = {'messages': [{'role': 'user', 'content': "Please provide a self-contained Python script that solves the following problem in a markdown code block:\n```\n" + prompt.strip() + "\n```"}],
            'temperature': 0, 'max_tokens': 2048, 'stream': False, 'chat_template_kwargs': kw}
    t0 = time.time()
    try:
        req = urllib.request.Request('http://localhost:18085/v1/chat/completions', json.dumps(body).encode(), {'Content-Type': 'application/json'})
        r = json.load(urllib.request.urlopen(req, timeout=600))
        msg = r['choices'][0]['message']
        rec = {'task_id': tid, 'content': msg.get('content') or '', 'reasoning': msg.get('reasoning_content') or '', 'finish': r['choices'][0]['finish_reason'], 'usage': r.get('usage'), 'seconds': round(time.time() - t0, 2), 'error': None}
    except Exception as e:
        rec = {'task_id': tid, 'content': '', 'reasoning': '', 'finish': 'error', 'usage': None, 'seconds': round(time.time() - t0, 2), 'error': str(e)}
    open(f'{out}/raw.jsonl', 'a').write(json.dumps(rec) + '\n')
    print(i + 1, len(tasks), tid, rec['finish'], rec['seconds'], len(rec['reasoning']), flush=True)
