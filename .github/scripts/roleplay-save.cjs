// 💾 A Crisis Roleplay conversation survives a reload (js/eapa-roleplay-save.js): on Day 5's Crisis Roleplay and Day 6's
//  · messages sent, then the page reloaded: opening the lab again shows the same scenario and every message, and the
//    conversation carries on from there (the next message is the same try, not a refused second one);
//  · ↺ Restart Scenario clears the saved conversation: a reload then starts fresh;
//  · a graded debrief clears it too.
// The AI is stubbed (callAIText, callAIJson). Usage: node .github/scripts/roleplay-save.cjs [baseUrl]
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const RUN = Date.now().toString(36).replace(/[^a-z]/g, '').slice(-5) || 'x';
const STUB = () => {
  window.callAIText = async () => 'I need an answer now.';
  window.callAIJson = async () => ({ accuracyScore: 28, presenceScore: 24, riskScore: 16, efficiencyScore: 12, strengths: ['Calm'], blindspots: ['Slow to escalate'], growthSuggestions: ['Escalate sooner'] });
};
(async () => {
  const failures = [], fail = m => failures.push(m);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  const open = async (tool) => page.evaluate(async (tool) => {
    const wait = ms => new Promise(x => setTimeout(x, ms));
    goto('tool', tool); await wait(700); wizardGoTo(toolState.wizardLabels.findIndex(l => /Crisis Roleplay/.test(l))); await wait(900);
  }, tool);
  const reload = async () => { await page.reload(); await page.waitForFunction(() => typeof goto === 'function', null, { timeout: 30000 }); await page.waitForTimeout(2000); await page.evaluate(STUB); };
  try {
    await page.goto(BASE); await signIn(page, 'Role', 'Save' + RUN, 'B120326'); await page.evaluate(STUB);

    // Day 5: two messages on the second scenario, then a reload
    await open('insurance5');
    const sent = await page.evaluate(async () => {
      const wait = ms => new Promise(x => setTimeout(x, ms));
      const sc = CRISIS_SCENARIO_SETS.insurance5[1].id; crSelectScenario(sc); await wait(100);
      for (const t of ['I will move you somewhere private and call Priya now.', 'Say no comment and walk inside.']) { document.getElementById('crChatInput').value = t; await crSendChat(); await wait(150); }
      await wait(400);
      return { sc, n: toolState.cr.chatHistory.length };
    });
    await reload(); await open('insurance5');
    const back = await page.evaluate(() => ({ sc: toolState.cr.activeScenario, h: toolState.cr.chatHistory.map(m => m.text),
      shown: document.getElementById('crChatWindow').innerText, note: !!document.querySelector('.rp-resumed'),
      tab: (document.querySelector('#crTabs button.active') || {}).textContent }));
    const title = await page.evaluate(sc => CRISIS_SCENARIO_SETS.insurance5.find(s => s.id === sc).title, sent.sc);
    if (back.sc !== sent.sc || back.tab !== title) fail(`Day 5: after a reload the same scenario should be open: ${JSON.stringify([back.sc, back.tab])}`);
    if (back.h.length !== sent.n || !back.shown.includes('call Priya now') || !back.shown.includes('walk inside')) fail(`Day 5: after a reload every message should be back: ${JSON.stringify(back.h)}`);
    if (!back.note) fail('Day 5: no "Picked up where you left off" note on a restored conversation');
    const more = await page.evaluate(async () => { const before = toolState.cr.chatHistory.length; document.getElementById('crChatInput').value = 'And I have the car outside.'; await crSendChat(); await new Promise(x => setTimeout(x, 200)); return toolState.cr.chatHistory.length - before; });
    if (more !== 2) fail(`Day 5: the restored conversation should carry on (same try): ${more}`);

    // ↺ Restart clears it
    await page.evaluate(async () => { crStartRoleplay(); await new Promise(x => setTimeout(x, 400)); });
    await reload(); await open('insurance5');
    const fresh = await page.evaluate(() => toolState.cr.chatHistory.filter(m => m.role === 'ea').length);
    if (fresh !== 0) fail(`Day 5: after ↺ Restart and a reload the conversation should start fresh: ${fresh} messages`);

    // a graded debrief clears it
    await page.evaluate(async () => { document.getElementById('crChatInput').value = 'Calm, private, call Priya.'; await crSendChat(); await new Promise(x => setTimeout(x, 300)); await crEndDebrief(); await new Promise(x => setTimeout(x, 500)); });
    const afterGrade = await page.evaluate(async () => { await eapaRoleplaySave.load(); return !!eapaRoleplaySave.saved.insurance5; });
    if (afterGrade) fail('Day 5: a graded debrief should clear the saved conversation');

    // Day 6's own roleplay
    await open('projectcompliance6');
    await page.evaluate(async () => { document.getElementById('d6crChatInput').value = 'David asked me to hold this; tell me how to resolve it.'; await d6crSendChat(); await new Promise(x => setTimeout(x, 400)); });
    await reload(); await open('projectcompliance6');
    const d6 = await page.evaluate(() => ({ h: toolState.c6cr.chatHistory.map(m => m.text), shown: document.getElementById('d6crChatWindow').innerText }));
    if (!d6.shown.includes('David asked me to hold this') || d6.h.length < 3) fail(`Day 6: after a reload the conversation should be back: ${JSON.stringify(d6.h)}`);
  } catch (e) { fail(`threw: ${e && e.stack || e}`); }
  await browser.close();
  if (failures.length) { console.error('❌ roleplay save:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✅ a Crisis Roleplay conversation survives a reload (Day 5 and Day 6); ↺ Restart and a graded debrief clear it');
})();
