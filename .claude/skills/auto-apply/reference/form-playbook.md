# Form playbook

How each kind of application page behaves. Every rule here was learned on a real application. **Add to this file whenever a run hits something new**, so the next run doesn't repeat the mistake.

All answers come from `config/profile.md` and `Core/Evidence_Bank.md`. Nothing here is a value: it says *where* the value comes from.

## Choosing the resume

Use the table in profile.md's "Resumes" section. Default unless a row's "Use when" clearly fits the role. Two rows fit equally → `needs-you`.
- **File inputs:** upload the local file from `Core/`.
- **Drive pickers:** paste the exact Drive link from profile.md into the picker's search, never search by name. Drive often holds old files with the same name.

## LinkedIn Easy Apply

A multi-page modal. Go through every page before submitting.

1. **Contact info:** prefilled. Check email and phone match profile.md.
2. **Resume:** pick the right one from LinkedIn's saved list only if its name *and* upload date match the current file. If unsure, upload the file from `Core/` fresh.
3. **Work experience:** LinkedIn prefills from the saved profile, which often doesn't match the resume. On every application:
   - **Delete** each entry not in profile.md's work-history table ("Delete experience" → "Remove"). This affects only that application.
   - Fix titles, dates and description figures to match profile.md exactly.
4. **Education:** exactly the entries in profile.md's education table. Delete the rest.
5. **Screening questions:**
   - Numeric CTC fields take full rupees (profile.md gives both forms).
   - Notice period, total experience, "years in <function>": from profile.md.
   - Yes/no on experience profile.md or the evidence bank supports: **Yes**. On things neither shows (a named tool, a domain, people management, a degree): **No**, unless profile.md's "Skill answers" section says otherwise.
   - Relocate/commute to a target location: from profile.md.
   - Languages: from profile.md.
6. **Review page:** untick "Follow company". Then Submit if `features.auto_submit`, otherwise stop here and leave the tab open (`ready-to-submit`).
7. **After submitting:** "Update your profile?" → **Not now**.

"No longer accepting applications" → `closed`.

## LinkedIn "Apply on company website"

The button goes through `linkedin.com/safety/go?url=...`. Get the real URL with JavaScript instead of clicking:

```js
const a=[...document.querySelectorAll('a')].find(x=>/Apply/.test(x.innerText)&&x.href.includes('safety/go'));
decodeURIComponent(new URL(a.href).searchParams.get('url')).split('?')[0]
```

## LinkedIn posts

Read the whole post, then in this order:
1. A `/jobs/view/` link → use that.
2. Otherwise a form link → use that.
3. Otherwise only an email address → Gmail draft (recipe below), if `features.email_drafts`.
4. Otherwise "DM me" / "message me" → "DM-only posts" below if `features.connect_requests`, else `needs-you – DM-only`.
5. None of these (or only "comment below") → `needs-you`. Never comment on a post.

Whatever route is used, if the post also asks for an email, draft that too after the form.

## The email

Written for a person hiring who gives it ten seconds and needs three answers: can they do this job, why us, can they start.

- **Subject:** whatever the post asks for, otherwise `Application – <Role> – <Full name>`.
- **Body:** about 120–150 words, plain text, in this order:
  1. **Hook, 1–2 sentences:** the role and a one-line pitch aimed at what this role needs. If a form application was also made, say so.
  2. **Proof, 2–3 bullets:** each answers a specific ask in the post, leads with an outcome, and uses figures from the evidence bank's "Strongest facts" list (and matching the attached resume). Top need first.
  3. **Why this company, 1–2 sentences:** specific to their business, plus what the role would teach the user. Never "I learn quickly".
  4. **Logistics, one line:** location, availability/notice, years of experience as a plain fact, and a direct answer to every question the post asked (CTC only if asked).
  5. **Close:** "Resume attached, happy to talk whenever suits." Then the sign-off name and phone from profile.md.
- **No gap line, no weakness.** First emails sell. Honesty still binds: no claim outside the evidence bank, qualifiers kept, never imply a requirement that isn't met (say nothing about it instead).

**How to create the draft.** Do the steps in order and skip none.

