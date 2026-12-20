# Job Hunt Autopilot

A set of Claude Code skills that find jobs on LinkedIn for you and apply to them through your own Chrome, with honesty rules built in. It also writes cover letters. You set it up by talking to Claude: one command, about 30–45 minutes.

## What it does

| Part | What happens | Cost |
|---|---|---|
| **Scout** | Searches LinkedIn Jobs for your target roles in your city (past 24h), filters by title, company and location, and adds new matches to a Google Sheet you own. It can also search LinkedIn hiring posts. | Tiny (runs on Haiku) |
| **Auto-apply** | Opens each new listing and checks your filters (location, budget, years asked, seniority). Applies via LinkedIn Easy Apply, company forms and Google Forms. Email-only listings become **Gmail drafts** with your resume attached. Writes every result to a log and back to the sheet. | Where your usage goes (Sonnet, ~15–40 turns per listing) |
| **Cover letters** | Paste a JD and ask for a cover letter. You get a one-page PDF built only from your own evidence. | One conversation |
| **Summary email** | Optional: after each run you get an email listing what was applied, drafted and needs you. | Tiny |

**It will never:** send an email (drafts only), create an account or type a password, solve a CAPTCHA, or claim anything that isn't in your resume and evidence bank. Anything it can't finish is marked **needs-you** and the tab is left open for you.

By default it fills forms and **leaves them for you to review and submit**. You can switch to automatic submitting once you trust it.

## What you need

- A Mac (scheduling uses macOS launchd. On Windows or Linux everything works by hand, and setup can adapt the scheduler).
- [Claude Code](https://claude.com/claude-code) with a Claude Pro or Max plan.
- Google Chrome, with the **Claude in Chrome** extension and your LinkedIn logged in.
- The **Google Drive** and **Gmail** connectors switched on at claude.ai → Settings → Connectors.
- Your resume as a PDF.

Setup checks all of this and walks you through anything missing.

## Get started

```bash
git clone https://github.com/VedantChandak/job-hunt-autopilot.git ~/job-hunt-autopilot
cd ~/job-hunt-autopilot
claude
```

Then type:

```
/setup
```

Clone it into your home folder as shown, **not** into Desktop, Documents or Downloads. macOS blocks scheduled jobs from reading those folders.

Claude will:
1. Explain how it all works.
2. Check your machine (Chrome, the extension, connectors, LinkedIn login).
3. Ask a few big choices: your plan, auto-submit or review, post search, connection requests, schedule.
4. Read your resume and interview you to build your **evidence bank**, the only source of claims the system will ever make. Take your time here.
5. Collect your standard form answers (CTC, notice period, and so on).
6. Ask what roles, location and filters you want.
7. Create your scout Google Sheet.
8. Run a test scout and one test application that stops before Submit, so you can check every field.
9. Optionally install the schedule.

## Day to day

- Check the **Status** column in your sheet, or the summary email.
- Open the tabs marked `needs-you` or `ready-to-submit` and finish them.
- Review and send the Gmail drafts you like.
- Ask Claude in plain words to change anything: *"skip roles at X"*, *"add Pune"*, *"apply less often"*, *"switch on auto-submit"*.

| Command | Does |
|---|---|
| `/linkedin-scout` | Find new roles now |
| `/auto-apply` | Apply to everything new now |
| `/cover-letter` + paste a JD | One-page cover letter PDF |
| `/setup` | Change any part of the setup |

## Usage on a Pro plan

Scouting is nearly free. Applying is the expensive part. On Pro, setup defaults to scouting every 2 hours and applying twice a day, about 6 listings each time, so you still have room for normal Claude use. `.claude/skills/auto-apply/logs/usage.tsv` shows what every run cost. If you hit limits, ask Claude to "apply less often".

## Privacy

Your details live only in `config/settings.json`, `config/profile.md`, `Core/` and `Applications/`, and all of them are gitignored. `git pull` to get updates is safe. Don't force-add those files or push this folder anywhere public.

## LinkedIn caution

Automated activity on LinkedIn carries some risk of the account being rate-limited or restricted. The scout is light: one search per hour at most, results read in the background. Automatic connection requests are **off by default**. If you switch them on, keep the daily cap low. If LinkedIn ever warns you, stop the schedule (`launchctl bootout gui/$(id -u)/com.jobhunt.autoapply`) and turn connection requests off.

## How it's built

```
config/            settings.example.json, profile.example.md   (your copies are gitignored)
Core/              your resumes + Evidence_Bank.md              (gitignored)
Applications/      log, run history, cover letters              (gitignored)
.claude/skills/
  setup/           the onboarding interview
  linkedin-scout/  SKILL.md + scout-extract.js (one in-page script, all searches in hidden iframes)
  auto-apply/      SKILL.md, sources/, reference/form-playbook.md, run.sh (scheduled entry point), report and email helpers
  cover-letter/    SKILL.md + HTML template rendered to PDF with headless Chrome
```

When a run hits a new kind of form and learns something, it adds the lesson to `reference/form-playbook.md`, so the system gets better the more you use it.
