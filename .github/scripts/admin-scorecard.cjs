// 🏅 The Admin screen's 🏅 Scorecard (js/eapa-admin-shell.js): two section pills (🏅 Scorecard, 🛡 Admin Master Control); the
// Scorecard's 🏅 Scorecards sub-tab is the standard LSH Scorecard (its own hero, batch and trainee pickers, the scores, a card);
// the other sub-tabs are one page for a batch — a navy banner holding every admin button (batch, Refresh, Records CSV, Full backup, Cohort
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
    // 🏅 Scorecards (the default sub-tab): the standard LSH Scorecard (js/lsh-scorecard.js), its own navy hero, the scores, a card
    await page.waitForSelector('.eash-page .lsc-admin', { timeout: 20000 });
    const subs = await page.$$eval('.eash-sub-b', b => b.map(x => x.innerText.trim()));
    if (subs.join('|') !== '🏅 Scorecards|🏆 Rankings & Progress Report|👥 Trainees & Actions|💬 Trainee Feedback') fail(`the Scorecard's sub-tabs: ${subs}`);
    // Ana's Day 1: every activity of the day, one not done as 0 (KC 90, the Client Dossier run 62, Day 1's own lab and Quick Checks not done), on the 1–5 scale
    const anaD1 = await page.evaluate(() => EAPAScore.five(EAPAScore.dayTotal({ d: DAYS[0], kc: 90, qcRight: 0, tools: relatedTools(1).map(() => ({ best: null })).concat([{ best: 62 }]) })).toFixed(1));
    await page.waitForFunction(w => /Ana Cruz/.test((document.querySelector('#lsc-scores tbody') || {}).innerText || '') && document.querySelector('#lsc-scores tbody').innerText.includes(w), anaD1, { timeout: 20000 });
    const tot = await page.evaluate(() => [EAPAScore.dayTotal({ d: { quickChecks: [{}, {}] }, kc: 90, qcRight: 1, tools: [{ best: 80 }, { best: null }] }), EAPAScore.five(70), EAPAScore.five(0)]);
    if (tot[0] !== (90 + 50 + 80 + 0) / 4 || tot[1] !== 3.5 || tot[2] !== 1) fail(`the day total / 1–5 scale: ${JSON.stringify(tot)}`);
    const head = await page.$$eval('#lsc-scores thead tr.lsc-head th', t => t.map(x => x.innerText.trim()).filter(Boolean));
    if (head.slice(0, 3).join('|') !== 'Trainee|Batch|Day 1 (1–5)' || head.length !== 2 + 10 + 2 || head.slice(-2).join('|') !== 'Overall (1–5)|Result') fail(`the scores table's columns: ${head}`);
    const hero = await page.$eval('.lsc-admin .lsc-hero', h => h.innerText);
    for (const t of ['EA / PA Training', 'Scorecards', 'Download', 'Refresh']) if (!hero.toLowerCase().includes(t.toLowerCase())) fail(`the Scorecard's hero has no "${t}"`);
    // the Trainee picker in the hero: picking a name opens their card even though the dropdown keeps focus
    const tp = page.locator('.lsc-admin .lsc-pick select').nth(1);
    await tp.focus(); await tp.selectOption({ label: 'Ben Diaz' });
    await page.waitForFunction(() => /Ben Diaz/.test((document.querySelector('.lsc-admin .lsc-card h3') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => fail('picking a trainee in the Trainee dropdown did not open their card'));
    await page.click('#lsc-scores tbody tr:has-text("Ana Cruz")');
    await page.waitForFunction(() => /Ana Cruz/.test((document.querySelector('.lsc-admin .lsc-card h3') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => fail('clicking a row did not open their card'));
    const cardTxt = await page.$eval('.lsc-admin .lsc-card', c => { c.querySelectorAll('details').forEach(d => { d.open = true; }); return c.innerText; });   // ▸ What makes up this score, opened
    for (const t of ['Ana Cruz', 'Overall', 'Days passed', 'Knowledge Check', 'Client Dossier', 'Missed the travel rule', 'Clear headings', 'Check the Client Profile first', 'What was wrong', 'What could have been done better', 'What you did great', 'Missed: What goes in a BLUF?'])
      if (!cardTxt.toLowerCase().includes(t.toLowerCase())) fail(`the trainee's card has no "${t}"`);
    // Day 1's score counts every activity of the day (a day is Passed when its Knowledge Check is)
    const d1 = await page.$eval('.lsc-admin .lsc-card tr.lsc-day', d => d.cells[0].innerText + ' ' + d.cells[1].innerText);
    if (!d1.includes(anaD1) || !/Passed/.test(d1)) fail(`Ana's Day 1 should be ${anaD1} / 5 and Passed: ${d1}`);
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
    await page.evaluate(() => { EAPAShell.go('scorecard'); EAPAShell.sub('people'); }); await page.waitForSelector('.eash-banner');
    await page.selectOption('.eash-banner select', 'B010126');
    await page.waitForFunction(() => /Batch B010126/.test(document.querySelector('.eash-banner').innerText));
    await page.evaluate(() => EAPAShell.sub('cards'));
    await page.waitForSelector('.lsc-admin');
    await page.selectOption('.lsc-admin .lsc-pick select', 'B010126');
    await page.waitForFunction(() => /Old One/.test((document.querySelector('#lsc-scores tbody') || {}).innerText || '') && !/Ana Cruz/.test(document.querySelector('#lsc-scores tbody').innerText), null, { timeout: 10000 }).catch(() => fail('picking another batch on 🏅 Scorecards doesn\'t show its trainees in the scores table'));
    await page.evaluate(() => EAPAShell.sub('people'));
    if (!(await page.$$eval('.audit-table tbody tr', r => r.some(x => /Old One/.test(x.innerText))))) fail('picking another batch doesn\'t show its trainees');
  } catch (e) { fail(`threw: ${e && e.stack || e}`); }
  await browser.close();
  if (failures.length) { console.log(`\n${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
  console.log('Admin Scorecard test passed (two section pills; 🏅 Scorecards: the standard Scorecard, the scores table, a trainee\'s card with each graded piece explained, EA PA\'s scores unchanged, the batch picker; the Scorecard opens on the newest batch with every admin button in its header and every row button in view, ↺ Reset Attempts included; Trainees, Rankings, Trainee Feedback and Activities on one page; the standard table header; the old tabs open it; Admin Master Control keeps the rest; another batch from the header).');
})();
