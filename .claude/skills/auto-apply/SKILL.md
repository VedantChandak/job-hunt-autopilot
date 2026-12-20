---
name: auto-apply
description: Work through new job listings from the user's sources (the LinkedIn scout sheet, its Posts tab, and any source added under sources/), apply to the ones that pass their filters through their logged-in Chrome, draft emails for email-only listings, optionally connect with posters whose only route is a DM, and record every listing in Applications/_Auto_Apply_Log.md so nothing is done twice. Use when asked to "run auto-apply", "apply to the new listings", or by the scheduled headless run.
---

# Auto-apply

Runs unattended (`run.sh` → `claude -p`) or by hand. Either way, nobody may be watching. **Never guess.** When something is missing or ambiguous, log it as `needs-you`, move on, and report it at the end.

## Files

| File | Role |
|---|---|
| `config/settings.json` | Filters, feature switches, sheet id. Read first. Missing → stop and tell the user to run `/setup`. |
| `config/profile.md` | Every standard form answer, the allowed work history and education, the resume files. Read before the first form. |
| `Core/Evidence_Bank.md` | The only source of claims in free-text answers and emails. |
| `Applications/_Auto_Apply_Log.md` | The record. Read it once at the start. Append after **every** listing, not at the end, so a crash loses nothing. |
| `Applications/_Auto_Apply_Log_Archive.md` | Older settled rows, moved by `archive_log.py`. **Never Read it whole.** Grep it. |
| `sources/*.md` | One file per job source. |
| `reference/form-playbook.md` | How each kind of application page behaves, plus traps already hit. Add to it when a run learns something new. |

**"In the log" always means the log or its archive.** Check with one Grep over both (`path` `Applications/`, `glob` `_Auto_Apply_Log*.md`, `output_mode: content`) for a job ID, `short:` code, `post:` id, email address or company name.

## Sources

| Source | File | Active when |
|---|---|---|
| linkedin-scout | `sources/linkedin-scout.md` | always. "New" = job ID not in the log. |
| linkedin-posts | `sources/linkedin-posts.md` | `features.posts_search` is true |
| linkedin-connect | `sources/linkedin-connect.md` | `features.connect_requests` is true |

