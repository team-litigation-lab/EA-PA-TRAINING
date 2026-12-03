// ✈🏨🚗 Day 3's Booking Desk (js/eapa-booking-desk.js): Elias's D.C. trip booked on the simulated airline, hotel and car
// rental sites, from his 🔐 Travel Profile, and graded on every detail:
//  · it's an activity of Day 3's lab, right after Travel & the Trip That Breaks, with the three sites and the vault;
//  · a trainee booking everything right, through the sites' own forms (search, fare grid, traveler details, seat map,
//    meal, payment; hotel, rate, Honors number, requests; car times, class, Express number, waiver, fuel), scores 100%;
//  · one try: a second submission is refused, the grade is the activity's, and the work log says why;
//  · a trainee who uses the closed SkyPass number, a window seat, the personal card, a midsize car and a Basic fare loses
//    exactly those checks, and the result names what was wrong without the answer.
// Usage: node .github/scripts/booking-desk.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = [], fail = m => failures.push(m);
const RUN = Date.now().toString(36).replace(/[^a-z]/g, '').slice(-5) || 'x';
async function openDesk(page){
  await page.evaluate(async () => { goto('tool', 'calendar'); await new Promise(r => setTimeout(r, 600)); wizardGoTo(toolState.wizardLabels.indexOf('Booking Desk')); });
  await page.waitForSelector('#bdRoot .bd-browser', { timeout: 15000 });
}
const S = (page, path, v) => page.selectOption(`#bdRoot [data-bd="${path}"]`, v);
const F = (page, path, v) => page.fill(`#bdRoot [data-bd="${path}"]`, v);
const next = page => page.click('#bdRoot .bd-nav .bd-btn:not(.bd-ghost)');
async function book(page, wrong){
  const t = await page.evaluate(() => EAPABooking.state.trip);
  // ✈ Meridian Air
  await page.click('#bdRoot .bd-tab >> nth=0');
  await S(page, 'air.from', 'LGA'); await S(page, 'air.to', 'DCA'); await F(page, 'air.outDate', t.out); await F(page, 'air.backDate', t.back); await S(page, 'air.pax', '1');
  await page.dispatchEvent('#bdRoot [data-bd="air.backDate"]', 'change'); await next(page);
  const fareCell = async (leg, num, fare) => page.evaluate(([leg, num, fare]) => {
    const tables = [...document.querySelectorAll('#bdRoot .bd-ft')], tb = tables[leg === 'out' ? 0 : 1];
    const row = [...tb.querySelectorAll('tbody tr')].find(r => r.cells[0].innerText.trim() === num); if (!row) return false;
    const col = { basic: 4, main: 5, flex: 6, first: 7 }[fare]; row.cells[col].querySelector('button').click(); return true; }, [leg, num, fare]);
  if (!(await fareCell('out', 'MA 2105', wrong ? 'basic' : 'main'))) fail('the 8:00 AM MA 2105 is not in the flight results');
  if (!(await fareCell('back', 'MA 2128', 'main'))) fail('the 4:30 PM MA 2128 is not in the return results');
  await next(page);
  await F(page, 'air.first', 'Elias'); await F(page, 'air.middle', 'Marcus'); await F(page, 'air.last', 'Thorne');
  await S(page, 'air.dobM', '3'); await S(page, 'air.dobD', '14'); await S(page, 'air.dobY', '1971'); await S(page, 'air.gender', 'M');
  await S(page, 'air.program', 'skypass'); await F(page, 'air.ffn', wrong ? 'MX7Q4K92' : 'MX7Q4K29'); await F(page, 'air.ktn', '157204983');
  await F(page, 'air.phone', '(212) 555-0147'); await F(page, 'air.email', 'ethorne@thornepartners.com'); await next(page);
  const pickSeat = async (leg, id) => page.evaluate(([leg, id]) => { const maps = [...document.querySelectorAll('#bdRoot .bd-plane')]; const m = maps[leg === 'out' ? 0 : maps.length - 1];
    const b = m && [...m.querySelectorAll('.bd-seat')].find(x => x.title.startsWith(id + '') && !x.disabled && x.title === id); if (!b) return false; b.click(); return true; }, [leg, id]);
  if (!wrong && !(await pickSeat('out', '9C'))) fail('seat 9C (an aisle near the front) could not be chosen');
  if (!(await pickSeat('back', wrong ? '18A' : '11D'))) { if (!(await pickSeat('back', '11D'))) fail('a return seat could not be chosen'); }
  await next(page);
  await S(page, 'air.outMeal', 'paleo'); await S(page, 'air.backMeal', 'paleo'); await next(page);
  await S(page, 'air.card', wrong ? 'visa8890' : 'amex4417'); await F(page, 'air.ref', 'Matter 26-0418'); await page.check('#bdRoot [data-bd="air.agree"]');
  await page.click('#bdRoot .bd-buy');
  if (!(await page.$('#bdRoot .bd-done'))) fail('the flights were not booked');
  // 🏨 Halden Hotels
  await page.click('#bdRoot .bd-tab >> nth=1');
  await S(page, 'hotel.city', 'reston'); await F(page, 'hotel.inDate', t.out); await F(page, 'hotel.outDate', t.back); await S(page, 'hotel.guests', '1');
  await page.dispatchEvent('#bdRoot [data-bd="hotel.outDate"]', 'change'); await next(page);
  await page.click('#bdRoot .bd-hotel >> nth=0 >> .bd-rate >> nth=1'); await S(page, 'hotel.room', 'king'); await next(page);
  await F(page, 'hotel.first', 'Elias'); await F(page, 'hotel.last', 'Thorne'); await F(page, 'hotel.honors', '4418 2096 731');
  await F(page, 'hotel.email', 'ethorne@thornepartners.com'); await F(page, 'hotel.phone', '(212) 555-0147'); await next(page);
  for (const k of ['high', 'awayElev', 'late']) await page.check(`#bdRoot [data-bd="hotel.req.${k}"]`);
  await next(page); await S(page, 'hotel.card', 'amex4417'); await page.click('#bdRoot .bd-buy');
  if (!(await page.$('#bdRoot .bd-done'))) fail('the hotel was not booked');
  // 🚗 Crestline
  await page.click('#bdRoot .bd-tab >> nth=2');
  await S(page, 'car.pick', 'DCA'); await F(page, 'car.pickDate', t.out); await S(page, 'car.pickTime', '10:00'); await F(page, 'car.retDate', t.back); await S(page, 'car.retTime', '15:00');
  await page.dispatchEvent('#bdRoot [data-bd="car.retDate"]', 'change'); await next(page);
  await page.click(`#bdRoot .bd-car >> nth=${wrong ? 2 : 3}`); await next(page);
  await F(page, 'car.first', 'Elias'); await F(page, 'car.last', 'Thorne'); await F(page, 'car.express', 'CX58210477'); await F(page, 'car.phone', '(212) 555-0147');
  await page.check('#bdRoot [data-bd="car.age"]'); await next(page);
  await page.check('#bdRoot input[name="car.cdw"][value="decline"]'); await page.check('#bdRoot input[name="car.fuel"][value="full"]'); await next(page);
  await S(page, 'car.card', 'amex4417'); await page.click('#bdRoot .bd-buy');
  if (!(await page.$('#bdRoot .bd-done'))) fail('the car was not booked');
}
(async () => {
  const browser = await chromium.launch();
  for (const wrong of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
    page.on('pageerror', e => fail(`page error: ${e.message}`));
    try {
      await page.goto(BASE); await signIn(page, 'Book', (wrong ? 'Slip' : 'Right') + RUN, 'B120326');   // (a new trainee each run: one try each)
      await openDesk(page);
      const shape = await page.evaluate(() => ({ labels: toolState.wizardLabels, tabs: document.querySelectorAll('#bdRoot .bd-tab').length, vault: !!document.querySelector('#bdRoot .bd-vault'),
        noSel: getComputedStyle(document.querySelector('#bdRoot .bd-vault')).userSelect }));
      const i = shape.labels.indexOf('Booking Desk');
      if (i < 0 || shape.labels[i - 1] !== 'Travel & the Trip That Breaks') fail(`Booking Desk should follow Travel & the Trip That Breaks: ${shape.labels}`);
      if (shape.tabs !== 3 || !shape.vault) fail('the Booking Desk should have the airline, hotel and car sites and the travel profile');
      if (shape.noSel !== 'none') fail('the travel profile should be read and typed, not copied');
      await book(page, wrong);
      await page.click('#bdRoot .bd-submit .bd-buy');
      await page.waitForSelector('#bdRoot .bd-result', { timeout: 10000 });
      const r = await page.evaluate(() => ({ res: EAPABooking.state.result, part: ((state.practiceProgress.calendar || {}).parts || {})['Booking Desk'],
        log: (state.workLog || []).filter(w => /Booking Desk/.test(w.label || '')).pop(), shown: document.querySelector('#bdRoot .bd-result').innerText }));
      const bad = r.res.items.filter(x => !x.ok).map(x => x.msg);
      if (!wrong) {
        if (r.res.score !== 100) fail(`a booking with every detail right should score 100%: ${r.res.score} (${bad.join(' | ')})`);
      } else {
        const want = [/SkyPass number is the closed account/, /seat isn't an aisle/, /aren't on the card/, /vehicle class/, /fare doesn't fit/];
        for (const w of want) if (!bad.some(m => w.test(m))) fail(`the slip-ups should be caught: ${w} (${bad.join(' | ')})`);
        if (bad.length !== want.length) fail(`only the slip-ups should be marked wrong: ${bad.join(' | ')}`);
        if (/MX7Q4K29|157204983|CX58210477/.test(r.shown)) fail('the result should not give the right numbers away');
      }
      if (r.part !== r.res.score) fail(`the grade should be the activity's: ${r.part} vs ${r.res.score}`);
      if (!r.log || r.log.score !== r.res.score) fail('the work log should carry the grade and why');
      const again = await page.evaluate(async () => useLabAttempt(3, 'bookingDesk'));
      if (again !== false) fail('one try: a second submission should be refused');
      if (!wrong) await page.screenshot({ path: process.env.BD_SHOT || '/dev/null', fullPage: true }).catch(() => {});
    } catch (e) { fail(`${wrong ? 'slip-ups' : 'right'}: threw: ${e && e.stack || e}`); }
    await page.close();
  }
  // existing trainees: Day 3 finished before the Booking Desk shipped stays finished; a saved place past its slide moves on by one, once
  { const page = await browser.newPage(); page.on('pageerror', e => fail(`page error: ${e.message}`));
    try {
      await page.goto(BASE); await signIn(page, 'Book', 'Early' + RUN, 'B120326');
      const r = await page.evaluate(async () => {
        const others = eapaDeckLab.ACTIVITIES.calendar.filter(l => l !== 'Booking Desk'), parts = Object.fromEntries(others.map(l => [l, 80]));
        const left = when => { state.practiceProgress = { calendar: { runs: others.length, bestScore: 80, parts, history: [{ score: 80, date: when }] } };
          return eapaDeckLab.labLeft(3).left.map(x => x.label); };
        const R = { before: left('2026-12-01T10:00:00Z'), after: left('2026-12-05T10:00:00Z') };
        const d = DAYS.find(x => x.id === 3), j = buildDaySlides(d).findIndex(x => x && x.type === 'practiceLab' && x.label === 'Booking Desk');
        state.lastSlide = Object.assign({}, state.lastSlide, { 3: j + 2 }); state.slideProgress = Object.assign({}, state.slideProgress, { 3: j - 3 });
        delete state.dayOrderMigrated['added-slide:calendar:Booking Desk'];
        await eapaDeckLab.migrateAddedSlides([3]); R.moved = [state.lastSlide[3] - (j + 2), state.slideProgress[3] - (j - 3)];
        await eapaDeckLab.migrateAddedSlides([3]); R.again = state.lastSlide[3] - (j + 2);
        return R; });
      if (r.before.length) fail(`Day 3's other activities graded before the Booking Desk shipped: nothing should be left: ${r.before}`);
      if (JSON.stringify(r.after) !== '["Booking Desk"]') fail(`a trainee finishing Day 3 after it shipped should still have the Booking Desk to do: ${r.after}`);
      if (r.moved[0] !== 1 || r.moved[1] !== 0) fail(`a saved place past the new slide should move on by one, and one before it stay: ${r.moved}`);
      if (r.again !== 1) fail('the saved place should move once only');
    } catch (e) { fail(`existing trainees: threw: ${e && e.stack || e}`); }
    await page.close(); }
  await browser.close();
  if (failures.length) { console.error('❌ booking desk:\n  ' + failures.join('\n  ')); process.exit(1); }
  console.log('✅ Booking Desk: the three booking sites and the travel profile, every detail graded; right scores 100%, slips are caught');
})();
