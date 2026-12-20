# Source: linkedin-posts

Active only when `features.posts_search` is true in `config/settings.json`.

**What:** hiring posts found by searching LinkedIn posts (not LinkedIn Jobs) for `linkedin.post_phrases` near `linkedin.post_cities`. Catches roles that are only ever announced as a post ("we're hiring a chief of staff, DM me").
**URL:** the `<posts_tab>` tab of the scout sheet.
**Access:** the sheet is in the user's Drive. The posts need their logged-in LinkedIn in Chrome.

## How rows get there

The scout run's "Post search" step runs `linkedin-posts-extract.js`: one search per phrase, newest first, filtered in the page (role near the top of the post, not a job seeker, not an internship, not a big org, not foreign staffing). The first run can search the past month, later runs the past 24h.

**Location is not decided by the search.** The city words only keep results in the right region. Every row still goes through `SKILL.md` step 4's location rule on the full post text.

## Reading it

1. `get_values` on `<posts_tab>!A2:I`.
2. New rows: the C short code is not in the log as `short:<code>`, and G (Status) is blank. Oldest first.
3. Open `https://lnkd.in/p/<code>`. Read the whole post with "…more" expanded, plus the first comment if the post says the link is there.

## What "new" means

Short code not in the log. After opening the post, also check its `activity-<id>`: if that id, or the job or form it leads to, is already in the log, log `skipped – duplicate`. Put `post:<activity id>` in every line's note.

## Listing shape

| Field | From |
|---|---|
| Company, role, location, budget, experience, MBA | the post (and whatever it links to) |
| Link | `https://lnkd.in/p/<code>`, plus `→ <job/form/email>` when there is one |
| Row | `short:<code>` |
| Posted | column E |

Handle each post per `reference/form-playbook.md` "LinkedIn posts". A post that isn't a job opening is `skipped – not a listing`.

## Status in the sheet

After each log line, write G Status, H Status updated (`NOW`), I Status note. Re-read `<posts_tab>!C:C` first to find the row.

## Quirks

- Search results aren't fully repeatable run to run. The overlapping window plus the seen-set make that safe.
- Recruitment agencies often relay a role at another company. Apply through whatever they link.
