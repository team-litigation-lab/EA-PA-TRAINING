// ↺ A trainer's Reset Attempts asks which activities to reset (js/eapa-reset-picker.js), and only those come back:
//  · the picker lists the trainee's submitted activities by day and name ("Day 3 · Calendar Conflict Resolver");
//  · ticking one and confirming writes labResetActions on the trainee record;
//  · on the trainee's side (js/eapa-attempt-reset.js) that activity can be submitted once more, the others stay final;
//  · each day's ACT Email is its own one try (actHabit<day>): Day 2's no longer takes Day 3's.
// Usage: node .github/scripts/reset-picker.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
(async () => {
  const failures = [], fail = m => failures.push(m);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  try {
    // the trainee: signs in and has submitted three activities
    await page.goto(BASE); await signIn(page, 'Rita', 'Reset', 'B120126');
    const id = await page.evaluate(async () => {
      if (window.eapaLostGrade) await eapaLostGrade.ready;   // (its on-load pass, before the activities are set)
      state.completedLabActions = { submitCalendar: true, checkSoa: true, liveSim3: true };
      // (graded, as a real submission is: js/eapa-lost-grade.js gives back a calendar try with no graded run)
      state.workLog = [{ kind: 'lab', label: "Calendar Conflict Resolver — the attorney's week", score: 80 }]; await storeSet('work-log', state.workLog);
      await storeSet('completed-lab-actions', state.completedLabActions); await syncToLedger();
      return state.traineeId;
    });
    if (!id) throw new Error('the trainee has no id');
    // the trainer: ↺ Reset Attempts opens the picker
    const admin = await ctx.newPage();
    admin.on('pageerror', e => fail(`admin page error: ${e.message}`));
    await admin.goto(BASE); await admin.waitForFunction(() => typeof resetTraineeLabAttempts === 'function');
    await admin.evaluate(async id => { const r = await sharedGet('trainee:' + id); r.approved = true; await sharedSet('trainee:' + id, r); state.isAdmin = true; await resetTraineeLabAttempts(id); }, id);
    await admin.waitForSelector('#rpModal .rp-cb', { timeout: 15000 }).catch(() => fail('↺ Reset Attempts did not list the submitted activities'));
    const listed = await admin.$$eval('#rpModal .rp-day', d => d.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
    for (const want of [/Day 3 .*Calendar Conflict Resolver/i, /Day 3 .*Live Simulation/i, /Day 7 .*Trust Ledger Reconciliation/i])
      if (!listed.some(x => want.test(x))) fail(`the picker should list ${want}: ${JSON.stringify(listed)}`);
    if (!(await admin.$eval('#rpGo', b => b.disabled))) fail('the reset button should wait for an activity to be ticked');
    await admin.check('#rpModal .rp-cb[value="submitCalendar"]');
    await admin.click('#rpGo');
    await admin.waitForFunction(() => !document.getElementById('rpModal'), null, { timeout: 10000 }).catch(() => fail('the picker did not close after the reset'));
    const rec = await admin.evaluate(async id => sharedGet('trainee:' + id), id);
    if (JSON.stringify(rec.labResetActions) !== '["submitCalendar"]' || !rec.labAttemptsResetAt) fail(`the record should carry the ticked activity: ${JSON.stringify(rec.labResetActions)}`);
    // the trainee: only the ticked activity can be submitted again
    const got = await page.evaluate(async id => {
      const rec = await sharedGet('trainee:' + id); await applyLabAttemptReset(rec);
      const R = { left3: labAttemptsRemaining(3), left7: labAttemptsRemaining(7) };
      R.soa = await useLabAttempt(7, 'checkSoa');
      R.cal = await useLabAttempt(3, 'submitCalendar');
      R.calAgain = await useLabAttempt(3, 'submitCalendar');
      // each day's ACT Email is its own: Day 2's doesn't take Day 3's
      R.act2 = await useLabAttempt(2, 'actHabit2'); R.act3 = await useLabAttempt(3, 'actHabit3');
      return R;
    }, id);
    if (got.left3 !== 1 || got.left7 !== 0) fail(`Repeat should open on Day 3 only: ${JSON.stringify(got)}`);
    if (got.soa !== false) fail('an activity not ticked should stay final');
    if (got.cal !== true || got.calAgain !== false) fail(`the ticked activity should be submitted once more, and only once: ${JSON.stringify(got)}`);
    if (got.act2 !== true || got.act3 !== true) fail(`each day's ACT Email should be its own one try: ${JSON.stringify(got)}`);
  } catch (e) { fail(`threw: ${e && e.stack || e}`); }
  await browser.close();
  if (failures.length) { console.error('❌ reset picker:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✅ Reset Attempts asks which activities, and only those can be submitted again');
})();
