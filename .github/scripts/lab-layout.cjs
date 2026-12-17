// 🧭 Practice Lab activity pages are laid out like the practice player (js/eapa-lab-layout.js): a breadcrumb bar
// (PRACTICE LAB · DAY N · ACTIVITY k OF n · name, with Save; no way back up there), the day's
// activities listed on the left with their status, the open one highlighted, and the activity's title and pills on top.
// The one way back is at the activity's foot: "← Back to Progress" beside "← Previous", and "✓ Back to Progress" on the
// last activity, both to the day. Every lab, at a laptop's 1366×768 and on a phone: no sideways scroll. Clicking an activity in the list opens it, and a
// graded activity says so.
// Usage: node .github/scripts/lab-layout.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = m => failures.push(m);

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', e => fail('page error: ' + e.message));
    await page.goto(BASE); await signIn(page, 'Lab', 'Layout', 'LL' + (Date.now() % 1000000));
    const tools = await page.evaluate(() => PRACTICE_TOOLS.filter(t => t.relates).map(t => t.id));
    if (tools.length < 5) fail(`expected the day labs, found ${tools.length}`);
    for (const id of tools) {
      await page.evaluate(async id => { goto('tool', id); await new Promise(r => setTimeout(r, 700)); wizardGoTo(1); }, id);
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        const ls = toolState.wizardLabels || [], d = parseInt(String(PRACTICE_TOOLS.find(t => t.id === state.toolId).relates).replace(/\D/g, ''), 10);
        const vis = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
        const items = [...document.querySelectorAll('.ll-side .ll-item')];
        return { d, n: ls.length, label: ls[1],
          crumb: (document.querySelector('.ll-crumbs') || {}).innerText || '',
          backs: [...document.querySelectorAll('#app button, #app a')].filter(vis).map(b => b.innerText.trim()).filter(t => /^(←|✓)?\s*(Back to|Return to)/.test(t)),
          prog: (() => { const x = document.querySelector('.wizard-screen:not([style*="none"]) .wizard-nav .nav-progress') || [...document.querySelectorAll('.wizard-nav .nav-progress')].find(vis); return x ? x.getAttribute('onclick') : null; })(),
          hero: vis(document.querySelector('.lab-hero')), tabs: vis(document.querySelector('.wizard-tabs')),
          side: vis(document.querySelector('.ll-side')), sideH: (document.querySelector('.ll-side-h') || {}).innerText || '',
          items: items.map(b => b.querySelector('.ll-t b').innerText), active: items.findIndex(b => b.classList.contains('active')),
          status: items.map(b => b.querySelector('.ll-st').innerText),
          title: (document.getElementById('llTitle') || {}).innerText || '', pills: (document.getElementById('llPills') || {}).innerText || '',
          every: vis(document.querySelector('.ll-every')), sw: document.documentElement.scrollWidth, w: innerWidth };
      });
      const tag = `${id} (Day ${r.d})`;
      if (!new RegExp(`Day ${r.d}`, 'i').test(r.crumb) || !/Activity 2 of/i.test(r.crumb) || !r.crumb.includes(r.label)) fail(`${tag}: the breadcrumb bar should read Practice Lab · Day ${r.d} · Activity 2 of ${r.n} · ${r.label}: ${JSON.stringify(r.crumb)}`);
      if (/Back to|Return to/.test(r.crumb) || !/Save/.test(r.crumb)) fail(`${tag}: the bar should keep Save and have no way back (it is at the foot): ${JSON.stringify(r.crumb)}`);
      if (JSON.stringify(r.backs) !== JSON.stringify(['← Back to Progress'])) fail(`${tag}: the page should have one way back, "← Back to Progress": ${JSON.stringify(r.backs)}`);
      if (r.prog !== `returnToLessonCard(${r.d})`) fail(`${tag}: "← Back to Progress" should go to Day ${r.d}: ${JSON.stringify(r.prog)}`);
      if (r.hero) fail(`${tag}: the big lab hero is still shown`);
      if (r.tabs) fail(`${tag}: the old pill tabs are still shown above the activity`);
      if (!r.side || r.sideH.toLowerCase() !== `day ${r.d}'s activities`) fail(`${tag}: no "Day ${r.d}'s activities" list on the left: ${JSON.stringify(r.sideH)}`);
      if (r.items.length !== r.n || r.items.join('|') !== (await page.evaluate(() => toolState.wizardLabels.join('|')))) fail(`${tag}: the list should hold every activity in order: ${r.items}`);
      if (r.active !== 1) fail(`${tag}: the open activity (2) should be highlighted in the list, got ${r.active}`);
      if (r.status.some(s => !/Not started|Graded|Practice/.test(s))) fail(`${tag}: each activity in the list says its status: ${r.status}`);
      if (r.title !== r.label || !/Activity 2 of/.test(r.pills) || !/One try/.test(r.pills)) fail(`${tag}: the activity's title and pills should open the panel: ${JSON.stringify([r.title, r.pills])}`);
      if (!r.every) fail(`${tag}: no "Every activity" link under the list`);
      if (r.sw > r.w) fail(`${tag}: the page scrolls sideways at 1366 (${r.sw}px)`);
      // the last activity's bottom button goes back to its day (Day 7's lab is drawn without its day), and is the only way back
      const last = await page.evaluate(() => { wizardGoTo(toolState.wizardLabels.length - 1);
        const vis = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
        const x = [...document.querySelectorAll('.wizard-nav .btn-primary')].find(vis) || document.querySelector('.wizard-nav .btn-primary');
        return { text: x.innerText.trim(), on: x.getAttribute('onclick'), progs: [...document.querySelectorAll('.wizard-nav .nav-progress')].filter(vis).length }; });
      if (!last.text.includes('Back to Progress') || last.on !== `returnToLessonCard(${r.d})` || last.progs) fail(`${tag}: the last activity's one button should be "✓ Back to Progress" and go to Day ${r.d}: ${JSON.stringify(last)}`);
    }

    // clicking an activity in the list opens it; a graded one says so
    await page.evaluate(async () => { goto('tool', 'calendar'); await new Promise(r => setTimeout(r, 700)); });
    await page.click('.ll-side .ll-item[data-ll="3"]'); await page.waitForTimeout(300);
    const clicked = await page.evaluate(() => ({ i: toolState.wizardIndex, shown: [...document.querySelectorAll('.wizard-screen')].findIndex(s => s.style.display !== 'none'),
      active: [...document.querySelectorAll('.ll-item')].findIndex(b => b.classList.contains('active')), title: document.getElementById('llTitle').innerText, label: toolState.wizardLabels[3],
      crumb: document.getElementById('llCrumbN').innerText }));
    if (clicked.i !== 3 || clicked.shown !== 3 || clicked.active !== 3 || clicked.title !== clicked.label || !/Activity 4 of/i.test(clicked.crumb)) fail(`clicking activity 4 in the list should open it: ${JSON.stringify(clicked)}`);
    const graded = await page.evaluate(async () => {
      const l = toolState.wizardLabels[3]; state.practiceProgress = state.practiceProgress || {};
      state.practiceProgress.calendar = { runs: 1, bestScore: 84, history: [], parts: { [l]: 84 } };
      eapaLabLayout.refresh();
      return { st: document.querySelector('.ll-item[data-ll="3"] .ll-st').innerText, pills: document.getElementById('llPills').innerText };
    });
    if (!/Graded · 84%/.test(graded.st) || !/Graded · 84%/.test(graded.pills)) fail(`a graded activity should say "✓ Graded · 84%" in the list and the pills: ${JSON.stringify(graded)}`);

    // a phone: the list sits above the activity, nothing scrolls sideways
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300);
    const phone = await page.evaluate(() => { const s = document.querySelector('.ll-side').getBoundingClientRect(), m = document.querySelector('.ll-main').getBoundingClientRect();
      return { stacked: s.bottom <= m.top + 1, sw: document.documentElement.scrollWidth, w: innerWidth }; });
    if (!phone.stacked || phone.sw > phone.w) fail(`on a phone the list should sit above the activity with no sideways scroll: ${JSON.stringify(phone)}`);
  } catch (e) { fail(e.message); }
  await browser.close();
  if (failures.length) { console.log('✗ Practice Lab layout:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log("✓ Practice Lab layout: every lab has the breadcrumb bar, the day's activities on the left with their status, the open one highlighted, the title and pills on top; the list opens an activity; it fits a laptop and a phone");
})();
