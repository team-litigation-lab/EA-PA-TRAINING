// ⏱ Opening the program from the Portal: the ticket goes to the Worker as soon as js/portal-gate.js loads (not after the
// page has booted and asked /api/auth/status), and the registration step uses the session the ticket gave instead of
// asking the Worker for it again (/api/auth/trainee). The trainee still lands on their dashboard.
// Usage: node .github/scripts/portal-signin-fast.cjs http://localhost:8787/   (with .github/scripts/server.mjs running)
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const ID = 'fast-portal--b100926';

(async () => {
    // the trainee's approved record, as the Worker's Portal sign-in leaves it (the test server is in open mode)
    const rec = { id: ID, name: 'Fast Portal', firstName: 'Fast', lastName: 'Portal', batch: 'B100926', approved: true, registeredAt: new Date().toISOString() };
    await fetch(BASE + 'api/storage/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'trainee:' + ID, value: JSON.stringify(rec) }) });
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
    const failures = [];
    page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
    const order = [];
    page.on('request', (r) => { const p = new URL(r.url()).pathname; if (p.startsWith('/api/auth/')) order.push(p); });
    // the Worker in secure mode with single sign-on, and its answer to the ticket
    await page.route('**/api/auth/status', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ secure: true, portalOnly: true, portalSecret: true }) }));
    await page.route('**/api/auth/portal', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: ID, token: 't.' + ID + '.9999999999999.sig', existing: rec, name: 'Fast Portal', first: 'Fast', last: 'Portal', batch: 'B100926' }) }));
    await page.route('**/api/auth/trainee', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: ID, token: 't.' + ID + '.9999999999999.sig', existing: rec }) }));
    await page.goto(BASE + '?ticket=test-ticket.sig', { waitUntil: 'load' });
    await page.waitForFunction(() => typeof state !== 'undefined' && state.view === 'dashboard' && state.traineeId && !document.getElementById('portal-cover-msg'), null, { timeout: 20000 })
        .catch(() => failures.push('the trainee did not reach their dashboard'));
    const id = await page.evaluate(() => state.traineeId);
    if (id !== ID) failures.push(`signed in as "${id}", not ${ID}`);
    const portalAt = order.indexOf('/api/auth/portal'), statusAt = order.indexOf('/api/auth/status');
    if (portalAt < 0) failures.push('the ticket was never sent');
    else if (statusAt >= 0 && statusAt < portalAt) failures.push(`the ticket waited for /api/auth/status: ${order.join(', ')}`);
    if (order.includes('/api/auth/trainee')) failures.push(`the session the ticket gave was asked for again (/api/auth/trainee): ${order.join(', ')}`);
    if (order.filter((p) => p === '/api/auth/portal').length !== 1) failures.push(`the ticket was sent ${order.filter((p) => p === '/api/auth/portal').length} times`);
    await browser.close();
    if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
    console.log(`Portal sign-in check passed (the ticket goes first, once; no second sign-in request; on the dashboard). Requests: ${order.join(', ')}`);
})().catch((e) => { console.error(e); process.exit(1); });
