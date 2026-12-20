# Source: linkedin-connect

Active only when `features.connect_requests` is true in `config/settings.json`.

**What:** follow-ups for DM-only hiring posts. When a post's only route is "DM me", auto-apply sends the poster a connection request (with a short note when LinkedIn allows) and records them in the log's **"Waiting on connection"** table. This source is the second half.
**Where:** the "Waiting on connection" table in `Applications/_Auto_Apply_Log.md`.

## How work gets here

The scout run's "Connections check" counts `connect_due`: requested rows that left the Sent list, requested rows older than 21 days, and queued rows while under today's cap. `run.sh` starts `SOURCES=linkedin-connect` when it is above 0.

## What to do with each due row

Open the row's Profile link.

| Profile shows | Do |
|---|---|
| **1st** degree, Note `yes` | Accepted. **Send nothing:** the note was the one message. Status `accepted`; the listing's log line becomes `applied`. |
| **1st** degree, Note `no` | Accepted. Send the message (playbook "DM-only posts" step 6). Status `messaged`. |
| Pending | Not yet. Leave it. |
| Connect available again | Ignored. Status `not-accepted`. No second request. |
| requested > 21 days | Status `expired`. Don't withdraw, don't message. |
| `queued` | Send the request now (playbook steps 2–5) unless today's cap is reached. |

Update the row's Status and Updated cells, and the listing's own log line.

## Hard rules

- **One request and one message per person, ever.** A note counts as the message. Before messaging, open the conversation: if it has any message from either side, send nothing and log `needs-you – thread has messages`. The user replies to people themselves.
- Never withdraw an invitation or click anything on the Sent page.
- Never message anyone not in the table.
