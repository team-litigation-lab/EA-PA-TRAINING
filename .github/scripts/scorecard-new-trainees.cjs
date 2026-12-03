// 🏅 Scorecards picks up every new trainee and every new batch by itself: each approved trainee once, in their batch, while
// the page is open, whatever else is in the store (the standard LSH Scorecard, js/lsh-scorecard.js, set up for EA PA in
// js/eapa-scorecard-setup.js). Nothing is registered by hand: a trainee the LSH Training Portal signs in gets an approved
// trainee:<id> record (worker.js /api/auth/portal), and from then on they must be on the trainer's Scorecard. Checked, as a trainer:
//   1. trainees registered in an existing batch and in a brand-new batch (its Batch ID typed "b 11-28-26", and day-first
//      B281126) are each listed once, under B112826, and the batch picker lists that batch once;
//   2. a trainee not yet approved, a rejected one and an archived one are not listed;
//   3. with the page open, a trainee who registers next is listed after LSHScorecard.reload() (the once-a-minute read),
//      with no ↻ Refresh, and so is the Knowledge Check they then pass (their Day 1 score reaches their row);
//   4. a key the store lists with no record behind it (KV's list runs behind a delete) and an unreadable record never stop
//      a new trainee from being taken in, on a background read or a first one;
//   5. the trainee's own 🏅 My Scorecard is the standard page, with their own score;
//   6. Case Management's card features: 📐 the rubric profile, 📚 each day's slides, 💬 the trainer's feedback on a piece (scfb:<id>), shown on the trainee's card.
// Usage: node .github/scripts/scorecard-new-trainees.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
const OLD = 'B092526', NEW = 'b 11-28-26', SHOW = 'B112826';
const T = (id, name, batch, extra) => Object.assign({ id, name, firstName: name.split(' ')[0], lastName: name.split(' ')[1], batch, registeredAt: new Date().toISOString(), approved: true }, extra || {});
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', e => fail(`page error: ${e.message}`));
    try {
        await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
        await signIn(page, 'Nia', 'Seed', OLD);
        // 5. the trainee's own page first, while signed in as one: the standard 🏅 My Scorecard, with Weekly Progress and the Ranking under it
        await page.evaluate(() => { state.progress = Object.assign({}, state.progress, { 1: { done: true, score: 88, history: [{ score: 88 }] } }); LSHScorecard.reloadMine(); goto('scorecard'); });
        // (a day's score counts every activity of the day, one not done as 0, on the 1–5 scale: EAPAScore.dayTotal / five)
        await page.waitForFunction(() => { const want = EAPAScore.five(EAPAScore.dayTotal({ d: DAYS[0], kc: 88, qcRight: 0, tools: relatedTools(1).map(() => ({ best: null })) })).toFixed(1);
            return ((document.querySelector('.lsc-mine #lsc-scores') || {}).innerText || '').includes(want); }, null, { timeout: 15000 })
            .catch(async () => fail(`🏅 My Scorecard isn't the standard page with the trainee's own Day 1 score: ${(await page.evaluate(() => (document.querySelector('main') || document.body).innerText.slice(0, 300)))}`));
        const mine = await page.evaluate(() => ({ pass: (document.querySelector('.lsc-passline') || {}).innerText || '', weeks: !!document.querySelector('.sc-page .sc-sec h3') && /Weekly Progress/.test(document.querySelector('.sc-page').innerText), top: !!document.querySelector('.topbar button[onclick*="scorecard"], nav button[onclick*="scorecard"], button[onclick="goto(\'scorecard\')"]') }));
        if (!/3\.5/.test(mine.pass)) fail(`🏅 My Scorecard should state EA PA's pass mark (3.5 on the 1–5 scale): "${mine.pass}"`);
        if (!mine.weeks) fail('🏅 My Scorecard lost 📊 Weekly Progress under the standard page');
        if (!mine.top) fail('the top bar has no 🏅 Scorecard button for the trainee');

        const seed = [
            T('ana-old--b092526', 'Ana Old', OLD), T('bo-old--b092526', 'Bo Old', OLD),
            T('cal-new--b281126', 'Cal New', 'B281126'), T('dia-new--b112826', 'Dia New', NEW),
            T('eli-wait--b112826', 'Eli Wait', NEW, { approved: false }), T('fay-no--b112826', 'Fay No', NEW, { approved: false, rejected: true }),
            T('gus-gone--b112826', 'Gus Gone', NEW, { archived: true })
        ];
        await page.evaluate(async (seed) => { for (const r of seed) await sharedSet('trainee:' + r.id, r); }, seed);
        const shown = () => page.evaluate(() => LSHScorecard.rows().map(r => ({ id: r.id, name: r.name, batch: r.batch })));
        const want = (s, name, batch, L) => { const m = s.filter(r => r.name === name);
            if (m.length !== 1) return fail(`${L}: ${name} should be listed once on 🏅 Scorecards: ${m.length} time(s)`);
            if (batch && m[0].batch !== batch) fail(`${L}: ${name} should be under batch ${batch}: "${m[0].batch}"`); };

        // 1–2. the first read, as a trainer opens Admin → 🏅 Scorecard → 🏅 Scorecards
        await page.evaluate(() => { state.isAdmin = true; state.adminData = null; state.adminTab = 'scorecard'; state.scSub = 'cards'; LSHScorecard.refresh(); goto('admin'); });
        await page.waitForFunction(() => LSHScorecard.rows().some(r => r.name === 'Dia New') && document.querySelector('.lsc-admin #lsc-scores'), null, { timeout: 30000 }).catch(() => fail('🏅 Scorecards never listed the trainees'));
        let s = await shown();
        want(s, 'Ana Old', OLD, 'first read'); want(s, 'Bo Old', OLD, 'first read'); want(s, 'Cal New', SHOW, 'first read'); want(s, 'Dia New', SHOW, 'first read');
        ['Eli Wait', 'Fay No', 'Gus Gone'].forEach(n => { if (s.some(r => r.name === n)) fail(`${n} (not approved, rejected or archived) should not be on 🏅 Scorecards`); });
        const picker = await page.evaluate(() => [...document.querySelectorAll('.lsc-admin .lsc-pick select')][0] ? [...document.querySelectorAll('.lsc-admin .lsc-pick select')[0].options].map(o => o.value) : []);
        if (picker.filter(v => v === SHOW).length !== 1) fail(`the batch picker should list ${SHOW} once (its spellings are one batch): ${JSON.stringify(picker)}`);
        const subs = await page.$$eval('.eash-sub-b', b => b.map(x => x.innerText.trim()));
        if (subs[0] !== '🏅 Scorecards') fail(`🏅 Scorecards should be the Scorecard's first sub-tab: ${subs}`);

        // 3. with the page open: a new trainee registers, then passes Day 1's Knowledge Check
        await page.evaluate(async (r) => { await sharedSet('trainee:' + r.id, r); }, T('hal-late--b112826', 'Hal Late', NEW));
        await page.evaluate(() => LSHScorecard.reload());
        s = await shown(); want(s, 'Hal Late', SHOW, 'a trainee who registered with the page open');
        await page.evaluate(async () => { const k = 'trainee:hal-late--b112826', r = await sharedGet(k);
            r.dayProgress = { 1: { score: 90, done: true, date: new Date().toISOString(), history: [{ score: 90, date: new Date().toISOString() }] } };
            await sharedSet(k, r); });
        await page.evaluate(() => LSHScorecard.reload());
        await page.evaluate(() => LSHScorecard.batch(''));
        const d1Of = () => page.evaluate(() => { const sec = document.querySelector('.lsc-admin #lsc-scores'); if (!sec) return null;
            const hs = [...sec.querySelectorAll('thead tr.lsc-head th')].map(t => t.textContent.trim()), i = hs.indexOf('Day 1 (1–5)');
            const tr = [...sec.querySelectorAll('tbody tr')].find(x => /Hal Late/.test(x.cells[0].textContent)); return tr && i >= 0 ? tr.cells[i].innerText.trim() : null; });
        const want90 = await page.evaluate(() => EAPAScore.five(EAPAScore.dayTotal({ d: DAYS[0], kc: 90, qcRight: 0, tools: relatedTools(1).map(() => ({ best: null })) })).toFixed(1));
        for (let i = 0; i < 20 && ((await d1Of()) || '') !== want90; i++) await page.waitForTimeout(300);
        const d1 = await d1Of();
        if (d1 == null) fail("Hal Late's row should be in 🏅 Scores once they registered");
        else if (d1 !== want90) fail(`(${want90} expected) ` + `Hal Late's passed Knowledge Check should reach their Day 1 cell without a ↻ Refresh: "${d1}"`);

        // 4. a listed key with no record (KV's list lags behind a delete) and an unreadable record: a new trainee is still taken in
        await page.evaluate(async () => {
            await sharedSet('trainee:zed-ghost--b112826', 'not a record');
            if (!window.__listLag) { window.__listLag = true; const __l = sharedList;
                window.sharedList = sharedList = async (p) => { const k = await __l(p); return p === 'trainee:' ? k.concat(['trainee:gone-merged--b112826']) : k; }; }
            await sharedSet('trainee:ivy-next--b112826', { id: 'ivy-next--b112826', name: 'Ivy Next', firstName: 'Ivy', lastName: 'Next', batch: 'B112826', registeredAt: new Date().toISOString(), approved: true });
        });
        await page.evaluate(() => LSHScorecard.reload());   // (one background read, awaited: no second chance)
        s = await shown(); want(s, 'Ivy Next', SHOW, 'a background read with a listed key that has no record, and an unreadable one');
        if (s.some(r => /ghost|gone-merged/.test(r.id))) fail('a listed key with no readable record should not become a row');
        await page.evaluate(() => { LSHScorecard.refresh(); render(); });
        await page.waitForFunction(() => LSHScorecard.rows().some(r => r.name === 'Ivy Next'), null, { timeout: 30000 }).catch(() => {});
        s = await shown(); want(s, 'Ivy Next', SHOW, 'a first read with a listed key that has no record'); want(s, 'Ana Old', OLD, 'a first read with a listed key that has no record');

        // a trainee's card: their days, and every graded piece with why it scored what it did
        await page.evaluate(() => LSHScorecard.pick('hal-late--b112826'));
        await page.waitForFunction(() => /Hal Late/.test((document.querySelector('.lsc-admin .lsc-card h3') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => fail("picking Hal Late didn't open their card"));
        const card = await page.evaluate(() => { const c = document.querySelector('.lsc-admin .lsc-card'); if(!c) return ''; c.querySelectorAll('details').forEach(d => { d.open = true; }); return c.innerText; });
        for (const t of ['Day 1', 'Knowledge Check', 'Why this score', 'Passed']) if (!card.includes(t)) fail(`Hal Late's card has no "${t}"`);
        // 💬 📐 📚 Case Management's card features (the standard): the rubric profile, each day's slides, the trainer's feedback on
        // a graded piece (kept in scfb:<id>) and the trainee's view of it
        const feat = await page.evaluate(() => ({ rub: [...document.querySelectorAll('.lsc-admin .lsc-card .lsc-rubric tbody tr')].map(x => x.innerText.replace(/\s+/g, ' ').trim()),
            lines: [...document.querySelectorAll('.lsc-admin .lsc-card .lsc-dayline')].map(x => x.innerText) }));
        if (feat.rub.length !== 4 || !feat.rub.some(x => /\d/.test(x))) fail(`📐 the card should show the rubric profile, its four dimensions with an average: ${JSON.stringify(feat.rub)}`);
        if (!feat.lines.some(x => /Slides \d+ \/ \d+/.test(x) && /graded piece/.test(x))) fail(`📚 each day should show its slides and its graded pieces done: ${JSON.stringify(feat.lines.slice(0, 2))}`);
        const fbBox = page.locator('.lsc-admin .lsc-card details[open] .lsc-fb').filter({ has: page.locator('textarea') }).first();
        await fbBox.locator('textarea').fill('Great start: keep the notes tight.');
        await fbBox.locator('button').click();
        await page.waitForFunction(() => [...document.querySelectorAll('.lsc-admin .lsc-card .lsc-fb-st')].some(x => /Saved/.test(x.textContent)), null, { timeout: 10000 }).catch(() => fail('💬 Save feedback never said Saved'));
        const fbRec = await page.evaluate(async () => (await sharedGetMany(['scfb:hal-late--b112826']))[0]);
        if (!fbRec || !Object.values(fbRec.pieces || {}).some(x => /keep the notes tight/.test(x.text))) fail(`💬 the feedback should be kept in scfb:<id>: ${JSON.stringify(fbRec)}`);
        const asTrainee = await page.evaluate(() => { const r = LSHScorecard.rows().find(x => x.id === 'hal-late--b112826'); const d = document.createElement('div'); d.innerHTML = r ? LSHScorecard.cardHtml(r, true) : '';
            return { fb: (d.querySelector('.lsc-fb-read') || {}).textContent || '', box: !!d.querySelector('.lsc-fb textarea') }; });
        if (!/From your trainer/.test(asTrainee.fb) || !/keep the notes tight/.test(asTrainee.fb) || asTrainee.box) fail(`💬 the trainee's card should show the feedback, with no box to write in: ${JSON.stringify(asTrainee)}`);
    } catch (e) { fail(`threw: ${e && e.stack || e}`); }
    await browser.close();
    if (failures.length) { console.log(failures.length + ' problem(s):'); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log(`🏅 Scorecards took in every new trainee by itself: an existing batch and a new one (typed "${NEW}" and day-first B281126, shown ${SHOW}, in the picker once), nobody unapproved, rejected or archived, a trainee who registered with the page open and the Knowledge Check they then passed, past a listed key with no record and an unreadable one; and the trainee's own 🏅 My Scorecard is the standard page.`);
})().catch(e => { console.error(e); process.exit(1); });
