// 🏅 The Admin screen's 🏅 Scorecard (js/eapa-admin-shell.js): two section pills (🏅 Scorecard, 🛡 Admin Master Control); the
// Scorecard is one page for a batch — a navy banner holding every admin button (batch, Refresh, Records CSV, Full backup, Cohort
// Report, Archive, 🙋 who asked for more attempts), then the trainees table with every row button in view (no "More ▾": ↺ Reset
// Attempts, 🎓 Certificate, Revoke beside View Detail and ✍ Feedback), 🏆 Rankings, 💬 Trainee Feedback and 📈 Activities; the
// old Rankings and Trainee Feedback tabs open it; 🛡 Admin Master Control keeps Settings & Reports, Batch Folders, SOP, Studio.
// Usage: node .github/scripts/admin-scorecard.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 950 } })).newPage();
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  try {
    await page.goto(BASE); await page.waitForFunction(() => typeof EAPAShell === 'object', null, { timeout: 20000 });
    await page.evaluate(async () => {
      const put = (k, v) => fetch('/api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: k, value: JSON.stringify(v) }) });
      const now = new Date().toISOString();
      await put('trainee:ana-cruz--b123126', { id: 'ana-cruz--b123126', name: 'Ana Cruz', batch: 'B123126', approved: true, registeredAt: now, labAttemptsGlobal: 3, labResetRequestedAt: now });
      await put('trainee:ben-diaz--b123126', { id: 'ben-diaz--b123126', name: 'Ben Diaz', batch: 'B123126', approved: true, registeredAt: now });
      await put('progress:ana-cruz--b123126', { savedAt: now, data: {
        'day-progress': { 1: { done: true, score: 90, history: [{ score: 90 }] }, 2: { done: false, score: 55, history: [{ score: 40 }, { score: 55 }] } },
        'practice-progress': {}, 'slide-progress': { 1: 30, 2: 12 },
        'work-log': [
          { kind: 'quiz', dayId: 2, label: 'Day 2 Knowledge Check', score: 55, missed: ['What goes in a BLUF?'] },
          { kind: 'lab', dayId: 1, toolId: 'x-lab', label: 'Client Dossier', score: 62, tier: 'Developing', strengths: ['Clear headings'], gaps: ['Missed the travel rule'], growth: ['Check the Client Profile first'] }] } });
      await put('trainee:old-one--b010126', { id: 'old-one--b010126', name: 'Old One', batch: 'B010126', approved: true, registeredAt: now });
      state.isAdmin = true; state.adminData = null; goto('admin');
    });
    await page.waitForSelector('.eash-banner', { timeout: 20000 });
    // 🏅 Scorecards (the default sub-tab): the scores table, then a trainee's card
    const subs = await page.$$eval('.eash-sub-b', b => b.map(x => x.innerText.trim()));
    if (subs.join('|') !== '🏅 Scorecards|🏆 Rankings & Progress Report|👥 Trainees & Actions|💬 Trainee Feedback') fail(`the Scorecard's sub-tabs: ${subs}`);
    await page.waitForFunction(() => /Ana Cruz/.test((document.querySelector('.eacm-t tbody') || {}).innerText || '') && /4\.5/.test(document.querySelector('.eacm-t tbody').innerText), null, { timeout: 20000 });
    const head = await page.$$eval('.eacm-t thead tr:last-child th', t => t.map(x => x.innerText.trim()).filter(Boolean));
    if (head.slice(0, 5).join('|') !== 'Trainee|Batch|Registered|Days passed|Overall' || head[5] !== 'Day 1 (1–5)') fail(`the scores table's columns: ${head.slice(0, 7)}`);
    // a day's score counts every activity of the day, one not done as 0, and shows on the 1–5 scale
    const tot = await page.evaluate(() => [EAPAScore.dayTotal({ d: { quickChecks: [{}, {}] }, kc: 90, qcRight: 1, tools: [{ best: 80 }, { best: null }] }), EAPAScore.five(70), EAPAScore.five(0)]);
    if (tot[0] !== (90 + 50 + 80 + 0) / 4 || tot[1] !== 3.5 || tot[2] !== 1) fail(`the day total / 1–5 scale: ${JSON.stringify(tot)}`);
    // the Trainee picker in the banner: picking a name opens their card even though the dropdown keeps focus
    await page.focus('#eacmPick'); await page.selectOption('#eacmPick', { label: 'Ben Diaz' });
    await page.waitForFunction(() => /Ben Diaz/.test((document.querySelector('#eacmCard h3') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => fail('picking a trainee in the Trainee dropdown did not open their card'));
    await page.click('.eacm-t tbody tr:has-text("Ana Cruz")');
    await page.waitForFunction(() => /Ana Cruz/.test((document.querySelector('#eacmCard h3') || {}).textContent || ''), null, { timeout: 5000 });
    await page.waitForSelector('#eacmCard');
    const cardTxt = await page.$eval('#eacmCard', c => c.innerText);
    for (const t of ['Ana Cruz', 'Overall', 'Day scores', 'Feedback on each activity', 'Focus on', 'Knowledge Check', 'Day 2 ↓', 'What to do', 'Client Dossier', 'Missed the travel rule', 'How these scores are worked out'])
      if (!cardTxt.toLowerCase().includes(t.toLowerCase())) fail(`the trainee's card has no "${t}"`);
    // the card follows the CM scorecard: Day scores is numbers only (no feedback text in it), the feedback is per day, folded
    const order = await page.$$eval('#eacmCard .eacm-sec h4', h => h.map(x => x.innerText));
    if (!/Feedback on each activity/.test(order[0] || '') || !/Day scores/.test(order[1] || '')) fail(`💬 Feedback on each activity should come first, then 📅 Day scores: ${order}`);
    if (await page.$('#eacmCard .eacm-days .eacm-mk, #eacmCard .eacm-days details')) fail('📅 Day scores still holds the feedback: it should be numbers only');
    const dayHead = await page.$$eval('#eacmCard .eacm-days thead th', t => t.map(x => x.innerText.trim()));
    if (dayHead.join('|') !== 'Day|Day score|✍️ Knowledge Check|🛠 Practice Lab|❓ Quick Checks|⚡ Random task|📖 Slides|💬 Feedback') fail(`📅 Day scores' columns: ${dayHead}`);
    if (await page.$eval('#eacmCard details.eacm-day[data-day="1"]', d => d.open)) fail("a day's feedback should start folded");
    await page.click('#eacmCard .eacm-days tr:has-text("Day 1") .eacm-go');
    await page.waitForFunction(() => document.querySelector('#eacmCard details.eacm-day[data-day="1"]').open, null, { timeout: 5000 }).catch(() => fail('Open ↑ in Day scores did not open the day\'s feedback'));
    const mk = await page.$eval('#eacmCard details.eacm-day[data-day="1"] .eacm-mk', m => m.innerText).catch(() => '');
    for (const t of ['Knowledge Check', 'Client Dossier', 'Clear headings', 'Missed the travel rule', 'Check the Client Profile first', 'Why this score', 'What you did great', 'What was wrong', 'What could have been done better']) if (!mk.includes(t)) fail(`"What makes up this score" for Day 1 has no "${t}"`);
    await page.evaluate(() => EAPAShell.sub('people'));
    await page.waitForFunction(() => document.querySelectorAll('.audit-table tbody tr').length >= 2, null, { timeout: 20000 });
    const pills = await page.$$eval('.eash-pill', b => b.map(x => x.innerText.trim()));
    if (pills.join('|') !== '🏅 Scorecard|🛡 Admin Master Control') fail(`the section pills: ${pills}`);
    const banner = await page.$eval('.eash-banner', b => b.innerText);
    if (!/Batch B123126/.test(banner)) fail(`the Scorecard doesn't open on the newest batch: ${banner.slice(0, 120)}`);
    for (const b of ['Refresh', 'Records (CSV)', 'Full backup (JSON)', 'Cohort Report', 'Archive This Batch', '1 asked for more attempts'])
      if (!banner.includes(b)) fail(`the Scorecard header has no "${b}" button`);
    // (the rows' live refresh, which redraws them without a batch, keeps to the Scorecard's batch)
    await page.evaluate(() => { const w = document.getElementById('adminRowsWrap'); if (w) w.innerHTML = renderAdminRows(); });
    const rows = await page.$$eval('.audit-table tbody tr', r => r.map(x => x.innerText));
    if (rows.some(r => /Old One/.test(r))) fail('another batch\'s trainee shows on the Scorecard after the rows refresh');
    const ana = rows.find(r => /Ana Cruz/.test(r)) || '';
    if (!ana) fail('no row for Ana: ' + JSON.stringify(rows.map(r => r.slice(0, 40))) + ' banner: ' + banner.slice(0, 200));
    for (const b of ['View Detail', 'Feedback', 'Certificate', 'Reset Attempts', 'Revoke']) if (!ana.includes(b)) fail(`Ana's row has no "${b}" button in view`);
    if (await page.$('.audit-table details.at-more')) fail('the rows still hide buttons under "More ▾"');
    const vis = await page.$$eval('.audit-table .at-btns button', b => b.filter(x => /Reset Attempts/.test(x.innerText)).every(x => x.offsetParent !== null));
    if (!vis) fail('↺ Reset Attempts isn\'t visible on every row');
    const partsOf = async (id) => { await page.evaluate(i => EAPAShell.sub(i), id); return (await page.$$eval('.eash-part .eash-h', h => h.map(x => x.innerText))).join('|'); };
    if ((await partsOf('ranks')) !== '📊 Progress Report') fail('the Rankings & Progress Report sub-tab');
    // 📊 the Progress Report in the Case Management format: a general summary, no detail of a piece of work
    const rep = await page.evaluate(() => ({ head: [...document.querySelectorAll('.eash-rep thead th')].map(t => t.innerText.trim()), rows: [...document.querySelectorAll('.eash-rep tbody tr')].map(r => [...r.children].map(c => c.innerText.trim())) }));
    if (rep.head.join('|') !== "Rank|Trainee's Name|Batch Score|Strength|Challenges|General Attribute Rating|Progress") fail(`the Progress Report's columns: ${rep.head.join(' | ')}`);
    if (!rep.rows.some(r => /Ana Cruz/.test(r[1]))) fail(`the Progress Report doesn't list the batch: ${JSON.stringify(rep.rows)}`);
    for (const r of rep.rows) { if (/\bDay \d|\d+%|"/.test(r[3] + ' ' + r[4])) fail(`${r[1]}'s Strength and Challenges should be a general summary, with no day, score or quote: ${r[3]} ${r[4]}`);
      if (!/Knowledge & Understanding/.test(r[5]) || !/(★|N\/A)/.test(r[5])) fail(`${r[1]}'s General Attribute Rating: ${r[5]}`); }
    if (!/Progress Report \(CSV\)/.test(await page.$eval('.eash-banner', b => b.innerText))) fail('the Scorecard header has no ⬇ Progress Report (CSV)');
    if ((await partsOf('fb')) !== '💬 Trainee Feedback') fail('the Trainee Feedback sub-tab');
    if ((await partsOf('people')) !== '👥 Trainees & Actions|📈 Activities') fail('the Trainees & Actions sub-tab');
    // (the old Rankings tab opens the Rankings & Progress Report sub-tab)
    await page.evaluate(() => setAdminTab('rankings'));
    if (!(await page.$('.eash-sub-b.on')) || !/Rankings & Progress Report/.test(await page.$eval('.eash-sub-b.on', b => b.innerText))) fail('the old Rankings tab doesn\'t open 🏆 Rankings & Progress Report');
    await page.evaluate(() => EAPAShell.sub('people'));
    const th = await page.$eval('.audit-table thead th', t => { const s = getComputedStyle(t); return s.backgroundColor + ' ' + s.borderBottomColor; });
    if (!/rgb\(38, 43, 69\).*rgb\(219, 132, 55\)/.test(th)) fail(`the table header isn't the standard navy with the orange rule: ${th}`);
    // the old tabs open the Scorecard; 🛡 Admin Master Control has the rest
    await page.evaluate(() => setAdminTab('tfeedback'));
    if (!(await page.$('.eash-banner:not(.eash-amc-banner)'))) fail('the old Trainee Feedback tab doesn\'t open the Scorecard');
    await page.evaluate(() => EAPAShell.go('audit'));
    await page.waitForSelector('.eash-tabs');
    const tabs = await page.$$eval('.eash-tabs .admin-tab-btn', b => b.map(x => x.innerText.trim()));
    if (tabs.join('|') !== '⚙ Settings & Reports|📁 Batch Folders|📋 SOP Reference|✏️ Content Studio|🎬 Videos') fail(`🛡 Admin Master Control's tabs: ${tabs}`);
    await page.evaluate(() => EAPAShell.go('batches'));
    if (await page.$('.eash-banner:not(.eash-amc-banner)')) fail('📁 Batch Folders opened the Scorecard');
    // every 🛡 Admin Master Control tab in the Scorecard's look: its own navy banner, the strip underlined on it, one white panel
    for (const [id, title] of [['audit', 'Settings & Reports'], ['batches', 'Batch Folders'], ['sop', 'SOP Reference'], ['studio', 'Content Studio'], ['videos', 'Videos']]) {
        await page.evaluate(id => { if (id === 'videos') setAdminTab('videos'); else EAPAShell.go(id); }, id); await page.waitForTimeout(300);
        const look = await page.evaluate(() => ({ h: (document.querySelector('.eash-amc-banner h2') || {}).textContent || '', on: [...document.querySelectorAll('.eash-tabs .admin-tab-btn.on')].map(b => b.innerText.trim()), body: !!document.querySelector('.eash-amc-body'), loose: !!document.querySelector('.eash-amc-body > h1, .eash-amc-body .page-hero') }));
        if (!look.h.includes(title) || look.on.length !== 1 || !look.on[0].includes(title) || !look.body || look.loose) fail(`🛡 ${title} isn't in the Scorecard's look: ${JSON.stringify(look)}`);
    }
    await page.evaluate(() => EAPAShell.go('batches'));
    if (!(await page.$('.batch-folder'))) fail('📁 Batch Folders doesn\'t show the batch folders');
    // another batch from the header
    await page.evaluate(() => { EAPAShell.go('scorecard'); }); await page.waitForSelector('.eash-banner');
    await page.selectOption('.eash-banner select', 'B010126');
    await page.waitForFunction(() => /Batch B010126/.test(document.querySelector('.eash-banner').innerText));
    await page.evaluate(() => EAPAShell.sub('cards'));
    await page.waitForFunction(() => /Old One/.test((document.querySelector('.eacm-t tbody') || {}).innerText || ''), null, { timeout: 10000 }).catch(() => fail('picking another batch doesn\'t show its trainees in the scores table'));
    await page.evaluate(() => EAPAShell.sub('people'));
    if (!(await page.$$eval('.audit-table tbody tr', r => r.some(x => /Old One/.test(x.innerText))))) fail('picking another batch doesn\'t show its trainees');
  } catch (e) { fail(`threw: ${e && e.stack || e}`); }
  await browser.close();
  if (failures.length) { console.log(`\n${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
  console.log('Admin Scorecard test passed (two section pills; 🏅 Scorecards: the scores table, a trainee\'s card with Focus on and each activity\'s feedback; the Scorecard opens on the newest batch with every admin button in its header and every row button in view, ↺ Reset Attempts included; Trainees, Rankings, Trainee Feedback and Activities on one page; the standard table header; the old tabs open it; Admin Master Control keeps the rest; another batch from the header).');
})();
