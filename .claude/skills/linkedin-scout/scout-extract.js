// Run once, from any linkedin.com page, with javascript_tool. Keep the leading `await` (without it the tool returns {} before the searches finish).
// Paste the whole file (LinkedIn's CSP blocks eval, so it can't be loaded any other way) after replacing the two placeholders:
//   __MAX_AGE_H__  -> hours of postings to keep (WINDOW/3600 on a scheduled run, 24 by hand)
//   __CFG__        -> the "linkedin" object from config/settings.json, pasted as JSON
// It loads every keyword x PAGES search in hidden same-origin iframes, filters the cards in the page and returns only survivors plus reject counts.
// LinkedIn ignores f_TPR below 24h, so age is filtered here from the card's "x hours ago".
// localStorage.__scoutSeen (on linkedin.com) = job IDs already scouted. Kept IDs go to __scoutPending. Only after the sheet append succeeds, commit them with:
//   s=new Set(JSON.parse(localStorage.__scoutSeen||'[]'));JSON.parse(localStorage.__scoutPending||'[]').forEach(i=>s.add(i));localStorage.__scoutSeen=JSON.stringify([...s].slice(-3000));localStorage.__scoutPending='[]'
await (async () => {
  const MAX_AGE_H = __MAX_AGE_H__;
  const CFG = __CFG__;
  const PAGES = 2;
  const KEYWORDS = CFG.keywords;
  const GEO = CFG.geo_id;
  const re = s => (s ? new RegExp(s, 'i') : null);
  const ALLOW = re(CFG.title_allow_regex);
  const EXCLUDE = (CFG.title_exclude || []).map(([label, r]) => [label, re(r)]);
  const BIG = re(CFG.big_org_regex);
  const LOC = re(CFG.location_regex);

  const SEEN = new Set(JSON.parse(localStorage.getItem('__scoutSeen') || '[]'));
  const out = { kept: [], big: 0, rej: {}, cards: 0, failed: [] }; const pending = [];
  const ids = new Set();
  const bump = r => (out.rej[r] = (out.rej[r] || 0) + 1);
  const ageH = t => {
    const m = t.match(/(\d+) (minute|hour|day|week|month)s? ago/);
    if (!m) return null; // insight line shown instead of age; within 24h anyway
    return +m[1] * { minute: 1 / 60, hour: 1, day: 24, week: 168, month: 720 }[m[2]];
  };

  const load = url => new Promise(res => {
    const f = document.createElement('iframe');
    f.style.cssText = 'width:1200px;height:900px;position:fixed;left:-5000px;top:0';
    f.src = url; document.body.appendChild(f);
    let tries = 0, last = -1;
    const start = +(url.match(/start=(\d+)/) || [, 0])[1];
    const tick = () => {
      let n = 0, total = null;
      try {
        n = f.contentDocument.querySelectorAll('[componentkey^="job-card-component-ref-"]').length;
        const m = f.contentDocument.body.innerText.match(/(\d[\d,]*) results?\b|No matching jobs/);
        if (m) total = m[1] ? +m[1].replace(/,/g, '') : 0;
      } catch (e) {}
      // A page past the last result never gets cards: stop as soon as the result count says so, or a short search
      // waits ~22s per empty page and the whole script can pass the browser tool's 45s limit.
      if (n === 0 && total !== null && total <= start) { f.remove(); res([]); return; }
      if ((n > 0 && n === last) || tries++ > 25) {
        const cards = n > 0 ? [...f.contentDocument.querySelectorAll('[componentkey^="job-card-component-ref-"]')].map(c => [c.getAttribute('componentkey').slice(23), c.innerText]) : null;
        f.remove(); res(cards);
      } else { last = n; setTimeout(tick, 800); }
    };
    setTimeout(tick, 1500);
  });

  const urls = KEYWORDS.flatMap(k => [...Array(PAGES).keys()].map(p =>
    `/jobs/search-results/?keywords=${encodeURIComponent(k)}&geoId=${GEO}&f_TPR=r86400&sortBy=DD&origin=JOB_SEARCH_PAGE_JOB_FILTER${p ? '&start=' + 25 * p : ''}`));
  const pages = [];
  for (let i = 0; i < urls.length; i += 5) pages.push(...await Promise.all(urls.slice(i, i + 5).map(load)));

  pages.forEach((cards, i) => {
    if (!cards) { if (i % PAGES === 0) out.failed.push(KEYWORDS[i / PAGES]); return; }
    for (const [id, text] of cards) {
      if (ids.has(id)) continue; ids.add(id); out.cards++;
      let L = text.split('\n').map(s => s.trim()).filter(s => s && s !== '·');
      const title = L[0].replace(/ \(Verified job\)$/, ''); L = L.slice(1); if (L[0] === title) L = L.slice(1);
      const co = L[0] || '', loc = (L[1] || '').replace(/ \(.*\)/, '');
      const age = ageH(text);
      if (SEEN.has(id)) { bump('already seen'); continue; }
      if (L.some(s => /^Applied/.test(s))) { bump('already applied'); continue; }
      if (age !== null && age > MAX_AGE_H) { bump('older than window'); continue; }
      const ex = EXCLUDE.find(([, r]) => r && r.test(title));
      if (ex) { bump(ex[0]); continue; }
      if (ALLOW && !ALLOW.test(title)) { bump('title not on allow-list'); continue; }
      if (BIG && BIG.test(co)) { out.big++; continue; }
      if (LOC && loc && !LOC.test(loc)) { bump('outside target locations'); continue; }
      out.kept.push([id, title.slice(0, 80), co.slice(0, 40), loc, age === null ? '' : Math.round(age * 10) / 10 + 'h'].join('|'));
      pending.push(id);
    }
  });
  localStorage.setItem('__scoutPending', JSON.stringify(pending));
  return JSON.stringify(out);
})()
