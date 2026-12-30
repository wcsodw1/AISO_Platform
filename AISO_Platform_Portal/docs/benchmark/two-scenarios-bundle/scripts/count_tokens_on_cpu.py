"""CPU token counter for the dry run (Mac): each model's own tokenizer.json + chat_template.jinja (from Hugging Face).
Same role as llama-server /apply-template + /tokenize; on the GPU machine the server's own counts are used."""
import json, os, re, datetime, jinja2
from tokenizers import Tokenizer
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tok")
DIRS = {"A": "google_gemma-4-26b-a4b-it", "B": "Qwen_Qwen3.6-35B-A3B", "C": "Qwen_Qwen3.8-27B"}
_cache = {}
def _load(m):
    if m not in _cache:
        d = os.path.join(D, DIRS[m]); cfg = json.load(open(os.path.join(d, "tokenizer_config.json")))
        env = jinja2.Environment(trim_blocks=True, lstrip_blocks=True, extensions=["jinja2.ext.loopcontrols"])
        env.filters["tojson"] = lambda x, indent=None, ensure_ascii=False, **k: json.dumps(x, ensure_ascii=ensure_ascii, indent=indent)
        def rex(msg): raise jinja2.TemplateError(msg)
        env.globals.update(raise_exception=rex, strftime_now=lambda f: datetime.date(2026, 12, 29).strftime(f))
        src = re.sub(r"\{%-?\s*(end)?generation\s*-?%\}", "", open(os.path.join(d, "chat_template.jinja")).read())
        tpl = env.from_string(src)
        bos = cfg.get("bos_token"); bos = bos.get("content") if isinstance(bos, dict) else bos
        _cache[m] = (Tokenizer.from_file(os.path.join(d, "tokenizer.json")), tpl, bos or "")
    return _cache[m]
def _norm(msgs):
    out = []
    for x in msgs:
        x = dict(x)
        if x.get("tool_calls"):
            x["tool_calls"] = [dict(tc, function=dict(tc["function"], arguments=json.loads(tc["function"]["arguments"])
                               if isinstance(tc["function"]["arguments"], str) else tc["function"]["arguments"])) for tc in x["tool_calls"]]
        out.append(x)
    return out
def render(m, msgs, tools=None):
    tk, tpl, bos = _load(m)
    return tpl.render(messages=_norm(msgs), tools=tools, add_generation_prompt=True, enable_thinking=False, bos_token=bos)
def ntok(m, msgs, tools=None):
    tk, _, _ = _load(m)
    return len(tk.encode(render(m, msgs, tools), add_special_tokens=False).ids)
def ntext(m, text):
    return len(_load(m)[0].encode(text, add_special_tokens=False).ids)
