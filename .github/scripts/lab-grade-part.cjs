// A lab grade lands on the activity it was submitted for (js/eapa-deck-lab.js): on Day 1's Practice Lab the trainee clicks
// Get Review on the ACT Email, then "Next: Client Dossier" while it is being graded. The grade belongs to the ACT Email
// (its side-list entry says Graded, the Client Dossier stays Not started) and the Client Dossier can still be submitted;
// the ACT Email is final (one try). The AI grader is stubbed with a slow reply.
// Usage: node .github/scripts/lab-grade-part.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const RUN = Date.now().toString(36).replace(/[^a-z]/g, '').slice(-5) || 'x';
const DRAFT = 'Elias, understood: I will set up the Singapore client meeting in the back half of next month, check the dates against Maya\'s recital and tell David you need ten minutes before end of day. Which week suits the arbitration team best? I will send options by noon tomorrow.';
(async () => {
  const failures = [], fail = m => failures.push(m);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  try {
    await page.goto(BASE); await signIn(page, 'Grade', 'Part' + RUN, 'B120326');
    await page.evaluate(async () => {
      // a real review takes several seconds: answer after 2.5 s
      window.callAIJson = () => new Promise(r => setTimeout(() => r({ accuracyScore: 30, presenceScore: 25, riskScore: 15, efficiencyScore: 12, strengths: ['Clear ask'], blindspots: ['Missed the timeline'], growthSuggestions: [] }), 2500));
      goto('tool', 'dossier1'); await new Promise(r => setTimeout(r, 800)); wizardGoTo(0);
    });
    const screen = '.wizard-screen[style*="block"]';
    const label0 = await page.evaluate(() => toolState.wizardLabels[0]);
    if (label0 !== 'ACT Email') fail(`Day 1's first activity should be the ACT Email, is ${label0}`);
    await page.fill(`${screen} textarea`, DRAFT);
    await page.click(`${screen} button:has-text("Get Review")`);
    await page.waitForTimeout(500);
    await page.click('button:has-text("Next: Client Dossier")');   // move on while it is graded
    await page.waitForTimeout(3500);
    const r = await page.evaluate(() => ({
      parts: (state.practiceProgress.dossier1 || {}).parts || {},
      onScreen: toolState.wizardLabels[toolState.wizardIndex],
      actResult: (document.querySelector('.wizard-screen[data-wizard-idx="0"]') || {}).innerText || '',
      shownResult: (document.querySelector('.wizard-screen[style*="block"]') || {}).innerText || '',
      list: [...document.querySelectorAll('.ll-item')].map(x => x.innerText.replace(/\s+/g, ' ').trim())
    }));
    if (r.parts['ACT Email'] !== 82) fail(`the ACT Email should be graded 82%: ${JSON.stringify(r.parts)}`);
    if ('Client Dossier' in r.parts) fail(`the Client Dossier was never submitted but has a grade: ${JSON.stringify(r.parts)}`);
    if (r.onScreen !== 'Client Dossier') fail(`the trainee should still be on the Client Dossier, is on ${r.onScreen}`);
    if (!/Evaluation Report/.test(r.actResult)) fail('the ACT Email screen should hold its evaluation report');
    if (/Evaluation Report — Your ACT Email/.test(r.shownResult)) fail('the ACT Email report should not show on the Client Dossier');
    const act = r.list.find(x => /ACT Email/.test(x)) || '', dos = r.list.find(x => /Client Dossier/.test(x)) || '';
    if (r.list.length && (!/Graded|82/.test(act) || /Graded|82/.test(dos))) fail(`side list: ACT Email "${act}", Client Dossier "${dos}"`);
    // the ACT Email is final; the Client Dossier's own review still goes through
    const again = await page.evaluate(async () => { const a = await useLabAttempt(1, 'actHabit1'); const b = await useLabAttempt(1, 'reviewD1ActEmail'); return [a, b]; });
    const act1 = await page.evaluate(() => Object.keys(state.completedLabActions || {}));
    if (!act1.length) fail('the ACT Email try should be marked used');
    if (again.every(x => x !== false)) fail(`a second ACT Email submission should be refused: ${JSON.stringify(again)} ${JSON.stringify(act1)}`);
  } catch (e) { fail(`threw: ${e && e.stack || e}`); }
  await browser.close();
  if (failures.length) { console.error('❌ lab grade part:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✅ a lab grade lands on the activity it was submitted for, even when the trainee moves on while it is graded');
})();
