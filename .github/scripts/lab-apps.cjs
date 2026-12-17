// 🖥 Every Practice Lab activity happens in a simulated tool, under the right message from Elias:
//  · the message from Elias on each activity is that activity's own (js/eapa-eli-tasks.js: it once sat one activity early on
//    Days 2–10, the ACT Email screen being added after the briefs were counted);
//  · each activity is in an app window (js/eapa-lab-apps.js), or is a tool of its own (the spreadsheet, the inbox, the
//    calendar, the ACT Email composer, the ▶ Live Simulation's workday).
// Usage: node .github/scripts/lab-apps.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
// tools of their own: their own simulated app, not a window around a form
const OWN = { 'ACT Email': '.act-card, #actHabitDraft, .app-win', 'Live Simulation': '[class^=sim-], [class*=" sim-"]', 'Preference Trackers': 'table, .xl, [class*=sheet]',
  'Inbox Triage': '[class*=mail], [class*=inbox], [class*=gm]', 'Calendar Conflict Resolver': '[class*=cal]',
  'Booking Desk': '.bd-app .bd-browser', 'Travel & the Trip That Breaks': '#tdBoard .td-launch', 'Family Trip: Spain': '#ftBoard .td-launch' };
(async () => {
  const failures = [], fail = m => failures.push(m);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  await page.goto(BASE); await signIn(page, 'Lab', 'Apps', 'B100926');
  const res = await page.evaluate(async (OWN) => {
    const out = [], wait = ms => new Promise(r => setTimeout(r, ms));
    for (const t of Object.keys(eapaDeckLab.ACTIVITIES)) {
      state.progress = Object.fromEntries([...Array(10)].map((_, i) => [i + 1, { done: true, score: 90 }]));
      goto('tool', t); await wait(500);
      const labels = toolState.wizardLabels || [];
      for (let i = 0; i < labels.length; i++) {
        wizardGoTo(i); await wait(350); if (window.skinLabApps) skinLabApps(); await wait(50);
        const s = document.querySelector(`#toolBody .wizard-screen[data-wizard-idx="${i}"]`) || document.querySelectorAll('#toolBody .wizard-screen')[i];
        if (!s) { out.push(`${t}: no screen for "${labels[i]}"`); continue; }
        const subj = s.querySelector('.eli-task .eli-task-h span:last-child');
        const said = subj ? subj.textContent.replace(/^(Subject: |Text · |Call · )/, '') : null;
        // (an activity that opens on its own email, as Travel's "To: you · Subject: …", is its own message)
        if (said && said !== labels[i] && !/^To: /.test(said)) out.push(`${t}: "${labels[i]}" opens with Elias's message for "${said}"`);
        const own = OWN[labels[i]];
        if (!s.querySelector('.app-win') && !(own && s.querySelector(own))) out.push(`${t}: "${labels[i]}" isn't in a simulated app`);
      }
    }
    return out;
  }, OWN);
  res.forEach(fail);
  await browser.close();
  if (failures.length) { console.error('❌ lab apps:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✅ every Practice Lab activity is in a simulated tool, under its own message from Elias');
})();
