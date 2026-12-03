// 💬 A Crisis Roleplay's one try lasts until it's graded (js/eapa-roleplay-try.js): on Day 5's Crisis Roleplay
//  · the first message is the try; ↺ Restart Scenario (or a reload) before the debrief and a new first message is the
//    same try, not a refused second submission;
//  · once End & Get Debrief is graded the try is final: a new conversation is refused;
//  · a try spent with no debrief ever graded (as before this file) gets its conversation back;
//  · after a trainer's ↺ Reset Attempts, the retry likewise lasts until its debrief is graded.
// The AI is stubbed (callAIText, callAIJson). Usage: node .github/scripts/roleplay-try.cjs [baseUrl]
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
    await page.goto(BASE); await signIn(page, 'Role', 'Play' + RUN, 'B120326');
    const r = await page.evaluate(async () => {
      const wait = ms => new Promise(x => setTimeout(x, ms));
      window.callAIText = async () => 'I need an answer now.';
      window.callAIJson = async () => ({ accuracyScore: 28, presenceScore: 24, riskScore: 16, efficiencyScore: 12, strengths: ['Calm'], blindspots: ['Slow to escalate'], growthSuggestions: ['Escalate sooner'] });
      goto('tool', 'insurance5'); await wait(600); wizardGoTo(toolState.wizardLabels.indexOf('Crisis Roleplay')); await wait(300);
      const send = async t => { const before = toolState.cr.chatHistory.filter(m => m.role === 'ea').length; document.getElementById('crChatInput').value = t; await crSendChat(); await wait(100);
        return toolState.cr.chatHistory.filter(m => m.role === 'ea').length > before; };
      const R = {};
      R.first = await send('I will move you somewhere private and call Priya now.');
      crStartRoleplay(); R.afterRestart = await send('Stay calm; say no comment and walk inside.');
      await crEndDebrief(); await wait(300);
      R.graded = typeof ((state.practiceProgress.insurance5 || {}).parts || {})['Crisis Roleplay'] === 'number';
      crStartRoleplay(); R.afterGrade = await send('A third try.');
      // a try spent before this file, never graded: its conversation back
      delete state.practiceProgress.insurance5.parts['Crisis Roleplay']; state.workLog = (state.workLog || []).filter(w => !/Crisis Roleplay Debrief/.test(w.label || ''));
      eapaRoleplayTry.open = {}; crStartRoleplay(); R.lost = await send('Back after a lost conversation.');
      // a trainer's reset after a graded debrief: the retry lasts until its debrief is graded
      await crEndDebrief(); await wait(300); eapaRoleplayTry.open = {};
      state.labRetryGrant = { at: new Date().toISOString(), used: {}, only: ['crSendChat_insurance5'] }; await storeSet('lab-retry-grant', state.labRetryGrant);
      crStartRoleplay(); R.reset1 = await send('After the reset.');
      crStartRoleplay(); R.reset2 = await send('After the reset, restarted.');
      return R; });
    if (!r.first) fail('the first message of the Crisis Roleplay should go through');
    if (!r.afterRestart) fail('a restart before the debrief should be the same try, not a refused second submission');
    if (!r.graded) fail('the debrief should grade the activity');
    if (r.afterGrade) fail('once the debrief is graded, a new conversation should be refused');
    if (!r.lost) fail('a try spent with no debrief ever graded should get its conversation back');
    if (!r.reset1 || !r.reset2) fail(`after a trainer's reset, the retry should last until its debrief is graded: ${JSON.stringify(r)}`);
  } catch (e) { fail(`threw: ${e && e.stack || e}`); }
  await browser.close();
  if (failures.length) { console.error('❌ roleplay try:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log("✅ a Crisis Roleplay's one try lasts until its debrief is graded; then it's final");
})();
