---
name: setup
description: First-run onboarding for this job-hunt kit. Explains how the automations work, checks the machine, interviews the user (resume, evidence, form answers, target roles, location, filters, risk and cost preferences), writes config/settings.json, config/profile.md and Core/Evidence_Bank.md, creates their scout Google Sheet, runs a test, and optionally installs the schedule. Use when the user types /setup, says "set this up", "get me started", or when config/settings.json does not exist. Also use to re-run one part ("redo my filters", "change my schedule").
---

# Setup

You are onboarding someone who just cloned this kit. They may not be technical. Be warm, plain-spoken and brief. Work through the phases in order. **Do the checks yourself; ask only what only they can answer.** Ask in small rounds (2–4 questions at a time, using AskUserQuestion where the options are clear), never a 30-question wall.

Re-run safety: if `config/settings.json` already exists, say so and ask which part to redo. Never overwrite their files without showing what changes.

Keep a short checklist in chat of the phases (✓ as each finishes), so they always know where they are.

## Phase 0 — What this is (one message, then move on)

Explain in about 150 words, in your own words:

- **Scout:** a cheap, quick job that searches LinkedIn Jobs (and optionally LinkedIn hiring posts) for their target roles and location, filters on title/company/location only, and adds new matches to a Google Sheet they own.
- **Auto-apply:** opens each new listing, checks it against their filters (location, budget, experience, seniority), and applies through their own logged-in Chrome: LinkedIn Easy Apply, company forms, Google Forms. Email-only listings become **Gmail drafts** with the resume attached. It never sends email, never creates accounts or types passwords, never solves CAPTCHAs. Anything it can't do is flagged "needs you", with the tab left open.
- **Everything is logged** in `Applications/_Auto_Apply_Log.md` so nothing is applied to twice, and the status is written back to the sheet. A summary email is optional.
- **Cover letters:** paste a JD and ask for a cover letter, and they get a one-page PDF built only from their own evidence.
- **Honesty rule:** every answer and claim comes from their resume and the evidence bank built in this session. Anything not in there gets "No" or gets asked.
- **Their data stays on this machine.** The files with their details are gitignored.

Then: "Setup takes about 30–45 minutes. Ready?"

## Phase 1 — Machine checks (do these yourself)

Run and report briefly. Fix what you can and give exact steps for what you can't.

1. **macOS?** `uname`. The scheduling uses launchd (macOS only). On Windows/Linux, everything works by hand; tell them scheduling would need a different approach (Task Scheduler / cron) and offer to adapt `run.sh` at the end.
2. **Where the kit lives:** `pwd`. If it's inside `~/Desktop`, `~/Documents` or `~/Downloads`, macOS will block the scheduled job from reading it. If they'll want scheduling, recommend moving it now (`mv <path> ~/job-hunt-autopilot`, then reopen Claude Code there) and pause until they have.
3. **Claude CLI path:** `command -v claude`. Save it as `claude_bin`.
4. **Python + pypdf:** `python3 -c "import pypdf"`, or `python3 -m pip install --user pypdf`.
5. **Google Chrome:** `ls "/Applications/Google Chrome.app"`.
6. **Claude in Chrome:** call `tabs_context_mcp` (from the claude-in-chrome tools). If the tools are missing or fail, walk them through: install the "Claude in Chrome" extension from the Chrome Web Store, sign in with the same Claude account, then in Claude Code run `/chrome` and enable it. Re-check.
7. **LinkedIn logged in:** open a tab to `https://www.linkedin.com/feed/` and check the page text isn't a sign-in page. If it is, ask them to log in in that Chrome window and say when done.
8. **Connectors:** check that `mcp__claude_ai_Google_Sheets__get_values` and `mcp__claude_ai_Gmail__create_draft` are available (ToolSearch). If missing: claude.ai → Settings → Connectors → connect **Google Drive** (it includes Sheets) and **Gmail** with the Google account they'll job-hunt from, then restart Claude Code in this folder (`/exit`, then `claude`) and run `/setup` again. It will resume.

## Phase 2 — Settle the big choices

Ask with AskUserQuestion. Put the recommended option first. Explain each trade-off in one line.

1. **Claude plan.** Pro / Max 5x / Max 20x.
   - Context to give: the scout runs on Haiku and is nearly free. Applying runs on Sonnet and costs roughly 15–40 turns per listing, which is where usage goes. On **Pro**, keep applying to about 2 runs a day, ~6 listings each, or it will eat the usage window they also need for normal Claude use. Max can go hourly.
   - Pro → `scout_hours` every 2h 9–21, `apply_hours` [13, 20], `max_apply_batches_per_run` 2, `batch_size` 3.
   - Max 5x → scout hourly 8–22, apply every 3h, 4 batches. Max 20x → scout hourly 24/7, apply hourly, 10 batches.
