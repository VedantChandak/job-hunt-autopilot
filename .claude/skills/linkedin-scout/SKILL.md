---
name: linkedin-scout
description: Search LinkedIn Jobs (past 24 hours, the user's target location) for the role keywords in config/settings.json, filter on the search-result card only (title, company, location), and append the survivors to the user's scout Google Sheet for auto-apply to pick up. Also runs the optional hiring-post search and connection check. Use when asked to "scout LinkedIn", "find new roles", "fill the scout sheet", or by the scheduled run.
---

# LinkedIn scout

Finds roles and never applies. Its only output is new rows in the scout sheet. Opening job pages, checking experience, budget and MBA, and applying all happen later in `auto-apply`.

**Read `config/settings.json` first.** Every value below in `<angle brackets>` comes from it. If it doesn't exist, stop and tell the user to run `/setup`.

## The one rule that shapes everything

**Filter on the search-result card. Never open a job description.** Auto-apply opens every JD anyway, so opening them here repeats the work and adds LinkedIn traffic.

Token rules:
- **No screenshots.** Read the page only through `scout-extract.js`.
- **Never dump the full card list.** The script filters inside the page and returns only survivors plus reject counts.
- **One script call per search run.**

## Searches

`scout-extract.js` builds the URLs itself: each of `<linkedin.keywords>`, 2 pages each, `geoId=<linkedin.geo_id>`, past 24 hours, newest first.

**Time window.** LinkedIn ignores any time filter shorter than 24 hours, so the script always searches 24h and filters by the card's "x hours ago":
- **Scheduled run:** the prompt says `WINDOW=<seconds>`. Use `MAX_AGE_H = WINDOW / 3600`.
- **Manual run:** `MAX_AGE_H = 24`.

## Run order

1. **Read the sheet's links:** `get_values` on `<scout_tab>!D2:D` of `<scout_sheet_id>`. Take the numeric job IDs.
2. **Open one tab** with `tabs_create_mcp`, go to `https://www.linkedin.com/jobs/`. A login or "too many requests" page means stop and report it in `blocked`.
3. **Run `scout-extract.js`** with `javascript_tool`. Paste the whole file with `__MAX_AGE_H__` replaced by the number and `__CFG__` replaced by the `linkedin` object from settings.json as JSON. Keep the leading `await`. It returns `kept` (`id|title|company|location|age`), `big`, `rej`, `cards`, `failed`. If `failed` lists keywords, re-run once.
4. **Drop kept rows already handled:** ID already in step 1's list, same company + title already in the sheet, or the ID appears in the auto-apply log (one Grep over `Applications/` with glob `_Auto_Apply_Log*.md`, pattern = the IDs joined with `|`). Also drop anything obviously not the user's kind of role despite the title, and note why.
5. **Append the survivors** in one `append_values` call to `<scout_tab>!A:J`, `valueInputOption: RAW`:

   | A Company | B Role | C Location | D Link | E Experience | F CTC | G MBA Required | H Apply link | I Found | J Posted |
   |---|---|---|---|---|---|---|---|---|---|
   | card | card | card | `https://www.linkedin.com/jobs/view/<id>/` | blank | blank | blank | blank | `NOW` (or today) | `NOW` minus card age, as `D Mon, ~HH:MM` (no age shown: `D Mon (<24h)`) |

   Check `updatedRows` matches. Don't read the sheet back.
6. **Commit the seen-set** (the one-liner in the script's header) only after the append succeeded or there was nothing to append.
7. **Post search** (only when the prompt says `CHECK_POSTS=<past-24h|past-month>`, which `run.sh` sends only if `features.posts_search` is true). Finds hiring posts, applies to nothing.
   - Navigate to `https://www.linkedin.com/feed/`.
   - Run `../auto-apply/sources/linkedin-posts-extract.js` with `__NOW__`, `__DATE__`, `__MAX_AGE_H__` (720 for past-month, else 24) and `__CFG__` filled. It returns `started` at once.
   - Poll with the header one-liner until it returns the result. Past-24h takes 1–2 polls, past-month 10–20. Stop after 30.
   - Drop kept rows whose short code is already in `<posts_tab>!C2:C`. Append the rest to `<posts_tab>!A:F` (RAW): A author, B first line, C `https://lnkd.in/p/<code>`, D `NOW`, E posted, F phrase.
   - Commit the post seen-set. Report `posts_added` (-1 if the search failed).
8. **Connections check** (only when the prompt says `CHECK_CONNECTIONS`, sent only if `features.connect_requests` is true). Counts follow-ups, sends nothing.
   - Read the "Waiting on connection" table in `Applications/_Auto_Apply_Log.md`. No `requested`, `messaging` or `queued` rows means `connect_due` = 0.
   - Otherwise open `https://www.linkedin.com/mynetwork/invitation-manager/sent/` and run `../auto-apply/sources/linkedin-connect-check.js` with `WAITING` = the profile slugs of the `requested` rows, in order.
   - `connect_due` = `left_list` length + `requested` rows older than 21 days + `messaging` rows + `queued` rows (only if fewer than `<features.connect_daily_cap>` were requested today). **Read only: never click anything on that page.**
9. **Close the tab you opened.**
10. **Report.** Headless: the JSON in `schema.json`. By hand: rows added as `company – role`, big-org count, reject counts, failed keywords. Unused checks report -1.

## Hard rules

- Never open a JD, never screenshot, never apply.
- Never invent a field. A blank cell is right when the card doesn't show it.
- Write only to the scout sheet.
- Never send, connect, comment, react or message on LinkedIn here.
- Login wall, CAPTCHA or "too many requests": stop the whole run and report it. Don't retry in a loop.
