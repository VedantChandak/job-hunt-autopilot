#!/usr/bin/env python3
"""PreToolUse hook for the summary email: block any send that isn't to summary_email alone, or that has cc/bcc/attachments."""
import json, sys
from pathlib import Path

settings = Path(__file__).resolve().parents[3] / "config" / "settings.json"
try:
    me = json.loads(settings.read_text()).get("summary_email") or ""
except Exception:
    me = ""
inp = json.load(sys.stdin).get("tool_input", {})
ok = bool(me) and inp.get("to") == [me] and not inp.get("cc") and not inp.get("bcc") and not inp.get("attachments")
if not ok:
    print("Blocked: the summary email may only go to the summary_email address in config/settings.json", file=sys.stderr)
    sys.exit(2)