2. **Submitting.** "Fill forms and leave them for me to review and submit" (recommended to start) / "Submit automatically". → `features.auto_submit`. Tell them they can switch to auto after a week of trusting it.
3. **Email-only listings.** "Make Gmail drafts I send myself" (recommended) / "Skip them". → `features.email_drafts`.
4. **Hiring-post search.** Off (recommended to start) / On. One line: finds roles only announced as LinkedIn posts. More results, more noise. → `features.posts_search`.
5. **Automatic LinkedIn connection requests** for "DM me" posts. Off (recommended) / On, max 10/day. Be clear: these are **sent**, can't be undone, and heavy automated activity can get a LinkedIn account restricted. → `features.connect_requests`, `connect_daily_cap`.
6. **Summary email after runs.** Yes, to my own address (recommended) / No. → `features.summary_email`, `summary_email`.
7. **Schedule.** "Set it up now" / "I'll run it by hand for now" (recommended for the first few days). → `schedule.enabled`.

## Phase 3 — Resume and evidence bank

This is the most important phase: every claim the system ever makes comes from here. Take the time.

1. Ask them to put their resume PDF(s) in `Core/` (drag into Finder, or give you the path and you copy it). Main resume → `Core/Resume.pdf`. Variants (e.g. a product-focused one) → `Core/Resume_<Variant>.pdf`.
2. Extract the text: `python3 -c "import pypdf,sys; print('\n'.join(p.extract_text() for p in pypdf.PdfReader(sys.argv[1]).pages))" Core/Resume.pdf`.
3. Draft `Core/Evidence_Bank.md` from `Core/Evidence_Bank.template.md`, filling what the resume already says.
4. **Interview, one role at a time, newest first.** For each role ask:
   - What was the company and your mandate? Team size?
   - The 2–4 things you're proudest of. For each: the problem, what you did, the number. **How sure is that number? Any qualifier needed** ("among early users", "in my region", "paused")?
   - Anything you did that's *not* on the resume but true (tools, scope, side projects)?
5. Then ask:
   - **Tools and skills:** what they really use well (claim freely), what they don't have (never claim), what's shaky (ask before claiming). Prompt with common ones relevant to their roles: SQL, Excel, Python, Power BI/Tableau/Looker, Jira, CRM tools, ad platforms, Figma, and so on.
   - **Positioning:** in a sentence, what they're going for and why.
6. Write the bank, including a **"Strongest facts"** list of 8–12 lines (each with its company) that emails will draw from. Read it back in summary and ask them to correct anything. **Never round up, never add a number they didn't give.** If the resume and their answer differ, ask which is right and note it under Open items.

## Phase 4 — Form answers (`config/profile.md`)

Copy `config/profile.example.md` to `config/profile.md`. Fill contact details and work history/education from the resume, then ask for the rest in two or three rounds:
- Total years of experience. What to answer for "years in <function>" questions.
- Current and expected CTC. Notice period. Reason for leaving the current role (one line).
- Current city, willing to relocate where, open to other cities.
- Languages. Date of birth, gender and full address only if they're comfortable; otherwise leave blank and forms that require them become `needs-you`.
- Skills to answer Yes on that the resume doesn't show (with level and years).
- Resume variants and when to use each. Optional: Google Drive links for each resume (they upload to Drive, then "Share → Copy link"), needed only for Google Forms that take Drive files.
- Sign-off name.

The work-history table must exactly match the resume: forms are cleaned to only these entries.

## Phase 5 — What to look for

Ask, then build the `linkedin` and `filters` blocks of settings.json yourself:

1. **Target roles.** "What job titles would you apply to? List all, including adjacent ones." → `keywords` (5–8 LinkedIn search phrases) and `title_allow_regex` (a case-insensitive regex covering the titles and close variants). Suggest adjacent titles they may have missed.
2. **Titles to never see** (e.g. internships, sales, engineering, executive assistant) → `title_exclude` as `[label, regex]` pairs. Keep the internship and EA defaults unless they object.
3. **Location.** Which city or region, and is remote OK?
   - Find the LinkedIn geoId: in Chrome open `https://www.linkedin.com/jobs/search/?keywords=manager&location=<city>` and read `geoId=` from the final URL (`javascript_tool`: `location.href`). For a metro, a city with the radius LinkedIn offers (e.g. "<city> (80 km)") often covers suburbs better than the region name. Check by reading the locations on a few result cards. → `geo_id`, `geo_label`.
   - `location_regex`: the city and its suburbs/alternate spellings, plus `remote` and the country name if remote is OK.
   - `filters.locations_ok`: the same places in plain words, best first. `remote_ok`.
   - `post_cities`: `(city1 OR city2 OR ...)` for the post search.
