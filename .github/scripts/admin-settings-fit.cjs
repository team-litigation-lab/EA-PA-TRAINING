// 🛡 Admin Master Control → ⚙ Settings & Reports fits the window: no sideways scroll at laptop widths (1100 to 1440) or on a
// large screen; the six 🎓 Certificate signatory fields stay inside their card (the last, the General Manager's title, ran
// off to 1524 px at 1366 and 1440).
// Usage: node .github/scripts/admin-settings-fit.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
(async () => {
  const failures = [], fail = m => failures.push(m);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('pageerror', e => fail(`page error: ${e.message}`));
  try {
    await page.goto(BASE); await page.waitForFunction(() => typeof EAPAShell === 'object', null, { timeout: 20000 });
    await page.evaluate(() => { state.isAdmin = true; state.adminData = null; goto('admin'); });
    await page.waitForTimeout(800);
    await page.evaluate(() => EAPAShell.go('audit'));
    await page.waitForSelector('#certGmTitle', { timeout: 20000 });
    for (const width of [1100, 1200, 1366, 1440, 1920, 1024]) {
      await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        const card = document.querySelector('.cert-settings').getBoundingClientRect();
        const out = [...document.querySelectorAll('.cert-settings-grid input')].filter(i => { const b = i.getBoundingClientRect(); return b.right > card.right + 1 || b.left < card.left - 1; }).map(i => i.id);
        return { doc: document.documentElement.scrollWidth, win: window.innerWidth, out };
      });
      if (r.doc > r.win) fail(`${width}px: the page scrolls sideways (${r.doc}px wide)`);
      if (r.out.length) fail(`${width}px: signatory fields outside their card: ${r.out.join(', ')}`);
    }
  } catch (e) { fail(`threw: ${e && e.stack || e}`); }
  await browser.close();
  if (failures.length) { console.error('❌ Settings & Reports fit:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✅ Settings & Reports fits the window at 1024, 1100, 1200, 1366, 1440 and 1920 px (the signatory fields stay in their card)');
})();
