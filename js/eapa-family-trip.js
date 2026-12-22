/* ============================================================
   🇪🇸 FAMILY TRIP: SPAIN (Day 5 · Practice Lab, the PA's household day, 2026-12-11)
   (the owner: "i need them to plan a whole itinerary for elijas family trip in spain … this could be set up in the pa
   course where va handles home stuff … mimic and simulate flight booking websites, car rental sites and hotel booking
   sites … critical thinking especially in connecting flights or redeye flights")

   Sarah Thorne emails the PA: spring break in Spain for the four of them (Elias, Sarah, Leo 8, Maya 5), Friday March 26
   to Sunday April 4, 2027: Madrid, the train to Seville, a day trip to Ronda by car, on to Barcelona, home. The trainee
   books the whole trip on simulated sites, with everything in the family's 🔐 Travel File (names as on the passports,
   dates of birth, passport numbers and expiry, loyalty numbers, the cards, Barnaby's sitter):
     ✈ Farefinder: the overnight transatlantic flights (a nonstop; a later nonstop; a 50-minute connection in Lisbon with
       passport control; a self-transfer through London on separate tickets), the Seville–Barcelona hop (too early; a
       nonstop whose cheapest fare carries no checked bags; a connection through Madrid), the flight home. Four travelers,
       passport details, a 2-4-2 seat map for each long flight (the four together, Elias on the aisle, each child beside
       a parent), meals and Leo's peanut allergy, payment.
     🚆 Vía Rápida: the Madrid–Seville train: departure, class, a table for four, fares for 2 adults and 2 children.
     🏨 StayFinder: a hotel in each city: room for 2 adults and 2 children (some rooms sleep three), the rate, Halden Honors.
     🚗 Crestline Car Rental (Europe): the Ronda day: an automatic (Sarah drives), a child seat and a booster, the driver,
       the waiver (the personal Visa doesn't cover rental cars abroad; the firm Amex is for firm travel only), fuel.
     🗓 The itinerary: a line for every day (where they sleep and what's booked fill in from the bookings; the trainee
       writes the day), and the pre-trip checklist: each passport, Barnaby, the ride to JFK, the Madrid airport transfer.
   One try: "Send the plan to Sarah" grades it detail by detail (attention to detail and judgment: the connections, the
   overnight flight, the bags, the seats, the rooms, the card, the waiver, Maya's passport), each said plainly when wrong,
   without the answer. Saved as it's typed (family-trip); the grade is the activity's (bumpPracticeProgress) and its
   work-log entry carries the why for the Scorecard. The brands, numbers and people are fictional.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof renderToolWizard !== "function") return;
const LABEL = "Family Trip: Spain", TOOL = "insurance5", DAY = 5, ACTION = "familyTrip", KEY = "family-trip";
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const pad = n => String(n).padStart(2, "0");
const t12 = s => { if(!s) return ""; let [h, m] = s.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${h}:${pad(m)} ${ap}`; };
const mins = s => { if(!s) return NaN; const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const longDate = s => s ? new Date(s + "T12:00:00").toLocaleDateString("en-US", {weekday: "short", month: "short", day: "numeric"}) : "";

/* ---------- the family's travel file (the secure vault) ---------- */
const FAM = [
  {k: "elias", first: "Elias", middle: "Marcus", last: "Thorne", dob: "1971-03-14", g: "M", pp: "581204377", exp: "2031-06-09", ffn: "MX7Q4K29", ktn: "157204983", adult: true},
  {k: "sarah", first: "Sarah", middle: "Anne", last: "Thorne", dob: "1976-07-22", g: "F", pp: "566093218", exp: "2029-10-02", ffn: "MX3H8W51", adult: true},
  {k: "leo", first: "Leo", middle: "James", last: "Thorne", dob: "2018-05-09", g: "M", pp: "640117852", exp: "2028-08-14", age: 8},
  {k: "maya", first: "Maya", middle: "Rose", last: "Thorne", dob: "2021-09-17", g: "F", pp: "640117853", exp: "2027-05-20", age: 5}
];
const HALDEN = "44182096731";
const CARDS = [["visa8890", "Personal Visa •••• 8890"], ["amex4417", "Firm Amex Corporate •••• 4417"]];
const fmtD = s => new Date(s + "T12:00:00").toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"});
function vaultHtml(){
  const row = (k, v, note) => `<div class="bd-v-row"><span>${k}</span><b>${v}</b>${note ? `<em>${note}</em>` : ""}</div>`;
  return `<aside class="bd-vault ft-vault" aria-label="The Thorne family's travel file">
    <div class="bd-v-h">🔐 Family Travel File <small>Thorne household · view only</small></div>
    ${FAM.map(f => `<div class="bd-v-sec">${E(f.first)}${f.age ? ` · age ${f.age}` : ""}</div>
      ${row("Name on passport", E([f.first, f.middle, f.last].join(" ")))}${row("Date of birth", fmtD(f.dob))}${row("Passport (U.S.)", f.pp, `expires ${fmtD(f.exp)}`)}
      ${f.ffn ? row("Meridian Air SkyPass", f.ffn) : ""}${f.ktn ? row("Known Traveler Number", f.ktn) : ""}`).join("")}
    <div class="bd-v-sec">Loyalty</div>${row("Halden Honors (Elias)", "4418 2096 731", "Diamond")}
    <div class="bd-v-sec">Health</div><ul class="bd-v-pref"><li>Leo: peanut allergy. Two auto-injectors travel in the carry-on; tell the airline and every restaurant.</li><li>Elias: strict Paleo, zero dairy.</li></ul>
    <div class="bd-v-sec">Payment</div>${row("Personal Visa", "•••• 8890", "family and personal · no rental-car cover outside the U.S.")}${row("Firm Amex Corporate", "•••• 4417", "firm travel only")}
    <div class="bd-v-sec">Home</div><ul class="bd-v-pref"><li>Barnaby (greyhound): only his pre-approved sitter, Dana Ruiz, (917) 555-0182. Book her two weeks ahead.</li>
      <li>Car service to the airport: Hudson Black Car, (212) 555-0190. Allow an hour to JFK on a Friday.</li></ul>
  </aside>`;
}
function requestHtml(){
  return `<div class="bd-req"><div class="bd-req-h">📧 <b>From: Sarah Thorne</b><span>Subject: Spain! Spring break, all four of us</span></div>
    <p>We're finally doing Spain over spring break, <b>Friday March 26 to Sunday April 4</b>. Could you book all of it for the four of us, and put the days together so I can stick it on the fridge?</p>
    <ul class="ft-req">
      <li><b>Out Friday evening from JFK, nonstop to Madrid.</b> The kids sleep on the overnight flight, but nothing that leaves after 9:00 PM: Maya falls apart.</li>
      <li><b>Madrid, three nights</b> (Mar 27, 28, 29). The Halden on Gran Vía if they have a room for the four of us; Elias's Halden Honors.</li>
      <li><b>Tuesday Mar 30, the train to Seville.</b> Nothing before 9:00 AM with the kids, and I want the four of us at a table together.</li>
      <li><b>Seville, three nights</b> (Mar 30, 31, Apr 1), somewhere with a pool.</li>
      <li><b>Wednesday Mar 31, a car for a day trip to Ronda.</b> I'm driving, so an automatic, and the kids need their car seats. Pick it up and return it at the train station; back by 7:00 PM.</li>
      <li><b>Friday Apr 2 to Barcelona,</b> whatever's quickest, nothing before 9:00 AM, and we have checked bags.</li>
      <li><b>Barcelona, two nights</b> (Apr 2, 3), near the beach.</li>
      <li><b>Sunday Apr 4 home,</b> a daytime nonstop into JFK, landing by 6:00 PM: school's Monday.</li>
    </ul>
    <p>Elias on the aisle on the long flights, and each of the kids next to one of us. Paleo for Elias where they have it, kids' meals for Leo and Maya, and please make sure the airline knows about Leo's allergy.
      Refundable wherever it's offered: Elias's calendar can still move. It's our trip, not the firm's, so it all goes on Elias's personal Visa. Everything else is in the family file. Thank you!</p></div>`;
}

