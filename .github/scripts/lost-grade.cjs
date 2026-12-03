// A try whose grade never came back is given back (js/eapa-lost-grade.js): a Proactive EA Task List marked submitted with
// no graded run in the work log (the grader's reply was cut off) can be submitted again; one that was graded stays final,
// and an activity this file doesn't cover is left alone.
// Usage: node .github/scripts/lost-grade.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
(async () => {
  const failures = [], fail = m => failures.push(m);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  try {
    await page.goto(BASE); await signIn(page, 'Lost', 'Grade', 'B120326');
    await page.waitForFunction(() => window.eapaLostGrade && state.storageReady && state.traineeId);
    const got = await page.evaluate(async () => {
      await eapaLostGrade.ready; const R = {};
      // the list was spent but never graded; the calendar was graded; the trust ledger isn't covered
      state.workLog = [{ kind: 'lab', label: "Calendar Conflict Resolver — the attorney's week", score: 81 }];
      state.completedLabActions = { proactiveTaskList: true, submitCalendar: true, checkSoa: true };
      R.back = await eapaLostGrade.giveBack();
      R.done = Object.assign({}, state.completedLabActions);
      R.saved = await storeGet('completed-lab-actions');
      R.again = await useLabAttempt(3, 'proactiveTaskList');
      R.calAgain = await useLabAttempt(3, 'submitCalendar');
      // once graded, a load gives nothing back
      state.workLog.push({ kind: 'lab', label: 'Proactive EA Task List', score: 74 });
      R.back2 = await eapaLostGrade.giveBack();
      return R;
    });
    if (JSON.stringify(got.back) !== '["proactiveTaskList"]') fail(`only the ungraded list should come back: ${JSON.stringify(got.back)}`);
    if (got.done.proactiveTaskList || !got.done.submitCalendar || !got.done.checkSoa) fail(`the graded and uncovered ones should stay final: ${JSON.stringify(got.done)}`);
    if (got.saved && got.saved.proactiveTaskList) fail('the given-back try should be saved');
    if (got.again !== true) fail('the list should be submittable again');
    if (got.calAgain !== false) fail('the graded calendar should stay final');
    if (got.back2.length) fail(`a graded list should not come back: ${JSON.stringify(got.back2)}`);
  } catch (e) { fail(`threw: ${e && e.stack || e}`); }
  await browser.close();
  if (failures.length) { console.error('❌ lost grade:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✅ a try whose grade never came back is given back; a graded one stays final');
})();
