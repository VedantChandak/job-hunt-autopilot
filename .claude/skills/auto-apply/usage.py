#!/usr/bin/env python3
"""Append one line per claude -p step to logs/usage.tsv, so plan usage can be watched per run.

Usage: usage.py <step.json> <started> <step name> <model>
Columns: started, step, model, minutes, turns, input+cache-write tokens, cache-read tokens, output tokens, usage-equivalent $ (the API price of the same tokens; on a subscription it is a proxy for how much of the limit the step used), result
"""
import json, sys
from pathlib import Path
f, started, step, model = Path(sys.argv[1]), *sys.argv[2:5]
log = f.parent / "usage.tsv"
try:
    d = json.loads(f.read_text())
except Exception:
    d = {}
u = d.get("usage") or {}
s = d.get("structured_output") or {}
res = ("FAILED" if d.get("is_error") or not s else
       f"rows_added={s['rows_added']}" if "rows_added" in s else
       f"applied={s.get('applied')} needs_you={s.get('needs_you')}")
if not log.exists():
    log.write_text("started\tstep\tmodel\tmin\tturns\tin+cache_write\tcache_read\toutput\tusage_eq_usd\tresult\n")
with log.open("a") as o:
    o.write("\t".join(map(str, [started, step, model, round((d.get("duration_ms") or 0) / 60000, 1), d.get("num_turns", 0),
        (u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0), u.get("cache_read_input_tokens", 0),
        u.get("output_tokens", 0), round(d.get("total_cost_usd") or 0, 2), res])) + "\n")
