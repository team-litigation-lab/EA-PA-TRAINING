// 🧪 Next activity on the dashboard (js/eapa-next-activity.js): a new trainee sees "🧪 Next activity · Day 1: <first
// activity>"; clicking it opens that lab on that activity from its slide in the deck, and the lab's "← Back to Progress"
// returns to that slide. Once Day 1's first activity is graded, the button names the next one.
// Usage: node .github/scripts/next-activity.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  try {
    await page.goto(BASE);
    await signIn(page, 'Next', 'Activitycheck', 'B121726');
    await page.waitForFunction(() => typeof eapaNextActivity === 'object' && typeof eapaDeckLab === 'object', null, { timeout: 20000 });
    await page.evaluate(() => goto('dashboard')); await page.waitForTimeout(800);
    const want = await page.evaluate(() => { const x = eapaDeckLab.labLeft(1).left[0]; return { toolId: x.t.id, part: x.part, label: x.label }; });
    const btn = await page.evaluate(() => { const b = document.querySelector('.dash-main .bottom-actions .ena-btn'); return b ? b.innerText.trim() : null; });
    if (btn !== `🧪 Next activity · Day 1: ${want.label}`) fail(`the dashboard should offer Day 1's first activity: ${JSON.stringify(btn)} (want ${want.label})`);
    await page.click('.ena-btn'); await page.waitForTimeout(1200);
    const on = await page.evaluate(() => ({ view: state.view, toolId: state.toolId, label: (toolState.wizardLabels || [])[toolState.wizardIndex || 0], slide: state.lessonSlide }));
    if (on.view !== 'tool' || on.toolId !== want.toolId || on.label !== want.label) fail(`the button should open ${want.toolId} on "${want.label}": ${JSON.stringify(on)}`);
    // the lab's foot on its last activity offers the next activity not graded (not the one on screen)
    const foot = await page.evaluate(() => { wizardGoTo(toolState.wizardLabels.length - 1); const b = document.querySelector('.wizard-nav .ena-foot');
      return { cur: toolState.wizardLabels[toolState.wizardLabels.length - 1], text: b ? b.innerText.trim() : null }; });
    if (!foot.text || !/^🧪 Next activity · Day \d+: /.test(foot.text) || foot.text.includes(`: ${foot.cur} →`)) fail(`the last activity's foot should offer the next activity: ${JSON.stringify(foot)}`);
    await page.evaluate(() => wizardGoTo(0));
    await page.locator('.wizard-nav .nav-progress:visible, .wizard-nav .btn-primary:visible').filter({ hasText: 'Back to Progress' }).first().click(); await page.waitForTimeout(900);
    const back = await page.evaluate(() => ({ view: state.view, day: state.dayId, slide: state.lessonSlide, type: ((buildDaySlides(DAYS.find(d => d.id === 1))[state.lessonSlide]) || {}).type }));
    if (back.view !== 'day' || back.day !== 1 || back.type !== 'practiceLab') fail(`← Back to Progress should return to the activity's slide on Day 1: ${JSON.stringify(back)}`);
    await page.evaluate(([t, l]) => { state.practiceProgress = state.practiceProgress || {}; const p = state.practiceProgress[t] = state.practiceProgress[t] || { history: [], runs: 0 }; p.parts = Object.assign({}, p.parts, { [l]: 90 }); p.runs = (p.runs || 0) + 1; goto('dashboard'); }, [want.toolId, want.label]);
    await page.waitForTimeout(800);
    const nxt = await page.evaluate(() => { const x = eapaNextActivity.next(); const b = document.querySelector('.ena-btn'); return { label: x && x.label, btn: b ? b.innerText.trim() : null }; });
    if (!nxt.label || nxt.label === want.label || !nxt.btn || !nxt.btn.endsWith(nxt.label)) fail(`with the first activity graded the button should name the next one: ${JSON.stringify(nxt)}`);
  } catch (e) { fail(`test crashed: ${e.stack || e}`); }
  await browser.close();
  if (failures.length) { console.error(`${failures.length} failure(s):\n` + failures.map((f, i) => `${i + 1}. ${f}`).join('\n')); process.exit(1); }
  console.log('Next activity test passed (the dashboard names the first activity not graded, opens it from its slide, Back to Progress returns there, and it moves on once graded).');
})();
