# CLAUDE.md

This folder is a job-hunt workspace, not a codebase. It holds the automations that find and apply to jobs, plus everything the search produces.

## First thing

**If `config/settings.json` doesn't exist, the user hasn't been set up yet.** Whatever they asked, offer to run `/setup` first (the `setup` skill). Nothing else works without it.

## Folders

```
config/        settings.json (filters, switches, sheet id) + profile.md (form answers). Both gitignored.
Core/          resumes + Evidence_Bank.md, the single source of truth for every claim. Gitignored.
Applications/  the auto-apply log, run history, and one folder per application (cover letters). Gitignored.
.claude/skills/
  setup/           onboarding interview and install
  linkedin-scout/  finds roles on LinkedIn, writes them to the scout sheet
  auto-apply/      applies to what the scout found; run.sh is the scheduled entry point
  cover-letter/    JD in, one-page PDF out
```

Application folders are named `YYYY-MM_Company_Role-slug`.

## Rules that bind every document and every form

- **The evidence bank is the only source of claims.** Never invent or inflate a number, never claim a tool, domain or experience it doesn't list. A yes/no question it doesn't support gets **No**, unless `config/profile.md` says otherwise.
- **Keep the qualifiers.** Shortening a claim must not drop the hedge that makes it true.
- **Outbound numbers and dates follow the resume PDF** the reader will see.
- **Never create accounts, type passwords or solve CAPTCHAs.** Flag `needs-you` and leave the tab open.
- **Never send email.** Gmail drafts only. (The one exception is the run-summary email to the user's own address, guarded by `guard_recipient.py`.)
- **Never write "I learn quickly"** or any variant. Say what the role would teach instead.
- First-contact emails and form answers lead with fit and carry no gap line. Cover letters name one gap, second-to-last.
- `Core/` is selected from, never edited by, a tailored document. Ask before folding new evidence into the bank.

## Privacy

Everything personal lives in gitignored paths: `config/settings.json`, `config/profile.md`, `Core/*`, `Applications/*`, `.claude/skills/auto-apply/logs/`. Never `git add -f` them, never move personal details into a tracked file, and never put the user's details into requests to outside services beyond what an application itself needs.

## Changing things

The user can ask in plain words ("skip roles at X", "add Pune", "switch on auto-submit", "apply less often"). Edit `config/settings.json` or `config/profile.md` accordingly and say what changed. Re-run part of `/setup` for bigger changes.
