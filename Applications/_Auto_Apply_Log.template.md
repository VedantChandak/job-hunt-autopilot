# Auto-apply log

Written by the `auto-apply` skill. One line per listing it has looked at, so nothing is applied to twice. Append only. Never rewrite past lines except to resolve a `needs-you`, `ready-to-submit` or `drafting` line.

## Where each source is up to

Replace the cell each run, never append history to it.

| Source | Feed | Last processed | Updated |
|---|---|---|---|
| linkedin-scout | Scout sheet, Jobs tab | — (new = job ID not in this log) | — |
| linkedin-posts | Scout sheet, Posts tab | — (new = short code not in this log, Status blank) | — |
| linkedin-connect | "Waiting on connection" below | — | — |

## Waiting on connection

Posters of DM-only listings sent a connection request. One row per person. Status: `queued` · `requested` · `accepted` · `messaging` · `messaged` · `not-accepted` · `expired`.

| Requested | Person | Profile | Post | Company – role | Note | Status | Updated |
|---|---|---|---|---|---|---|---|

## Results

`applied` = submitted · `ready-to-submit` = filled, tab left open for you · `drafted` = Gmail draft with resume verified · `drafting` = draft in progress · `needs-you` = blocked, see note · `closed` = no longer accepting · `skipped` = failed a filter · `already-applied` · `test-filled` = verify-mode run · `connect-sent` = DM-only post, connection request out

| Processed | Source | Posted | Row | Company | Role | Link | Result | Resume | Notes |
|---|---|---|---|---|---|---|---|---|---|
