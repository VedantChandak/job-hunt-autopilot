# Source: linkedin-scout

**What:** the scout sheet, filled by the `linkedin-scout` skill. LinkedIn job search results (past 24h, the target location) that passed a title/company/location filter. Nobody has opened the JDs yet.
**URL:** `https://docs.google.com/spreadsheets/d/<scout_sheet_id>/edit`, tab `<scout_tab>` (both from `config/settings.json`).
**Access:** in the user's own Drive, so the **Google Sheets connector** reads and writes it directly.

## Reading it

1. `get_values` on `<scout_tab>!A1:O`.
2. Each data row with a blank M (Status) is a candidate. Its link is in column D.

The user may delete rows they don't want. A row that has gone was rejected on purpose: never re-add or chase it.

## What "new" means

**A row is new if its LinkedIn job ID is not anywhere in the log.** Row numbers can't be the high-water mark because deletions shift them. In the log's `Row` column write the job ID.

## Listing shape

| Col | Field | Notes |
|---|---|---|
| A | Company | from the card |
| B | Role | from the card |
| C | Location | from the card |
| D | Link | `linkedin.com/jobs/view/<id>/` |
| E–H | Experience, CTC, MBA, Apply link | usually blank: read them from the job page |
| I | Found | when the scout added it |
| J | Posted | use as `Posted` in the log |
| M | Status | written by auto-apply, same words as the log |
| N | Status updated | `NOW` |
| O | Status note | how it was applied, the skip reason, or the question for the user |

**The scout never opens the JD, so every filter that needs the JD runs here:** budget, MBA, experience, internship, weak fit.

## Quirks

- Treat the job page as the truth. A title can hide an internship tag.
- Expect Easy Apply or "Apply on company website", never a recruiter post.
