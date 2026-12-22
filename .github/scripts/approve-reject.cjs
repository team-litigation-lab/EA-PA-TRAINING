// ⏳ Pending Approvals: Approve / Reject say they worked only when the server kept the change.
// approveTrainee / rejectTrainee saved trainee:<id> with sharedSet and toasted "Approved." / "Rejected." whatever it
// answered (sharedSet answers false when the server refused: a run-out admin session, a dropped connection), so the
// trainer moved on while the registration stayed as it was; a record that couldn't be read did nothing at all.
// Usage: node .github/scripts/approve-reject.cjs http://localhost:8787/   (with .github/scripts/server.mjs running)
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const ID = 'approve-probe--b112826';

(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const failures = [];
    page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof approveTrainee === 'function' && typeof rejectTrainee === 'function', null, { timeout: 15000 });
    const setup = () => page.evaluate(async (id) => {
        state.isAdmin = true;
        window.__toasts = []; toast = (m) => { window.__toasts.push(String(m)); };
        await sharedSet('trainee:' + id, { id, name: 'Approve Probe', batch: 'B112826', approved: false, registeredAt: new Date().toISOString() });
    }, ID);
    const toasts = () => page.evaluate(() => window.__toasts.join(' | '));
    const stored = () => page.evaluate(async (id) => (await sharedGetMany(['trainee:' + id]))[0], ID);

    for (const [fn, said] of [['approveTrainee', /Approved/], ['rejectTrainee', /Rejected/]]) {
        // the server refuses the save
        await setup();
        await page.route('**/api/storage/set', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"busy"}' }));
        await page.evaluate(([fn, id]) => window[fn](id), [fn, ID]);
        let t = await toasts();
        if (said.test(t) || !/Couldn't save/.test(t)) failures.push(`${fn}, refused by the server, said "${t}"`);
        await page.unroute('**/api/storage/set');
        // the record can't be read
        await setup();
        await page.route('**/api/storage/get', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"busy"}' }));
        await page.evaluate(([fn, id]) => window[fn](id), [fn, ID]);
        t = await toasts();
        if (said.test(t) || !/Couldn't reach/.test(t)) failures.push(`${fn}, with the record unreadable, said "${t || '(nothing)'}"`);
        await page.unroute('**/api/storage/get');
        // the server keeps it
        await setup();
        await page.evaluate(([fn, id]) => window[fn](id), [fn, ID]);
        t = await toasts();
        if (!said.test(t)) failures.push(`${fn}, kept by the server, said "${t}"`);
        const rec = await stored();
        const want = fn === 'approveTrainee';
        if (!rec || rec.approved !== want || rec.rejected !== !want) failures.push(`${fn} didn't save trainee:<id>: ${JSON.stringify(rec)}`);
    }
    await browser.close();
    if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
    console.log('ok  Approve / Reject say so only when the server kept it, and say why when it didn\'t');
})().catch((e) => { console.error(e); process.exit(1); });
