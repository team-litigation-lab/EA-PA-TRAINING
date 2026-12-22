// ⬇ Download PDF works when the PDF library hadn't loaded with the page.
// jsPDF comes from a CDN in <head> (deferred). Most downloads fetch it again when it's missing (ensureJsPdf), but the
// shared builder behind the Knowledge Check result, the practice tools' and the tracker downloads (buildAndSavePdf) and
// 📝 My Notes' "Download All Notes" (downloadNotesPdf) read window.jspdf straight away: on a slow or filtered connection,
// or a click before the script arrived, they threw "Cannot destructure property 'jsPDF' of 'window.jspdf'" and the button
// did nothing. Now they fetch the library first; if it can't be had, they say so.
//   1. the library can't be had: each says "Couldn't load the PDF tools", no page error;
//   2. the library arrives late (a stand-in jsPDF served for the CDN address): each builds its PDF and saves it.
// Usage: node .github/scripts/pdf-late-lib.cjs http://localhost:8787/   (with .github/scripts/server.mjs running)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
// a stand-in for jsPDF's UMD build: every drawing call is accepted, save() is recorded
const STUB = `(function(){
  function Doc(){ var self = this; window.__pdfSaved = window.__pdfSaved || [];
    var page = {getWidth: function(){ return 612; }, getHeight: function(){ return 792; }, width: 612, height: 792};
    this.internal = {pageSize: page, getNumberOfPages: function(){ return 1; }, pages: [null, []]};
    this.splitTextToSize = function(t){ return Array.isArray(t) ? t : String(t == null ? "" : t).split("\\n"); };
    this.getTextWidth = function(){ return 10; }; this.getNumberOfPages = function(){ return 1; };
    this.getFontSize = function(){ return 10; }; this.getLineHeight = function(){ return 12; };
    this.save = function(name){ window.__pdfSaved.push(String(name)); return self; };
    this.output = function(){ return ""; };
    return new Proxy(this, {get: function(o, k){ if(k in o) return o[k]; return function(){ return self; }; }});
  }
  window.jspdf = {jsPDF: Doc};
})();`;

(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
    const failures = [];
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    let serve = false;
    await page.route(/jspdf/i, (route) => serve ? route.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }) : route.abort());
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    await signIn(page, 'Pdf', 'Late', 'B100926');
    await page.evaluate(() => { window.__toasts = []; toast = (m) => { window.__toasts.push(String(m)); }; state.notes = [{ title: 'Call notes', content: 'Confirm the 3 pm with opposing counsel.' }]; });
    const runs = [['📝 Download All Notes', 'downloadNotesPdf()'], ['Knowledge Check result PDF', 'downloadQuizResultPdf(1)']];

    for (const [label, call] of runs) {
        errors.length = 0;
        await page.evaluate((c) => { window.__toasts = []; try { (0, eval)(c); } catch (e) { setTimeout(() => { throw e; }); } }, call);
        await page.waitForTimeout(1200);
        const t = await page.evaluate(() => window.__toasts.join(' | '));
        if (errors.length) failures.push(`${label}, library missing: page error ${errors[0]}`);
        if (!/Couldn't load the PDF tools/.test(t)) failures.push(`${label}, library missing: says "${t}" (expected "Couldn't load the PDF tools")`);
    }
    if (!failures.length) console.log('ok  with no PDF library to be had, each download says so');

    serve = true;
    for (const [label, call] of runs) {
        errors.length = 0;
        await page.evaluate((c) => { window.__pdfSaved = []; try { (0, eval)(c); } catch (e) { setTimeout(() => { throw e; }); } }, call);
        await page.waitForFunction(() => (window.__pdfSaved || []).length > 0, null, { timeout: 15000 }).catch(() => {});
        const saved = await page.evaluate(() => window.__pdfSaved || []);
        if (errors.length) failures.push(`${label}, library arriving late: page error ${errors[0]}`);
        if (!saved.length) failures.push(`${label}, library arriving late: no PDF was saved`);
        else console.log(`ok  ${label}: the library is fetched and ${saved[0]} is saved`);
        await page.evaluate(() => { delete window.jspdf; });
    }

    await browser.close();
    if (failures.length) { console.error('FAIL\n' + failures.join('\n')); process.exit(1); }
    console.log('PDF downloads with a late library: check passed.');
})().catch((e) => { console.error(e); process.exit(1); });