1. **Check nothing has gone to this address already:** `list_drafts` with `to:<address>` and `search_threads` with `in:sent to:<address>`. Found → don't draft again; log `already-applied` (sent) or `drafted` (existing draft).
2. **Check every claim before the draft exists.** Go sentence by sentence against the evidence bank: each figure credited to the right company, no cause or method the bank doesn't state, qualifiers kept.
3. **Log first, then create.** Append the log line with result `drafting` and the address, *then* call `create_draft` with `to`, `subject` and plain-text `body`. If the run dies after this, the next run checks Drafts and Sent instead of drafting again. Don't type the body in Gmail web: the compose window has a second hidden "Message Body" box and typed text can vanish.
4. **Attach the resume in Chrome:** open the draft's `viewUrl` in a new tab, find the compose window's `input[type=file]`, `file_upload` the local `Core/` file, wait for "Draft saved", close the tab.
5. **Verify with `get_draft` (format `PLAIN_TEXT`):** the body is there and `attachments` lists the resume.
6. **Only then** change the log line to `drafted`.

**If a draft can't be finished**, never leave it looking ready. Before the attachment, `update_draft` may fix the body. If it still can't be finished, disarm it: subject starts `[DO NOT SEND – <why>]`, `to` emptied, first body line `To: <address> once fixed`. Log `needs-you`. **Never call `update_draft` after the resume is attached:** it drops the attachment.

**Never send.**

## DM-only posts: connect, then message

Only when `features.connect_requests` is true, and only after the listing passed every filter. Connection requests and messages are sent (LinkedIn has no drafts) and cannot be taken back, so check every word first.

1. **Who:** the person who wrote the post. A company page or job board with no person named → `needs-you – no person to connect with`.
2. **Already in touch?** Look them up in the log's "Waiting on connection" table by profile link. Already there → add this role to their row, send nothing new. Otherwise open their profile: **1st** degree → step 6. **Pending** → add the row as `requested`. Else → step 3.
3. **Daily cap:** count today's rows. At `features.connect_daily_cap`, add the row as `queued`.
4. **Send the request:** Connect (or More → Connect) → **Add a note** → type the note → Send. If LinkedIn refuses a note (free-plan limit), **Send without a note**. If it asks for their email → close, `needs-you`. Weekly limit reached → `queued`, send no more this run. Verify the button now reads **Pending**.
5. **Record it:** add a row (Requested `NOW`, Person, Profile, Post, Company – role, Note yes/no, Status `requested`). Log `connect-sent`.
6. **The message, only when no note went out** (no-note request after acceptance, already 1st degree, or Message-only profile). Open the conversation: any earlier message → send nothing. Set the row `messaging` *before* clicking Send, send, confirm it shows, set `messaged`, change the listing to `applied`.

**The note** (max 200 characters; count them): "Hi <first name>, saw your post for the <role> role at <company>. I'd love to be considered: <one line of strongest relevant facts>. Happy to share my resume."

**The message:** the email spec shortened to 80–110 words. Opens "Hi <first name>, thanks for connecting." Ends with the resume's Drive link from profile.md. Never a second message or follow-up.

## Google Forms

- Fields often carry **hidden numeric validation** ("Must be a number" appears only after Submit). Submit, read the page for that text, fix those fields with digits only (phone without +country code, years, notice days), submit again.
- **File upload** (the picker is a cross-origin iframe, so `file_upload` can't see inside it):
  1. Open and measure it with one `javascript_tool` call (never return the iframe `src`):
     ```js
     const b=[...document.querySelectorAll('[role=button]')].find(e=>/Add File/.test(e.innerText)); b.scrollIntoView({block:'center'}); b.click();
     await new Promise(r=>setTimeout(r,3000));
     const r=[...document.querySelectorAll('iframe')].map(i=>i.getBoundingClientRect()).find(r=>r.width>300&&r.top>=0);
     JSON.stringify({vw:innerWidth,L:r.left,T:r.top,W:r.width,H:r.height})
     ```
  2. With the screenshot frame width (take one at `scale: 0.1` if none yet), `k = frameWidth / vw`; a point at fraction (fx, fy) is `((L + fx·W)·k, (T + fy·H)·k)`.

     | Control | fx | fy |
     |---|---|---|
     | My Drive tab | 0.139 | 0.149 |
     | Search box (after My Drive) | 0.578 | 0.057 |
     | Magnifier | 0.284 | 0.057 |
     | Insert | 0.945 | 0.958 |
  3. In one `browser_batch`: click My Drive, wait 2s, click the search box, type the resume's Drive link, click the magnifier, wait 3s, click Insert, wait 3s.
  4. Verify with JS that the resume's file name now appears in `document.body.innerText`. If not, one screenshot, adjust once, else `needs-you`.
- Clicking a field by `ref` sometimes doesn't register. After filling, **read the values back with JS**; empty → scroll into view and click by coordinates.
- A successful submit lands on `/formResponse` with a thank-you message.

## Other portals

- iimjobs, Naukri, Workday and anything else that needs a login or sign-up → `needs-you – login`, tab left open.
