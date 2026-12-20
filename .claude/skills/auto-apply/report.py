#!/usr/bin/env python3
"""Turn one run's JSON (from claude -p --json-schema) into a run-history row, a readable report and a Mac notification.

Usage: report.py <run.json> <started "YYYY-MM-DD HH:MM">
"""
import json, subprocess, sys
from pathlib import Path

JOB_HUNT = Path(__file__).resolve().parents[3]
HISTORY = JOB_HUNT / "Applications" / "_Auto_Apply_Runs.md"

raw, started = Path(sys.argv[1]), sys.argv[2]
try:
    d = json.loads(raw.read_text())
except Exception as e:
    d = {"is_error": True, "result": f"Could not read run output: {e}"}

s = d.get("structured_output") or {}
cost = d.get("total_cost_usd") or 0
mins = round((d.get("duration_ms") or 0) / 60000, 1)
failed = d.get("is_error") or not s

if not HISTORY.exists():
    HISTORY.write_text(
        "# Auto-apply run history\n\nOne row per scheduled or manual run, newest last. "
        "Written by `report.py`. Per-listing detail is in `_Auto_Apply_Log.md`.\n\n"
        "| Run | Min | New listings | Location OK | Passed filters | Applied | Emailed (drafts) | Needs you | Already applied | Closed | Skipped (why) | Usage $ | Notes |\n"
        "|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
    )

if failed:
    row = f"| {started} | {mins} | — | — | — | — | — | — | — | — | — | {cost:.2f} | FAILED: {str(d.get('result',''))[:150].replace('|','/')} |\n"
    title, msg = "Auto-apply run failed", str(d.get("result", ""))[:120]
else:
    sk = s.get("skipped_by_reason", {})
    sk_txt = ", ".join(f"{k} {v}" for k, v in sk.items() if v) or "—"
    row = (f"| {started} | {mins} | {s['new_listings']} | {s['location_ok']} | {s['passed_filters']} | "
           f"{s['applied']} | {s['drafted']} | {s['needs_you']} | {s['already_applied']} | {s['closed']} | "
           f"{sk_txt} | {cost:.2f} | {s.get('notes','').replace('|','/')[:200]} |\n")
    title = f"Auto-apply: {s['applied']} applied, {s['needs_you']} need you"
    msg = (f"{s['new_listings']} new · {s['passed_filters']} passed filters · "
           f"{s['drafted']} email drafts" if s['new_listings'] else "No new listings")

with HISTORY.open("a") as f:
    f.write(row)

# Readable report next to the raw JSON
report = raw.with_suffix(".md")
report.write_text(f"# Run {started}\n\n{row and ''}{d.get('result','')}\n" if failed else
                  f"# Run {started}\n\n{s.get('summary_for_you','')}\n\nUsage ${cost:.2f}, {mins} min.\n")

def esc(t): return t.replace("\\", "\\\\").replace('"', '\\"')
subprocess.run(["osascript", "-e",
    f'display notification "{esc(msg)}" with title "{esc(title)}" sound name "Glass"'], check=False)

# Email body for send_summary.sh. Written only when there is something for you: an application, a draft,
# a needs-you, a weak-fit skip, or a failure. A usage-limit failure is not emailed: the next run after the limit resets catches up.
import datetime
ended = datetime.datetime.now().strftime("%H:%M")
items = s.get("listings") or []
limit_hit = failed and "limit" in str(d.get("result", "")).lower()
if (failed and not limit_hit) or any(i.get("result") in ("applied", "ready-to-submit", "drafted", "connect-sent", "messaged", "needs-you", "skipped") for i in items):
    if failed:
        body = f"The auto-apply run at {started} failed.\n\n{str(d.get('result',''))[:1500]}\n"
    else:
        order = {"applied": 0, "ready-to-submit": 0, "messaged": 0, "drafted": 1, "connect-sent": 1, "needs-you": 2, "already-applied": 3, "closed": 4, "test-filled": 5, "skipped": 6}
        lines = []
        for i in sorted(items, key=lambda i: order.get(i.get("result"), 9)):
            label = "SKIPPED - WEAK FIT" if i.get("result") == "skipped" else i.get("result", "").upper()
            lines.append(f"[{label}] {i.get('company','')} - {i.get('role','')}\n"
                         f"    Posted: {i.get('posted') or '-'}   Run: {started} to {ended}   Source: {i.get('source','')}\n"
                         f"    How: {i.get('how','')}\n    Link: {i.get('link','')}"
                         + (f"\n    Note: {i['note']}" if i.get("note") else ""))
        sk = s.get("skipped_by_reason", {})
        body = (f"Run started {started}, finished {ended} ({mins} min)\n\n"
                f"Applied: {s['applied']}   Ready for you to submit: {s.get('ready_to_submit', 0)}   Email drafts: {s['drafted']}   Needs you: {s['needs_you']}\n"
                f"LinkedIn connects sent: {s.get('connect_sent', 0)}   LinkedIn messages sent: {s.get('messaged', 0)}\n"
                f"Already applied: {s['already_applied']}   Closed: {s['closed']}\n"
                f"New listings: {s['new_listings']}   Location OK: {s['location_ok']}   Passed filters: {s['passed_filters']}\n"
                f"Skipped: " + (", ".join(f"{k} {v}" for k, v in sk.items() if v) or "none") + "\n\n"
                "JOBS\n\n" + "\n\n".join(lines) + "\n\n"
                f"SUMMARY\n\n{s.get('summary_for_you','')}\n\n"
                "Times are the run's start and finish, not the exact second of each application.\n"
                "Full history: Applications/_Auto_Apply_Runs.md\n")
    raw.with_suffix(".email.txt").write_text(f"{title}\n{body}")
