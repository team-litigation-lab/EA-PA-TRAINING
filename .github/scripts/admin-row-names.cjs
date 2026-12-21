// A trainee's name never breaks the buttons on their row in Admin → Trainee Audit.
// A name is put into the row's inline handlers (Revoke says whose registration it deletes). Escaped for HTML only, an
// apostrophe (O'Brien, D'Souza) came back as a quote when the browser read the attribute and ended the script's string:
// the button did nothing ("missing ) after argument list"). This renders the row for names with an apostrophe and a
// double quote, presses every button and menu on it (confirmations answered No, new tabs not opened), and fails on any
// handler the browser can't even read.
// Usage: node .github/scripts/admin-row-names.cjs http://localhost:8787/   (with .github/scripts/server.mjs running)
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const UNREADABLE = /missing \) after argument list|Unexpected (token|identifier|string|end of input)|Invalid or unexpected token|unterminated string/i;

(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
    const failures = [];
    page.on('pageerror', (e) => { if (UNREADABLE.test(e.message)) failures.push(`a button's handler can't be read: ${e.message}`); });
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof renderAdminRow === 'function' && typeof adminDayStats === 'function', null, { timeout: 15000 });
    await page.evaluate(() => { window.open = () => null; });
    for (const name of ["Sean O'Brien", 'Ana "Annie" Lopez']) {
        const n = await page.evaluate((name) => {
            state.isAdmin = true;
            const rec = { id: 'row-names--b100926', name, batch: 'B100926', approved: true, dayProgress: {}, practiceProgress: {} };
            const t = document.createElement('table'); t.id = 'rowNamesProbe';
            t.innerHTML = '<tbody>' + renderAdminRow(rec, adminDayStats(rec), adminPracticeStats(rec)) + '</tbody>';
            document.body.appendChild(t);
            t.querySelectorAll('details').forEach((d) => { d.open = true; });
            return t.querySelectorAll('button[onclick], summary').length;
        }, name);
        // press each one from a fresh copy of the row (a handler may re-render the page)
        for (let i = 0; i < n; i++) {
            await page.evaluate(([name, i]) => {
                document.querySelectorAll('#rowNamesProbe').forEach((x) => x.remove());
                const rec = { id: 'row-names--b100926', name, batch: 'B100926', approved: true, dayProgress: {}, practiceProgress: {} };
                const t = document.createElement('table'); t.id = 'rowNamesProbe';
                t.innerHTML = '<tbody>' + renderAdminRow(rec, adminDayStats(rec), adminPracticeStats(rec)) + '</tbody>';
                document.body.appendChild(t);
                t.querySelectorAll('details').forEach((d) => { d.open = true; });
                const b = t.querySelectorAll('button[onclick], summary')[i];
                try { b && b.click(); } catch (e) { /* the page error above is what counts */ }
            }, [name, i]);
            await page.waitForTimeout(60);
        }
        console.log(`ok  pressed ${n} buttons on the row of ${name}`);
    }
    await browser.close();
    if (failures.length) { console.error('FAIL\n' + [...new Set(failures)].join('\n')); process.exit(1); }
    console.log('Admin row names check passed.');
})().catch((e) => { console.error(e); process.exit(1); });
