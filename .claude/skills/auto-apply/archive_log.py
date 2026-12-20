#!/usr/bin/env python3
"""Keep Applications/_Auto_Apply_Log.md small: move settled Results rows to _Auto_Apply_Log_Archive.md.

Every apply session reads the log, and by 22 Oct 2026 it was 287 KB (~70K tokens) and the largest single cost in
each session. Kept in the log: the newest KEEP rows, plus every row a later run still acts on (drafting, connect-sent,
or a note still saying `email: drafting`), because later runs act on those. Every other row is appended to the
archive, oldest first, unchanged. Dedupe greps both files, so nothing is lost for it.

Run by run.sh at the start of each run, under the run lock. Usage: archive_log.py [KEEP]   (default 40)
"""
import os, re, sys
from pathlib import Path

APPS = Path(__file__).resolve().parents[3] / "Applications"
LOG, ARCH = APPS / "_Auto_Apply_Log.md", APPS / "_Auto_Apply_Log_Archive.md"
KEEP = int(sys.argv[1]) if len(sys.argv) > 1 else 40
OPEN = re.compile(r"\|\s*(drafting|connect-sent)\s*\||email: drafting\b", re.I)

text = LOG.read_text()
head, sep, results = text.partition("\n## Results\n")
if not sep:
    sys.exit("no ## Results section, left alone")
lines = results.split("\n")
# The results table's data rows: after the header row and its |---| separator.
hdr = next(i for i, l in enumerate(lines) if l.startswith("| Processed"))
start = hdr + 2
rows = [l for l in lines[start:] if l.startswith("|")]
tail = [l for l in lines[start:] if not l.startswith("|") and l.strip()]
if tail:
    sys.exit("unexpected non-table text after the results table, left alone")

keep_from = max(0, len(rows) - KEEP)
moved = [r for i, r in enumerate(rows) if i < keep_from and not OPEN.search(r)]
if not moved:
    sys.exit(0)
kept =[r for i, r in enumerate(rows) if not (i < keep_from and not OPEN.search(r))]

if not ARCH.exists():
    ARCH.write_text(
        "# Auto-apply log archive\n\n"
        "Settled rows moved out of `_Auto_Apply_Log.md` by `.claude/skills/auto-apply/archive_log.py`, oldest first, "
        "so each run reads a short log. Same columns. Append only, never edited by hand or by a run. "
        "Dedupe searches this file as well as the log.\n\n"
        + "\n".join(lines[hdr:start]) + "\n")
with ARCH.open("a") as a:
    a.write("\n".join(moved) + "\n")

new = head + sep + "\n".join(lines[:start] + kept) + "\n"
tmp = LOG.with_suffix(".md.tmp")
tmp.write_text(new)
os.replace(tmp, LOG)
print(f"archived {len(moved)} rows, kept {len(kept)}")
