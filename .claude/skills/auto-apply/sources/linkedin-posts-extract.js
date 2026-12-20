// Run with javascript_tool from any linkedin.com page. Two calls: this file STARTS the search in the background and
// returns at once (javascript_tool gives up after 45s). Then poll with:
//   await (async()=>{for(let i=0;i<40&&!(window.__postScout||{}).done;i++)await new Promise(r=>setTimeout(r,1000));const s=window.__postScout;return s.done?s.out:{running:true,progress:s.progress}})()
// Repeat the poll until it returns the result instead of {running:true}.
// Keep the leading `await`. Paste the whole file with the placeholders replaced (LinkedIn's CSP blocks loading it any other way):
//   __NOW__       = the run's NOW, as a quoted string 'YYYY-MM-DD HH:MM'
//   __DATE__      = 'past-24h' (normal) or 'past-month' (one-off backfill), quoted
//   __MAX_AGE_H__ = 24 normally, 720 for the backfill
//   __CFG__       = the "linkedin" object from config/settings.json, as JSON
// One search per phrase: hiring "<phrase>" <post_cities>, newest first, each in a hidden iframe, all in parallel.
// Without the city group most results are worldwide remote boards and US staffing. Nested ORs return nothing, so it is one phrase per search.
// For posts that survive the filters it clicks the post's own "Copy link to post" (the clipboard is intercepted, nothing is
// copied) to get its lnkd.in/p/ short link. That code is stable per post for your account.
// localStorage.__postSeen = keys of posts already scouted. Kept keys go to __postPending. Only after the sheet append succeeds, commit with:
//   s=new Set(JSON.parse(localStorage.__postSeen||'[]'));JSON.parse(localStorage.__postPending||'[]').forEach(i=>s.add(i));localStorage.__postSeen=JSON.stringify([...s].slice(-5000));localStorage.__postPending='[]'
// Output: {kept:['short|author|first line|posted|phrase'], rej:{reason:n}, cards, failed:[phrases], nolink:n}
await (async () => {
  const NOW = __NOW__;
  const DATE = __DATE__;
  const MAX_AGE_H = __MAX_AGE_H__;
  const CFG = __CFG__;

  const PHRASES = CFG.post_phrases;
  const CITIES = CFG.post_cities;
  const MAX_SCROLLS = DATE === 'past-month' ? 220 : 12; // 3 posts load per scroll
  // A post matches the search words anywhere, so the role itself must show up near the top of the post (where the title sits).
  const ALLOW = new RegExp(CFG.title_allow_regex, 'i');
  // Big orgs are checked on the post's first line only (a headline saying ex-Google is fine).
  const BIG = CFG.big_org_regex ? new RegExp(CFG.big_org_regex, 'i') : null;
  const TITLE_EXCLUDE = (CFG.title_exclude || []).map(([l, r]) => [l, new RegExp(r, 'i')]);
  const top = p => (p.first + '\n' + p.body.slice(0, 350));
  const REJECT = [
    ['not a target role', (t, p) => !ALLOW.test(top(p))],
    ['engineering title', (t, p) => /engineer\b|developer\b|architect\b|\bTPM\b|technical (program|product)/i.test(p.first)],
    ['big org', (t, p) => BIG && BIG.test(p.first)],
    ['excluded title', (t, p) => TITLE_EXCLUDE.some(([, r]) => r.test(p.first))],
    ['not hiring', t => !/hiring|we('| a)re looking|i('| a)m looking for|looking for (a|an)\b|open (role|position)|join (our|us|the team)|vacanc|opening|apply|send (your )?(cv|resume)|dm me/i.test(t)],
    ['job seeker', t => /open ?to ?work|(exploring|seeking) (my next|new) (role|opportunit)|my next (role|opportunity|chapter)|(i am|i'm) (actively )?(exploring|seeking|open to)( new)? (roles|opportunit)|looking for (a )?(new )?(job|role|opportunit)/i.test(t)],
    ['internship', t => /\bintern(ship)?s?\b|stipend|summer program/i.test(t) && !/full[- ]time/i.test(t)],
    ['staffing / abroad', t => /\bC2C\b|\bW2\b|H-?1B|bench sales|US IT staffing|\bOPT\b/i.test(t)],
  ];

  const now = new Date(NOW.replace(' ', 'T'));
  const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const UNIT = { m: 1 / 60, h: 1, d: 24, w: 168, mo: 720 };
  const posted = (n, u) => {
    const d = new Date(now.getTime() - n * UNIT[u] * 3600e3);
    const day = `${d.getDate()} ${MO[d.getMonth()]}`;
    return u === 'm' || u === 'h' ? `${day}, ~${String(d.getHours()).padStart(2, '0')}:00` : `${day} (~${n}${u} before ${NOW.slice(5, 10)})`;
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const SEEN = new Set(JSON.parse(localStorage.getItem('__postSeen') || '[]'));
  const S = (window.__postScout = { done: false, progress: {}, out: null });
  const out = { kept: [], rej: {}, cards: 0, failed: [], nolink: 0 };
  const bump = r => (out.rej[r] = (out.rej[r] || 0) + 1);
  const runKeys = new Set();
  const pending = [];
  const MENU = 'button[aria-label^="Open control menu for post by"]';

  const card = b => { let e = b; while (e.parentElement && e.parentElement.querySelectorAll(MENU).length === 1) e = e.parentElement; return e; };
  const parse = (b) => {
    const t = (card(b).innerText || '').replace(/ /g, ' ');
    const author = b.getAttribute('aria-label').replace('Open control menu for post by ', '').trim();
    const m = t.match(/(?:^|\n)\s*(\d+)(mo|m|h|d|w)\s*(?:•[^\n]*)?\n/);
    let body = m ? t.slice(m.index + m[0].length) : t;
    body = body.replace(/^\s*(Follow|Connect|Join|Message)\s*\n/, '').trim();
    const first = body.split('\n').map(s => s.trim()).filter(s => s && s !== author && !/^(feed post|follow|connect|join|message|• ?\d+(st|nd|rd|th)\+?|.*reposted this)$/i.test(s))[0] || '';
    return { t, author, n: m ? +m[1] : null, u: m ? m[2] : null, body, first };
  };

  const run = phrase => new Promise(res => {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:-5000px;top:0;width:1200px;height:900px';
    f.src = '/search/results/content/?keywords=' + encodeURIComponent(`hiring "${phrase}" ${CITIES}`) + `&datePosted=%22${DATE}%22&sortBy=%22date_posted%22`;
    document.body.appendChild(f);
    const finish = r => { f.remove(); res(r); };
    setTimeout(() => finish({ phrase, failed: true }), 15 * 60e3);
    f.onload = async () => {
      try {
        const d = f.contentDocument, w = f.contentWindow;
        let copied = null;
        w.navigator.clipboard.writeText = async x => { copied = x; };
        await sleep(4000);
        const main = d.querySelector('main');
        if (!main || /sign in|join now|security verification|too many requests/i.test(d.title + ' ' + (d.body.innerText || '').slice(0, 400)) && !d.querySelector(MENU)) return finish({ phrase, failed: true, blocked: (d.body.innerText || '').slice(0, 120) });
        let last = -1, stall = 0;
        for (let i = 0; i < MAX_SCROLLS; i++) {
          const bs = d.querySelectorAll(MENU);
          S.progress[phrase] = bs.length;
          if (bs.length) { const p = parse(bs[bs.length - 1]); if (p.n != null && p.n * UNIT[p.u] > MAX_AGE_H) break; }
          if (bs.length === last) { if (++stall >= 4) break; } else stall = 0;
          last = bs.length;
          main.scrollTop = main.scrollHeight;
          await sleep(1300);
        }
        const keep = [];
        for (const b of d.querySelectorAll(MENU)) {
          const p = parse(b);
          out.cards++;
          if (p.n != null && p.n * UNIT[p.u] > MAX_AGE_H) { bump('older than window'); continue; }
          const key = (p.author + '|' + p.body.replace(/\W+/g, '').slice(0, 80)).toLowerCase();
          if (runKeys.has(key)) { bump('same post, other phrase'); continue; }
          runKeys.add(key);
          if (SEEN.has(key)) { bump('already scouted'); continue; }
          const why = REJECT.find(([, fn]) => fn(p.t, p));
          if (why) { bump(why[0]); continue; }
          keep.push([b, p, key]);
        }
        for (const [b, p, key] of keep) {
          copied = null;
          for (let tryN = 0; tryN < 2 && !copied; tryN++) { // one retry: about 1 click in 10 fails the first time
            b.scrollIntoView({ block: 'center' }); b.click(); await sleep(900 + tryN * 900);
            const it = [...d.querySelectorAll('[role="menuitem"]')].find(e => /copy link/i.test(e.textContent || ''));
            if (it) { it.click(); await sleep(900); } else { d.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }
          }
          const code = (copied || '').match(/lnkd\.in\/p\/([\w-]+)/);
          if (!code) { out.nolink++; continue; }
          out.kept.push([code[1], p.author, p.first.slice(0, 100).replace(/\|/g, '/'), p.n != null ? posted(p.n, p.u) : `(<${MAX_AGE_H}h)`, phrase].join('|'));
          pending.push(key);
        }
        finish({ phrase });
      } catch (e) { finish({ phrase, failed: true, error: String(e).slice(0, 120) }); }
    };
  });

  Promise.all(PHRASES.map(run)).then(rs => {
    rs.filter(r => r.failed).forEach(r => out.failed.push(r.phrase + (r.blocked ? ' (blocked: ' + r.blocked + ')' : r.error ? ' (' + r.error + ')' : '')));
    const seenShort = new Set();
    out.kept = out.kept.filter(k => { const c = k.split('|')[0]; if (seenShort.has(c)) return false; seenShort.add(c); return true; });
    localStorage.setItem('__postPending', JSON.stringify(pending));
    S.out = out; S.done = true;
  });
  return 'started: ' + PHRASES.length + ' searches, ' + DATE + ', max age ' + MAX_AGE_H + 'h. Poll for the result.';
})();
