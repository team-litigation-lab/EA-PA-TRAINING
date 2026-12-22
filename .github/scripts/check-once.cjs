// The auto-checked Practice Lab exercises are one try (js/eapa-check-once.js; the owner's decision after the QA crawl):
//  · a blank or incomplete check is refused with a message and saves nothing (Day 10 Engagement Rate, Day 9 Event
//    Follow-Up, Day 5 Classify the Risk);
//  · the first real check is the score: a later check shows its feedback but never changes what was saved, and the
//    dashboard's average is the first real score;
//  · every one of the nineteen checks is wrapped, and the trainer's ↺ Reset Attempts names each by its activity.
// Usage: node .github/scripts/check-once.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const RUN = Date.now().toString(36).replace(/[^a-z]/g, '').slice(-5) || 'x';
(async () => {
  const failures = [], fail = m => failures.push(m);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  try {
    await page.goto(BASE); await signIn(page, 'Check', 'Once' + RUN, 'B120326');
    const r = await page.evaluate(async () => {
      const wait = ms => new Promise(x => setTimeout(x, ms));
      const toasts = []; const __t = window.toast; window.toast = function(m){ toasts.push(String(m)); return __t.apply(this, arguments); };
      const R = {};
      const rec = id => JSON.parse(JSON.stringify((state.practiceProgress || {})[id] || null));
      const open = async (tool, label) => { goto('tool', tool); await wait(600); wizardGoTo(toolState.wizardLabels.indexOf(label)); await wait(200); };
      // the nineteen checks are wrapped
      const C = window.eapaCheckOnce ? eapaCheckOnce.CHECKS : {};
      R.wrapped = Object.keys(C).filter(f => !(window[f] && window[f].__checkOnce));
      R.count = Object.keys(C).length;
      R.picker = eapaLabActions.info('checkS10Rates');

      // Day 10 · Engagement Rate
      await open('socialmedia10', 'Engagement Rate');
      let n = toasts.length; await checkS10Rates();
      R.blank = {toast: toasts.slice(n).join(' | '), rec: rec('socialmedia10')};
      const rates = SOCIAL_POSTS.map(p => (p.likes + p.comments + p.shares) / p.followers * 100);
      const best = SOCIAL_POSTS[rates.indexOf(Math.max(...rates))].label, wrong = SOCIAL_POSTS.find(p => p.label !== best).label;
      const fill = pick => { SOCIAL_POSTS.forEach((_, i) => { document.getElementById(`s10rate${i}`).value = rates[i].toFixed(1); }); toolState.s10.bestPick = pick; };
      document.getElementById('s10rate0').value = rates[0].toFixed(1); toolState.s10.bestPick = best;   // only one rate entered
      n = toasts.length; await checkS10Rates();
      R.partial = {toast: toasts.slice(n).join(' | '), rec: rec('socialmedia10')};
      fill(wrong); await checkS10Rates(); await wait(100);
      R.first = rec('socialmedia10'); R.firstShown = document.getElementById('s10RateResult').innerText;
      fill(best); n = toasts.length; await checkS10Rates(); await wait(100);
      R.second = rec('socialmedia10'); R.secondShown = document.getElementById('s10RateResult').innerText; R.secondToast = toasts.slice(n).join(' | ');
      R.avg = averageCompetencyScore().score;
      R.done = !!(state.completedLabActions || {}).checkS10Rates;

      // Day 9 · Event Follow-Up: nothing ticked is refused
      await open('compliance9', 'Event Follow-Up');
      n = toasts.length; await checkC9Reg();
      R.regBlank = {toast: toasts.slice(n).join(' | '), rec: rec('compliance9')};
      EVENT_REGISTRANTS.forEach((x, i) => { toolState.c9.reg[i] = !x.confirmed; }); await checkC9Reg(); await wait(100);
      R.regFirst = rec('compliance9');
      EVENT_REGISTRANTS.forEach((x, i) => { toolState.c9.reg[i] = true; }); await checkC9Reg(); await wait(100);
      R.regSecond = rec('compliance9');

      // Day 5 · Classify the Risk: its own "sort all first" still refuses, then one try
      await open('insurance5', 'Classify the Risk');
      toolState.i5.category = {}; n = toasts.length; await checkI5Category();
      R.catBlank = {toast: toasts.slice(n).join(' | '), rec: rec('insurance5')};
      RISK_SCENARIOS.forEach((s, i) => { toolState.i5.category[i] = s.category; }); await checkI5Category(); await wait(100);
      R.catFirst = rec('insurance5');
      RISK_SCENARIOS.forEach((s, i) => { toolState.i5.category[i] = 'x'; }); await checkI5Category(); await wait(100);
      R.catSecond = rec('insurance5'); R.catSecondShown = document.getElementById('i5CategoryResult').innerText;
      return R;
    });
    if (r.count !== 19 || r.wrapped.length) fail(`all 19 checks should be wrapped (${r.count}; not wrapped: ${r.wrapped.join(', ')})`);
    if (r.picker.day !== 10 || r.picker.label !== 'Engagement Rate') fail(`Reset Attempts should name the check by its activity: ${JSON.stringify(r.picker)}`);
    if (r.blank.rec || !/Enter all/.test(r.blank.toast)) fail(`a blank Engagement Rate check should be refused and save nothing: ${JSON.stringify(r.blank)}`);
    if (r.partial.rec || !/Enter all/.test(r.partial.toast)) fail(`an incomplete Engagement Rate check should be refused and save nothing: ${JSON.stringify(r.partial)}`);
    const h1 = r.first && r.first.history || [];
    if (h1.length !== 1 || h1[0].score !== 80 || r.first.bestScore !== 80) fail(`the first real check should save 80%: ${JSON.stringify(r.first)}`);
    if (!/100%/.test(r.secondShown)) fail(`a later check should still show its feedback: ${r.secondShown}`);
    if (JSON.stringify(r.second) !== JSON.stringify(r.first)) fail(`a later check should not change the saved score: ${JSON.stringify(r.second)}`);
    if (!/One try only/.test(r.secondToast)) fail(`a later check should say the result is final: "${r.secondToast}"`);
    if (r.avg !== 80) fail(`the dashboard average should be the first real score (80%), is ${r.avg}%`);
    if (!r.done) fail('the Engagement Rate try should be marked used');
    if (r.regBlank.rec || !/Tick everyone/.test(r.regBlank.toast)) fail(`an empty Event Follow-Up check should be refused: ${JSON.stringify(r.regBlank)}`);
    if (!r.regFirst || r.regFirst.history.length !== 1 || r.regFirst.history[0].score !== 100) fail(`the Event Follow-Up should save its first check: ${JSON.stringify(r.regFirst)}`);
    if (JSON.stringify(r.regSecond) !== JSON.stringify(r.regFirst)) fail(`a second Event Follow-Up check should not change the saved score: ${JSON.stringify(r.regSecond)}`);
    if (r.catBlank.rec || !/Sort all/.test(r.catBlank.toast)) fail(`an unsorted Classify the Risk check should be refused: ${JSON.stringify(r.catBlank)}`);
    if (!r.catFirst || r.catFirst.history.length !== 1 || r.catFirst.bestScore !== 100) fail(`Classify the Risk should save its first check: ${JSON.stringify(r.catFirst)}`);
    if (JSON.stringify(r.catSecond) !== JSON.stringify(r.catFirst)) fail(`a second Classify the Risk check should not change the saved score: ${JSON.stringify(r.catSecond)}`);
    if (!/0\//.test(r.catSecondShown)) fail(`the second Classify the Risk check should still show its feedback: ${r.catSecondShown}`);
  } catch (e) { fail(`threw: ${e && e.stack || e}`); }
  await browser.close();
  if (failures.length) { console.error('❌ auto-checked exercises:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✅ the auto-checked exercises are one try: a blank check is refused, the first real one is the score, later ones show feedback only');
})();
