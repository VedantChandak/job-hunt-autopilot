#!/usr/bin/env python3
"""Merge the batch outputs of one run into a single run JSON for report.py.

Usage: merge.py <out.json> <batch1.json> [batch2.json ...]
Counts are summed, listings concatenated, summaries joined; `remaining` comes from the last batch of each source.
If every batch failed, the first failure is passed through so report.py shows it.
"""
import json, sys
from pathlib import Path
out, files = Path(sys.argv[1]), [Path(f) for f in sys.argv[2:]]
runs = []
for f in files:
    try: runs.append(json.loads(f.read_text()))
    except Exception as e: runs.append({"is_error": True, "result": f"{f.name}: unreadable ({e})"})
ok = [r for r in runs if not r.get("is_error") and r.get("structured_output")]
bad = [r for r in runs if r not in ok]
m = {"total_cost_usd": sum(r.get("total_cost_usd") or 0 for r in runs),
     "duration_ms": sum(r.get("duration_ms") or 0 for r in runs)}
if not ok:
    m.update(is_error=True, result=(bad[0].get("result") if bad else "no batches ran"))
else:
    keys = ["new_listings", "location_ok", "passed_filters", "applied", "ready_to_submit", "drafted", "needs_you", "already_applied", "closed", "connect_sent", "messaged"]
    s = {k: sum(r["structured_output"].get(k, 0) for r in ok) for k in keys}
    sk = {}
    for r in ok:
        for k, v in (r["structured_output"].get("skipped_by_reason") or {}).items():
            sk[k] = sk.get(k, 0) + (v or 0)
    s["skipped_by_reason"] = sk
    s["listings"] = [i for r in ok for i in r["structured_output"].get("listings", [])]
    s["remaining"] = ok[-1]["structured_output"].get("remaining", 0)
    notes = [r["structured_output"].get("notes", "") for r in ok] + [f"batch failed: {str(r.get('result',''))[:120]}" for r in bad]
    s["notes"] = " / ".join(n for n in notes if n)
    s["summary_for_you"] = "\n\n".join(r["structured_output"].get("summary_for_you", "") for r in ok)
    if bad:
        s["summary_for_you"] += f"\n\n**{len(bad)} batch(es) failed** (often a usage limit). The next apply hour picks up whatever is left."
    m.update(is_error=False, structured_output=s)
out.write_text(json.dumps(m))
