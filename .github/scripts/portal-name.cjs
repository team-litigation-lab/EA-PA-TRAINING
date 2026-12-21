// A trainee the LSH Training Portal signs in keeps the name they registered there, whatever it holds.
// The Portal's ticket puts the trainee's first and last name in hidden fields (js/portal-gate.js renderCard) and runs the
// page's submitLogin(). The page's own name rule (letters, spaces, hyphens, apostrophes, 60 characters) was written for the
// old typed form; applied to a Portal name with a comma, a digit or a long name it stopped the sign-in, and the trainee was
// left on the admin password screen. The rule still holds for a typed name.
// Usage: node .github/scripts/portal-name.cjs http://localhost:8787/   (with .github/scripts/server.mjs running)
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';

async function tryName(browser, first, last, type) {
    const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof submitLogin === 'function', null, { timeout: 15000 });
    await page.evaluate(async ([first, last, type]) => {
        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;left:-9999px;top:0';
        box.innerHTML = `<input type="${type}" id="loginLastInput"><input type="${type}" id="loginFirstInput"><input type="${type}" id="loginBatchInput">`;
        document.body.appendChild(box);
        document.getElementById('loginFirstInput').value = first;
        document.getElementById('loginLastInput').value = last;
        document.getElementById('loginBatchInput').value = 'B100926';
        try { await submitLogin(); } finally { box.remove(); }
    }, [first, last, type]);
    await page.waitForTimeout(800);
    const id = await page.evaluate(() => state.traineeId || '');
    await page.close();
    return id;
}

(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const failures = [];
    for (const [first, last] of [['Mary', 'Smith, Jr'], ['Ana', 'Lopez (Annie)'], ['Maximiliana Josefina', 'Fernandez de la Cruz y Montenegro-Villalobos']]) {
        const id = await tryName(browser, first, last, 'hidden');
        if (!id) failures.push(`a Portal trainee named "${first} ${last}" was not signed in`);
        else console.log(`ok  Portal name "${first} ${last}" signs in as ${id}`);
    }
    const typed = await tryName(browser, 'Mary', 'Smith, Jr', 'text');
    if (typed) failures.push('a typed name with a comma was accepted (the typed form keeps its name rule)');
    else console.log('ok  a typed name keeps the name rule');
    await browser.close();
    if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
    console.log('Portal names check passed.');
})().catch((e) => { console.error(e); process.exit(1); });