/* ---------- ✈ the flights (prices per traveler; children pay the adult fare) ---------- */
const FK = [["basic", "Basic", "No changes or refunds · no checked bag · seats assigned at check-in"], ["main", "Main", "Free changes · 1 checked bag · choose seats"], ["flex", "Flexible", "Refundable · free changes · 1 checked bag · choose seats"]];
const LEGS = {
  out: {title: "New York → Madrid · Fri, Mar 26", list: [
    {id: "MA66", cx: "Meridian Air", num: "MA 66", from: "JFK", to: "MAD", dep: "19:30", arr: "08:45", plus: 1, stops: 0, night: true, p: [612, 748, 1090], wide: true},
    {id: "LU214", cx: "Lusair", num: "LU 214 · LU 1021", from: "EWR", to: "MAD", dep: "18:40", arr: "10:20", plus: 1, stops: 1, night: true, lay: "50 m in Lisbon (LIS) · passport control on entering the Schengen area", p: [455, 570, null], wide: true},
    {id: "NBX", cx: "Northbound + Solaria", num: "NB 104 · SO 3317", from: "JFK", to: "MAD", dep: "17:55", arr: "11:40", plus: 1, stops: 1, night: true, lay: "3 h 15 m in London (LHR) · change of terminal · self-transfer: separate tickets, collect bags and check in again", p: [420, null, null], wide: true},
    {id: "MA70", cx: "Meridian Air", num: "MA 70", from: "JFK", to: "MAD", dep: "22:15", arr: "11:25", plus: 1, stops: 0, night: true, p: [548, 690, 1020], wide: true}]},
  hop: {title: "Seville → Barcelona · Fri, Apr 2", list: [
    {id: "SO101", cx: "Solaria", num: "SO 101", from: "SVQ", to: "BCN", dep: "07:05", arr: "08:50", stops: 0, p: [49, 79, 118]},
    {id: "SO105", cx: "Solaria", num: "SO 105", from: "SVQ", to: "BCN", dep: "11:40", arr: "13:25", stops: 0, p: [59, 89, 129]},
    {id: "MAX", cx: "Meridian Air", num: "MA 3104 · MA 3388", from: "SVQ", to: "BCN", dep: "10:15", arr: "15:05", stops: 1, lay: "1 h 40 m in Madrid (MAD)", p: [44, 72, 110]}]},
  back: {title: "Barcelona → New York · Sun, Apr 4", list: [
    {id: "LU880", cx: "Lusair", num: "LU 880 · LU 203", from: "BCN", to: "EWR", dep: "07:15", arr: "13:55", stops: 1, lay: "55 m in Lisbon (LIS)", p: [389, 512, null], wide: true},
    {id: "MAB", cx: "Meridian Air", num: "MA 3121 · MA 69", from: "BCN", to: "JFK", dep: "09:00", arr: "16:15", stops: 1, lay: "1 h 55 m in Madrid (MAD)", p: [455, 590, 880], wide: true},
    {id: "MA81", cx: "Meridian Air", num: "MA 81", from: "BCN", to: "JFK", dep: "11:05", arr: "14:10", stops: 0, p: [590, 722, 1060], wide: true},
    {id: "MA85", cx: "Meridian Air", num: "MA 85", from: "BCN", to: "JFK", dep: "17:40", arr: "20:45", stops: 0, p: [540, 668, 990], wide: true}]}
};
const fl = (leg, id) => LEGS[leg].list.find(x => x.id === id);
const MEALS = [["std", "Standard meal"], ["paleo", "Paleo (no grains, dairy or refined sugar)"], ["child", "Child meal"], ["veg", "Vegetarian"], ["gf", "Gluten-free"]];
// a 2-4-2 cabin: A B | D E F G | J K. Aisles: B, D, G, J
const COLS = [["A", "B"], ["D", "E", "F", "G"], ["J", "K"]], AISLE = ["B", "D", "G", "J"];
const ORDER = ["A", "B", "D", "E", "F", "G", "J", "K"];
function seatTaken(fid, row, col){ let h = 0; for(const c of fid + row + col) h = (h * 31 + c.charCodeAt(0)) % 997; return (row >= 30 && row <= 33 && "DEFG".includes(col)) ? false : h % 10 < 6; }

/* ---------- 🚆 the train ---------- */
const TRAINS = [
  {id: "AVE2071", num: "AVE 2071", dep: "07:00", arr: "09:32", note: "Direct", p: {std: 58, comfort: 92}},
  {id: "AVE2093", num: "AVE 2093", dep: "09:30", arr: "12:00", note: "Direct · tables for four available in Standard", p: {std: 64, comfort: 99}, table: true},
  {id: "MD13210", num: "Media Distancia 13210", dep: "10:05", arr: "15:00", note: "Change at Córdoba (40 min)", p: {std: 31, comfort: null}},
  {id: "AVE2111", num: "AVE 2111", dep: "11:00", arr: "13:40", note: "Stops at Córdoba · tables sold out", p: {std: 61, comfort: 96}},
  {id: "AVE2251", num: "AVE 2251 (Seville → Barcelona)", dep: "08:45", arr: "14:25", note: "Seville to Barcelona · Apr 2 · 5 h 40 m", p: {std: 89, comfort: 129}, bcn: true}
];

/* ---------- 🏨 the hotels ---------- */
const ROOMS = [["dbl", "Double room", "Sleeps 2", 0], ["jr", "Junior suite", "Sleeps 3 (2 adults + 1 child)", 60], ["fam", "Family room", "Sleeps 4 (2 adults + 2 children)", 85], ["two", "Two connecting rooms", "Sleeps 4", 150]];
const HOTELS = [
  {id: "hgv", city: "Madrid", name: "Halden Gran Vía", brand: "Halden", note: "Gran Vía · 5 min walk to Sol", base: 210, rooms: ["dbl", "jr", "fam", "two"]},
  {id: "hpr", city: "Madrid", name: "Hostal Plaza Real", note: "Old town · no elevator · 4th floor", base: 95, rooms: ["dbl", "jr"]},
  {id: "hcm", city: "Madrid", name: "Halden Madrid Airport", brand: "Halden", note: "Next to Barajas airport · 25 min to the center", base: 140, rooms: ["dbl", "fam"]},
  {id: "stj", city: "Seville", name: "Casa Santa Justa", note: "5 min walk to Santa Justa station · rooftop terrace · no pool", base: 150, rooms: ["dbl", "fam"]},
  {id: "ptr", city: "Seville", name: "Patio de Triana Hotel", note: "Triana · outdoor pool, kids' pool · 10 min by taxi to Santa Justa", base: 175, rooms: ["dbl", "jr", "fam"]},
  {id: "alc", city: "Seville", name: "Alcázar Boutique", note: "Next to the Alcázar · plunge pool, adults only", base: 230, rooms: ["dbl", "jr"]},
  {id: "brc", city: "Barcelona", name: "Barceloneta Mar", note: "Barceloneta · 2 min walk to the beach", base: 220, rooms: ["dbl", "fam", "two"]},
  {id: "bgr", city: "Barcelona", name: "Gràcia Garden", note: "Gràcia · 35 min by metro to the beach", base: 160, rooms: ["dbl", "fam"]},
  {id: "bap", city: "Barcelona", name: "El Prat Airport Hotel", note: "At the airport · 30 min to the city", base: 130, rooms: ["dbl", "fam"]}
];
const CITIES = ["Madrid", "Seville", "Barcelona"];
const STAY = {Madrid: ["2027-03-27", "2027-03-30"], Seville: ["2027-03-30", "2027-04-02"], Barcelona: ["2027-04-02", "2027-04-04"]};
const RATES = [["now", "Pay now", "Non-refundable", 0], ["flex", "Free cancellation", "Until 48 hours before arrival", 25]];

/* ---------- 🚗 the car ---------- */
const CAR_LOCS = [["SVQ-STJ", "Sevilla Santa Justa train station"], ["SVQ-APT", "Sevilla Airport (SVQ)"], ["MAD-ATO", "Madrid Atocha station"]];
const CLASSES = [["mini", "Mini · manual", "Fiat 500 or similar · 4 seats", 29], ["compact", "Compact · manual", "Seat Ibiza or similar · 5 seats", 34],
  ["compactA", "Compact · automatic", "Peugeot 208 automatic or similar · 5 seats", 46], ["wagonA", "Family wagon · automatic", "Skoda Octavia Combi automatic · 5 seats, large boot", 61], ["van", "Minivan · manual", "Opel Zafira or similar · 7 seats", 72]];
const EXTRAS = [["infant", "Infant seat (0–13 kg)"], ["child", "Child seat (9–18 kg, about 1–4 years)"], ["kid", "Child seat (15–25 kg, about 4–7 years)"], ["booster", "Booster seat (22–36 kg, about 7–12 years)"], ["gps", "GPS"], ["driver2", "Additional driver"]];
const TIMES = (() => { const a = []; for(let h = 5; h <= 23; h++) for(const m of [0, 15, 30, 45]) a.push(`${pad(h)}:${pad(m)}`); return a; })();

/* ---------- the trip days ---------- */
const DAYS = ["2027-03-26", "2027-03-27", "2027-03-28", "2027-03-29", "2027-03-30", "2027-03-31", "2027-04-01", "2027-04-02", "2027-04-03", "2027-04-04"];

