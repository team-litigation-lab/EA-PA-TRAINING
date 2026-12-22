// ✍ A trainer's day feedback says "sent" only when the server kept it.
// Admin → Trainee Audit → ✍ Feedback (saveDayFeedback) and "Send all drafts" (sendAllDrafts) save feedback:<id> with
// sharedSet, which answers false when the server refused it (a run-out admin session, a dropped connection, the daily
// limit). They toasted "Day N feedback sent to the trainee." either way, and the day showed as sent on the trainer's
// screen while the trainee never got it. Now a refused save says so, and the day stays as it was.
// Usage: node .github/scripts/feedback-send.cjs http://localhost:8787/   (with .github/scripts/server.mjs running)
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const ID = 'fb-send--b112826';

(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const failures = [];
    page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof saveDayFeedback === 'function' && typeof sendAllDrafts === 'function', null, { timeout: 15000 });
    // the trainer's form for Day 1, and a Day 2 draft waiting to be sent
    const setup = () => page.evaluate((id) => {
        state.isAdmin = true;
        window.__toasts = []; toast = (m) => { window.__toasts.push(String(m)); };
        state.traineeWork = state.traineeWork || {};
        state.traineeWork[id] = { feedback: { days: { 2: { status: 'draft', summary: 'Day 2 draft', strengths: [], areasToBuild: [] } } } };
        document.querySelectorAll('.fb-send-probe').forEach((x) => x.remove());
        const box = document.createElement('div'); box.className = 'fb-send-probe'; box.style.cssText = 'position:fixed;left:-9999px';
        const p = `fb_${cssId(id)}_1_`;
        box.innerHTML = `<details><select id="${p}rating"><option>On Track</option></select><textarea id="${p}summary">Clear notes, sent on time.</textarea>`
            + `<textarea id="${p}strengths">Tight summaries</textarea><textarea id="${p}areas"></textarea><textarea id="${p}next"></textarea><textarea id="${p}note"></textarea></details>`;
        document.body.appendChild(box);
    }, ID);
    const day = (n) => page.evaluate(([id, n]) => (state.traineeWork[id].feedback.days[n] || {}).status || '', [ID, n]);
    const toasts = () => page.evaluate(() => window.__toasts.join(' | '));
    const stored = () => page.evaluate(async (id) => (await sharedGetMany(['feedback:' + id]))[0], ID);

    // the server refuses
    await setup();
    await page.route('**/api/storage/set', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"busy"}' }));
    await page.evaluate((id) => saveDayFeedback(id, 1, true), ID);
    let t = await toasts();
    if (/sent/i.test(t) || !/Couldn't save/.test(t)) failures.push(`✍ Send, refused by the server, said "${t}"`);
    if ((await day(1)) === 'sent') failures.push('✍ Send, refused by the server, still shows Day 1 as sent');
    await setup();
    await page.evaluate((id) => sendAllDrafts(id), ID);
    t = await toasts();
    if (/Sent feedback/i.test(t) || !/Couldn't save/.test(t)) failures.push(`Send all drafts, refused by the server, said "${t}"`);
    if ((await day(2)) !== 'draft') failures.push(`Send all drafts, refused by the server, shows Day 2 as "${await day(2)}" (it is still a draft)`);
    if (!failures.length) console.log('ok  a refused send says it couldn\'t save, and the day stays as it was');

    // the server takes it
    await page.unroute('**/api/storage/set');
    await setup();
    await page.evaluate((id) => saveDayFeedback(id, 1, true), ID);
    t = await toasts();
    if (!/sent/i.test(t)) failures.push(`✍ Send said "${t}"`);
    await page.evaluate((id) => sendAllDrafts(id), ID);
    const rec = await stored();
    if (!rec || !rec.days || !rec.days[1] || rec.days[1].status !== 'sent' || !rec.days[2] || rec.days[2].status !== 'sent') failures.push(`the sent feedback isn't in feedback:<id>: ${JSON.stringify(rec)}`);
    else console.log('ok  a kept send says sent and is in feedback:<id>');

    await browser.close();
    if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
    console.log('Feedback send check passed.');
})().catch((e) => { console.error(e); process.exit(1); });
