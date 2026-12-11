// 🧪 Each Practice Lab card says what the lab holds: every activity in its route (js/eapa-deck-lab.js ACTIVITIES, the screens
// the trainee steps through) is named in the card's description (index.html PRACTICE_TOOLS desc), so a card can't fall behind
// its route. An activity with no entry in KEY fails too: add the words its card should use.
// Usage: node .github/scripts/practice-cards.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
// activity → what its card says about it
const KEY = {
  'ACT Email': /ACT Email/, 'Live Simulation': /Live Simulation/, 'Crisis Roleplay': /Crisis Roleplay/,
  'Client Dossier': /client dossier/i, 'Preference Trackers': /preference trackers/i, 'Gatekeeping Practice': /gatekeeping/i,
  'Anticipate the Real Need': /anticipate/i, 'Prompt Engineering': /prompt/i, 'The Full Scenario': /combined scenario/i, 'Inbox Triage': /inbox/i,
  'Calendar Conflict Resolver': /overlapping commitments/i, 'Daily Briefing Prompt': /briefing/i, 'Proactive EA Tasks': /proactive tasks/i,
  'Travel & the Trip That Breaks': /trip[\s\S]*breaks/i, 'Booking Desk': /book[\s\S]*flights?, hotel and (rental )?car/i,
  'Prioritize the Day': /prioritize|time-management/i, 'Prospect Call Log': /cold-calling|calls to prospective clients/i, 'Lead Generation Practice': /lead-generation|lead list/i,
  'Live Intake Call Simulator': /intake call/i, 'Email Outreach Simulator': /email outreach/i,
  'Classify the Risk': /classify/i, 'Match the Strategy': /risk-management strategy/i, 'Home Binder': /home binder/i, 'Family Trip: Spain': /family trip to Spain/i,
  'Compliance Risk': /licenses/i, 'Operational Warning Signs': /KPI dashboard/i, 'Recovery Memo': /recovery memo/i,
  'Compliance Audit Simulation': /compliance audit/i, 'Florida Satellite Office': /Florida satellite office/i,
  'Trust Ledger Reconciliation': /trust ledger/i, 'Invoice & Bill Audit': /invoices and bills/i, 'Invoice Follow-Up': /follow-up for every open invoice/i,
  'Attention to Detail Test': /planted errors/i,
  'Least-Privilege Access Audit': /system access/i, 'Verify Before You Disclose': /verify a caller/i, 'Contain the Leak': /leak/i,
  'The Firm Is Exposed — Size It': /size the risk/i, 'Recommendation & Action Plan': /recommend/i, 'The Client Conversation': /client through/i,
  'Event Invite & Registration Form': /registration form/i, 'Event Follow-Up': /follow up with unconfirmed/i, 'Meeting Notes & Action Items': /meeting notes/i,
  'CLE Compliance Dashboard': /CLE hours/i, 'Negative Review Response': /negative review/i, 'Awards Tracker': /awards/i,
  'Engagement Rate': /engagement rates/i, 'Version Matching': /version to its platform/i, 'Campaign Math': /campaign math/i,
  'Brand Kit': /brand kit/i, 'Marketing Plan': /marketing plan/i
};
(async () => {
  const failures = [], fail = m => failures.push(m);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  await page.goto(BASE); await signIn(page, 'Lab', 'Cards', 'B120326');
  const labs = await page.evaluate(() => PRACTICE_TOOLS.map(t => ({ id: t.id, desc: t.desc, acts: (eapaDeckLab.ACTIVITIES || {})[t.id] || null })));
  for (const l of labs) {
    if (!l.acts) { fail(`${l.id}: no route in eapaDeckLab.ACTIVITIES`); continue; }
    for (const a of l.acts) {
      if (!KEY[a]) fail(`${l.id}: "${a}" has no words in KEY: say what its card calls it`);
      else if (!KEY[a].test(l.desc)) fail(`${l.id}: the card doesn't mention "${a}" (${KEY[a]})`);
    }
  }
  await browser.close();
  if (failures.length) { console.error('❌ practice cards:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log(`✅ every Practice Lab card names every activity in its lab (${labs.length} labs)`);
})();
