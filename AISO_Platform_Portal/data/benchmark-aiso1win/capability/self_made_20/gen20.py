import sys, json, time, os, urllib.request
model, out = sys.argv[1], sys.argv[2]
items = json.load(open('q20.json'))
kw = {'gemma': {'enable_thinking': False}, 'inkling': {'reasoning_effort': 'none'}}[model]
os.makedirs(out, exist_ok=True)
done = {json.loads(l)['task_id'] for l in open(f'{out}/raw.jsonl')} if os.path.exists(f'{out}/raw.jsonl') else set()
for i, it in enumerate(items):
    if it['id'] in done: continue
    body = {'messages': [{'role': 'user', 'content': it['prompt']}], 'temperature': 0, 'max_tokens': 2048, 'stream': False, 'chat_template_kwargs': kw}
    t0 = time.time()
    try:
        req = urllib.request.Request('http://localhost:18085/v1/chat/completions', json.dumps(body).encode(), {'Content-Type': 'application/json'})
        r = json.load(urllib.request.urlopen(req, timeout=600)); m = r['choices'][0]['message']
        rec = {'task_id': it['id'], 'content': m.get('content') or '', 'reasoning': m.get('reasoning_content') or '', 'finish': r['choices'][0]['finish_reason'], 'usage': r.get('usage'), 'seconds': round(time.time() - t0, 2), 'error': None}
    except Exception as e:
        rec = {'task_id': it['id'], 'content': '', 'reasoning': '', 'finish': 'error', 'usage': None, 'seconds': round(time.time() - t0, 2), 'error': str(e)}
    open(f'{out}/raw.jsonl', 'a').write(json.dumps(rec) + '\n')
    print(i + 1, len(items), it['id'], rec['finish'], rec['seconds'], flush=True)
