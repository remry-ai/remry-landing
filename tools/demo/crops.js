// Cuts the pieces of the app each demo example changed, from the finished notebook (finish.py), at 3x.
// node crops.js <out-dir>  →  <out-dir>/crops/<name>.png and crops.json (each crop's size and highlight)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(process.argv[2] || '.', 'crops');
const BASE = 'http://127.0.0.1:5173';
const ids = JSON.parse(fs.readFileSync(path.join(__dirname, 'ids.json'), 'utf8'));

const expandPriya = async (p) => {
  await p.locator(`li:has(> .node[data-person-id="${ids['Priya Shah']}"]) > button.count`).click();
  await p.waitForTimeout(500);
};
const box = async (p, sel) => p.locator(sel).first().boundingBox();
// A doc section: from its heading down, so the crop never starts mid-paragraph.
const section = (title, height) => async (p) => {
  const h = await p.locator('h2', { hasText: title }).first().boundingBox();
  return { x: 33, y: Math.round(h.y) - 16, width: 640, height };
};

// Each crop: the page, the rectangle (CSS pixels in a 1280×800 window, panel 380 wide), and
// optionally what to ring in it.
const CROPS = [
  { name: 'org-chart', path: '/app/orgmap', before: expandPriya, clip: { x: 452, y: 388, width: 376, height: 228 },
    hl: (p) => box(p, `.node[data-person-id="${ids['Dana Park']}"]`) },
  // Groups sits below "At a glance", so it's found by its heading rather than a fixed position.
  { name: 'dana-groups', path: `/app/people/${ids['Dana Park']}`,
    clip: async (p) => { const h = await p.locator('.section-header h4', { hasText: /^Groups/ }).first().boundingBox();
      return { x: 20, y: Math.round(h.y) - 14, width: 420, height: 98 }; } },
  { name: 'dana-todo', path: `/app/people/${ids['Dana Park']}`, clip: { x: 912, y: 54, width: 368, height: 84 } },
  { name: 'dana-note', path: `/app/people/${ids['Dana Park']}`, clip: { x: 912, y: 160, width: 368, height: 90 } },
  { name: 'sr-head', path: `/app/projects/${ids['Website redesign']}`, clip: { x: 20, y: 78, width: 300, height: 34 } },
  { name: 'sr-panel', path: `/app/projects/${ids['Website redesign']}`, clip: { x: 912, y: 54, width: 368, height: 166 } },
  { name: 'timeline', path: '/app/projects', clip: { x: 32, y: 365, width: 836, height: 149 },
    // The blocked project's row, found by its name.
    hl: async (p) => { const r = await p.getByText('Website redesign', { exact: true }).first().boundingBox();
      return { x: 34, y: r.y - 8, width: 832, height: 46 }; } },
  { name: 'goal-head', path: `/app/goals/${ids['Grow the newsletter to 20,000']}`, clip: { x: 20, y: 80, width: 470, height: 32 } },
  { name: 'goal-progress', path: `/app/goals/${ids['Grow the newsletter to 20,000']}`, clip: { x: 20, y: 262, width: 850, height: 66 } },
  { name: 'goal-chart', path: `/app/goals/${ids['Grow the newsletter to 20,000']}`, clip: { x: 24, y: 340, width: 620, height: 300 } },
  { name: 'goal-checkins', path: `/app/goals/${ids['Grow the newsletter to 20,000']}`, clip: { x: 24, y: 664, width: 520, height: 120 },
    // The newest check-in, found by its comment (its value also shows above, in the progress).
    hl: async (p) => { const r = await p.getByText('The webinar brought in another').first().boundingBox();
      return { x: 26, y: r.y - 5, width: 500, height: r.height + 10 }; } },
  { name: 'doc-campaigns', path: `/app/groups/${ids.Marketing}?doc=${ids['Q3 review']}`, clip: section('Campaigns', 364) },
  { name: 'doc-audience', path: `/app/groups/${ids.Marketing}?doc=${ids['Q3 review']}`, clip: section('Audience', 364) },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 3 }); // 3x, since story.html enlarges some
  // The panel crops need the right panel open. Remry closes it on a session's first page (src/app.html),
  // so mark the session as started and the panel as open.
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('remry:panel-width', '380');
      localStorage.removeItem('remry:right-open');
      sessionStorage.setItem('remry:session', '1');
    } catch { /* none */ }
  });
  const p = await ctx.newPage();
  const meta = {};
  for (const c of CROPS) {
    await p.goto(BASE + c.path, { waitUntil: 'networkidle' });
    await p.waitForTimeout(900);
    if (c.before) await c.before(p);
    await p.evaluate(() => document.activeElement?.blur());
    const clip = typeof c.clip === 'function' ? await c.clip(p) : c.clip;
    await p.screenshot({ path: path.join(OUT, `${c.name}.png`), clip, fullPage: true });
    const h = c.hl ? await c.hl(p) : null;
    meta[c.name] = { w: clip.width, h: clip.height,
      hl: h && { x: h.x - clip.x, y: h.y - clip.y, w: h.width, h: h.height } };
  }
  fs.writeFileSync(path.join(OUT, 'crops.json'), JSON.stringify(meta, null, 1));
  await b.close();
  console.log('crops done', Object.keys(meta).length);
})().catch((e) => { console.error(e); process.exit(1); });
