// 🇪🇸 Day 5's Family Trip: Spain (js/eapa-family-trip.js): the Thornes' spring break booked on simulated sites:
//  · it's an activity of Day 5's lab right after the Home Binder: the page is the brief (Sarah's email, the trip so far as
//    tiles, Send); the booking happens in the 🧳 Travel Desk, a full-screen simulator over it (five steps, the five sites:
//    Farefinder, Vía Rápida, StayFinder, Crestline Europe, the itinerary; the ten days as booked and the family travel
//    file beside them), with the traps on offer (a 50-minute Lisbon connection, a London self-transfer, a flight after
//    9:00 PM, a family room that sleeps three);
//  · the keyboard: a typed date is kept whole, a select keeps its focus, a new step opens at its top;
//  · closing the desk shows the bookings on the page's tiles; leaving the page closes it;
//  · a trainee booking everything right, through the sites' own forms (fares, passport details, the 2-4-2 seat maps,
//    meals, the allergy, the train, three hotels, the car, every day written, the checklist), scores 100%, and it
//    survives a reload;
//  · one try: a second submission is refused, the grade is the activity's, and the work log says why;
//  · a trainee who books the Lisbon connection, the firm Amex, a junior suite, declines the waiver and misses Maya's passport
//    loses exactly those checks.
// Usage: node .github/scripts/family-trip.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = [], fail = m => failures.push(m);
const RUN = Date.now().toString(36).replace(/[^a-z]/g, '').slice(-5) || 'x';
async function open(page){
  await page.evaluate(async () => { goto('tool', 'insurance5'); await new Promise(r => setTimeout(r, 600)); wizardGoTo(toolState.wizardLabels.indexOf('Family Trip: Spain')); });
  await page.waitForSelector('#ftBoard .td-launch', { timeout: 15000 });
  if (await page.$('#ftRoot .bd-browser')) fail('the booking sites are still on the brief page');
  await page.click('#ftBoard .td-launch');
  await page.waitForSelector('#ftDesk #ftSite .bd-browser', { timeout: 10000 });
  await page.evaluate(() => EAPAFamilyTrip.tab('air'));
}
const closeDesk = page => page.evaluate(() => EAPAFamilyTrip.close());
const R = '#ftDesk ';
const F = (page, p, v) => page.fill(`${R}[data-ft="${p}"]`, v);
const S = (page, p, v) => page.selectOption(`${R}[data-ft="${p}"]`, v);
const tab = (page, k) => page.evaluate(k => EAPAFamilyTrip.tab(k), k);
async function seats(page, leg, ids){
  for (const [who, id] of ids){
    await page.evaluate(w => EAPAFamilyTrip.who(w), who);
    const ok = await page.evaluate(([leg, id]) => { const maps = [...document.querySelectorAll('#ftDesk .ft-plane')], m = maps[leg === 'out' ? 0 : 1];
      const b = m && [...m.querySelectorAll('.bd-seat')].find(x => x.title === id); if (!b || b.disabled) return false; b.click(); return true; }, [leg, id]);
    if (!ok) fail(`seat ${id} on the ${leg} flight could not be chosen`);
  }
}
async function book(page, wrong){
  const fam = await page.evaluate(() => EAPAFamilyTrip.FAM);
  // ✈
  await tab(page, 'air');
  await page.evaluate(w => { const T = EAPAFamilyTrip; T.fare('out', w ? 'LU214' : 'MA66', w ? 'main' : 'flex'); T.fare('hop', 'SO105', 'flex'); T.fare('back', 'MA81', 'flex'); }, wrong);
  for (const p of fam){
    await F(page, `air.pax.${p.k}.first`, p.first); await F(page, `air.pax.${p.k}.middle`, p.middle); await F(page, `air.pax.${p.k}.last`, p.last);
    await F(page, `air.pax.${p.k}.dob`, p.dob); await F(page, `air.pax.${p.k}.pp`, p.pp); await F(page, `air.pax.${p.k}.exp`, p.exp);
    if (p.ffn) await F(page, `air.pax.${p.k}.ffn`, p.ffn); if (p.ktn) await F(page, `air.pax.${p.k}.ktn`, p.ktn);
    await S(page, `air.meal.${p.k}`, p.k === 'elias' ? 'paleo' : p.adult ? 'std' : 'child');
  }
  await page.check(`${R}[data-ft="air.allergy.leo"]`);
  // 2-4-2: Maya D, Elias... rows 30–33 D–G are kept free; E=Elias? aisle seats are D and G: Elias G, Leo F, Sarah E, Maya D (D is an aisle too)
  if (!wrong) await seats(page, 'out', [['maya', '31D'], ['sarah', '31E'], ['leo', '31F'], ['elias', '31G']]);
  await seats(page, 'back', [['maya', '32D'], ['sarah', '32E'], ['leo', '32F'], ['elias', '32G']]);
  await S(page, 'air.card', wrong ? 'amex4417' : 'visa8890'); await page.check(`${R}[data-ft="air.agree"]`);
  await page.click(`${R}.bd-buy >> nth=0`);
  // 🚆
  await tab(page, 'train');
  await S(page, 'train.from', 'MAD'); await S(page, 'train.to', 'SVQ'); await F(page, 'train.date', '2027-03-30'); await page.dispatchEvent(`${R}[data-ft="train.date"]`, 'change');
  await S(page, 'train.adults', '2'); await S(page, 'train.kids', '2');
  await page.evaluate(() => EAPAFamilyTrip.train('AVE2093', 'std'));
  await S(page, 'train.seating', 'table'); await S(page, 'train.fare', 'flex'); await S(page, 'train.card', 'visa8890');
  await page.click(`${R}.bd-buy >> nth=0`);
  // 🏨
  await tab(page, 'hotel');
  const H = { Madrid: ['hgv', '2027-03-27', '2027-03-30'], Seville: ['ptr', '2027-03-30', '2027-04-02'], Barcelona: ['brc', '2027-04-02', '2027-04-04'] };
  for (const [c, [id, a, b]] of Object.entries(H)){
    await page.evaluate(c => EAPAFamilyTrip.city(c), c);
    await F(page, `hotel.${c}.in`, a); await F(page, `hotel.${c}.out`, b); await page.dispatchEvent(`${R}[data-ft="hotel.${c}.out"]`, 'change');
    await S(page, `hotel.${c}.adults`, '2'); await S(page, `hotel.${c}.kids`, '2');
    await page.evaluate(([c, id, rk]) => EAPAFamilyTrip.room(c, id, rk, 'flex'), [c, id, wrong && c === 'Seville' ? 'jr' : 'fam']);
    await F(page, `hotel.${c}.guest`, 'Elias Thorne'); if (c === 'Madrid') await F(page, `hotel.${c}.honors`, '4418 2096 731');
    await F(page, `hotel.${c}.kidAges`, '8, 5'); await S(page, `hotel.${c}.card`, 'visa8890');
  }
  await page.click(`${R}.bd-buy >> nth=0`);
  // 🚗
  await tab(page, 'car');
  await S(page, 'car.pick', 'SVQ-STJ'); await S(page, 'car.drop', 'SVQ-STJ'); await F(page, 'car.pickDate', '2027-03-31'); await page.dispatchEvent(`${R}[data-ft="car.pickDate"]`, 'change');
  await S(page, 'car.pickTime', '09:00'); await F(page, 'car.retDate', '2027-03-31'); await page.dispatchEvent(`${R}[data-ft="car.retDate"]`, 'change'); await S(page, 'car.retTime', '18:30');
  await page.evaluate(() => EAPAFamilyTrip.cls('compactA'));
  await page.check(`${R}[data-ft="car.extras.kid"]`); await page.check(`${R}[data-ft="car.extras.booster"]`);
  await F(page, 'car.first', 'Sarah'); await F(page, 'car.last', 'Thorne'); await F(page, 'car.phone', '(917) 555-0144'); await page.check(`${R}[data-ft="car.age"]`);
  await page.check(`${R}[data-ft="car.cdw"][value="${wrong ? 'decline' : 'accept'}"]`); await page.check(`${R}[data-ft="car.fuel"][value="full"]`);
  await S(page, 'car.card', 'visa8890');
  await page.click(`${R}.bd-buy >> nth=0`);
  // 🗓
  await tab(page, 'plan');
  const days = await page.$$eval(`${R}textarea[data-ft^="plan.days."]`, ts => ts.map(t => t.dataset.ft));
  for (const d of days) await F(page, d, 'Breakfast at the hotel, the morning out together, lunch, a rest, dinner nearby; times and rides as booked.');
  for (const [k, v] of [['pp.elias', 'ok'], ['pp.sarah', 'ok'], ['pp.leo', 'ok'], ['pp.maya', wrong ? 'ok' : 'renew'], ['dog', 'dana'], ['jfk', '1600'], ['mad', 'transfer'], ['epi', 'carry']]) await S(page, `plan.check.${k}`, v);
  await page.waitForTimeout(600);
  return page.evaluate(() => { const s = EAPAFamilyTrip.state; return {booked: ['air', 'train', 'hotel', 'car'].filter(k => s[k] && s[k].booked), days: Object.keys(s.plan.days).length}; });
}
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await signIn(page, 'Family', 'Trip', 'FT' + RUN);
    await page.evaluate(() => { window.__noToast = []; const t = window.toast; window.toast = m => { window.__noToast.push(m); return t && t(m); }; });
    await open(page);
    await page.evaluate(() => EAPAFamilyTrip.rail('file'));
    const shown = await page.evaluate(() => { const r = document.getElementById('ftDesk'), txt = r.innerText, L = toolState.wizardLabels, b = r.getBoundingClientRect();
      return {after: L[L.indexOf('Family Trip: Spain') - 1], tabs: r.querySelectorAll('.bd-tab').length, steps: r.querySelectorAll('.td-step').length, full: b.width >= innerWidth - 2 && b.height >= innerHeight - 2 && getComputedStyle(r).position === 'fixed',
        lisbon: /50 m in Lisbon/.test(txt), london: /self-transfer/i.test(txt), late: /10:15 PM/.test(txt), vault: !!r.querySelector('.ft-vault'), sarah: /Sarah Thorne/.test(document.getElementById('ftRoot').innerText)}; });
    await page.evaluate(() => EAPAFamilyTrip.rail('trip'));
    if (!shown.full) fail('the Travel Desk does not fill the screen');
    if (shown.steps !== 5) fail(`expected 5 steps in the Travel Desk, got ${shown.steps}`);
    // the keyboard: a date typed in whole (its year isn't cut short by a redraw), a select changed with the arrows keeps its focus,
    // a new step opens at its top, and a day written shows in the steps
    await page.click(`${R}[data-ft="air.pax.elias.dob"]`); await page.keyboard.type('03141971'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(200);
    const kd = await page.evaluate(() => ({dob: EAPAFamilyTrip.state.air.pax.elias.dob, focus: (document.activeElement.dataset || {}).ft}));
    if (kd.dob !== '1971-03-14') fail('a date typed on the keyboard is saved as ' + kd.dob);
    if (kd.focus !== 'air.pax.elias.pp') fail('Tab after a date lands on ' + kd.focus);
    await page.focus(`${R}[data-ft="air.meal.elias"]`); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150);
    if ((await page.evaluate(() => (document.activeElement.dataset || {}).ft)) !== 'air.meal.elias') fail('changing a select with the keyboard loses its focus');
    await page.evaluate(() => { EAPAFamilyTrip.tab('plan'); document.querySelector('#ftDesk .td-main').scrollTop = 900; }); await page.click('#ftNav .td-step >> nth=1'); await page.waitForTimeout(150);
    if (await page.evaluate(() => document.querySelector('#ftDesk .td-main').scrollTop) !== 0) fail('a new step opens where the last one was scrolled to');
    await page.evaluate(() => EAPAFamilyTrip.tab('plan')); await page.click(`${R}textarea[data-ft^="plan.days."] >> nth=0`); await page.keyboard.type('Car to JFK at four, dinner on the plane, sleep.'); await page.keyboard.press('Tab'); await page.waitForTimeout(150);
    if (!/1 of 10 days/.test(await page.evaluate(() => document.getElementById('ftNav').innerText))) fail("a day written doesn't show in the steps");
    await page.evaluate(() => { const s = EAPAFamilyTrip.state; s.air.pax.elias.dob = ''; s.air.meal.elias = ''; s.plan.days = {}; EAPAFamilyTrip.tab('air'); });
    if ((await page.$$('#ftDesk .ft-tl-d')).length !== 10) fail("the Travel Desk doesn't show the ten days");
    if (shown.after !== 'Home Binder') fail('the activity does not follow the Home Binder: after ' + shown.after);
    if (shown.tabs !== 5) fail(`expected 5 site tabs, got ${shown.tabs}`);
    if (!shown.lisbon || !shown.london || !shown.late) fail('a trap flight is missing (Lisbon connection, London self-transfer, the 10:15 PM)');
    if (!shown.vault || !shown.sarah) fail("the family travel file or Sarah's email is missing");
    // can't send with nothing booked
    if (!(await page.$(`#ftRoot .bd-submit .bd-buy[disabled]`))) fail('Send is open before anything is booked');

    const b = await book(page, false);
    if (b.booked.length !== 4) fail('not everything booked: ' + b.booked.join(', ') + ' · ' + JSON.stringify(await page.evaluate(() => window.__noToast)));
    if (b.days !== 10) fail(`${b.days} itinerary days were written`);
    const g = await page.evaluate(() => EAPAFamilyTrip.grade());
    const bad = g.items.filter(x => !x.ok).map(x => x.msg);
    if (g.score !== 100) fail(`the right trip scores ${g.score}%: ` + bad.join(' | '));
    // a reload keeps it
    await page.waitForTimeout(800);
    await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => typeof goto === 'function'); await page.waitForTimeout(2000);
    await open(page); await page.waitForTimeout(400);
    const kept = await page.evaluate(() => ({score: EAPAFamilyTrip.grade().score, booked: ['air', 'train', 'hotel', 'car'].every(k => EAPAFamilyTrip.state[k].booked)}));
    if (kept.score !== 100 || !kept.booked) fail(`after a reload: ${kept.score}%, booked ${kept.booked}`);
    // the itinerary shows what's booked
    await tab(page, 'plan');
    const plan = await page.evaluate(() => document.querySelector('#ftDesk #ftSite').innerText + document.getElementById('ftRail').innerText);
    if (!/MA 66/.test(plan) || !/AVE 2093/.test(plan) || !/Halden Gran Vía/.test(plan)) fail("the itinerary doesn't show the bookings");
    // closing the desk shows the bookings on the brief page
    await closeDesk(page);
    const board = await page.evaluate(() => ({desk: !!document.getElementById('ftDesk'), ok: document.querySelectorAll('#ftBoard .td-tile.ok').length, txt: document.getElementById('ftBoard').innerText}));
    if (board.desk) fail('the Travel Desk did not close');
    if (board.ok !== 5 || !/MA 66/.test(board.txt) || !/Halden Gran Vía/.test(board.txt)) fail(`the brief page's tiles don't show the bookings (${board.ok} of 5 done)`);
    // send: one try
    await page.click(`#ftRoot .bd-submit .bd-buy`);
    await page.waitForSelector(`#ftRoot .bd-result`, { timeout: 10000 });
    const after = await page.evaluate(() => ({res: EAPAFamilyTrip.state.result && EAPAFamilyTrip.state.result.score, prog: (((state.practiceProgress || {}).insurance5 || {}).parts || {})['Family Trip: Spain'],
      locked: !document.querySelector('#ftRoot .bd-submit')}));
    if (after.res !== 100) fail('the result is ' + after.res);
    if (after.prog !== 100) fail('the activity grade is ' + after.prog);
    if (!after.locked) fail('Send is still offered after the one try');

    // the traps, on a fresh trainee
    await page.evaluate(async () => { EAPAFamilyTrip.state = null; await storeSet('family-trip', null); });
    await page.evaluate(() => EAPAFamilyTrip.load()); await open(page);
    await book(page, true);
    // leaving the page closes the desk
    await page.evaluate(() => goto('dashboard')); await page.waitForTimeout(1200);
    if (await page.$('#ftDesk')) fail('the Travel Desk stays open after leaving the page');
    const w = await page.evaluate(() => EAPAFamilyTrip.grade().items.filter(x => !x.ok).map(x => x.msg));
    const want = [/flight to Madrid/, /isn't refundable where/, /To Madrid: the seats/, /flights aren't on the card/, /Seville: the dates, the guests or the room/, /waiver was declined/, /passport call is wrong/];
    for (const re of want) if (!w.some(m => re.test(m))) fail('the wrong trip passes ' + re);
    if (w.length !== want.length) fail(`the wrong trip fails ${w.length} checks, not ${want.length}: ` + w.join(' | '));
    if (errors.length) fail('page errors: ' + errors.join(' | '));
  } catch (e) { fail('crashed: ' + e.message); }
  await browser.close();
  if (failures.length){ console.log('FAIL family-trip\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('ok   family-trip: Day 5\'s Spain trip on five sites; the right trip scores 100% and survives a reload, one try, the traps fail theirs');
})();
