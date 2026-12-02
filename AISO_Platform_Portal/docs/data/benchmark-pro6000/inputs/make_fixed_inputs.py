# Fixed benchmark inputs (David 2026-12-02): four lengths, each ONE fixed text from its OWN article (a different Vim 9.1 user-manual chapter),
# the same text in every request and every run. Each text is cut from the start of its chapter at a token boundary so that
# chat template + text + request = exactly 1K / 4K / 8K / 16K tokens with the Gemma 4 tokenizer.
import json, sys
from transformers import AutoTokenizer
src, out = sys.argv[1:3]
tok = AutoTokenizer.from_pretrained(src)
ASK = "Explain the text above in detail, section by section, as a long technical guide for a new user."
mark = "@@PASSAGE@@"
prompt = tok.apply_chat_template([{"role": "user", "content": mark + "\n\n" + ASK}], tokenize=False, add_generation_prompt=True)
pre, post = prompt.split(mark, 1)
P = tok(pre, add_special_tokens=False)["input_ids"]; S = tok(post, add_special_tokens=False)["input_ids"]
SRC = {1024: ("usr_01.txt", "About the manuals"), 4096: ("usr_02.txt", "The first steps in Vim"), 8192: ("usr_05.txt", "Set your settings"), 16384: ("usr_41.txt", "Write a Vim script")}
meta = {"tokenizer": "Gemma 4 (google/gemma-4-26B-A4B-it, HF tokenizer)", "request": ASK, "template_before": pre, "template_after": post,
        "template_tokens": len(P) + len(S), "source": "Vim 9.1 user manual (/usr/share/vim/vim91/doc), Vim license", "inputs": {}}
for n, (f, title) in SRC.items():
    text = open("/vimdoc/" + f, encoding="utf-8", errors="ignore").read()
    enc = tok(text, add_special_tokens=False, return_offsets_mapping=True)
    take = n - len(P) - len(S)
    assert len(enc["input_ids"]) >= take, (f, len(enc["input_ids"]), take)
    cut = enc["offset_mapping"][take - 1][1]
    passage = text[:cut]
    back = len(tok(passage, add_special_tokens=False)["input_ids"])
    full = len(tok(pre + passage + post, add_special_tokens=False)["input_ids"])
    name = f"input_{n // 1024}k.txt"
    open(f"{out}/{name}", "w", encoding="utf-8").write(passage)
    meta["inputs"][f"{n // 1024}K"] = {"file": name, "nominal_tokens": n, "text_tokens": back, "prompt_tokens": full, "chars": len(passage),
                                       "source_file": f, "source_title": f"Vim user manual, {f[:-4]}: {title}", "chapter_tokens": len(enc["input_ids"])}
    print(n, f, "take", take, "text tokens", back, "full prompt", full, "chars", len(passage))
json.dump(meta, open(f"{out}/inputs.json", "w"), ensure_ascii=False, indent=1)
