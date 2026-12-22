// ✈🏨🚘 Day 3's Travel & the Trip That Breaks booked on three simulated sites (js/eapa-trip-sites.js):
//  · a select changed with the arrow keys keeps its focus;
//  · the activity page is the brief (Elias's email at full width, the trip as booked so far, Check My Trip Plan): the old
//    flight/hotel/ride form is gone, and the booking happens in the 🧳 Travel Desk, a full-screen simulator it opens, with the
//    Farefinder, CityStay and RideDesk sites, every trap on offer (a connection through Charlotte with a terminal change, a
//    two-stop, a redeye, flights into Midway), Thursday's day sheet, the reasons on file and his week as a schedule;
//  · leaving the desk shows the bookings on the brief page; leaving the activity closes the desk;
//  · booking the right flights, an aisle near the front, the refundable hotel and the three rides fills the trip plan,
//    and every one of its checks passes, and the bookings survive a reload;
//  · booking the redeye on a Basic fare, a window at the back, the non-refundable rate and a pickup at the wrong airport
//    fails exactly those checks.
// Usage: node .github/scripts/trip-sites.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = [], fail = m => failures.push(m);
const RUN = Date.now().toString(36).replace(/[^a-z]/g, '').slice(-5) || 'x';
async function open(page){
  await page.evaluate(async () => { goto('tool', 'calendar'); await new Promise(r => setTimeout(r, 600)); wizardGoTo(toolState.wizardLabels.indexOf('Travel & the Trip That Breaks')); });
  await page.waitForSelector('#tdBoard .td-launch', { timeout: 15000 });
  await page.click('#tdBoard .td-launch');
  await page.waitForSelector('#tdApp', { timeout: 15000 });
  await page.evaluate(() => EAPATripSites.go('air'));
  await page.waitForSelector('#tdApp #tsRoot .bd-browser', { timeout: 15000 });
}
async function book(page, right){
  return page.evaluate(async right => {
    const T = EAPATripSites;
    T.tab('air');
    if (right){ T.pick('out', 'MA428', 'main'); T.pick('back', 'MA441', 'main'); }
    else { T.pick('out', 'MA902', 'basic'); T.pick('back', 'MA437', 'main'); }
    if (right){
      const free = [...document.querySelectorAll('#tsRoot .bd-seat.aisle:not(.x)')].map(b => b.title.split(' ')[0]).filter(id => parseInt(id, 10) <= 12);
      if (!free.length) return {err: 'no aisle seat near the front is free'};
      T.seat(free[0]);
    }
    T.tab('hotel'); T.hotel('H2', right ? 'flex' : 'now');
    T.tab('ride');
    const s = T.state();
    s.ride = right
      ? {in: {mode: 'Car service (pre-booked)', from: 'ORD', time: '16:00'}, thu: {mode: 'Car service (pre-booked)', from: 'HOTEL', time: '07:45'}, out: {mode: 'Car service (pre-booked)', from: 'MEET', to: 'ORD', time: '15:45'}}
      : {in: {mode: 'Car service (pre-booked)', from: 'MDW', time: '02:00'}, thu: {mode: 'Car service (pre-booked)', from: 'HOTEL', time: '07:45'}, out: {mode: 'Car service (pre-booked)', from: 'MEET', to: 'MDW', time: '13:00'}};
    T.ride('in'); T.ride('thu'); T.ride('out');
    const t = tripEntry(); t.day = {wake: '07:45', arrive: '08:05', prep: '08:10', debrief: '10:30'}; tripSave();
    const { checks } = tripHardChecks();
    return {fl: t.fl, bad: checks.filter(c => !c.ok).map(c => c.label), n: checks.length};
  }, right);
}
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await signIn(page, 'Trip', 'Sites', 'TS' + RUN);
    await open(page);
    // the keyboard: a select changed with the arrow keys keeps its focus through the redraw
    await page.evaluate(() => EAPATripSites.go('ride')); await page.waitForSelector('#tdApp select[data-ts$=".time"]');
    await page.focus('#tdApp select[data-ts$=".time"]'); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150);
    const kb = await page.evaluate(() => ({ts: (document.activeElement.dataset || {}).ts || document.activeElement.tagName}));
    if (!/\.time$/.test(kb.ts)) fail('changing a select with the keyboard loses its focus: focus is on ' + kb.ts);
    await page.evaluate(() => EAPATripSites.go('air'));
    const shown = await page.evaluate(() => {
      const r = document.getElementById('tsRoot'), screen = document.getElementById('tdBoard').closest('.wizard-screen'), txt = r.innerText, app = document.getElementById('tdApp').getBoundingClientRect();
      return {tabs: [...r.querySelectorAll('.bd-tab')].map(b => b.innerText), oldForm: /1\. Identify the flights/.test(screen.innerText) || !!screen.querySelector('#tsRoot'),
        full: app.width >= innerWidth - 2 && app.height >= innerHeight - 2, steps: document.querySelectorAll('#tdApp .td-step').length, week: !!document.querySelector('#tdApp .td-week'),
        email: screen.querySelector('.eli-task') ? screen.querySelector('.eli-task').getBoundingClientRect().width : 0,
        redeye: /11:40 PM/.test(txt) && /Overnight|redeye|next day/i.test(txt), connect: /Charlotte \(CLT\)/.test(txt) && /Change of terminal/i.test(txt), midway: /MDW/.test(txt)};
    });
    if (shown.tabs.length !== 3) fail(`expected 3 site tabs, got ${shown.tabs.length}`);
    if (shown.oldForm) fail('the old form or the sites are still on the brief page');
    if (!shown.full) fail('the Travel Desk does not fill the screen');
    if (shown.steps !== 5 || !shown.week) fail(`the desk should have 5 steps and his week: ${shown.steps} steps, week ${shown.week}`);
    if (shown.email < 900) fail(`Elias's email is ${Math.round(shown.email)}px wide at 1366: it should use the width`);
    if (!shown.redeye) fail('the redeye is not shown as overnight');
    if (!shown.connect) fail('the Charlotte connection and its terminal change are not shown');
    if (!shown.midway) fail('no flights into Midway are offered');

    const good = await book(page, true);
    if (good.err) fail(good.err);
    else if (good.bad.length) fail('the right bookings fail checks: ' + good.bad.join('; '));
    if (good.fl && !/Meridian/.test(good.fl.name || '')) fail('the flight in the plan is ' + (good.fl.name || 'empty'));
    // the day sheet is set in the desk, and the week shows what's booked
    await page.evaluate(() => EAPATripSites.go('day'));
    for (const [id, v] of [['wake', '07:45'], ['arrive', '08:05'], ['prep', '08:10'], ['debrief', '10:30']]) await page.fill(`#tdApp input[onchange^="tripDay('${id}'"]`, v).then(() => page.dispatchEvent(`#tdApp input[onchange^="tripDay('${id}'"]`, 'change'));
    const wk = await page.evaluate(() => document.querySelector('#tdApp .td-week').innerText);
    if (!/Meridian Air 428/.test(wk) || !/Mr\. Reyes/.test(wk) || !/Car to the Keller Center/.test(wk)) fail("his week doesn't show the flights, the meeting and the rides: " + wk.slice(0, 200));
    await page.click('#tdApp .td-close');
    const board = await page.evaluate(() => ({gone: !document.getElementById('tdApp'), txt: document.getElementById('tdBoard').innerText, done: document.querySelectorAll('#tdBoard .td-tile.ok').length}));
    if (!board.gone) fail('Back to the brief did not close the desk');
    if (!/Meridian Air 428/.test(board.txt) || !/Lakeside Court/.test(board.txt) || board.done < 5) fail(`the brief page doesn't show the bookings (${board.done} done): ` + board.txt.slice(0, 200));
    // leaving the activity closes the desk
    await page.click('#tdBoard .td-launch'); await page.waitForSelector('#tdApp');
    await page.evaluate(() => goto('dashboard')); await page.waitForTimeout(1500);
    if (await page.$('#tdApp')) fail('the desk stayed open after leaving the activity');
    // a reload keeps it
    await page.waitForTimeout(1200);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof goto === 'function'); await page.waitForTimeout(2000);
    await open(page);
    const kept = await page.evaluate(() => ({on: [...document.querySelectorAll('#tsRoot .ts-fl.on')].length, out: (tripEntry().fl || {}).name, bad: tripHardChecks().checks.filter(c => !c.ok).length}));
    if (!/428/.test(kept.out || '')) fail('after a reload the flight out is ' + (kept.out || 'gone'));
    if (kept.bad) fail(`after a reload ${kept.bad} checks fail`);

    const bad = await book(page, false);
    const want = ['Not a redeye or a late-night arrival before he appears', 'The fare can change if the hearing moves', 'Aisle seat, near the front, as he books every time',
      'Refundable, as court travel has to be', 'The airport pickup is at the airport he lands at', "Friday's ride goes to the airport his flight home leaves from"];
    for (const w of want) if (!bad.bad.includes(w)) fail(`the wrong bookings pass "${w}"`);
    if (errors.length) fail('page errors: ' + errors.join(' | '));
  } catch (e) { fail('crashed: ' + e.message); }
  await browser.close();
  if (failures.length){ console.log('FAIL trip-sites\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('ok   trip-sites: the brief page at full width, the Travel Desk full screen with the three sites, the day sheet and his week; the right bookings pass every check and survive a reload, the traps fail theirs');
})();
