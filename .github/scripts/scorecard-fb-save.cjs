// 💬 A trainer's feedback on a graded piece says "Saved" only when the server kept it.
// js/lsh-scorecard.js saves it through the course's set (LSHScorecard.setup) or, without one, window.sharedSet, and shows
// "Not saved" only when the save throws. EA PA's sharedSet never throws: it answers false when the server refused (an
// admin session that ran out, a dropped connection, Cloudflare's daily limit), so a trainer was told "Saved ✓" for feedback
// that was lost. js/eapa-scorecard-setup.js now gives the Scorecard a set that throws when the save didn't land.
// Usage: node .github/scripts/scorecard-fb-save.cjs http://localhost:8787/   (with .github/scripts/server.mjs running)
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const ID = 'fb-save--b112826';

(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const failures = [];
    page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof sharedSet === 'function' && window.LSHScorecard, null, { timeout: 15000 });
    await page.evaluate(async (id) => {
        await sharedSet('trainee:' + id, { id, name: 'Fay Save', firstName: 'Fay', lastName: 'Save', batch: 'B112826', registeredAt: new Date().toISOString(), approved: true,
            dayProgress: { 1: { score: 90, done: true, date: new Date().toISOString(), history: [{ score: 90, date: new Date().toISOString() }] } } });
        state.isAdmin = true; state.adminData = null; state.adminTab = 'scorecard'; state.scSub = 'cards'; LSHScorecard.refresh(); goto('admin');
    }, ID);
    await page.waitForFunction((id) => LSHScorecard.rows().some((r) => r.id === id), ID, { timeout: 30000 });
    await page.evaluate((id) => LSHScorecard.pick(id), ID);
    await page.waitForFunction(() => /Fay Save/.test((document.querySelector('.lsc-admin .lsc-card h3') || {}).textContent || ''), null, { timeout: 10000 });
    await page.evaluate(() => document.querySelectorAll('.lsc-admin .lsc-card details').forEach((d) => { d.open = true; }));
    const box = page.locator('.lsc-admin .lsc-card details[open] .lsc-fb').filter({ has: page.locator('textarea') }).first();
    const status = () => box.locator('.lsc-fb-st').textContent();

    // the server refuses the save
    await page.route('**/api/storage/set', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"busy"}' }));
    await box.locator('textarea').fill('Lost feedback: the server never kept this.');
    await box.locator('button').click();
    await page.waitForFunction(() => [...document.querySelectorAll('.lsc-admin .lsc-card .lsc-fb-st')].some((x) => x.textContent && !/Saving/.test(x.textContent)), null, { timeout: 10000 }).catch(() => {});
    let st = await status();
    if (/Saved/.test(st) || !/Not saved/.test(st)) failures.push(`a save the server refused said "${st}" (expected "Not saved…")`);
    else console.log(`ok  a refused save says "${st.trim()}"`);

    // the server takes it
    await page.unroute('**/api/storage/set');
    await box.locator('textarea').fill('Kept feedback: keep the notes tight.');
    await box.locator('button').click();
    await page.waitForFunction(() => [...document.querySelectorAll('.lsc-admin .lsc-card .lsc-fb-st')].some((x) => /Saved/.test(x.textContent)), null, { timeout: 10000 }).catch(() => {});
    st = await status();
    const rec = await page.evaluate(async (id) => (await sharedGetMany(['scfb:' + id]))[0], ID);
    if (!/Saved/.test(st)) failures.push(`a save the server kept said "${st}"`);
    if (!rec || !Object.values(rec.pieces || {}).some((x) => /keep the notes tight/.test(x.text))) failures.push(`the kept feedback isn't in scfb:<id>: ${JSON.stringify(rec)}`);
    if (rec && Object.values(rec.pieces || {}).some((x) => /Lost feedback/.test(x.text))) failures.push('the refused feedback is in scfb:<id>');
    if (!failures.length) console.log('ok  a kept save says Saved and is in scfb:<id>');

    await browser.close();
    if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
    console.log('Scorecard feedback save check passed.');
})().catch((e) => { console.error(e); process.exit(1); });
