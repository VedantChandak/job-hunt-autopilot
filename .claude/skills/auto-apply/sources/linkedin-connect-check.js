// Run with javascript_tool on https://www.linkedin.com/mynetwork/invitation-manager/sent/ . READ ONLY: never click Withdraw.
// Keep the leading `await`. Paste the whole file with WAITING filled in.
//   WAITING = the profile slugs (the part after /in/) of every row in the log's "Waiting on connection" table whose
//             Status is `requested`, in table order. Example: ['niraj-chaudhary-123', 'kavita-dubey'].
// It scrolls the Sent list until every invitation sent in the last 30 days has loaded, then says, by position in WAITING,
// which are still pending and which have left the list (accepted, ignored-and-removed, or withdrawn: auto-apply checks
// the profile to tell which). It returns positions, not URLs.
// Output: {loaded, still_pending:[i], left_list:[i], oldest_loaded}
await (async () => {
  const WAITING = [];

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await sleep(3000);
  if (!/invitation-manager\/sent/.test(location.href)) return { error: 'not on the Sent invitations page', url: location.pathname };
  const slugs = () => new Set([...document.querySelectorAll('a[href*="/in/"]')].map(a => decodeURIComponent((a.getAttribute('href').match(/\/in\/([^/?#]+)/) || [])[1] || '').toLowerCase()).filter(Boolean));
  const oldest = () => { const m = [...document.body.innerText.matchAll(/Sent (\d+) (minute|hour|day|week|month|year)s? ago/g)].pop(); return m ? m[1] + ' ' + m[2] : ''; };
  const tooOld = () => /\d+ (month|year)s? ago|[5-9] weeks? ago/.test(oldest());
  const scroller = [...document.querySelectorAll('main, [class*="scaffold"]')].find(e => e.scrollHeight > e.clientHeight + 100) || document.scrollingElement;
  let last = -1, stall = 0;
  for (let i = 0; i < 60 && !tooOld(); i++) {
    const n = slugs().size;
    if (n === last) { if (++stall >= 4) break; } else stall = 0;
    last = n;
    const more = [...document.querySelectorAll('button')].find(b => /^(show|load) more/i.test((b.textContent || '').trim()));
    if (more) more.click();
    scroller.scrollTop = scroller.scrollHeight; window.scrollTo(0, document.body.scrollHeight);
    await sleep(1300);
  }
  const s = slugs();
  const still = [], left = [];
  WAITING.forEach((w, i) => (s.has(String(w).toLowerCase()) ? still : left).push(i));
  return { loaded: s.size, still_pending: still, left_list: left, oldest_loaded: oldest() };
})();