To add a source (a friend's job sheet, a newsletter, a careers page): copy `sources/_template.md`, fill it in, add a row here and in the log's "Where each source is up to" table.

**Batches.** When the prompt says `BATCH=<n>`, handle only the next n new listings of the named source, oldest first. Plain skips don't count towards n. Report the number still waiting as `remaining`.

**Restricting sources.** When the prompt says `SOURCES=<id>`, process only that source.

## Run order

0. **Time.** The prompt carries `NOW=YYYY-MM-DD HH:MM`. Use it in every log line. By hand, use the current time.
1. **Read** settings.json, profile.md and the log, once each.
2. **Collect new listings** from each active source (see its file): company, role, location, link, MBA flag, posted date.
3. **Dedupe** with the Grep above before opening anything. Skip a listing whose link or job ID is in the log, or the same company + role title as a logged one (`skipped – duplicate`). A line left at `drafting` means an earlier run stopped mid-draft: check Drafts and Sent for that address and finish or record what is there, never draft again.
4. **Filter**, using `filters` in settings.json. Log `skipped – <reason>` for any listing that fails. Judge everything the row already shows **before** opening the page.
   - **Location:** passes if it names any of `filters.locations_ok`, or Remote when `remote_ok`, or several cities with at least one in the list, or "multiple locations"/"pan India" without naming cities. Skip only if every location it names is outside the list.
   - **Choosing a location on a form:** always pick at least one, preferring `locations_ok` in order, then Remote. If none is offered, pick the first and note it.
   - **Excluded companies** (`filters.excluded_companies`): skip any role.
   - **Excluded functions** (`filters.excluded_functions`): skip, judging from the title first, then the JD.
   - Internships: skip.
   - MBA required: skip if `filters.skip_mba_required`.
   - **Experience:** skip if the JD asks for more than `filters.max_years_required` years.
   - **Budget:** skip if a stated budget's upper end is below `filters.min_budget_lpa` LPA (monthly × 12). No budget stated = pass.
   - **Too senior:** read the JD. Skip as `skipped – weak fit (<reason quoting the JD>)` only for seniority far above the user's experience (titles in `filters.too_senior_titles`, or a JD built around already owning a P&L or leading a large team). **Function and domain gaps are never a reason to skip.** Borderline (a few years short, a missing tool or domain): apply, and start the note with `Borderline:`. Unsure: treat as borderline.
5. **Earlier application?** If the page shows it was already applied to ("Applied … ago", "Application submitted", "You've already responded"), log `already-applied`.
6. **Apply**, following `reference/form-playbook.md`.
   - **`features.auto_submit` true:** fill everything and click Submit.
   - **`features.auto_submit` false:** fill everything, stop before the final Submit, leave the tab open, log `ready-to-submit`. The user reviews and submits.
   - Stop on a listing only for missing information, a login wall, a CAPTCHA or an ambiguous file choice: `needs-you`, then continue.
7. **Listings that ask for an email** (only if `features.email_drafts`):
   - **Email-only:** a post with no form or linked job, only an address.
   - **Form plus email:** the JD *also* asks for an email (send your CV / a note to `x@company`). Apply through the form first, then draft the email too, saying in its first line that the form application was also made.
   - Create a Gmail **draft**, never send. Follow the recipe in `reference/form-playbook.md` step by step.
   - Log `drafted` (email-only), or keep `applied` with `email: drafted <id>` in the note.
   - **DM-only posts** ("DM me", "drop me a message"): if `features.connect_requests` is true, follow "DM-only posts" in the playbook and log `connect-sent`. Otherwise log `needs-you – DM-only, message <poster> yourself`.
8. **Update** each source's row in the log's "Where each source is up to" table. **Replace** the cell, never append history to it. For scout-sheet listings, also write status to the sheet: re-read `<scout_tab>!D:D` to find the row by job ID (the user may have deleted rows), then write M Status (the result word), N Status updated (`NOW`), O Status note. Posts-tab listings: G–I the same way.
9. **Close every tab you opened**, except `needs-you – login` and `ready-to-submit` tabs, which stay open for the user.
10. **Report.** Headless: the JSON in `schema.json`. `listings` gets one entry per listing applied, ready-to-submit, drafted, connect-sent, messaged, needs-you, already-applied or closed, plus each weak-fit skip with the reason in `note`. `summary_for_you`: what happened and every `needs-you` with the exact question. By hand: the same, in chat.

## Log line format

Append to the Results table:

`| NOW | source | posted | row/job id/short:code | company | role | link | result | resume used | note |`

## Token rules

- **Read pages as text, not pixels:** `get_page_text`, `find`, `read_page` (`filter: interactive` for forms) or `javascript_tool`. Screenshot only when nothing else can tell you, at `scale: 0.5` or lower.
- **Never Read the archive.** Read the log only as step 1 says. To append, Read only its last lines (`offset`) to anchor the Edit.
- **Judge before you open.** A listing skipped from its row needs no page load.
- Don't re-fetch pages or re-read files already read this session.

## Hard rules

- **Work history and education on any form contain only the entries in `config/profile.md`.** Delete every other prefilled entry for that application. Titles, dates and figures match the profile exactly.
- **Never invent anything.** No figure or experience outside the evidence bank and profile.md. A yes/no question they don't support gets **No**. The only exceptions are the ones written in profile.md's "Skill answers" section.
- **Never create an account or type a password.** A portal where Chrome is already signed in is fine. Any sign-up or sign-in page is `needs-you – login`, and that tab stays open.
- **Never solve a CAPTCHA.** `needs-you`.
- **Never send an email.** Drafts only.
- **LinkedIn messages and connection requests** only when `features.connect_requests` is true, only to posters of DM-only listings, one request and one message per person ever, at most `features.connect_daily_cap` requests a day, never a follow-up. Never comment on a post.
- **Never pick a resume by guessing.** Two candidates match → `needs-you`.
- **Free-text "why" answers:** short, lead with one or two results aimed at the JD, name what the role would teach the user, no gap or weakness line, never "I learn quickly".
- **Write the log with the Edit tool only.** Bash is not available in scheduled runs.
- **No files except the log.** No folders, JDs or cover letters during a run.

## Verify mode

When the prompt says **VERIFY MODE**, run the full routine on the listings it names, fill every field, stop before Submit, log `test-filled`, and don't move any high-water mark. `/setup` uses this for the first test.