4. **Companies to skip.** Big corporates? Specific companies? → `big_org_regex` (company names joined with `|`, word-bounded where short) and `filters.excluded_companies`.
5. **Hard filters:** minimum budget in LPA (0 = none), maximum years a JD may ask for, skip MBA-required roles?, functions to always skip, titles that are too senior for them. → `filters`.
6. `post_phrases`: 4–7 short phrases from their target roles.

Show the finished filters in plain language ("I'll look for X, Y, Z in <place>, skip A, B, C"). Get a yes.

## Phase 6 — The scout sheet

1. Create a Google Sheet in their Drive named "Job Scout" with `mcp__claude_ai_Google_Drive__create_file` (mimeType `application/vnd.google-apps.spreadsheet`). If that isn't available or fails, ask them to open https://sheets.new, name it "Job Scout", and paste the URL.
2. With `mcp__claude_ai_Google_Sheets__update_spreadsheet`: rename the first tab to `Jobs` and add a tab `Posts`.
3. Write headers with `update_values`:
   - `Jobs!A1:O1`: Company, Role, Location, Link, Experience, CTC, MBA Required, Apply link, Found, Posted, (blank), (blank), Status, Status updated, Status note
   - `Posts!A1:I1`: Author, First line, Link, Found, Posted, Phrase, Status, Status updated, Status note
4. Save the id as `scout_sheet_id`.

## Phase 7 — Write everything

1. `config/settings.json` from `config/settings.example.json` with every value from phases 1–6 (`workspace_path` = `pwd`, `name`, `summary_email`, `claude_bin`).
2. `Applications/_Auto_Apply_Log.md` from `Applications/_Auto_Apply_Log.template.md`.
3. Validate: `python3 -c "import json,re; d=json.load(open('config/settings.json')); [re.compile(x) for x in [d['linkedin']['title_allow_regex'], d['linkedin']['location_regex']] + [r for _,r in d['linkedin']['title_exclude']] + ([d['linkedin']['big_org_regex']] if d['linkedin']['big_org_regex'] else [])]; print('ok')"`.
4. Confirm with `git status --short` that **none** of `config/settings.json`, `config/profile.md`, `Core/*` or `Applications/*` show up (the .gitignore covers them). If any do, fix `.gitignore` before going on.

## Phase 8 — Test run

1. **Scout by hand:** run the `linkedin-scout` skill yourself with `MAX_AGE_H = 24` (no WINDOW). Show them the rows it added and the reject counts. If too much junk got through or good titles were dropped, adjust the regexes with them and re-run once.
2. **One verify-mode application:** run `auto-apply` in VERIFY MODE on one row from the sheet: it fills everything and stops before Submit. Ask them to look at the open tab and check every field. Fix profile.md for anything wrong.
3. If they chose scheduling, test the headless path: `SKIP_APPLY=1 .claude/skills/auto-apply/run.sh now` from Bash (it runs only the scout), then check `logs/usage.tsv` got a line and the sheet got no duplicates.

## Phase 9 — Schedule (only if they chose it)

1. Confirm the workspace isn't under Desktop/Documents/Downloads.
2. Fill `.claude/skills/auto-apply/autoapply.plist.template` (`__WS__` = workspace path, `__HOME__` = `$HOME`), write it to `~/Library/LaunchAgents/com.jobhunt.autoapply.plist`, then `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.jobhunt.autoapply.plist`.
3. Set `schedule.enabled` to true. Tell them: Chrome must stay open (it can be in the background), the Mac must be awake, and LinkedIn must stay logged in. A run that finds Chrome closed simply skips.

## Phase 10 — Wrap up

Tell them, briefly:
- **Daily use:** check the sheet's Status column, and the summary email if on. Handle `needs-you` and `ready-to-submit` tabs. Send the Gmail drafts they like.
- **Commands:** `/linkedin-scout` (find now), `/auto-apply` (apply to what's new), `/cover-letter` + paste a JD, `/setup` (change anything). Or just ask in plain words: "skip all roles at X", "add Bengaluru", "switch on auto-submit".
- **Usage:** `.claude/skills/auto-apply/logs/usage.tsv` shows what each run cost. If they hit limits, lower `apply_hours` or `max_apply_batches_per_run`.
- **Stop the schedule:** `launchctl bootout gui/$(id -u)/com.jobhunt.autoapply`.
- **Updates:** `git pull` is safe: their personal files are gitignored. Never `git add -f` them, and never push this folder anywhere public.
- When the system hits a new kind of form and learns something, it writes it to `reference/form-playbook.md`, so it gets better over time.
