// Screenshots of the finished demo notebook for Remry's README (docs/images there).
// node readme-shots.js <out-dir>  →  <out-dir>/readme/<name>.png, 1280×800 at 2x
// Whole pages with the right panel open, unlike the landing page's stills (shots.js), which are cut
// to fit the page's cards.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(process.argv[2] || '.', 'readme');
const BASE = 'http://127.0.0.1:5173';
const ids = JSON.parse(fs.readFileSync(path.join(__dirname, 'ids.json'), 'utf8'));

const expandPriya = async (p) => {
  await p.locator(`li:has(> .node[data-person-id="${ids['Priya Shah']}"]) > button.count`).click();
  await p.waitForTimeout(400);
};

// panel: whether the right panel (todos and notes) is open.
const SHOTS = [
  { name: 'org-map', path: '/app/orgmap', before: expandPriya, panel: false },
  { name: 'person', path: `/app/people/${ids['Dana Park']}` },
  { name: 'goal', path: `/app/goals/${ids['Grow the newsletter to 20,000']}` },
  { name: 'wiki-page', path: `/app/wiki/${ids.HubSpot}` },
  // The Sync section (prompt and sources) starts folded: open it.
  { name: 'sync-brief', path: `/app/projects/${ids['New checkout']}?doc=${ids['New checkout brief']}`,
    before: async (p) => { await p.locator('section.sync-section h4 button').first().click(); await p.waitForTimeout(600); } },
  { name: 'sheet', path: `/app/wiki/${ids.Software}` },
  { name: 'drawing', path: `/app/wiki/${ids['Customer journey']}` },
  { name: 'doc-charts', path: `/app/groups/${ids.Marketing}?doc=${ids['Q3 review']}` },
  { name: 'home', path: '/app' },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  for (const s of SHOTS) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
    // Remry closes the right panel on a session's first page (src/app.html), so mark the session as
    // started, and the panel open or closed.
    await ctx.addInitScript((open) => {
      try {
        localStorage.setItem('remry:panel-width', '380');
        if (open) localStorage.removeItem('remry:right-open'); else localStorage.setItem('remry:right-open', 'false');
        sessionStorage.setItem('remry:session', '1');
      } catch { /* none */ }
    }, s.panel !== false);
    const p = await ctx.newPage();
    await p.goto(BASE + s.path, { waitUntil: 'networkidle' });
    await p.waitForTimeout(1500);
    if (s.before) await s.before(p);
    await p.evaluate(() => document.activeElement?.blur());
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, `${s.name}.png`) });
    await ctx.close();
  }
  await b.close();
  console.log('readme shots done', SHOTS.length);
})().catch((e) => { console.error(e); process.exit(1); });
