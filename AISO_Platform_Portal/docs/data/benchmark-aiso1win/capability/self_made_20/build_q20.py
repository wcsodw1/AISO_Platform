import json, re, subprocess, tempfile, os, textwrap
B = []  # bug-fix tasks: (id, buggy, fixed, test)
def T(i, buggy, fixed, test): B.append(dict(id=i, buggy=textwrap.dedent(buggy).strip()+"\n", fixed=textwrap.dedent(fixed).strip()+"\n", test=textwrap.dedent(test).strip()+"\n"))

T("bug01_binary_search", """
def binary_search(items, target):
    lo, hi = 0, len(items) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
""", """
def binary_search(items, target):
    lo, hi = 0, len(items) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
""", """
from solution import binary_search
assert binary_search([1,3,5,7,9], 9) == 4
assert binary_search([1,3,5,7,9], 1) == 0
assert binary_search([4], 4) == 0
assert binary_search([1,3,5], 4) == -1
assert binary_search([], 1) == -1
""")

T("bug02_mutable_default", """
def add_tag(tag, tags=[]):
    tags.append(tag)
    return tags
""", """
def add_tag(tag, tags=None):
    if tags is None:
        tags = []
    tags.append(tag)
    return tags
""", """
from solution import add_tag
assert add_tag("a") == ["a"]
assert add_tag("b") == ["b"]
x = ["z"]
assert add_tag("c", x) == ["z", "c"]
""")

T("bug03_dedupe_order", """
def dedupe(seq):
    return list(set(seq))
""", """
def dedupe(seq):
    seen = set()
    out = []
    for x in seq:
        if x not in seen:
            seen.add(x)
            out.append(x)
    return out
""", """
from solution import dedupe
assert dedupe([3,1,3,2,1]) == [3,1,2]
assert dedupe([]) == []
assert dedupe(["b","a","b"]) == ["b","a"]
""")

T("bug04_average", """
def average(nums):
    if not nums:
        return 0
    return sum(nums) // len(nums)
""", """
def average(nums):
    if not nums:
        return 0
    return sum(nums) / len(nums)
""", """
from solution import average
assert average([1,2]) == 1.5
assert average([]) == 0
assert average([4,4,4]) == 4
assert abs(average([1,2,2]) - 5/3) < 1e-9
""")

T("bug05_lru", """
from collections import OrderedDict

class LRU:
    def __init__(self, capacity):
        self.capacity = capacity
        self.data = OrderedDict()

    def get(self, key):
        if key not in self.data:
            return None
        return self.data[key]

    def put(self, key, value):
        if key in self.data:
            self.data.move_to_end(key)
        self.data[key] = value
        if len(self.data) > self.capacity:
            self.data.popitem(last=False)
""", """
from collections import OrderedDict

class LRU:
    def __init__(self, capacity):
        self.capacity = capacity
        self.data = OrderedDict()

    def get(self, key):
        if key not in self.data:
            return None
        self.data.move_to_end(key)
        return self.data[key]

    def put(self, key, value):
        if key in self.data:
            self.data.move_to_end(key)
        self.data[key] = value
        if len(self.data) > self.capacity:
            self.data.popitem(last=False)
""", """
from solution import LRU
c = LRU(2)
c.put("a", 1); c.put("b", 2)
assert c.get("a") == 1
c.put("c", 3)
assert c.get("b") is None
assert c.get("a") == 1 and c.get("c") == 3
""")

T("bug06_csv_quotes", """
def split_csv_line(line):
    fields, cur, inq = [], "", False
    for ch in line:
        if ch == '"':
            cur += ch
        elif ch == "," and not inq:
            fields.append(cur)
            cur = ""
        else:
            cur += ch
    fields.append(cur)
    return fields
""", """
def split_csv_line(line):
    fields, cur, inq = [], "", False
    for ch in line:
        if ch == '"':
            inq = not inq
        elif ch == "," and not inq:
            fields.append(cur)
            cur = ""
        else:
            cur += ch
    fields.append(cur)
    return fields
""", """
from solution import split_csv_line
assert split_csv_line('a,b,c') == ['a','b','c']
assert split_csv_line('a,"b,c",d') == ['a','b,c','d']
assert split_csv_line('"x",y') == ['x','y']
assert split_csv_line('') == ['']
""")

T("bug07_merge_intervals", """
def merge_intervals(iv):
    out = []
    for s, e in iv:
        if out and s < out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
""", """
def merge_intervals(iv):
    out = []
    for s, e in sorted(iv):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
""", """
from solution import merge_intervals
assert merge_intervals([[5,6],[1,3],[2,4]]) == [[1,4],[5,6]]
assert merge_intervals([[1,2],[2,3]]) == [[1,3]]
assert merge_intervals([]) == []
assert merge_intervals([[1,10],[2,3]]) == [[1,10]]
""")

T("bug08_flatten", """
def flatten(x):
    out = []
    for item in x:
        if isinstance(item, (list, tuple)) or hasattr(item, "__iter__"):
            out.extend(flatten(item))
        else:
            out.append(item)
    return out
""", """
def flatten(x):
    out = []
    for item in x:
        if isinstance(item, (list, tuple)):
            out.extend(flatten(item))
        else:
            out.append(item)
    return out
""", """
from solution import flatten
assert flatten([1,[2,[3,4]],5]) == [1,2,3,4,5]
assert flatten(["ab",["cd"]]) == ["ab","cd"]
assert flatten([]) == []
assert flatten([(1,2),[3]]) == [1,2,3]
""")

