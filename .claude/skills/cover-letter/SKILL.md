---
name: cover-letter
description: Turn a pasted job description into a one-page cover letter PDF for the user, grounded only in their evidence bank (or a short hiring-team message in chat when the form takes no attachment). Use whenever a JD is pasted or linked and the user wants a cover letter, covering note, application message or "why I'm a fit" write-up. Also use to revise a letter in Applications/.
---

# Cover letter from a JD

## Before writing anything

Read these, in order. Don't draft from memory.

1. `Core/Evidence_Bank.md`: every claim in the letter must trace to a line in it.
2. The resume named as default in `config/profile.md` (in `Core/`). Extract with `python3 -c "import pypdf; print(pypdf.PdfReader('Core/<file>').pages[0].extract_text())"`. **Outbound numbers and dates follow the resume**, so the reader sees figures consistent with what's attached. Recompute any "over N months" phrase from the resume's dates.
3. `config/profile.md`, for name, contact line and sign-off.
4. **Earlier letters to the same company** (scan `Applications/` folder names). If one exists, open on a different fact and lead with a different metric. A recruiter may see both side by side.
5. **One fact about the company that is not in the JD**, from a quick web search (funding, a launch, a market move). Report its source in chat. A letter with no outside fact beats one with a guessed fact.

## The four accuracy rules

1. **Never invent or inflate a number.** Not in the bank or resume → not in the letter. Ask rather than estimate.
2. **Keep the qualifiers.** Tightening a sentence must not drop the hedge that makes it true.
3. **Select, never re-narrate.** Choose from existing evidence. Don't invent a new career story for this role.
4. **Never claim a tool, method, certification or domain** the evidence bank lists as "don't have" or "ask before claiming". Ask.

## Naming one gap

Every JD lists things the user hasn't done. Naming one makes the rest credible. In **one short paragraph, second-to-last**:

1. Name the gap plainly. No "limited exposure to".
2. Say what is genuinely adjacent, without calling it equivalent.
3. Turn it forward: why that makes the role attractive, and what discipline does transfer.

- **One gap. Two only if the second is a single clause.**
- **Only gaps invisible on the CV that the letter can answer.** Never a countable hard filter the screener already has (years, degree, location, notice, salary): naming it invites the filter.
- Tooling gap → "built the reporting, just not in that tool". Domain gap → "the judgement transfers where category knowledge doesn't".
- Never apologise. Never "I learn quickly".
- The close must not refer back to the gap.

## Naming what the role would teach them

Where the letter says *why this role*, say plainly that part of the draw is what this specific company, team or domain would teach. One or two sentences, specific enough that it wouldn't survive a find-and-replace of the company name. A claim about the role, not about the user. Keep it separate from the gap paragraph.

## Voice

- First person, past tense, active. Specifics over adjectives.
- **The problem handed over, then what was built, then the number.** Never the number alone.
- Bold 2–3 numbers at most, never a company or product name.
- Use the company's own words for its mandate once, early.
- Ban: "leverage", "synergy", "passionate about", "dynamic self-starter", "proven track record", "wear many hats", "hit the ground running".
- Short sentences. At most one em-dash per paragraph.

## Structure

Six paragraphs, **480–540 words**, hard ceiling.

1. **Open on the team's actual mandate**, and claim the specific overlap. The first sentence holds a claim or fact, and may not contain "apply", "applying", "role" or "position".
2. **Flagship experience:** the problem, what was built, the scale, the outcome.
3. **The second thing the JD asks for**, picked from the JD, not from habit.
4. **A third dimension** (often AI or tooling fluency, landed on judgement), or more depth on 2–3 if the JD calls for it.
5. **The gap paragraph.**
6. **Close on the company's stakes**: one sentence of ask, one of thanks.

For a **short-form message** (a form text box), give two versions in chat: ~250 words and ~130 words. Check the form's character rules.

## The deliverable is one PDF

Produce exactly one file: `Applications/YYYY-MM_Company_Role-slug/<First>_<Last>_Cover_Letter.pdf`.

- Write `cover_letter.html` (copied from `reference/template.html`, contact line from profile.md, accent colour matched to the company) to a temp/scratch directory, not the application folder.
- Render with headless Chrome:
  ```bash
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu --no-pdf-header-footer \
    --print-to-pdf="Applications/<folder>/<First>_<Last>_Cover_Letter.pdf" "file://<scratch>/cover_letter.html"
  ```
- **It must fit one page**: `python3 -c "import pypdf; print(len(pypdf.PdfReader('<pdf>').pages))"`. If it spills, cut words. Never go below 10.2pt type.
- Don't paste the full letter in chat. Report the checklist instead. Save the JD only if the user asks.

## Never

- Rewrite a letter that was already sent: the PDF in its folder is the record.
- Edit anything in `Core/` from a tailored document.

## Finish by

Reporting each line so the user can overrule a judgement call:

| Check | Limit |
|---|---|
| Page count | exactly 1 |
| Word count | 480–540 |
| Em-dashes | ≤ 1 per paragraph |
| Bolded items | 2–3, all numbers |
| First sentence | a claim or fact; no "apply", "role", "position" |
| Outside company fact | exactly 1, source given |
| Gaps named | 1 (2 if the second is one clause); none a CV-visible hard filter |
| Close | doesn't refer back to the gap |

Then: the gap named, what the learning line says the role would teach, and anything deliberately not claimed.