/* ---------- state ---------- */
let B = null, loading = null, saveT = null;
const blank = () => ({tab: "air", air: {pax: {}, seats: {out: {}, back: {}}, meal: {}, allergy: {}}, train: {}, hotel: {Madrid: {}, Seville: {}, Barcelona: {}}, car: {extras: {}}, plan: {days: {}, check: {}}, result: null});
async function load(){
  if(B) return B;
  if(!loading) loading = (async () => { let s = null; try{ s = await storeGet(KEY); }catch(e){} B = s && typeof s === "object" && s.air ? s : blank(); return B; })();
  return loading;
}
function save(){ clearTimeout(saveT); saveT = setTimeout(() => { try{ storeSet(KEY, B); }catch(e){} }, 400); }
const get = path => path.split(".").reduce((o, k) => o == null ? undefined : o[k], B);
function set(path, v){ const ks = path.split("."); let o = B; ks.slice(0, -1).forEach(k => { o = o[k] = o[k] || {}; }); o[ks[ks.length - 1]] = v; save(); }
const locked = () => !!(B && B.result);
const val = p => { const v = get(p); return v == null ? "" : v; };
const dis = () => locked() ? " disabled" : "";
const inp = (p, label, o = {}) => `<label class="bd-f${o.w ? " bd-" + o.w : ""}"><span>${label}${o.req ? " *" : ""}</span><input type="${o.type || "text"}" data-ft="${p}" value="${E(val(p))}"${o.ph ? ` placeholder="${E(o.ph)}"` : ""} autocomplete="off" spellcheck="false"${dis()}></label>`;
const sel = (p, label, opts, o = {}) => `<label class="bd-f${o.w ? " bd-" + o.w : ""}"><span>${label}${o.req ? " *" : ""}</span><select data-ft="${p}"${dis()}><option value="">${o.none || "Select"}</option>${opts.map(([v, t]) => `<option value="${E(v)}"${String(val(p)) === String(v) ? " selected" : ""}>${E(t)}</option>`).join("")}</select></label>`;
const chk = (p, label) => `<label class="bd-chk"><input type="checkbox" data-ft="${p}"${get(p) ? " checked" : ""}${dis()}> ${E(label)}</label>`;
const radio = (p, v, label, sub) => `<label class="bd-radio"><input type="radio" name="${p}" data-ft="${p}" value="${E(v)}"${val(p) === v ? " checked" : ""}${dis()}><span><b>${E(label)}</b>${sub ? `<small>${E(sub)}</small>` : ""}</span></label>`;
const cardSel = p => sel(p, "Pay with", CARDS, {req: true, none: "Choose a card"});
function conf(site){ const s = JSON.stringify(B[site]) + site; let h = 11; for(const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let o = ""; for(let i = 0; i < 6; i++) o += A[(h >> (i * 5)) & 31]; return o; }
const bookBtn = (site, label) => locked() ? "" : `<div class="bd-nav"><span></span><button type="button" class="bd-btn bd-buy" onclick="EAPAFamilyTrip.book('${site}')">${E(label)}</button></div>`;
const doneBar = site => B[site] && B[site].booked ? `<div class="ft-booked">✓ Booked · confirmation <b>${E(B[site].conf)}</b>${locked() ? "" : ` <button type="button" class="bd-btn bd-ghost" onclick="EAPAFamilyTrip.unbook('${site}')">Change</button>`}</div>` : "";

/* ---------- ✈ Farefinder ---------- */
function legHtml(leg){
  const a = B.air, L = LEGS[leg];
  return `<h4 class="bd-h4">${E(L.title)}</h4><div class="ts-flights">${L.list.map(f => { const on = a[leg] === f.id;
    return `<div class="ts-fl${on ? " on" : ""}"><div class="ts-fl-main"><div class="ts-times"><b>${t12(f.dep)} – ${t12(f.arr)}${f.plus ? "<sup>+1</sup>" : ""}</b><small>${f.from} → ${f.to}</small></div>
      <div class="ts-cx"><b>${E(f.cx)}</b><small>${E(f.num)}</small></div>
      <div class="ts-stops"><b>${f.stops ? "1 stop" : "Nonstop"}</b>${f.lay ? `<small>${E(f.lay)}</small>` : ""}${f.night ? `<small class="ts-tag">🌙 Overnight · arrives the next day</small>` : ""}</div></div>
      <div class="ts-fares">${FK.map(([k, n, d], i) => f.p[i] == null ? `<span class="ts-na"><b>${n}</b><small>Not offered</small></span>`
        : `<button type="button" class="ts-fare${on && a[leg + "Fare"] === k ? " on" : ""}" ${locked() ? "disabled" : `onclick="EAPAFamilyTrip.fare('${leg}','${f.id}','${k}')"`}><b>${n} · $${f.p[i]}</b><small>${d}</small></button>`).join("")}</div></div>`; }).join("")}</div>`;
}
function seatHtml(leg){
  const a = B.air, f = fl(leg, a[leg]);
  if(!f) return `<p class="bd-note">Choose the ${leg === "out" ? "flight to Madrid" : "flight home"} first.</p>`;
  if(a[leg + "Fare"] === "basic") return `<p class="bd-note">Basic fare on ${E(f.num)}: seats are assigned at check-in and can't be chosen.</p>`;
  const sm = a.seats[leg] || {}, who = a.seatWho || "elias";
  const owner = id => FAM.find(p => sm[p.k] === id);
  const cell = (r, c) => { const id = r + c, x = seatTaken(f.id, r, c), o = owner(id);
    return `<button type="button" class="bd-seat ft-seat${x ? " x" : ""}${o ? " on" : ""}${AISLE.includes(c) ? " aisle" : ""}" ${x || locked() ? "disabled" : `onclick="EAPAFamilyTrip.seat('${leg}','${id}')"`} title="${id}${x ? " · taken" : ""}">${o ? o.first[0] : x ? "" : c}</button>`; };
  let h = `<div class="bd-plane ft-plane"><div class="bd-cab">Economy · ${E(f.num)}</div>`;
  for(let r = 20; r <= 40; r++) h += `<div class="bd-row"><i>${r}</i>${COLS.map(g => g.map(c => cell(r, c)).join("")).join('<span class="bd-aisle"></span>')}</div>`;
  return `<div class="ft-who">Seating: ${FAM.map(p => `<button type="button" class="ft-pill${who === p.k ? " on" : ""}" onclick="EAPAFamilyTrip.who('${p.k}')">${E(p.first)} · ${sm[p.k] ? E(sm[p.k]) : "no seat"}</button>`).join("")}</div>${h}</div>`;
}
function airHtml(){
  const a = B.air;
  return `${doneBar("air")}<div class="bd-body"><p class="bd-sub">Three flights on one booking: 2 adults, 2 children (8 and 5). Prices are per traveler.</p>
    ${legHtml("out")}${legHtml("hop")}${legHtml("back")}
    <h4 class="bd-h4">Travelers · as on each passport</h4>
    ${FAM.map(p => `<div class="ft-pax"><b>${p.adult ? "Adult" : `Child · ${p.age}`}</b><div class="bd-grid">${inp(`air.pax.${p.k}.first`, "First name", {req: true})}${inp(`air.pax.${p.k}.middle`, "Middle name")}${inp(`air.pax.${p.k}.last`, "Last name", {req: true})}
      ${inp(`air.pax.${p.k}.dob`, "Date of birth", {type: "date", req: true})}${inp(`air.pax.${p.k}.pp`, "Passport number", {req: true})}${inp(`air.pax.${p.k}.exp`, "Passport expiry", {type: "date", req: true})}
      ${p.adult ? inp(`air.pax.${p.k}.ffn`, "Meridian Air SkyPass") : ""}${p.k === "elias" ? inp(`air.pax.${p.k}.ktn`, "Known Traveler Number") : ""}
      ${sel(`air.meal.${p.k}`, "Meal (long flights)", MEALS)}</div>${chk(`air.allergy.${p.k}`, "Food allergy: notify the airline")}</div>`).join("")}
    <h4 class="bd-h4">Seats · New York → Madrid</h4>${seatHtml("out")}
    <h4 class="bd-h4">Seats · Barcelona → New York</h4>${seatHtml("back")}
    <p class="bd-legend"><span class="bd-seat aisle"></span> aisle <span class="bd-seat"></span> window / middle <span class="bd-seat x"></span> taken · pick a traveler, then a seat</p>
    <div class="bd-grid">${cardSel("air.card")}</div>${chk("air.agree", "I've read the fare rules")}</div>${bookBtn("air", "Purchase all three flights")}`;
}

/* ---------- 🚆 Vía Rápida ---------- */
function trainHtml(){
  const t = B.train;
  return `${doneBar("train")}<div class="bd-body"><div class="bd-grid">${sel("train.from", "From", [["MAD", "Madrid Puerta de Atocha"], ["SVQ", "Sevilla Santa Justa"]], {req: true})}${sel("train.to", "To", [["SVQ", "Sevilla Santa Justa"], ["BCN", "Barcelona Sants"], ["MAD", "Madrid Puerta de Atocha"]], {req: true})}
    ${inp("train.date", "Date", {type: "date", req: true})}${sel("train.adults", "Adults", [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]], {req: true})}${sel("train.kids", "Children (4–13)", [["0", "0"], ["1", "1"], ["2", "2"]], {req: true})}</div>
    <h4 class="bd-h4">Departures</h4>
    ${TRAINS.map(x => `<div class="ts-fl${t.id === x.id ? " on" : ""}"><div class="ts-fl-main"><div class="ts-times"><b>${t12(x.dep)} – ${t12(x.arr)}</b><small>${E(x.num)}</small></div><div class="ts-stops"><small>${E(x.note)}</small></div><div></div></div>
      <div class="ts-fares">${[["std", "Standard"], ["comfort", "Comfort"]].map(([k, n]) => x.p[k] == null ? `<span class="ts-na"><b>${n}</b><small>Not offered</small></span>` : `<button type="button" class="ts-fare${t.id === x.id && t.cls === k ? " on" : ""}" ${locked() ? "disabled" : `onclick="EAPAFamilyTrip.train('${x.id}','${k}')"`}><b>${n} · €${x.p[k]}</b><small>per adult · children half</small></button>`).join("")}</div></div>`).join("")}
    <div class="bd-grid">${sel("train.seating", "Seating", [["table", "Table for four, facing seats"], ["row", "Seats in a row"], ["any", "Any available seats"]], {req: true})}${sel("train.fare", "Fare", [["basic", "Básico · non-refundable"], ["flex", "Flexible · refundable, free changes"]], {req: true})}${cardSel("train.card")}</div>
    </div>${bookBtn("train", "Buy the tickets")}`;
}

/* ---------- 🏨 StayFinder ---------- */
function hotelHtml(){
  const cur = B.hotelCity || "Madrid", h = B.hotel[cur] || {};
  return `${doneBar("hotel")}<div class="bd-body"><div class="ft-cities">${CITIES.map(c => `<button type="button" class="ft-pill${c === cur ? " on" : ""}" onclick="EAPAFamilyTrip.city('${c}')">${c}${B.hotel[c] && B.hotel[c].id ? " ✓" : ""}</button>`).join("")}</div>
    <div class="bd-grid">${inp(`hotel.${cur}.in`, "Check in", {type: "date", req: true})}${inp(`hotel.${cur}.out`, "Check out", {type: "date", req: true})}
      ${sel(`hotel.${cur}.adults`, "Adults", [["1", "1"], ["2", "2"]], {req: true})}${sel(`hotel.${cur}.kids`, "Children", [["0", "0"], ["1", "1"], ["2", "2"]], {req: true})}</div>
    ${HOTELS.filter(x => x.city === cur).map(ho => `<div class="bd-hotel${h.id === ho.id ? " on" : ""}"><div class="bd-hotel-h"><b>${E(ho.name)}</b><small>${E(ho.note)}</small></div>
      <div class="ft-rooms">${ROOMS.filter(r => ho.rooms.includes(r[0])).map(([rk, rn, rd, rx]) => `<div class="ft-room"><b>${E(rn)}</b><small>${E(rd)}</small>
        <div class="ft-rate-row">${RATES.map(([k, n, d, x]) => `<button type="button" class="bd-rate${h.id === ho.id && h.room === rk && h.rate === k ? " on" : ""}" ${locked() ? "disabled" : `onclick="EAPAFamilyTrip.room('${cur}','${ho.id}','${rk}','${k}')"`}><b>${n}</b><small>${d}</small><em>€${ho.base + rx + x} / night</em></button>`).join("")}</div></div>`).join("")}</div></div>`).join("")}
    <div class="bd-grid">${inp(`hotel.${cur}.guest`, "Lead guest (full name)", {req: true})}${inp(`hotel.${cur}.honors`, "Halden Honors number")}${inp(`hotel.${cur}.kidAges`, "Children's ages", {ph: "e.g. 8, 5"})}${cardSel(`hotel.${cur}.card`)}</div>
    ${inp(`hotel.${cur}.note`, "Note to the hotel", {w: "wide", ph: "Optional"})}
    <p class="bd-sub">${CITIES.map(c => `${c}: ${B.hotel[c] && B.hotel[c].id ? E((HOTELS.find(x => x.id === B.hotel[c].id) || {}).name) : "not chosen"}`).join(" · ")}</p></div>${bookBtn("hotel", "Book all three hotels")}`;
}

/* ---------- 🚗 Crestline (Europe) ---------- */
function carHtml(){
  const c = B.car;
  return `${doneBar("car")}<div class="bd-body"><div class="bd-grid">${sel("car.pick", "Pick-up location", CAR_LOCS, {req: true, w: "wide"})}${sel("car.drop", "Return location", CAR_LOCS, {req: true, w: "wide"})}
    ${inp("car.pickDate", "Pick-up date", {type: "date", req: true})}${sel("car.pickTime", "Pick-up time", TIMES.map(t => [t, t12(t)]), {req: true})}${inp("car.retDate", "Return date", {type: "date", req: true})}${sel("car.retTime", "Return time", TIMES.map(t => [t, t12(t)]), {req: true})}</div>
    <h4 class="bd-h4">Vehicle</h4><div class="bd-cars">${CLASSES.map(([k, n, m, p]) => `<button type="button" class="bd-car${c.cls === k ? " on" : ""}" ${locked() ? "disabled" : `onclick="EAPAFamilyTrip.cls('${k}')"`}><b>${E(n)}</b><small>${E(m)}</small><em>€${p} / day</em></button>`).join("")}</div>
    <h4 class="bd-h4">Extras</h4><div class="bd-checks">${EXTRAS.map(([k, n]) => chk("car.extras." + k, n)).join("")}</div>
    <h4 class="bd-h4">Driver</h4><div class="bd-grid">${inp("car.first", "Driver first name", {req: true})}${inp("car.last", "Driver last name", {req: true})}${inp("car.phone", "Mobile phone", {req: true})}</div>${chk("car.age", "The driver is 25 or older and holds a U.S. license")}
    <div class="bd-prot"><b>Collision damage waiver</b> (€19 / day): covers damage to the car. Without it, the deposit held is €1,200.<div class="bd-radios">${radio("car.cdw", "accept", "Accept")}${radio("car.cdw", "decline", "Decline", "I'm covered another way")}</div></div>
    <div class="bd-prot"><b>Fuel</b><div class="bd-radios">${radio("car.fuel", "prepay", "Prepay a full tank", "€78, return it at any level")}${radio("car.fuel", "full", "I'll return it full")}</div></div>
    <div class="bd-grid">${cardSel("car.card")}</div></div>${bookBtn("car", "Reserve the car")}`;
}

/* ---------- 🗓 the itinerary ---------- */
function bookedOn(d){
  const a = B.air, out = [], o = fl("out", a.out), hop = fl("hop", a.hop), bk = fl("back", a.back), tr = TRAINS.find(x => x.id === B.train.id);
  if(o && d === "2027-03-26") out.push(`✈ ${o.num} ${o.from} ${t12(o.dep)} → ${o.to} ${t12(o.arr)}${o.plus ? " (+1)" : ""}`);
  if(o && d === "2027-03-27") out.push(`✈ lands ${o.to} ${t12(o.arr)}`);
  if(hop && d === "2027-04-02") out.push(`✈ ${hop.num} ${hop.from} ${t12(hop.dep)} → ${hop.to} ${t12(hop.arr)}`);
  if(bk && d === "2027-04-04") out.push(`✈ ${bk.num} ${bk.from} ${t12(bk.dep)} → ${bk.to} ${t12(bk.arr)}`);
  if(tr && B.train.date === d) out.push(`🚆 ${tr.num} ${t12(tr.dep)} → ${t12(tr.arr)}`);
  if(B.car.cls && B.car.pickDate === d) out.push(`🚗 car ${t12(B.car.pickTime)} – ${t12(B.car.retTime)}`);
  const sleep = CITIES.map(c => B.hotel[c]).find(h => h && h.id && h.in && h.out && d >= h.in && d < h.out);
  return {items: out, sleep: sleep ? (HOTELS.find(x => x.id === sleep.id) || {}).name : (d === "2027-03-26" ? "On the overnight flight" : d === "2027-04-04" ? "Home" : "")};
}
function planHtml(){
  const C = [
    ["pp.elias", "Elias's passport", [["ok", "Valid for the trip"], ["renew", "Renew before we go"]]],
    ["pp.sarah", "Sarah's passport", [["ok", "Valid for the trip"], ["renew", "Renew before we go"]]],
    ["pp.leo", "Leo's passport", [["ok", "Valid for the trip"], ["renew", "Renew before we go"]]],
    ["pp.maya", "Maya's passport", [["ok", "Valid for the trip"], ["renew", "Renew before we go"]]],
    ["dog", "Barnaby, Mar 26 – Apr 4", [["dana", "Book Dana Ruiz, his pre-approved sitter"], ["kennel", "Board him at Paws & Co."], ["neighbor", "Ask a neighbor to look in"]]],
    ["jfk", "Car to JFK on Friday: pickup", [["1430", "2:30 PM"], ["1600", "4:00 PM"], ["1730", "5:30 PM"], ["1830", "6:30 PM"]]],
    ["mad", "Madrid airport → the hotel, Saturday morning", [["transfer", "Pre-booked private transfer with two child seats"], ["taxi", "Taxi from the rank"], ["metro", "Metro and walk with the bags"]]],
    ["epi", "Leo's auto-injectors", [["carry", "Both in the carry-on, with the allergy letter"], ["checked", "In the checked bag"], ["one", "One in the carry-on"]]]
  ];
  return `<div class="bd-body"><p class="bd-sub">One line for every day: where they sleep and what's booked fill in from your bookings; you write the day (times, how they get from place to place, what's planned, meals and anything Sarah needs to know).</p>
    <div class="ft-days">${DAYS.map(d => { const b = bookedOn(d);
      return `<div class="ft-day"><div class="ft-day-h"><b>${E(longDate(d))}</b><span>🛏 ${E(b.sleep || "no hotel booked")}</span></div>${b.items.length ? `<div class="ft-day-b">${b.items.map(x => `<span>${E(x)}</span>`).join("")}</div>` : ""}
        <textarea data-ft="plan.days.${d}" rows="2" placeholder="The day: times, getting around, what's planned, meals…"${dis()}>${E(val("plan.days." + d))}</textarea></div>`; }).join("")}</div>
    <h4 class="bd-h4">Before they go</h4><div class="bd-grid">${C.map(([k, n, o]) => sel("plan.check." + k, n, o)).join("")}</div></div>`;
}

/* ---------- moving through the sites ---------- */
const NEED = {
  air: () => { const a = B.air, m = []; if(!a.out || !a.hop || !a.back) m.push("the three flights");
    FAM.forEach(p => { const x = (a.pax || {})[p.k] || {}; if(!x.first || !x.last || !x.dob || !x.pp || !x.exp) m.push(`${p.first}'s passport details`); });
    if(!a.card) m.push("the card"); if(!a.agree) m.push("the fare rules"); return m; },
  train: () => ["from", "to", "date", "adults", "kids", "id", "seating", "fare", "card"].filter(k => !B.train[k]).map(k => k === "id" ? "a departure" : k),
  hotel: () => CITIES.filter(c => { const h = B.hotel[c] || {}; return !h.id || !h.in || !h.out || !h.adults || !h.kids || !h.guest || !h.card; }).map(c => c + " (dates, guests, a room and rate, the lead guest, the card)"),
  car: () => { const c = B.car, m = ["pick", "drop", "pickDate", "pickTime", "retDate", "retTime", "cls", "first", "last", "phone", "cdw", "fuel", "card"].filter(k => !c[k]); if(!c.age) m.push("age"); return m; }
};
function book(site){ if(locked()) return; const m = NEED[site](); if(m.length){ toast("Still to fill in: " + m.slice(0, 3).join(", ") + (m.length > 3 ? "…" : "")); return; }
  B[site].booked = true; B[site].conf = conf(site); save(); draw(); }
function unbook(site){ if(locked()) return; B[site].booked = false; save(); draw(); }
function fare(leg, id, k){ if(locked()) return; const a = B.air; if(a[leg] !== id && a.seats[leg]) a.seats[leg] = {}; a[leg] = id; a[leg + "Fare"] = k; a.booked = false; save(); draw(); }
function seat(leg, id){ if(locked()) return; const a = B.air, sm = a.seats[leg] = a.seats[leg] || {}, who = a.seatWho || "elias";
  Object.keys(sm).forEach(k => { if(sm[k] === id) delete sm[k]; }); sm[who] = id;
  const i = FAM.findIndex(p => p.k === who); a.seatWho = FAM[(i + 1) % FAM.length].k; a.booked = false; save(); draw(); }
function who(k){ if(locked()) return; B.air.seatWho = k; save(); draw(); }
function train(id, cls){ if(locked()) return; Object.assign(B.train, {id, cls, booked: false}); save(); draw(); }
function city(c){ B.hotelCity = c; save(); draw(); }
function room(c, id, rk, rate){ if(locked()) return; Object.assign(B.hotel[c] = B.hotel[c] || {}, {id, room: rk, rate}); B.hotel.booked = false; save(); draw(); }
function cls(k){ if(locked()) return; B.car.cls = k; B.car.booked = false; save(); draw(); }
let toTop = false;
function tab(k){ if(B.tab !== k) toTop = true; B.tab = k; save(); draw(); }

/* ---------- grading ---------- */
const norm = v => String(v == null ? "" : v).toUpperCase().replace(/[^A-Z0-9]/g, "");
const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
function grade(){
  const a = B.air, R = [], add = (g, w, ok, good, bad) => R.push({g, w, ok: !!ok, msg: ok ? good : bad});
  // ✈ flights
  add("Flights", 6, a.out === "MA66", "The overnight nonstop from JFK that leaves before 9:00 PM.", "The flight to Madrid breaks something in Sarah's email (nonstop from JFK, overnight, leaving by 9:00 PM) or a connection puts the trip at risk.");
  add("Flights", 4, a.hop === "SO105", "Seville to Barcelona: the quickest way after 9:00 AM.", "The Seville–Barcelona flight is too early, or slower than it needs to be with a connection.");
  add("Flights", 5, a.back === "MA81", "Home on the daytime nonstop that lands by 6:00 PM.", "The flight home isn't a daytime nonstop into JFK that lands by 6:00 PM.");
  add("Flights", 4, a.outFare === "flex" && a.backFare === "flex" && a.hopFare === "flex", "Refundable fares, with checked bags, on all three flights.", "A fare isn't refundable where a refundable one was offered (and check the bags on every flight).");
  // travelers
  FAM.forEach(p => { const x = (a.pax || {})[p.k] || {};
    add("Travelers", 3, same(x.first, p.first) && same(x.middle, p.middle) && same(x.last, p.last), `${p.first}'s name exactly as on the passport.`, `${p.first}'s name isn't exactly as on the passport.`);
    add("Travelers", 3, x.dob === p.dob && norm(x.pp) === p.pp && x.exp === p.exp, `${p.first}'s date of birth and passport details are right.`, `${p.first}'s date of birth, passport number or expiry is wrong.`); });
  add("Travelers", 3, norm((a.pax.elias || {}).ffn) === "MX7Q4K29" && norm((a.pax.sarah || {}).ffn) === "MX3H8W51", "Both SkyPass numbers on the booking.", "A SkyPass number is missing or wrong (Elias's and Sarah's).");
  add("Travelers", 2, norm((a.pax.elias || {}).ktn) === "157204983", "Elias's Known Traveler Number: PreCheck at JFK.", "Elias's Known Traveler Number is missing or wrong.");
  // seats
  const seatsOk = leg => { const sm = (a.seats || {})[leg] || {}; if(FAM.some(p => !sm[p.k])) return false;
    const rows = FAM.map(p => parseInt(sm[p.k], 10)); if(new Set(rows).size !== 1) return false;
    const pos = k => ORDER.indexOf(sm[k].replace(/\d/g, "")), grp = c => COLS.findIndex(g => g.includes(c));
    const next = (x, y) => Math.abs(pos(x) - pos(y)) === 1 && grp(sm[x].replace(/\d/g, "")) === grp(sm[y].replace(/\d/g, ""));
    return AISLE.includes(sm.elias.replace(/\d/g, "")) && ["leo", "maya"].every(k => next(k, "elias") || next(k, "sarah")); };
  add("Seats & meals", 5, seatsOk("out"), "To Madrid: the four together, Elias on the aisle, each child beside a parent.", "To Madrid: the seats don't keep the four together with Elias on the aisle and each child beside a parent.");
  add("Seats & meals", 5, seatsOk("back"), "Home: the four together, Elias on the aisle, each child beside a parent.", "Home: the seats don't keep the four together with Elias on the aisle and each child beside a parent.");
  const ml = a.meal || {};
  add("Seats & meals", 2, ml.elias === "paleo" && ml.leo === "child" && ml.maya === "child", "Paleo for Elias, children's meals for Leo and Maya.", "The meals don't match what Sarah asked for.");
  add("Seats & meals", 4, (a.allergy || {}).leo, "The airline knows about Leo's peanut allergy.", "Nobody told the airline about a food allergy in the family.");
  add("Payment", 3, a.card === "visa8890", "Flights on Elias's personal Visa.", "The flights aren't on the card Sarah asked for (this is a family trip).");
  // 🚆 train
  const t = B.train;
  add("Train", 4, t.from === "MAD" && t.to === "SVQ" && t.date === "2027-03-30" && t.id === "AVE2093", "Madrid to Seville on Tuesday, the first direct train after 9:00 AM with tables.", "The train isn't the one Sarah's email points to (the day, the stations, after 9:00 AM, a table for four).");
  add("Train", 3, t.adults === "2" && t.kids === "2" && t.seating === "table", "Two adults, two children, at a table for four.", "The passengers or the seating don't match (2 adults, 2 children, a table together).");
  add("Train", 2, t.fare === "flex", "A refundable train fare.", "The train fare isn't refundable, though a refundable one was offered.");
  add("Payment", 2, t.card === "visa8890", "Train on the personal Visa.", "The train isn't on the card Sarah asked for.");
  // 🏨 hotels
  const want = {Madrid: "hgv", Seville: "ptr", Barcelona: "brc"};
  CITIES.forEach(c => { const h = B.hotel[c] || {};
    add("Hotels", 3, h.id === want[c], `${c}: the hotel Sarah asked for.`, `${c}: the hotel doesn't fit what Sarah asked for.`);
    add("Hotels", 3, h.in === STAY[c][0] && h.out === STAY[c][1] && h.adults === "2" && h.kids === "2" && ["fam", "two"].includes(h.room), `${c}: the right nights, in a room for all four.`, `${c}: the dates, the guests or the room don't hold the four of them for the right nights.`);
    add("Hotels", 1, h.rate === "flex" && h.card === "visa8890", `${c}: free cancellation, on the personal Visa.`, `${c}: the rate isn't refundable or it isn't on the personal Visa.`); });
  add("Hotels", 3, norm((B.hotel.Madrid || {}).honors) === HALDEN && same((B.hotel.Madrid || {}).guest, "Elias Thorne") || norm((B.hotel.Madrid || {}).honors) === HALDEN && same((B.hotel.Madrid || {}).guest, "Elias Marcus Thorne"), "Madrid: in Elias's name, with his Halden Honors number.", "Madrid: the Halden booking isn't in Elias's name with his Halden Honors number.");
  // 🚗 car
  const c = B.car, x = c.extras || {};
  add("Car", 3, c.pick === "SVQ-STJ" && c.drop === "SVQ-STJ" && c.pickDate === "2027-03-31" && c.retDate === "2027-03-31" && mins(c.retTime) <= mins("19:00") && mins(c.pickTime) >= mins("08:00"), "Picked up and returned at Santa Justa on Wednesday, back by 7:00 PM.", "The car's place, day or times don't match (Santa Justa, Wednesday, back by 7:00 PM).");
  add("Car", 3, ["compactA", "wagonA"].includes(c.cls), "An automatic with room for four.", "The car isn't one Sarah can drive with all four in it.");
  add("Car", 4, x.booster && x.kid && !x.infant && !x.child, "A child seat for Maya (5) and a booster for Leo (8).", "The car seats don't fit the children's ages (5 and 8).");
  add("Car", 2, same(c.first, "Sarah") && same(c.last, "Thorne"), "Sarah is the driver.", "The driver isn't the person who's driving.");
  add("Car", 4, c.cdw === "accept", "The waiver accepted: the personal Visa doesn't cover rental cars abroad.", "The waiver was declined, but nothing covers this car (the personal Visa has no rental cover outside the U.S.).");
  add("Car", 2, c.fuel === "full" && c.card === "visa8890", "Returned full, on the personal Visa.", "The fuel or the card doesn't fit.");
  // 🗓 itinerary and checklist
  const ch = (B.plan || {}).check || {}, days = (B.plan || {}).days || {};
  const written = DAYS.filter(d => String(days[d] || "").trim().length >= 25).length;
  add("Itinerary", 6, written === DAYS.length, "Every day of the trip is written out.", `${DAYS.length - written} of the ${DAYS.length} days aren't written out yet.`);
  const pp = ch.pp || {};
  add("Before they go", 6, pp.maya === "renew" && pp.elias === "ok" && pp.sarah === "ok" && pp.leo === "ok", "Maya's passport caught: it has to be valid three months past the day they leave Spain.", "A passport call is wrong: check each expiry against the trip (Spain wants three months' validity past the day they leave).");
  add("Before they go", 3, ch.dog === "dana", "Barnaby with Dana, his pre-approved sitter.", "Barnaby isn't with the one sitter the family trusts.");
  add("Before they go", 3, ch.jfk === "1430" || ch.jfk === "1600", "The car to JFK leaves time for an international check-in.", "The car to JFK leaves too late for an international flight (3 hours at the airport, an hour's drive).");
  add("Before they go", 2, ch.mad === "transfer", "A pre-booked transfer with child seats from Madrid airport.", "Saturday morning's ride from Madrid airport doesn't carry two child seats.");
  add("Before they go", 2, ch.epi === "carry", "Both auto-injectors in the carry-on.", "Leo's auto-injectors aren't where he'll need them.");
  const tot = R.reduce((s, r) => s + r.w, 0), got = R.reduce((s, r) => s + (r.ok ? r.w : 0), 0);
  return {score: Math.round(got / tot * 100), items: R, at: new Date().toISOString()};
}
async function submit(){
  if(locked()) return;
  const left = ["air", "train", "hotel", "car"].filter(s => !(B[s] && B[s].booked));
  if(left.length){ toast("Book everything first: " + left.map(s => ({air: "the flights", train: "the train", hotel: "the hotels", car: "the car"})[s]).join(", ") + "."); return; }
  if(typeof useLabAttempt === "function" && !(await useLabAttempt(DAY, ACTION))) return;
  const r = grade(); B.result = r; try{ await storeSet(KEY, B); }catch(e){}
  try{ await bumpPracticeProgress(TOOL, r.score); }catch(e){}
  try{
    const ok = r.items.filter(x => x.ok), bad = r.items.filter(x => !x.ok);
    if(typeof logWork === "function") logWork({kind: "lab", dayId: DAY, toolId: TOOL, label: "Family Trip: Spain — flights, train, hotels, car and the itinerary", score: r.score,
      tier: typeof gradeTierFor === "function" ? gradeTierFor(r.score) : "", strengths: ok.slice(0, 3).map(x => x.msg), gaps: bad.slice(0, 3).map(x => x.msg),
      growth: bad.length ? ["Hold every option against the request and the family file before you book: connections, overnight flights, bags, seats, rooms, cards, cover, passports."] : [],
      excerpt: `${bad.length} of ${r.items.length} details wrong`});
  }catch(e){}
  if(r.score >= 85 && typeof burstConfetti === "function") try{ burstConfetti(); }catch(e){}
  draw();
}
function resultHtml(){
  const r = B.result; if(!r) return "";
  const pass = r.score >= 70, groups = [...new Set(r.items.map(x => x.g))];
  return `<div class="bd-result ${pass ? "pass" : "fail"}"><div class="bd-res-h"><b>${r.score}%</b><span>${pass ? "Pass" : "Not yet"} · ${r.items.filter(x => x.ok).length} of ${r.items.length} details right</span></div>
    <p class="bd-res-p">Every booking, the itinerary and the checklist, held against Sarah's email and the family file. One try: this result is final.</p>
    ${groups.map(g => `<div class="bd-res-g"><h5>${E(g)}</h5><ul>${r.items.filter(x => x.g === g).map(x => `<li class="${x.ok ? "ok" : "no"}"><span>${x.ok ? "✓" : "✗"}</span>${E(x.msg)}</li>`).join("")}</ul></div>`).join("")}</div>`;
}

/* ---------- the activity ---------- */
const SITES = [["air", "✈", "Farefinder", "farefinder.example/trips/nyc-spain"], ["train", "🚆", "Vía Rápida", "viarapida.example/es/billetes"], ["hotel", "🏨", "StayFinder", "stayfinder.example/spain"], ["car", "🚗", "Crestline Europe", "crestline.example/es/reservations"], ["plan", "🗓", "Itinerary", "docs.example/thorne-spain-itinerary"]];
const booked = k => k === "plan" ? DAYS.every(d => String(((B.plan || {}).days || {})[d] || "").trim().length >= 25) : !!(B[k] && B[k].booked);
/* ---------- 🧳 the Travel Desk: the booking, on its own full screen ----------
   (the owner: "do the same travel desk for the Spain family trip", as Day 3's)
   The activity page is the brief: Sarah's email at full width, the trip so far as tiles, and Send the plan to Sarah.
   The booking happens in the Travel Desk over the page: the steps on the left (flights, train, hotels, car, the itinerary
   and checklist), the sites in the middle, and on the right the ten days as booked (where they sleep, what's booked each
   day, nothing marked right or wrong), the family travel file, or Sarah's email. */
const STEPS = SITES.map(([k, ic, n]) => [k, ic, {air: "Flights", train: "Train", hotel: "Hotels", car: "Car", plan: "Itinerary & checklist"}[k] || n]);
function stepLine(k){
  const a = B.air;
  if(k === "air"){ const n = ["out", "hop", "back"].filter(x => a[x]).length; return booked("air") ? `Booked · ${E(B.air.conf || "")}` : `${n} of 3 flights chosen`; }
  if(k === "train"){ const t = TRAINS.find(x => x.id === B.train.id); return booked("train") ? `Booked · ${E(t ? t.num : "")}` : t ? `${E(t.num)} chosen` : "Not booked"; }
  if(k === "hotel"){ const n = CITIES.filter(c => (B.hotel[c] || {}).id).length; return booked("hotel") ? "Booked · 3 cities" : `${n} of 3 cities chosen`; }
  if(k === "car") return booked("car") ? `Booked · ${E((CLASSES.find(x => x[0] === B.car.cls) || [])[1] || "")}` : B.car.cls ? "Car chosen, not reserved" : "Not booked";
  if(k === "plan"){ const days = (B.plan || {}).days || {}, n = DAYS.filter(d => String(days[d] || "").trim().length >= 25).length; return `${n} of ${DAYS.length} days written`; }
  return "";
}
const NIGHTS = CITIES.reduce((n, c) => n + Math.round((new Date(STAY[c][1]) - new Date(STAY[c][0])) / 864e5), 0);
function meters(){
  const a = B.air, legFare = leg => { const f = fl(leg, a[leg]), i = FK.findIndex(x => x[0] === a[leg + "Fare"]); return f && i >= 0 && f.p[i] != null ? f.p[i] * FAM.length : 0; };
  const air = legFare("out") + legFare("hop") + legFare("back");
  let hotel = 0, nights = 0; CITIES.forEach(c => { const h = B.hotel[c] || {}, ho = HOTELS.find(x => x.id === h.id); if(!ho) return;
    const n = h.in && h.out ? Math.max(0, Math.round((new Date(h.out) - new Date(h.in)) / 864e5)) : 0, r = ROOMS.find(x => x[0] === h.room), rt = RATES.find(x => x[0] === h.rate);
    hotel += (ho.base + (r ? r[3] : 0) + (rt ? rt[3] : 0)) * n; nights += n; });
  return `<span class="td-meter"><small>Flights · 4 travelers</small><b>${air ? "$" + air.toLocaleString() : "—"}</b><em>${["out", "hop", "back"].filter(x => a[x]).length} of 3 flights</em></span>
    <span class="td-meter"><small>Hotels</small><b>${hotel ? "€" + hotel.toLocaleString() : "—"}</b><em>${nights} of ${NIGHTS} nights</em></span>`;
}
function navHtml(){
  return STEPS.map(([k, ic, n], i) => `<button type="button" class="td-step${k === B.tab ? " on" : ""}${booked(k) ? " ok" : ""}" onclick="EAPAFamilyTrip.tab('${k}')">
    <i>${booked(k) ? "✓" : i + 1}</i><span><b>${ic} ${n}</b><small>${stepLine(k)}</small></span></button>`).join("");
}
function tripRail(){
  return `<div class="ft-tl">${DAYS.map(d => { const b = bookedOn(d);
    return `<div class="ft-tl-d"><div class="ft-tl-h"><b>${E(longDate(d))}</b><span>🛏 ${E(b.sleep || "no hotel booked")}</span></div>
      ${b.items.length ? b.items.map(x => `<span class="ft-tl-i">${E(x)}</span>`).join("") : `<span class="ft-tl-none">Nothing booked</span>`}</div>`; }).join("")}</div>`;
}
function siteHtml(){
  const cur = SITES.find(x => x[0] === B.tab) || SITES[0];
  const body = {air: airHtml, train: trainHtml, hotel: hotelHtml, car: carHtml, plan: planHtml}[cur[0]]();
  return `<div class="bd-browser"><div class="bd-tabs" role="tablist">${SITES.map(([k, ic, n]) => `<button type="button" role="tab" class="bd-tab${k === cur[0] ? " on" : ""}" onclick="EAPAFamilyTrip.tab('${k}')">${ic} ${n}<span class="bd-st${booked(k) ? " ok" : ""}">${booked(k) ? (k === "plan" ? "✓ Every day written" : "✓ Booked") : (k === "plan" ? "To write" : "Not booked")}</span></button>`).join("")}</div>
      <div class="bd-url"><span>🔒</span>${E(cur[3])}</div>
      <div class="bd-site ft-site-${cur[0]}"><div class="bd-brand">${cur[1]} ${cur[2]}</div>${body}</div></div>`;
}
function railBody(){ const r = B.rail || "trip"; return r === "file" ? vaultHtml() : r === "email" ? requestHtml() : tripRail(); }
function deskHtml(){
  const r = B.rail || "trip";
  return `<div class="td-top"><div class="td-brand"><b>🧳 Travel Desk</b><span>Thorne household · Spain, spring break · Fri Mar 26 – Sun Apr 4, 2027 · 4 travelers</span></div>
      <div class="td-meters" id="ftMeters">${meters()}</div>
      <button type="button" class="td-close" onclick="EAPAFamilyTrip.close()">✕ Back to the brief</button></div>
    <div class="td-grid ft-grid"><nav class="td-nav" id="ftNav">${navHtml()}</nav>
      <main class="td-main"><div class="bd-app ft-app" id="ftSite">${siteHtml()}</div></main>
      <aside class="td-rail"><div class="td-rtabs">${[["trip", "🗓 The trip"], ["file", "🔐 Family file"], ["email", "📧 Sarah"]].map(([k, n]) => `<button type="button" class="${r === k ? "on" : ""}" onclick="EAPAFamilyTrip.rail('${k}')">${n}</button>`).join("")}</div>
        <div class="td-rbody" id="ftRail">${railBody()}</div></aside></div>`;
}
let watch = null;
function open(k){
  if(!B) return; if(k) B.tab = k; save();
  let el = document.getElementById("ftDesk");
  if(!el){ el = document.createElement("div"); el.id = "ftDesk"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Travel Desk"); document.body.appendChild(el); }
  el.innerHTML = deskHtml(); document.body.classList.add("td-open");
  clearInterval(watch); watch = setInterval(() => { const r = document.getElementById("ftRoot"); if(!r || !r.offsetParent) close(); }, 800);
}
function close(){ clearInterval(watch); const el = document.getElementById("ftDesk"); if(el) el.remove(); if(!document.getElementById("tdApp")) document.body.classList.remove("td-open"); draw(); }
function rail(k){ B.rail = k; save(); const r = document.getElementById("ftRail"); if(r) r.innerHTML = railBody(); document.querySelectorAll("#ftDesk .td-rtabs button").forEach(b => b.classList.toggle("on", b.getAttribute("onclick").includes(`'${k}'`))); }
document.addEventListener("keydown", e => { if(e.key === "Escape" && document.getElementById("ftDesk")) close(); });

/* ---------- the activity page: the brief, the trip so far, sending it ---------- */
function boardHtml(){
  const a = B.air, tr = TRAINS.find(x => x.id === B.train.id), c = B.car;
  const tile = (k, ic, title, body) => `<button type="button" class="td-tile${booked(k) ? " ok" : ""}" onclick="EAPAFamilyTrip.open('${k}')"><span class="td-tile-h">${ic} ${title}<em>${booked(k) ? "✓ Done" : "To do"}</em></span><span class="td-tile-b">${body}</span></button>`;
  const f = (leg, n) => { const x = fl(leg, a[leg]); return `<small>${n}: ${x ? `${E(x.num)} · ${t12(x.dep)}` : "not chosen"}</small>`; };
  return `<div class="td-board" id="ftBoard"><div class="td-board-h"><div><b>The trip so far</b><span>Everything is booked in the Travel Desk: the flights, the train, the hotels, the car, and the itinerary with the checklist.</span></div>
      <button type="button" class="td-launch" onclick="EAPAFamilyTrip.open()">🧳 Open the Travel Desk</button></div>
    <div class="td-tiles">
      ${tile("air", "✈", "Flights", f("out", "To Madrid") + f("hop", "Seville → Barcelona") + f("back", "Home"))}
      ${tile("train", "🚆", "Train", tr ? `${E(tr.num)}<small>${E(B.train.date ? longDate(B.train.date) : "no date")} · ${t12(tr.dep)} – ${t12(tr.arr)}</small>` : "Not booked")}
      ${tile("hotel", "🏨", "Hotels", CITIES.map(ct => `<small>${ct}: ${(B.hotel[ct] || {}).id ? E((HOTELS.find(x => x.id === B.hotel[ct].id) || {}).name) : "not chosen"}</small>`).join(""))}
      ${tile("car", "🚗", "Car", c.cls ? `${E((CLASSES.find(x => x[0] === c.cls) || [])[1] || "")}<small>${c.pickDate ? E(longDate(c.pickDate)) : "no date"}${c.pickTime ? " · " + t12(c.pickTime) + " – " + t12(c.retTime) : ""}</small>` : "Not booked")}
      ${tile("plan", "🗓", "Itinerary & checklist", `${stepLine("plan")}<small>${(() => { const c = (B.plan || {}).check || {}, pp = c.pp || {}; return ["elias", "sarah", "leo", "maya"].filter(k => pp[k]).length + ["dog", "jfk", "mad", "epi"].filter(k => c[k]).length; })()} of 8 checklist items set</small>`)}
    </div></div>`;
}
function inner(){
  const all = ["air", "train", "hotel", "car"].every(booked);
  return `${resultHtml()}${requestHtml()}${boardHtml()}
    ${locked() ? "" : `<div class="bd-submit"><p>${all ? "Everything's booked. Check it against Sarah's email and the family file once more, write every day, then send it: one try." : "Book the flights, the train, the hotels and the car in the Travel Desk, write the itinerary, then send it all to Sarah."}</p>
      <button type="button" class="bd-btn bd-buy" ${all ? "" : "disabled"} onclick="EAPAFamilyTrip.submit()">Send the plan to Sarah</button></div>`}`;
}
// the side of the desk: the steps, the meters, the ten days (a text edit refreshes these without redrawing the site)
function side(){
  const n = document.getElementById("ftNav"); if(n) n.innerHTML = navHtml();
  const m = document.getElementById("ftMeters"); if(m) m.innerHTML = meters();
  if((B.rail || "trip") === "trip"){ const r = document.getElementById("ftRail"); if(r) r.innerHTML = tripRail(); }
}
// a redraw keeps the keyboard where it was; a new step opens at its top (the crawl, 2026-12-22)
function draw(){
  if(!B) return;
  const a = document.activeElement, key = a && a.dataset && a.dataset.ft ? a.dataset.ft : null, val = a && a.type === "radio" ? a.value : null;
  const el = document.getElementById("ftRoot"); if(el) el.innerHTML = inner();
  if(document.getElementById("ftDesk")){
    const site = document.getElementById("ftSite"), main = site && site.closest(".td-main"), sy = main && !toTop ? main.scrollTop : 0;
    if(site){ site.innerHTML = siteHtml(); main.scrollTop = sy; }
    side();
  }
  toTop = false;
  if(key){ const b = document.querySelector(`#ftDesk [data-ft="${key}"]${val != null ? `[value="${val.replace(/"/g, '\\"')}"]` : ""}`) || document.querySelector(`#ftRoot [data-ft="${key}"]`); if(b && b !== document.activeElement) b.focus({preventScroll: true}); }
}
function partHtml(){
  if(!B) load().then(draw);
  return `<h3 class="bd-title">🇪🇸 Family Trip: Spain</h3>
    <p class="bd-lead">Plan the Thornes' spring break: open the <b>🧳 Travel Desk</b> and book the flights, the train, three hotels and a car with every detail from the <b>🔐 Family Travel File</b>, then write the itinerary day by day. Judgment counts as much as accuracy: the connections, the overnight flight, the bags, the seats, the rooms, the card.</p>
    <div class="bd-app ft-app ft-page" id="ftRoot">${B ? inner() : `<p class="bd-note">Opening the trip…</p>`}</div>`;
}
document.addEventListener("input", ev => { const el = ev.target; if(!el || !el.dataset || !el.dataset.ft || !B || locked()) return;
  if(el.type === "checkbox" || el.type === "radio" || el.tagName === "SELECT") return; set(el.dataset.ft, el.value); });
document.addEventListener("change", ev => { const el = ev.target; if(!el || !el.dataset || !el.dataset.ft || !B || locked()) return;
  if(el.type === "checkbox") set(el.dataset.ft, el.checked); else if(el.type === "radio"){ if(el.checked) set(el.dataset.ft, el.value); } else set(el.dataset.ft, el.value);
  const site = el.dataset.ft.split(".")[0], was = !!(B[site] && B[site].booked && site !== "plan"); if(was){ B[site].booked = false; save(); }
  // a date redraws when the trainee leaves the field: it fires "change" as soon as the year's first digit makes it whole,
  // and a redraw then would cut the typing short (the crawl, 2026-12-22)
  if(el.type === "date"){ datePending = true; return; }
  if(el.type === "checkbox" || el.type === "radio" || el.tagName === "SELECT" || was) draw(); else side(); });
let datePending = false;
document.addEventListener("focusout", ev => { const el = ev.target; if(!datePending || !el || el.type !== "date" || !el.dataset || !el.dataset.ft) return;
  datePending = false; setTimeout(() => { if(B) draw(); }, 0); });
document.addEventListener("copy", ev => { if(ev.target && ev.target.closest && ev.target.closest(".ft-vault")) ev.preventDefault(); }, true);

// the activity, right after the Home Binder in Day 5's lab
const __wiz = renderToolWizard;
renderToolWizard = window.renderToolWizard = function(dayId, parts){
  if(state.view === "tool" && state.toolId === TOOL && Array.isArray(parts) && !parts.some(p => p && p.label === LABEL)){
    const i = parts.findIndex(p => p && p.label === "Home Binder");
    parts = parts.slice(); parts.splice(i >= 0 ? i + 1 : parts.length, 0, {label: LABEL, html: partHtml()});
  }
  return __wiz.call(this, dayId, parts);
};
window.EAPAFamilyTrip = {fare, seat, who, train, city, room, cls, tab, book, unbook, submit, grade, load, draw, open, close, rail, FAM, get state(){ return B; }, set state(v){ B = v; if(!v) loading = null; }};

const st = document.createElement("style"); st.id = "eapa-family-trip"; st.textContent = `
.ft-app .bd-f{display:flex !important;flex-direction:column !important;align-items:stretch !important;gap:4px !important;margin:0 !important;}
.ft-req{margin:6px 0 8px;padding-left:20px;} .ft-req li{font:600 15.5px/1.5 'Inter',sans-serif;margin:3px 0;}
.ft-site-air .bd-brand{background:linear-gradient(90deg,#0E4C5C,#1B8AA6);} .ft-site-train .bd-brand{background:linear-gradient(90deg,#6B0F1A,#B3242F);}
.ft-site-hotel .bd-brand{background:linear-gradient(90deg,#3B2A4F,#6A4A8C);} .ft-site-car .bd-brand{background:linear-gradient(90deg,#0F5132,#1E8A57);} .ft-site-plan .bd-brand{background:linear-gradient(90deg,#1E2340,#46508A);}
.ft-booked{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 16px 0;padding:8px 12px;border-radius:9px;background:#EAF6EF;border:1px solid #A7D8B8;font:800 15px 'Inter',sans-serif;color:#1F7A3E;}
.ft-pax{border:1px solid #E1E5EE;border-radius:10px;padding:10px 12px;margin-bottom:8px;} .ft-pax > b{display:block;font:800 14px 'Inter',sans-serif;color:#46508A;margin-bottom:6px;text-transform:uppercase;letter-spacing:.05em;}
.ft-who{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px;font:700 14px 'Inter',sans-serif;}
.ft-pill{font:800 14px 'Inter',sans-serif;padding:6px 12px;border-radius:999px;border:1.5px solid #C9CFDD;background:#fff;color:#1E2340;cursor:pointer;} .ft-pill.on{background:#1E2340;color:#fff;border-color:#1E2340;}
.ft-plane .bd-seat.on{font-size:11px;}
.ft-cities{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;}
.ft-rooms{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:8px;} .ft-room{border:1px solid #E6E0EF;border-radius:9px;padding:8px 10px;} .ft-room > b{font:800 15px 'Inter',sans-serif;} .ft-room > small{display:block;font:600 13px 'Inter',sans-serif;color:#5A6078;margin-bottom:6px;}
.ft-rate-row{display:grid;grid-template-columns:1fr 1fr;gap:6px;}
.ft-days{display:flex;flex-direction:column;gap:8px;margin-bottom:12px;}
.ft-day{border:1px solid #DDE2EC;border-radius:10px;padding:8px 10px;} .ft-day-h{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;font:800 15px 'Inter',sans-serif;} .ft-day-h span{font:700 14px 'Inter',sans-serif;color:#46508A;}
.ft-day-b{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0;} .ft-day-b span{font:700 13px 'Inter',sans-serif;background:#EEF2F9;border-radius:6px;padding:2px 8px;}
.ft-day textarea{width:100%;margin-top:6px;font:600 15px 'Inter',sans-serif;padding:8px 10px;border:1.5px solid #B9C1D3;border-radius:8px;resize:vertical;}
.wizard-screen:has(#ftRoot) .eli-move{display:none !important;}
@media(max-width:1100px){.ft-app .bd-vault,.bd-app .bd-vault{position:static;max-height:360px;}}
#ftDesk{position:fixed;inset:0;z-index:10000;background:#EEF1F6;display:flex;flex-direction:column;font-family:'Inter',sans-serif;color:#1E2340;}
#ftDesk .td-main .bd-browser{max-width:none;}
#ftDesk .bd-tab{min-width:0;padding:8px 9px;font-size:14px;} #ftDesk .bd-tab .bd-st{font-size:11.5px;white-space:nowrap;}
#ftDesk .td-rbody .bd-vault{position:static;max-height:none;border-radius:10px;}
#ftDesk .td-rbody .bd-req{margin:0;}
.ft-tl{display:flex;flex-direction:column;gap:8px;}
.ft-tl-d{border:1px solid #E1E5EE;border-radius:10px;padding:8px 10px;background:#FAFBFD;}
.ft-tl-h{display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:4px;} .ft-tl-h b{font:800 14px 'Inter',sans-serif;} .ft-tl-h span{font:700 12.5px 'Inter',sans-serif;color:#3B2A4F;}
.ft-tl-i{display:block;font:700 12.5px/1.4 'Inter',sans-serif;background:#DDF1F6;border-left:3px solid #1B8AA6;border-radius:5px;padding:3px 7px;margin-top:4px;color:#0E4C5C;}
.ft-tl-none{display:block;font:600 12.5px 'Inter',sans-serif;color:#8A90A6;font-style:italic;}
@media(max-width:760px){#ftDesk{overflow:auto;} #ftRoot .bd-submit{margin-bottom:76px;} #ftDesk .bd-tab{min-width:140px;}}
`;
document.head.appendChild(st);
})();