T("bug09_word_freq", """
def word_freq(text):
    freq = {}
    for w in text.split():
        freq[w] = freq.get(w, 0) + 1
    return freq
""", """
import re

def word_freq(text):
    freq = {}
    for w in re.findall(r"[a-z0-9']+", text.lower()):
        freq[w] = freq.get(w, 0) + 1
    return freq
""", """
from solution import word_freq
assert word_freq("The cat. the CAT, a dog!") == {"the":2,"cat":2,"a":1,"dog":1}
assert word_freq("") == {}
assert word_freq("it's it's") == {"it's":2}
""")

T("bug10_rate_limit", """
class RateLimiter:
    def __init__(self, limit, window):
        self.limit, self.window, self.hits = limit, window, []

    def allow(self, now):
        self.hits = [t for t in self.hits if now - t < self.window]
        if len(self.hits) > self.limit:
            return False
        self.hits.append(now)
        return True
""", """
class RateLimiter:
    def __init__(self, limit, window):
        self.limit, self.window, self.hits = limit, window, []

    def allow(self, now):
        self.hits = [t for t in self.hits if now - t < self.window]
        if len(self.hits) >= self.limit:
            return False
        self.hits.append(now)
        return True
""", """
from solution import RateLimiter
r = RateLimiter(2, 10)
assert r.allow(0) and r.allow(1)
assert not r.allow(2)
assert r.allow(10.5)
""")

T("bug11_transpose", """
def transpose(m):
    if not m:
        return []
    n = len(m)
    return [[m[i][j] for i in range(n)] for j in range(n)]
""", """
def transpose(m):
    if not m:
        return []
    return [[m[i][j] for i in range(len(m))] for j in range(len(m[0]))]
""", """
from solution import transpose
assert transpose([[1,2,3],[4,5,6]]) == [[1,4],[2,5],[3,6]]
assert transpose([[1,2],[3,4]]) == [[1,3],[2,4]]
assert transpose([]) == []
assert transpose([[1],[2],[3]]) == [[1,2,3]]
""")

T("bug12_business_days", """
from datetime import date, timedelta

def business_days(start, end):
    n, d = 0, start
    while d < end:
        if d.weekday() < 5:
            n += 1
        d += timedelta(days=1)
    return n
""", """
from datetime import date, timedelta

def business_days(start, end):
    n, d = 0, start
    while d <= end:
        if d.weekday() < 5:
            n += 1
        d += timedelta(days=1)
    return n
""", """
from datetime import date
from solution import business_days
assert business_days(date(2026,12,7), date(2026,12,11)) == 5
assert business_days(date(2026,12,5), date(2026,12,6)) == 0
assert business_days(date(2026,12,7), date(2026,12,7)) == 1
assert business_days(date(2026,12,4), date(2026,12,8)) == 3
""")

def run(code, test):
    with tempfile.TemporaryDirectory() as d:
        open(d+"/solution.py","w").write(code); open(d+"/test_t.py","w").write(test)
        p = subprocess.run(["python3","test_t.py"], cwd=d, capture_output=True, text=True, timeout=30)
        return p.returncode == 0
for b in B:
    assert run(b["fixed"], b["test"]), "reference fix fails: " + b["id"]
    assert not run(b["buggy"], b["test"]), "buggy passes: " + b["id"]
print("bug tasks verified:", len(B))

F = "/Library/Frameworks/Python.framework/Versions/3.12/lib/python3.12/fractions.py"
doc = open(F).read()
QA = [
 ("qa01", "In the source above, what is the default value of the max_denominator parameter of Fraction.limit_denominator?", ["1000000"], r"def limit_denominator\(self, max_denominator=1000000\)"),
 ("qa02", "The function _hash_algorithm is decorated with functools.lru_cache. What is the maxsize expression, written exactly as in the source?", ["1 << 14"], r"lru_cache\(maxsize = 1 << 14\)"),
 ("qa03", "Which exception type is raised when a string that does not match the rational format is passed to Fraction, and what does its message start with?", ["ValueError", "Invalid literal for Fraction"], r"raise ValueError\('Invalid literal for Fraction"),
 ("qa04", "What is the exact error message of the ValueError raised by limit_denominator when max_denominator is too small?", ["max_denominator should be at least 1"], r"max_denominator should be at least 1"),
 ("qa05", "Which module does the Fraction class take its base class (Rational) from?", ["numbers"], r"class Fraction\(numbers\.Rational\)"),
 ("qa06", "What are the exact contents of the module's __all__ list?", ["['Fraction']"], r"__all__ = \['Fraction'\]"),
 ("qa07", "Which exception is raised by __pow__ when a Fraction with numerator 0 is raised to a negative integer power?", ["ZeroDivisionError"], r"elif a\._numerator == 0:\s+raise ZeroDivisionError"),
 ("qa08", "Which exception type is raised by Fraction.from_float when its argument is not a float or an int?", ["TypeError"], r"raise TypeError\(\"%s\.from_float\(\) only takes floats"),
]
for qid, q, ans, rx in QA:
    assert re.search(rx, doc), qid
print("qa verified:", len(QA), "doc chars", len(doc))
items = []
for b in B:
    prompt = ("The following Python module has one bug. A test file that must pass is shown after it. Fix the bug and return the complete corrected module (solution.py) in one python markdown code block.\n\n"
              "solution.py:\n```python\n" + b["buggy"] + "```\n\ntest file:\n```python\n" + b["test"] + "```")
    items.append(dict(id=b["id"], kind="bugfix", prompt=prompt, test=b["test"]))
for qid, q, ans, rx in QA:
    prompt = ("Read the following Python source file and answer the question that follows it. Answer in one short line.\n\n```python\n" + doc + "\n```\n\nQuestion: " + q)
    items.append(dict(id=qid, kind="longdoc", prompt=prompt, answers=ans))
json.dump(items, open("q20.json","w"))
print(len(items), "items; longdoc prompt chars", len(items[-1]["prompt"]))
