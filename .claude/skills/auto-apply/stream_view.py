#!/usr/bin/env python3
"""Show a claude -p run live in the Ghostty window, and save its final result.

run.sh pipes `claude -p ... --output-format stream-json --verbose` into this:
    claude -p ... | python3 stream_view.py <out.json> <label>
Each step (Claude's notes, every tool call, tool errors) is printed as it happens.
The final `result` event is written to <out.json>, the same object `--output-format json`
used to write, so usage.py, merge.py and report.py read it unchanged.
Printing costs no tokens: the model does the same work whether anyone watches.
"""
import json
import sys
import time

out_path = sys.argv[1]
label = sys.argv[2] if len(sys.argv) > 2 else ""
DIM, BOLD, RED, CYAN, RESET = "\033[2m", "\033[1m", "\033[31m", "\033[36m", "\033[0m"


def short(v, n=110):
    s = v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)
    s = " ".join(s.split())
    return s if len(s) <= n else s[: n - 1] + "…"


def tool_line(name, inp):
    name = name.replace("mcp__claude-in-chrome__", "chrome.").replace("mcp__claude_ai_", "")
    if not isinstance(inp, dict):
        return name
    for key in ("url", "action", "query", "file_path", "pattern", "range", "subject", "draftId"):
        if key in inp:
            extra = f" {inp.get('coordinate', '')}" if key == "action" and inp.get("coordinate") else ""
            text = f" “{short(inp['text'], 40)}”" if key == "action" and inp.get("text") else ""
            return f"{name} {key}={short(str(inp[key]), 80)}{extra}{text}"
    if "text" in inp:  # javascript_tool: show only that it ran
        return f"{name} ({len(inp['text'])} chars of script)"
    return f"{name} {short(inp, 80)}"


def say(s):
    print(f"{DIM}{time.strftime('%H:%M:%S')}{RESET} {s}", flush=True)


if label:
    print(f"\n{BOLD}━━ {label} ━━{RESET}", flush=True)
result = None
for raw in sys.stdin:
    try:
        ev = json.loads(raw)
    except ValueError:
        continue
    t = ev.get("type")
    try:
        if t == "system" and ev.get("subtype") == "init":
            say(f"{DIM}session started, model {ev.get('model', '?')}{RESET}")
        elif t == "assistant":
            for c in ev.get("message", {}).get("content", []):
                if c.get("type") == "thinking" and c.get("thinking"):
                    say(f"{DIM}💭 {short(c['thinking'], 160)}{RESET}")
                elif c.get("type") == "text" and c.get("text", "").strip():
                    say(f"💬 {short(c['text'], 200)}")
                elif c.get("type") == "tool_use":
                    say(f"{CYAN}→ {tool_line(c.get('name', '?'), c.get('input'))}{RESET}")
        elif t == "user":
            for c in ev.get("message", {}).get("content", []) or []:
                if isinstance(c, dict) and c.get("type") == "tool_result" and c.get("is_error"):
                    say(f"{RED}✗ {short(c.get('content'), 140)}{RESET}")
        elif t == "result":
            result = ev
    except Exception:
        pass  # never let display break the run

if result is not None:
    with open(out_path, "w") as f:
        json.dump(result, f)
    status = "error" if result.get("is_error") else "done"
    say(f"{BOLD}{status}{RESET}: {result.get('num_turns', '?')} turns, {round(result.get('duration_ms', 0) / 60000, 1)} min")
else:
    say(f"{RED}no result received (crash or usage limit){RESET}")
