/* ============================================================
   ✈🏨🚗 BOOKING DESK (Day 3 · Practice Lab): book Elias's D.C. trip on three simulated booking sites
   (the owner: "a flight booking simulator just like American Airlines where they would put membership numbers (this will
   grade their attention to detail) and also rental and hotel booking simulators")

   Elias asks for a two-day D.C. trip: a flight out and back, one night at his usual hotel near the client, and a rental
   car he'll drive himself. The trainee books all three the way it's done on the job: on an airline site (Meridian Air:
   search, choose flights and fares, traveler details with his SkyPass and Known Traveler numbers, a seat map, the meal,
   payment), a hotel site (Halden Hotels: search, hotel and rate, guest and Halden Honors number, room requests, payment)
   and a car rental site (Crestline: locations and times, vehicle class, driver and Crestline Express number, protection,
   fuel, payment). Every detail is in Elias's 🔐 Travel Profile beside the sites, shown as an EA sees it in a secure
   vault: read it and type it, no copying. One try: the three bookings go to Elias together and are graded field by
   field against his request and his profile (attention to detail: a name, a date of birth, every membership number,
   the right card, the right times), with what was wrong said plainly, without the answer.
   The brands, numbers and people are fictional. Saved as it's typed (booking-desk); the grade is the activity's grade
   (bumpPracticeProgress while on it) and its work-log entry carries the why for the Scorecard.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof renderToolWizard !== "function") return;
const LABEL = "Booking Desk", TOOL = "calendar", DAY = 3, ACTION = "bookingDesk", KEY = "booking-desk";
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);

/* ---------- Elias's travel profile (the secure vault) ---------- */
const P = {
  first: "Elias", middle: "Marcus", last: "Thorne", dob: {m: 3, d: 14, y: 1971}, gender: "M",
  phone: "(212) 555-0147", email: "ethorne@thornepartners.com", ktn: "157204983",
  skypass: "MX7Q4K29", skypassOld: "MX7Q4K92", northbound: "NB30491776", halden: "44182096731", rowan: "RW882103", crestline: "CX58210477",
  matter: "26-0418"
};
const CARDS = [["amex4417", "Firm Amex Corporate •••• 4417"], ["visa8890", "Personal Visa •••• 8890"]];
function vaultHtml(){
  const row = (k, v, note) => `<div class="bd-v-row"><span>${k}</span><b>${v}</b>${note ? `<em>${note}</em>` : ""}</div>`;
  return `<aside class="bd-vault" aria-label="Elias Thorne's travel profile">
    <div class="bd-v-h">🔐 Travel Profile <small>Elias Thorne · secure vault · view only</small></div>
    <div class="bd-v-sec">Identity (as on his passport)</div>
    ${row("Legal name", "Elias Marcus Thorne")}${row("Date of birth", "March 14, 1971")}${row("Gender", "Male")}
    ${row("Known Traveler Number", "157204983", "Global Entry · TSA PreCheck")}${row("Mobile", P.phone)}${row("Email", P.email)}
    <div class="bd-v-sec">Loyalty programs</div>
    ${row("Meridian Air SkyPass", "MX7Q4K29", "Gold")}${row("Meridian Air SkyPass (old)", "MX7Q4K92", "closed March 2025: don't use")}
    ${row("Northbound Rewards", "NB 30491 776")}${row("Halden Honors", "4418 2096 731", "Diamond")}${row("Rowan Rewards", "RW-882103")}
    ${row("Crestline Express", "CX58210477", "skips the counter")}
    <div class="bd-v-sec">Payment</div>
    ${row("Firm Amex Corporate", "•••• 4417", "all firm travel")}${row("Personal Visa", "•••• 8890", "personal use only")}
    <div class="bd-v-sec">Preferences</div>
    <ul class="bd-v-pref"><li>Home airport LaGuardia (LGA). D.C.: Reagan National (DCA), not Dulles.</li>
      <li>Aisle seat near the front of the cabin, every time. Direct flights only.</li>
      <li>Pre-order a Paleo meal wherever the airline offers one.</li>
      <li>Use his programs when the fare and schedule are equal.</li>
      <li>Hotels: high floor, away from the elevators, late checkout; refundable rates when plans could move.</li>
      <li>Rental cars: full-size sedan on his Crestline Express; decline the collision damage waiver (the firm's Amex covers it) and prepaid fuel; return to the same location.</li></ul>
  </aside>`;
}

/* ---------- the trip: next Tuesday (at least four days out) and the Wednesday after ---------- */
const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
const longDate = s => s ? fromIso(s).toLocaleDateString("en-US", {weekday: "long", month: "long", day: "numeric"}) : "";
function makeTrip(){
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 4);
  while(d.getDay() !== 2) d.setDate(d.getDate() + 1);
  const w = new Date(d); w.setDate(w.getDate() + 1);
  return {out: iso(d), back: iso(w)};
}
function requestHtml(t){
  return `<div class="bd-req"><div class="bd-req-h">📧 <b>From: Elias Thorne</b><span>Subject: D.C. — Halvorsen deposition prep</span></div>
    <p>Book me D.C. for the Halvorsen deposition prep.</p>
    <p><b>${E(longDate(t.out))}:</b> I need to be at Halvorsen Industries, 1900 Discovery Street, Reston, by 1:00 PM. Land by 11:00 so there's slack, and nothing that leaves before 7:00 AM.
      I'll drive myself this time: get me a car at the airport.</p>
    <p>One night at our usual hotel near their office.</p>
    <p><b>${E(longDate(t.back))}:</b> I'm at Halvorsen until 2:00 PM, then home for an 8:30 dinner. Land at LaGuardia by 7:00 PM, the latest flight that does it, and leave an hour to return the car.</p>
    <p>Bill everything to matter <b>26-0418</b>. The deposition could move, so nothing I can't change. Everything else is in my travel profile.</p></div>`;
}

/* ---------- the sites' data ---------- */
const AIRPORTS = [["LGA", "New York LaGuardia (LGA)"], ["JFK", "New York Kennedy (JFK)"], ["EWR", "Newark (EWR)"], ["DCA", "Washington Reagan National (DCA)"], ["IAD", "Washington Dulles (IAD)"], ["BWI", "Baltimore/Washington (BWI)"]];
const NYC = ["LGA", "JFK", "EWR"], DC = ["DCA", "IAD", "BWI"];
const FARES = [["basic", "Basic Economy", "No changes · seats assigned at check-in"], ["main", "Main Cabin", "Free changes · choose your seat"], ["flex", "Main Flexible", "Refundable · free changes"], ["first", "First", "Refundable · priority"]];
const OUT_T = [["06:00", "07:22"], ["08:00", "09:24"], ["10:30", "11:58"], ["12:15", "13:40"], ["15:00", "16:24"]];
const BACK_T = [["13:00", "14:22"], ["15:00", "16:20"], ["16:30", "17:52"], ["17:45", "19:10"], ["19:30", "20:55"]];
function flights(from, to){
  if(!from || !to) return [];
  const north = NYC.includes(from) && DC.includes(to), south = DC.includes(from) && NYC.includes(to);
  if(!north && !south) return [];
  const main = (from === "LGA" && to === "DCA") || (from === "DCA" && to === "LGA");
  const T = north ? OUT_T : BACK_T, base = (north ? 2101 : 2120) + (main ? 0 : 1000) + (from === "EWR" || to === "EWR" ? 400 : 0);
  const list = T.map(([dep, arr], i) => ({num: "MA " + (base + i * 4), dep, arr, stops: 0, via: "",
    price: {basic: 119 + i * 14, main: 219 + i * 14, flex: 389 + i * 12, first: 549 + i * 16}}));
  // a cheaper one-stop through Boston on the way down: direct flights only
  if(north) list.splice(2, 0, {num: "MA 1420 / 3311", dep: "07:10", arr: "11:05", stops: 1, via: "Boston (BOS) · 1 h 05 m", price: {basic: 99, main: 179, flex: 329, first: 489}});
  return list;
}
const HOTEL_CITIES = [["reston", "Reston, VA"], ["arlington", "Arlington, VA"], ["dc", "Washington, DC"], ["tysons", "Tysons, VA"]];
const HOTELS = {
  reston: [{id: "hrtc", name: "Halden Reston Town Center", brand: "Halden", dist: "0.3 mi from 1900 Discovery Street", stars: 4},
    {id: "rsr", name: "Rowan Suites Reston", brand: "Rowan", dist: "0.4 mi from 1900 Discovery Street", stars: 4},
    {id: "hda", name: "Halden Dulles Airport", brand: "Halden", dist: "8.9 mi from 1900 Discovery Street", stars: 3}],
  arlington: [{id: "hcc", name: "Halden Crystal City", brand: "Halden", dist: "Near Reagan National (DCA)", stars: 4}],
  dc: [{id: "hdt", name: "Halden Downtown DC", brand: "Halden", dist: "Downtown, near the courts", stars: 5}],
  tysons: [{id: "rtc", name: "Rowan Tysons Corner", brand: "Rowan", dist: "9 mi from Reston", stars: 4}]
};
const RATES = [["adv", "Advance Purchase", "Prepaid · non-refundable", 219], ["flex", "Flexible Rate", "Free cancellation until 4:00 PM on the day of arrival", 249]];
const ROOMS = [["king", "King room", 0], ["qq", "Two Queen beds", 0], ["suite", "King Suite", 140]];
const REQUESTS = [["high", "High floor"], ["awayElev", "Away from the elevators"], ["late", "Late checkout"], ["quiet", "Quiet room"], ["nearElev", "Close to the elevators"], ["connect", "Connecting rooms"], ["rollaway", "Rollaway bed"]];
const CAR_LOCS = [["DCA", "Washington Reagan National Airport (DCA)"], ["IAD", "Washington Dulles Airport (IAD)"], ["UNION", "Washington Union Station"], ["RESTON", "Reston Town Center"]];
const CLASSES = [["economy", "Economy", "Mitsubishi Mirage or similar", 48], ["compact", "Compact", "Nissan Versa or similar", 52], ["midsize", "Midsize", "Toyota Corolla or similar", 58],
  ["fullsize", "Full-size", "Toyota Camry or similar", 66], ["premium", "Premium", "Nissan Maxima or similar", 84], ["suv", "Standard SUV", "Ford Edge or similar", 92]];
const TIMES = (() => { const a = []; for(let h = 5; h <= 22; h++) for(const m of [0, 30]) a.push(`${pad(h)}:${pad(m)}`); return a; })();
const t12 = s => { if(!s) return ""; let [h, m] = s.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${h}:${pad(m)} ${ap}`; };
const mins = s => { if(!s) return NaN; const [h, m] = s.split(":").map(Number); return h * 60 + m; };

/* ---------- state (saved as it's typed) ---------- */
let B = null, loading = null, saveT = null;
function blank(){ return {trip: makeTrip(), tab: "air", air: {step: 0, type: "rt"}, hotel: {step: 0, rooms: "1"}, car: {step: 0, same: true}, result: null}; }
async function load(){
  if(B) return B;
  if(!loading) loading = (async () => { let s = null; try{ s = await storeGet(KEY); }catch(e){} B = s && typeof s === "object" && s.trip ? s : blank(); return B; })();
  return loading;
}
function save(){ clearTimeout(saveT); saveT = setTimeout(() => { try{ storeSet(KEY, B); }catch(e){} }, 400); }
const get = path => path.split(".").reduce((o, k) => o == null ? undefined : o[k], B);
function set(path, v){ const ks = path.split("."); let o = B; ks.slice(0, -1).forEach(k => { o = o[k] = o[k] || {}; }); o[ks[ks.length - 1]] = v; save(); }
const done = site => !!(B && B[site] && B[site].booked);
const locked = () => !!(B && B.result);

/* ---------- small form helpers ---------- */
const val = p => { const v = get(p); return v == null ? "" : v; };
const inp = (p, label, o = {}) => `<label class="bd-f${o.w ? " bd-" + o.w : ""}"><span>${label}${o.req ? " *" : ""}</span><input type="${o.type || "text"}" data-bd="${p}" value="${E(val(p))}"${o.ph ? ` placeholder="${E(o.ph)}"` : ""} autocomplete="off" spellcheck="false"${locked() ? " disabled" : ""}></label>`;
const sel = (p, label, opts, o = {}) => `<label class="bd-f${o.w ? " bd-" + o.w : ""}"><span>${label}${o.req ? " *" : ""}</span><select data-bd="${p}"${locked() ? " disabled" : ""}><option value="">${o.none || "Select"}</option>${opts.map(([v, t]) => `<option value="${E(v)}"${String(val(p)) === String(v) ? " selected" : ""}>${E(t)}</option>`).join("")}</select></label>`;
const chk = (p, label) => `<label class="bd-chk"><input type="checkbox" data-bd="${p}"${get(p) ? " checked" : ""}${locked() ? " disabled" : ""}> ${E(label)}</label>`;
const radio = (p, v, label, sub) => `<label class="bd-radio"><input type="radio" name="${p}" data-bd="${p}" value="${E(v)}"${val(p) === v ? " checked" : ""}${locked() ? " disabled" : ""}><span><b>${E(label)}</b>${sub ? `<small>${E(sub)}</small>` : ""}</span></label>`;
const cardSel = p => sel(p, "Pay with", CARDS, {req: true, none: "Choose a card"});
const nav = (site, back, next, nextLabel) => `<div class="bd-nav">${back ? `<button type="button" class="bd-btn bd-ghost" onclick="EAPABooking.step('${site}',-1)">← Back</button>` : "<span></span>"}
  ${next ? `<button type="button" class="bd-btn" onclick="EAPABooking.step('${site}',1)">${E(nextLabel || "Continue")} →</button>` : ""}</div>`;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const range = (a, b) => { const r = []; for(let i = a; i <= b; i++) r.push([String(i), String(i)]); return r; };
function conf(site){ const s = JSON.stringify(B[site]) + site; let h = 7; for(const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".split("").reduce((a, _, i) => i < 6 ? a + "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[(h >> (i * 5)) & 31] : a, ""); }

/* ---------- ✈ Meridian Air ---------- */
const AIR_STEPS = ["Search", "Flights", "Traveler", "Seats", "Extras", "Payment"];
function seatTaken(num, row, col){ if((row === 9 && col === "C") || (row === 11 && col === "D") || (row === 18 && col === "C")) return false;
  let h = 0; for(const c of num + row + col) h = (h * 33 + c.charCodeAt(0)) % 1000; return h % 10 < (row <= 12 && (col === "C" || col === "D") ? 8 : 5); }
function seatMap(leg){
  const a = B.air, num = a[leg + "Flight"], fare = a[leg + "Fare"];
  if(!num) return `<p class="bd-note">Choose this flight first.</p>`;
  if(fare === "basic") return `<p class="bd-note">Basic Economy: seats are assigned at check-in and can't be chosen.</p>`;
  const first = fare === "first", mine = a[leg + "Seat"];
  const cell = (row, col, cab) => { const id = row + col, taken = seatTaken(num, row, col), can = !taken && (cab === "F" ? first : !first) && !locked();
    return `<button type="button" class="bd-seat${taken ? " x" : ""}${mine === id ? " on" : ""}${col === "C" || col === "D" ? " aisle" : ""}" ${can ? `onclick="EAPABooking.seat('${leg}','${id}')"` : "disabled"} title="${id}${taken ? " · taken" : ""}">${taken ? "" : col}</button>`; };
  let h = `<div class="bd-plane"><div class="bd-cab">First</div>`;
  for(let r = 1; r <= 3; r++) h += `<div class="bd-row"><i>${r}</i>${cell(r, "A", "F")}${cell(r, "C", "F")}<span class="bd-aisle"></span>${cell(r, "D", "F")}${cell(r, "F", "F")}</div>`;
  h += `<div class="bd-cab">Main Cabin</div>`;
  for(let r = 7; r <= 24; r++) h += `<div class="bd-row"><i>${r}</i>${["A", "B", "C"].map(c => cell(r, c, "M")).join("")}<span class="bd-aisle"></span>${["D", "E", "F"].map(c => cell(r, c, "M")).join("")}</div>`;
  return h + `</div><p class="bd-seat-pick">Seat: <b>${mine ? E(mine) : "none chosen"}</b></p>`;
}
function flightList(leg, from, to, date){
  const list = flights(from, to);
  if(!list.length) return `<p class="bd-note">No Meridian Air flights between ${E(from || "?")} and ${E(to || "?")}. Check the airports you searched.</p>`;
  const a = B.air;
  return `<table class="bd-ft"><thead><tr><th>Flight</th><th>Depart</th><th>Arrive</th><th>Stops</th>${FARES.map(f => `<th>${f[1]}<small>${f[2]}</small></th>`).join("")}</tr></thead><tbody>
    ${list.map(f => `<tr><td><b>${E(f.num)}</b></td><td>${t12(f.dep)}</td><td>${t12(f.arr)}</td><td>${f.stops ? `1 stop<small>${E(f.via)}</small>` : "Nonstop"}</td>
      ${FARES.map(([k]) => { const on = a[leg + "Flight"] === f.num && a[leg + "Fare"] === k;
        return `<td><button type="button" class="bd-fare${on ? " on" : ""}" ${locked() ? "disabled" : `onclick="EAPABooking.fare('${leg}','${f.num}','${k}','${f.dep}','${f.arr}',${f.stops},${f.price[k]})"`}>$${f.price[k]}</button></td>`; }).join("")}</tr>`).join("")}
    </tbody></table><p class="bd-sub">${E(longDate(date))} · ${E(from)} → ${E(to)}</p>`;
}
function airHtml(){
  const a = B.air, s = a.step || 0;
  if(a.booked) return doneHtml("air", "✈", `Meridian Air · ${E(a.from)} ⇄ ${E(a.to)}`, [`Out ${E(longDate(a.outDate))}: ${E(a.outFlight || "")} ${t12(a.outDep)} · seat ${E(a.outSeat || "at check-in")}`,
    a.type === "rt" ? `Back ${E(longDate(a.backDate))}: ${E(a.backFlight || "")} ${t12(a.backDep)} · seat ${E(a.backSeat || "at check-in")}` : "One way", `Traveler: ${E([a.first, a.middle, a.last].filter(Boolean).join(" "))}`]);
  const steps = `<ol class="bd-steps">${AIR_STEPS.map((x, i) => `<li class="${i === s ? "on" : i < s ? "ok" : ""}">${x}</li>`).join("")}</ol>`;
  let body = "";
  if(s === 0) body = `<div class="bd-radios">${radio("air.type", "rt", "Round trip")}${radio("air.type", "ow", "One way")}</div>
    <div class="bd-grid">${sel("air.from", "From", AIRPORTS, {req: true})}${sel("air.to", "To", AIRPORTS, {req: true})}
    ${inp("air.outDate", "Depart", {type: "date", req: true})}${a.type === "ow" ? "" : inp("air.backDate", "Return", {type: "date", req: true})}
    ${sel("air.pax", "Passengers", [["1", "1 adult"], ["2", "2 adults"]], {req: true})}</div>` + nav("air", false, true, "Find flights");
  if(s === 1) body = `<h4 class="bd-h4">Departing flight</h4>${flightList("out", a.from, a.to, a.outDate)}${a.type === "rt" ? `<h4 class="bd-h4">Return flight</h4>${flightList("back", a.to, a.from, a.backDate)}` : ""}` + nav("air", true, true);
  if(s === 2) body = `<p class="bd-sub">Enter the traveler's name exactly as it appears on the ID he'll travel with.</p>
    <div class="bd-grid">${inp("air.first", "First name", {req: true})}${inp("air.middle", "Middle name")}${inp("air.last", "Last name", {req: true})}
    <div class="bd-f bd-wide"><span>Date of birth *</span><div class="bd-dob">${sel("air.dobM", "Month", MONTHS.map((m, i) => [String(i + 1), m]))}${sel("air.dobD", "Day", range(1, 31))}${sel("air.dobY", "Year", range(1930, 2008).reverse())}</div></div>
    ${sel("air.gender", "Gender (as on ID)", [["M", "Male"], ["F", "Female"], ["X", "Unspecified (X)"], ["U", "Undisclosed"]], {req: true})}
    ${sel("air.program", "Frequent flyer program", [["skypass", "Meridian Air SkyPass"], ["northbound", "Northbound Rewards"]], {none: "None"})}${inp("air.ffn", "Frequent flyer number")}
    ${inp("air.ktn", "Known Traveler Number", {ph: "TSA PreCheck / Global Entry"})}${inp("air.redress", "Redress number", {ph: "Optional"})}
    ${inp("air.phone", "Mobile phone", {req: true})}${inp("air.email", "Email", {req: true, type: "email"})}</div>` + nav("air", true, true);
  if(s === 3) body = `<div class="bd-seats"><div><h4 class="bd-h4">Departing · ${E(a.outFlight || "")}</h4>${seatMap("out")}</div>${a.type === "rt" ? `<div><h4 class="bd-h4">Return · ${E(a.backFlight || "")}</h4>${seatMap("back")}</div>` : ""}</div>
    <p class="bd-legend"><span class="bd-seat aisle"></span> aisle <span class="bd-seat"></span> window / middle <span class="bd-seat x"></span> taken</p>` + nav("air", true, true);
  const MEALS = [["none", "No meal preference"], ["paleo", "Paleo (no grains, dairy or refined sugar)"], ["veg", "Vegetarian"], ["gf", "Gluten-free"], ["lowfat", "Low-fat"]];
  if(s === 4) body = `<div class="bd-grid">${sel("air.outMeal", "Meal · departing flight", MEALS)}${a.type === "rt" ? sel("air.backMeal", "Meal · return flight", MEALS) : ""}
    ${sel("air.bags", "Checked bags", [["0", "None"], ["1", "1 bag"], ["2", "2 bags"]])}</div>
    ${chk("air.insure", "Add trip insurance ($29)")}` + nav("air", true, true);
  if(s === 5) body = `<div class="bd-grid">${cardSel("air.card")}${inp("air.ref", "Trip / cost reference", {ph: "Shown on the firm's statement"})}</div>
    ${chk("air.agree", "I've read the fare rules")}` + `<div class="bd-nav"><button type="button" class="bd-btn bd-ghost" onclick="EAPABooking.step('air',-1)">← Back</button><button type="button" class="bd-btn bd-buy" onclick="EAPABooking.book('air')">Purchase</button></div>`;
  return steps + `<div class="bd-body">${body}</div>`;
}

/* ---------- 🏨 Halden Hotels ---------- */
const HOTEL_STEPS = ["Search", "Hotel & rate", "Guest", "Requests", "Payment"];
function hotelHtml(){
  const h = B.hotel, s = h.step || 0;
  if(h.booked){ const ho = (HOTELS[h.city] || []).find(x => x.id === h.hotel) || {};
    return doneHtml("hotel", "🏨", E(ho.name || "Hotel"), [`${E(longDate(h.inDate))} → ${E(longDate(h.outDate))}`, `${E((ROOMS.find(r => r[0] === h.room) || [])[1] || "")} · ${E((RATES.find(r => r[0] === h.rate) || [])[1] || "")}`, `Guest: ${E([h.first, h.last].filter(Boolean).join(" "))}`]); }
  const steps = `<ol class="bd-steps">${HOTEL_STEPS.map((x, i) => `<li class="${i === s ? "on" : i < s ? "ok" : ""}">${x}</li>`).join("")}</ol>`;
  let body = "";
  if(s === 0) body = `<div class="bd-grid">${sel("hotel.city", "Destination", HOTEL_CITIES, {req: true})}${inp("hotel.inDate", "Check in", {type: "date", req: true})}${inp("hotel.outDate", "Check out", {type: "date", req: true})}
    ${sel("hotel.rooms", "Rooms", [["1", "1 room"], ["2", "2 rooms"]])}${sel("hotel.guests", "Guests", [["1", "1 adult"], ["2", "2 adults"]], {req: true})}</div>` + nav("hotel", false, true, "Find hotels");
  if(s === 1){ const list = HOTELS[h.city] || [];
    body = list.map(ho => `<div class="bd-hotel${h.hotel === ho.id ? " on" : ""}"><div class="bd-hotel-h"><b>${E(ho.name)}</b><span>${"★".repeat(ho.stars)}</span><small>${E(ho.dist)}</small></div>
      <div class="bd-rates">${RATES.map(([k, n, d, p]) => `<button type="button" class="bd-rate${h.hotel === ho.id && h.rate === k ? " on" : ""}" ${locked() ? "disabled" : `onclick="EAPABooking.rate('${ho.id}','${k}')"`}><b>${E(n)}</b><small>${E(d)}</small><em>$${p + (ho.brand === "Rowan" ? 10 : 0) - (ho.id === "hda" ? 40 : 0)} / night</em></button>`).join("")}</div></div>`).join("")
      + `<div class="bd-grid">${sel("hotel.room", "Room type", ROOMS.map(([k, n, x]) => [k, n + (x ? ` (+$${x} / night)` : "")]), {req: true})}</div>` + nav("hotel", true, true); }
  if(s === 2) body = `<div class="bd-grid">${inp("hotel.first", "First name", {req: true})}${inp("hotel.last", "Last name", {req: true})}${inp("hotel.honors", "Halden Honors number")}
    ${inp("hotel.email", "Email", {req: true, type: "email"})}${inp("hotel.phone", "Phone", {req: true})}${sel("hotel.arrive", "Expected arrival", TIMES.map(t => [t, t12(t)]))}</div>` + nav("hotel", true, true);
  if(s === 3) body = `<p class="bd-sub">Requests are passed to the hotel; they're not guaranteed.</p><div class="bd-checks">${REQUESTS.map(([k, n]) => chk("hotel.req." + k, n)).join("")}</div>
    ${inp("hotel.note", "Note to the hotel", {w: "wide", ph: "Optional"})}` + nav("hotel", true, true);
  if(s === 4) body = `<div class="bd-grid">${cardSel("hotel.card")}${inp("hotel.ref", "Billing reference", {ph: "Optional"})}</div>`
    + `<div class="bd-nav"><button type="button" class="bd-btn bd-ghost" onclick="EAPABooking.step('hotel',-1)">← Back</button><button type="button" class="bd-btn bd-buy" onclick="EAPABooking.book('hotel')">Book the room</button></div>`;
  return steps + `<div class="bd-body">${body}</div>`;
}

/* ---------- 🚗 Crestline Car Rental ---------- */
const CAR_STEPS = ["Locations & times", "Vehicle", "Driver", "Protection & fuel", "Payment"];
function carHtml(){
  const c = B.car, s = c.step || 0;
  if(c.booked){ const k = CLASSES.find(x => x[0] === c.cls) || [];
    return doneHtml("car", "🚗", `Crestline · ${E(k[1] || "")}`, [`Pick up ${E((CAR_LOCS.find(x => x[0] === c.pick) || [])[1] || "")}: ${E(longDate(c.pickDate))} ${t12(c.pickTime)}`, `Return ${E(longDate(c.retDate))} ${t12(c.retTime)}`, `Driver: ${E([c.first, c.last].filter(Boolean).join(" "))}`]); }
  const steps = `<ol class="bd-steps">${CAR_STEPS.map((x, i) => `<li class="${i === s ? "on" : i < s ? "ok" : ""}">${x}</li>`).join("")}</ol>`;
  let body = "";
  if(s === 0) body = `<div class="bd-grid">${sel("car.pick", "Pick-up location", CAR_LOCS, {req: true, w: "wide"})}</div>${chk("car.same", "Return to the same location")}
    ${c.same ? "" : `<div class="bd-grid">${sel("car.drop", "Return location", CAR_LOCS, {w: "wide"})}</div>`}
    <div class="bd-grid">${inp("car.pickDate", "Pick-up date", {type: "date", req: true})}${sel("car.pickTime", "Pick-up time", TIMES.map(t => [t, t12(t)]), {req: true})}
    ${inp("car.retDate", "Return date", {type: "date", req: true})}${sel("car.retTime", "Return time", TIMES.map(t => [t, t12(t)]), {req: true})}</div>` + nav("car", false, true, "Show cars");
  if(s === 1) body = `<div class="bd-cars">${CLASSES.map(([k, n, m, p]) => `<button type="button" class="bd-car${c.cls === k ? " on" : ""}" ${locked() ? "disabled" : `onclick="EAPABooking.cls('${k}')"`}><b>${E(n)}</b><small>${E(m)}</small><em>$${p} / day</em></button>`).join("")}</div>` + nav("car", true, true);
  if(s === 2) body = `<div class="bd-grid">${inp("car.first", "Driver first name", {req: true})}${inp("car.last", "Driver last name", {req: true})}${inp("car.express", "Crestline Express number")}
    ${inp("car.phone", "Mobile phone", {req: true})}</div>${chk("car.age", "The driver is 25 or older")}` + nav("car", true, true);
  if(s === 3) body = `<div class="bd-prot"><b>Collision damage waiver</b> ($32.99 / day): covers damage to the rental car.<div class="bd-radios">${radio("car.cdw", "accept", "Accept")}${radio("car.cdw", "decline", "Decline", "I'm covered another way")}</div></div>
    <div class="bd-prot"><b>Supplemental liability</b> ($17.99 / day).<div class="bd-radios">${radio("car.sli", "accept", "Accept")}${radio("car.sli", "decline", "Decline")}</div></div>
    <div class="bd-prot"><b>Fuel</b><div class="bd-radios">${radio("car.fuel", "prepay", "Prepay a full tank", "$71.40, return it at any level")}${radio("car.fuel", "full", "I'll return it full")}</div></div>` + nav("car", true, true);
  if(s === 4) body = `<div class="bd-grid">${cardSel("car.card")}${inp("car.ref", "Billing reference", {ph: "Optional"})}</div>`
    + `<div class="bd-nav"><button type="button" class="bd-btn bd-ghost" onclick="EAPABooking.step('car',-1)">← Back</button><button type="button" class="bd-btn bd-buy" onclick="EAPABooking.book('car')">Reserve the car</button></div>`;
  return steps + `<div class="bd-body">${body}</div>`;
}
function doneHtml(site, ic, title, lines){
  return `<div class="bd-done"><div class="bd-done-ic">${ic}</div><div><p class="bd-done-k">✓ Booked · confirmation <b>${E(B[site].conf || "")}</b></p><h4>${title}</h4>${lines.map(l => `<p>${l}</p>`).join("")}
    ${locked() ? "" : `<button type="button" class="bd-btn bd-ghost" onclick="EAPABooking.change('${site}')">Change this booking</button>`}</div></div>`;
}

/* ---------- moving through a site ---------- */
const NEED = {
  air: [["air.from", "air.to", "air.outDate", "air.pax"], ["air.outFlight"], ["air.first", "air.last", "air.dobM", "air.dobD", "air.dobY", "air.gender", "air.phone", "air.email"], [], [], ["air.card"]],
  hotel: [["hotel.city", "hotel.inDate", "hotel.outDate", "hotel.guests"], ["hotel.hotel", "hotel.rate", "hotel.room"], ["hotel.first", "hotel.last", "hotel.email", "hotel.phone"], [], ["hotel.card"]],
  car: [["car.pick", "car.pickDate", "car.pickTime", "car.retDate", "car.retTime"], ["car.cls"], ["car.first", "car.last", "car.phone"], ["car.cdw", "car.fuel"], ["car.card"]]
};
function missing(site, s){
  const n = (NEED[site][s] || []).filter(p => !get(p));
  if(site === "air" && s === 0 && B.air.type !== "ow" && !B.air.backDate) n.push("air.backDate");
  if(site === "air" && s === 1 && B.air.type !== "ow" && !B.air.backFlight) n.push("air.backFlight");
  if(site === "car" && s === 2 && !B.car.age) n.push("car.age");
  if(site === "air" && s === 5 && !B.air.agree) n.push("air.agree");
  return n;
}
function step(site, d){
  if(locked()) return;
  const x = B[site], s = x.step || 0;
  if(d > 0){ const m = missing(site, s); if(m.length){ toast("Fill in every required field (*) and make every choice on this page first."); return; } }
  x.step = Math.max(0, s + d); save(); draw();
}
function book(site){
  if(locked()) return;
  const x = B[site]; if(missing(site, x.step || 0).length){ toast("Fill in every required field (*) first."); return; }
  x.booked = true; x.conf = conf(site); x.at = new Date().toISOString(); save(); draw();
}
function change(site){ if(locked()) return; B[site].booked = false; B[site].step = 0; save(); draw(); }
function fare(leg, num, k, dep, arr, stops, price){ if(locked()) return; Object.assign(B.air, {[leg + "Flight"]: num, [leg + "Fare"]: k, [leg + "Dep"]: dep, [leg + "Arr"]: arr, [leg + "Stops"]: stops, [leg + "Price"]: price, [leg + "Seat"]: ""}); save(); draw(); }
function seat(leg, id){ if(locked()) return; B.air[leg + "Seat"] = id; save(); draw(); }
function rate(id, k){ if(locked()) return; B.hotel.hotel = id; B.hotel.rate = k; save(); draw(); }
function cls(k){ if(locked()) return; B.car.cls = k; save(); draw(); }
function tab(t){ B.tab = t; save(); draw(); }

/* ---------- grading: every detail, against his request and his profile ---------- */
const norm = v => String(v == null ? "" : v).toUpperCase().replace(/[^A-Z0-9]/g, "");
const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
function grade(){
  const t = B.trip, a = B.air, h = B.hotel, c = B.car, R = [];
  const add = (g, w, ok, good, bad) => R.push({g, w, ok: !!ok, msg: ok ? good : bad});
  const aisleFront = s => /^(7|8|9|10|11|12)[CD]$/.test(String(s || ""));
  // ✈ the flights
  add("Flight", 4, a.from === "LGA" && a.to === "DCA" && a.type === "rt", "LaGuardia to Reagan National, round trip.", "The airports or trip type don't match his profile and request.");
  add("Flight", 6, a.outDate === t.out && a.outFlight === "MA 2105", "The outbound flight meets every condition in his email.", "The outbound flight breaks a condition in his email (date, departure time, landing time or nonstop).");
  add("Flight", 6, a.backDate === t.back && a.backFlight === "MA 2128", "The return is the latest flight that lands by 7:00 PM.", "The return flight isn't the one his email describes (the latest that lands at LaGuardia by 7:00 PM, after 2:00 PM).");
  add("Flight", 3, ["main", "flex"].includes(a.outFare) && ["main", "flex"].includes(a.backFare), "A fare he can change, with seat selection.", "A fare doesn't fit: he asked for nothing he can't change, and it's economy for this trip.");
  add("Traveler", 6, same(a.first, P.first) && same(a.middle, P.middle) && same(a.last, P.last), "Name entered exactly as on his passport.", "The traveler's name isn't exactly as on his passport.");
  add("Traveler", 4, +a.dobM === P.dob.m && +a.dobD === P.dob.d && +a.dobY === P.dob.y && a.gender === P.gender, "Date of birth and gender match his ID.", "The date of birth or gender doesn't match his ID.");
  add("Traveler", 6, a.program === "skypass" && norm(a.ffn) === P.skypass, "His current SkyPass number is on the booking.", a.program === "skypass" && norm(a.ffn) === P.skypassOld ? "The SkyPass number is the closed account from his profile, not the current one." : "The frequent flyer program or number doesn't match his current SkyPass account.");
  add("Traveler", 6, norm(a.ktn) === P.ktn, "Known Traveler Number entered correctly: PreCheck will print.", "The Known Traveler Number is missing or wrong: PreCheck won't print on his boarding pass.");
  add("Traveler", 2, norm(a.phone) === norm(P.phone) && same(a.email, P.email), "His own mobile and email for flight alerts.", "The mobile or email isn't his, so flight alerts won't reach him.");
  add("Seats & meal", 5, aisleFront(a.outSeat) && aisleFront(a.backSeat), "Aisle seats near the front on both flights.", "A seat isn't an aisle near the front of the cabin (both flights).");
  add("Seats & meal", 2, a.outMeal === "paleo" && a.backMeal === "paleo", "Paleo meal pre-ordered on both flights.", "The meal isn't pre-ordered as he prefers on both flights.");
  add("Payment", 3, a.card === "amex4417", "Flights on the firm's Amex.", "The flights aren't on the card his profile says to use for firm travel.");
  add("Payment", 2, norm(a.ref).includes(norm(P.matter)), "Flights billed to matter 26-0418.", "The flight booking doesn't carry the matter number he gave.");
  // 🏨 the hotel
  add("Hotel", 4, h.city === "reston" && h.hotel === "hrtc", "His program's hotel next to the client's office.", "The hotel isn't the one his request and profile point to.");
  add("Hotel", 4, h.inDate === t.out && h.outDate === t.back, "Checks in Tuesday, out Wednesday: one night.", "The hotel dates don't match his one night.");
  add("Hotel", 3, h.rate === "flex" && h.room === "king", "Flexible, refundable rate in a standard king.", "The rate or room doesn't fit: plans could move, and his policy caps the nightly rate.");
  add("Hotel", 2, same(h.first, P.first) && same(h.last, P.last), "Booked in his name.", "The guest name isn't his.");
  add("Hotel", 5, norm(h.honors) === P.halden, "Halden Honors number entered correctly.", "The Halden Honors number is missing or wrong.");
  const rq = h.req || {};
  add("Hotel", 4, rq.high && rq.awayElev && rq.late && !rq.nearElev, "Room requests match his preferences.", "The room requests don't match his preferences (or ask for the opposite).");
  add("Hotel", 2, h.card === "amex4417", "Room guaranteed on the firm's Amex.", "The room isn't on the card his profile says to use for firm travel.");
  // 🚗 the car
  const pick = mins(c.pickTime), ret = mins(c.retTime);
  add("Car", 4, c.pick === "DCA" && c.same !== false && c.pickDate === t.out && pick >= mins("09:30") && pick <= mins("10:30"), "Picked up at DCA right after he lands.", "The pick-up place, date or time doesn't fit his arrival.");
  add("Car", 4, c.retDate === t.back && ret >= mins("14:30") && ret <= mins("15:30") && (c.same !== false || c.drop === "DCA"), "Returned at DCA an hour before his flight.", "The return date, time or place doesn't leave him an hour before his flight (and after his 2:00 PM finish).");
  add("Car", 3, c.cls === "fullsize", "A full-size sedan, as he prefers.", "The vehicle class isn't the one his profile asks for.");
  add("Car", 2, same(c.first, P.first) && same(c.last, P.last), "He's the named driver.", "The driver's name isn't his.");
  add("Car", 5, norm(c.express) === P.crestline, "Crestline Express number entered: he skips the counter.", "The Crestline Express number is missing or wrong.");
  add("Car", 3, c.cdw === "decline" && c.fuel === "full", "Waiver and prepaid fuel declined, as his profile says.", "The protection or fuel choice goes against his profile.");
  add("Car", 2, c.card === "amex4417", "The car on the firm's Amex (which is what covers the waiver).", "The car isn't on the firm's Amex, so declining the waiver leaves it uncovered.");
  const tot = R.reduce((s, r) => s + r.w, 0), got = R.reduce((s, r) => s + (r.ok ? r.w : 0), 0);
  return {score: Math.round(got / tot * 100), items: R, at: new Date().toISOString()};
}
async function submit(){
  if(locked()) return;
  if(!done("air") || !done("hotel") || !done("car")){ toast("Book all three first: the flights, the hotel and the car."); return; }
  if(typeof useLabAttempt === "function" && !(await useLabAttempt(DAY, ACTION))) return;
  const r = grade(); B.result = r; try{ await storeSet(KEY, B); }catch(e){}
  try{ await bumpPracticeProgress(TOOL, r.score); }catch(e){}
  try{
    const ok = r.items.filter(x => x.ok), bad = r.items.filter(x => !x.ok);
    if(typeof logWork === "function") logWork({kind: "lab", dayId: DAY, toolId: TOOL, label: "Booking Desk — Elias's D.C. trip (flight, hotel, car)", score: r.score,
      tier: typeof gradeTierFor === "function" ? gradeTierFor(r.score) : "", strengths: ok.slice(0, 3).map(x => x.msg), gaps: bad.slice(0, 3).map(x => x.msg),
      growth: bad.length ? ["Check every field against the travel profile and the request before you book: the numbers, the name, the times, the card."] : [],
      excerpt: `${bad.length} of ${r.items.length} details wrong`});
  }catch(e){}
  if(r.score >= 85 && typeof burstConfetti === "function") try{ burstConfetti(); }catch(e){}
  draw();
}
function resultHtml(){
  const r = B.result; if(!r) return "";
  const pass = r.score >= 70, groups = [...new Set(r.items.map(x => x.g))];
  return `<div class="bd-result ${pass ? "pass" : "fail"}"><div class="bd-res-h"><b>${r.score}%</b><span>${pass ? "Pass" : "Not yet"} · ${r.items.filter(x => x.ok).length} of ${r.items.length} details right</span></div>
    <p class="bd-res-p">Every detail of the three bookings, checked against Elias's request and his travel profile. One try: this result is final.</p>
    ${groups.map(g => `<div class="bd-res-g"><h5>${E(g)}</h5><ul>${r.items.filter(x => x.g === g).map(x => `<li class="${x.ok ? "ok" : "no"}"><span>${x.ok ? "✓" : "✗"}</span>${E(x.msg)}</li>`).join("")}</ul></div>`).join("")}</div>`;
}

/* ---------- the activity ---------- */
const SITES = [["air", "✈", "Meridian Air", "meridianair.example/book"], ["hotel", "🏨", "Halden Hotels", "haldenhotels.example/reserve"], ["car", "🚗", "Crestline Car Rental", "crestline.example/reservations"]];
function inner(){
  const t = B.trip, cur = SITES.find(x => x[0] === B.tab) || SITES[0];
  const body = cur[0] === "air" ? airHtml() : cur[0] === "hotel" ? hotelHtml() : carHtml();
  const all = SITES.every(x => done(x[0]));
  return `${resultHtml()}${requestHtml(t)}
    <div class="bd-layout">${vaultHtml()}
      <div class="bd-browser"><div class="bd-tabs" role="tablist">${SITES.map(([k, ic, n]) => `<button type="button" role="tab" class="bd-tab${k === cur[0] ? " on" : ""}" onclick="EAPABooking.tab('${k}')">${ic} ${n}<span class="bd-st${done(k) ? " ok" : ""}">${done(k) ? "✓ Booked" : "Not booked"}</span></button>`).join("")}</div>
        <div class="bd-url"><span>🔒</span>${E(cur[3])}</div>
        <div class="bd-site bd-site-${cur[0]}"><div class="bd-brand">${cur[1]} ${cur[2]}</div>${body}</div></div></div>
    ${locked() ? "" : `<div class="bd-submit"><p>${all ? "All three are booked. Check them against his email and profile once more: one try." : `Book all three, then send them to Elias. ${SITES.filter(x => !done(x[0])).map(x => x[2]).join(", ")} still to book.`}</p>
      <button type="button" class="bd-btn bd-buy" ${all ? "" : "disabled"} onclick="EAPABooking.submit()">Send all three bookings to Elias</button></div>`}`;
}
function draw(){ const el = document.getElementById("bdRoot"); if(el && B) el.innerHTML = inner(); }
function partHtml(){
  if(!B) load().then(draw);
  return `<h3 class="bd-title">✈🏨🚗 Booking Desk</h3>
    <p class="bd-lead">Book Elias's D.C. trip on the airline, hotel and car rental sites, with every detail from his <b>🔐 Travel Profile</b>. It's graded on attention to detail: each name, number, date, time and choice is checked.</p>
    <div class="bd-app" id="bdRoot">${B ? inner() : `<p class="bd-note">Opening the booking sites…</p>`}</div>`;
}
// the field a trainee types in is saved as it's typed (no redraw, so the cursor stays put); a choice redraws its site
document.addEventListener("input", ev => { const el = ev.target; if(!el || !el.dataset || !el.dataset.bd || !B || locked()) return;
  if(el.type === "checkbox" || el.type === "radio" || el.tagName === "SELECT") return; set(el.dataset.bd, el.value); });
document.addEventListener("change", ev => { const el = ev.target; if(!el || !el.dataset || !el.dataset.bd || !B || locked()) return;
  if(el.type === "checkbox") set(el.dataset.bd, el.checked); else if(el.type === "radio"){ if(el.checked) set(el.dataset.bd, el.value); } else set(el.dataset.bd, el.value);
  if(el.type !== "text" && el.type !== "email") draw(); });
// no copying out of the vault: read it, type it
document.addEventListener("copy", ev => { if(ev.target && ev.target.closest && ev.target.closest(".bd-vault")) ev.preventDefault(); }, true);

// the activity, right after Travel & the Trip That Breaks in Day 3's lab
const __wiz = renderToolWizard;
renderToolWizard = window.renderToolWizard = function(dayId, parts){
  if(state.view === "tool" && state.toolId === TOOL && Array.isArray(parts) && !parts.some(p => p && p.label === LABEL)){
    const i = parts.findIndex(p => p && p.label === "Travel & the Trip That Breaks");
    parts = parts.slice(); parts.splice(i >= 0 ? i + 1 : parts.length, 0, {label: LABEL, html: partHtml()});
  }
  return __wiz.call(this, dayId, parts);
};
window.EAPABooking = {step, book, change, fare, seat, rate, cls, tab, submit, grade, load, get state(){ return B; }, set state(v){ B = v; }, PROFILE: P, makeTrip, draw};

const st = document.createElement("style"); st.id = "eapa-booking-desk"; st.textContent = `
.bd-title{margin:0 0 4px;font:800 24px 'Poppins','Inter',sans-serif;color:#1E2340;} .bd-lead{margin:0 0 12px;font:600 16px/1.5 'Inter',sans-serif;color:#37394A;}
.bd-app{font-family:'Inter',Arial,sans-serif;color:#1E2340;}
.bd-req{background:#fff;border:1px solid #D9DEEA;border-left:5px solid #DB8437;border-radius:10px;padding:12px 16px;margin-bottom:14px;}
.bd-req-h{display:flex;flex-wrap:wrap;gap:10px;align-items:baseline;margin-bottom:6px;font-size:15px;} .bd-req-h span{color:#5A6078;font-weight:700;}
.bd-req p{margin:4px 0;font:600 16px/1.5 'Inter',sans-serif;}
.bd-layout{display:grid;grid-template-columns:300px minmax(0,1fr);gap:14px;align-items:start;}
@media(max-width:1100px){.bd-layout{grid-template-columns:1fr;}}
.bd-vault{position:sticky;top:76px;background:#141A33;color:#E8EBF6;border-radius:12px;padding:12px 14px;user-select:none;-webkit-user-select:none;font-size:14px;max-height:calc(100vh - 96px);overflow:auto;}
.bd-v-h{font:800 17px 'Inter',sans-serif;color:#fff;margin-bottom:6px;} .bd-v-h small{display:block;font:700 12px 'Inter',sans-serif;color:#9AA3C7;}
.bd-v-sec{margin:10px 0 4px;font:800 12px 'Inter',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#F0A868;}
.bd-v-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 8px;padding:5px 0;border-bottom:1px solid #2A3256;} .bd-v-row span{color:#B9C0DC;font-weight:600;}
.bd-v-row b{font:800 15px 'IBM Plex Mono',ui-monospace,monospace;color:#fff;text-align:right;letter-spacing:.02em;} .bd-v-row em{flex-basis:100%;font-style:normal;font-size:12px;font-weight:700;color:#F0A868;text-align:right;}
.bd-v-pref{margin:0;padding-left:16px;font-weight:600;line-height:1.45;} .bd-vault .bd-v-pref li{margin:3px 0;color:#E8EBF6 !important;font:600 13.5px/1.45 'Inter',sans-serif !important;}
.bd-browser{background:#fff;border:1px solid #C9CFDD;border-radius:12px;overflow:hidden;box-shadow:0 12px 30px -18px rgba(20,26,51,.5);}
.bd-tabs{display:flex;background:#E4E8F1;padding:6px 6px 0;gap:4px;overflow-x:auto;}
.bd-tab{flex:1;min-width:170px;display:flex;flex-direction:column;align-items:flex-start;gap:2px;border:0;border-radius:9px 9px 0 0;background:#D3D9E6;padding:8px 12px;font:800 15px 'Inter',sans-serif;color:#1E2340;cursor:pointer;text-align:left;}
.bd-tab.on{background:#fff;} .bd-st{font:700 12px 'Inter',sans-serif;color:#8A5A12;} .bd-st.ok{color:#1F7A3E;}
.bd-url{display:flex;gap:8px;align-items:center;padding:7px 12px;background:#fff;border-bottom:1px solid #E1E5EE;font:600 14px 'IBM Plex Mono',monospace;color:#4A5070;}
.bd-site{padding:0 0 14px;} .bd-brand{padding:12px 16px;font:900 20px 'Poppins','Inter',sans-serif;color:#fff;}
.bd-site-air .bd-brand{background:linear-gradient(90deg,#0B3A6E,#1663B5);} .bd-site-hotel .bd-brand{background:linear-gradient(90deg,#3B2A4F,#6A4A8C);} .bd-site-car .bd-brand{background:linear-gradient(90deg,#0F5132,#1E8A57);}
.bd-steps{display:flex;flex-wrap:wrap;gap:6px;list-style:none;margin:0;padding:10px 16px;background:#F5F7FB;border-bottom:1px solid #E6E9F0;counter-reset:s;}
.bd-steps li{counter-increment:s;font:700 13.5px 'Inter',sans-serif;color:#6B7190;padding:4px 10px;border-radius:999px;background:#fff;border:1px solid #DDE2EC;}
.bd-steps li::before{content:counter(s) ". ";} .bd-steps li.on{background:#1E2340;color:#fff !important;border-color:#1E2340;} .bd-steps li.ok{color:#1F7A3E;border-color:#A7D8B8;}
.bd-body{padding:12px 16px;} .bd-sub{margin:0 0 10px;font:600 15px 'Inter',sans-serif;color:#4A5070;} .bd-note{font:700 15px 'Inter',sans-serif;color:#6B5010;background:#FFF7E6;border-radius:8px;padding:8px 10px;}
.bd-h4{margin:12px 0 6px;font:800 17px 'Inter',sans-serif;}
.bd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px 12px;margin-bottom:10px;}
.bd-f{display:flex;flex-direction:column;gap:4px;font:700 14px 'Inter',sans-serif;color:#2B3147;} .bd-f.bd-wide{grid-column:1/-1;}
.bd-f input,.bd-f select{font:700 16px 'Inter',sans-serif;padding:9px 10px;border:1.5px solid #B9C1D3;border-radius:8px;background:#fff;color:#1E2340;}
.bd-f input:focus,.bd-f select:focus{outline:2px solid #1663B5;border-color:#1663B5;}
.bd-dob{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:8px;} .bd-dob .bd-f > span{display:none;}
.bd-chk{display:flex;align-items:center;gap:8px;font:700 15px 'Inter',sans-serif;margin:6px 0;cursor:pointer;} .bd-chk input{width:18px;height:18px;}
.bd-checks{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:2px 12px;margin-bottom:8px;}
.bd-radios{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px;} .bd-radio{display:flex;gap:8px;align-items:flex-start;border:1.5px solid #C9CFDD;border-radius:9px;padding:8px 12px;cursor:pointer;font:700 15px 'Inter',sans-serif;}
.bd-radio small{display:block;font-weight:600;color:#5A6078;font-size:13px;} .bd-radio input{margin-top:3px;}
.bd-nav{display:flex;justify-content:space-between;gap:10px;margin-top:12px;}
.bd-btn{font:800 15px 'Inter',sans-serif;padding:10px 18px;border:0;border-radius:9px;background:#1E2340;color:#fff;cursor:pointer;} .bd-btn:disabled{opacity:.45;cursor:not-allowed;}
.bd-ghost{background:#EEF1F7;color:#1E2340;} .bd-buy{background:#DB8437;}
.bd-ft{width:100%;border-collapse:collapse;font:700 14.5px 'Inter',sans-serif;} .bd-ft th{background:#EEF2F9;text-align:left;padding:7px 8px;font-size:13.5px;border-bottom:2px solid #C9D3E6;}
.bd-ft th small,.bd-ft td small{display:block;font-weight:600;font-size:12px;color:#5A6078;} .bd-ft td{padding:7px 8px;border-bottom:1px solid #E6E9F0;vertical-align:middle;} .bd-ft td:nth-child(-n+4){white-space:nowrap;} .bd-ft td:nth-child(4) small{white-space:normal;}
.bd-fare{font:800 15px 'Inter',sans-serif;padding:7px 10px;border:1.5px solid #B9C9E4;border-radius:8px;background:#fff;color:#0B3A6E;cursor:pointer;min-width:72px;} .bd-fare.on{background:#1663B5;color:#fff;border-color:#1663B5;}
.bd-seats{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;}
.bd-plane{display:inline-flex;flex-direction:column;gap:3px;padding:10px 12px;border:2px solid #C9D3E6;border-radius:40px 40px 14px 14px;background:#FAFBFE;}
.bd-cab{font:800 12px 'Inter',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#5A6078;margin:4px 0 2px;text-align:center;}
.bd-row{display:flex;align-items:center;gap:3px;} .bd-row i{width:22px;font:700 12px 'Inter',sans-serif;font-style:normal;color:#6B7190;text-align:right;margin-right:4px;}
.bd-aisle{width:14px;} .bd-seat{width:24px;height:24px;border-radius:6px 6px 3px 3px;border:1.5px solid #9DB3D6;background:#E9F0FB;font:800 10px 'Inter',sans-serif;color:#4A6BA0;cursor:pointer;padding:0;display:inline-block;vertical-align:middle;}
.bd-seat.aisle{background:#D9F2E3;border-color:#7CC49A;color:#1F7A3E;} .bd-seat.x{background:#D5D8E0;border-color:#C2C6D0;cursor:not-allowed;} .bd-seat.on{background:#DB8437;border-color:#B5651F;color:#fff;}
.bd-seat:disabled:not(.x){opacity:.5;cursor:not-allowed;} .bd-seat-pick{font:700 15px 'Inter',sans-serif;margin:8px 0 0;} .bd-legend{font:600 13px 'Inter',sans-serif;color:#5A6078;display:flex;gap:6px;align-items:center;flex-wrap:wrap;}
.bd-hotel{border:1.5px solid #DCD3E8;border-radius:10px;padding:10px 12px;margin-bottom:10px;} .bd-hotel.on{border-color:#6A4A8C;background:#FAF7FD;}
.bd-hotel-h{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline;margin-bottom:8px;} .bd-hotel-h b{font-size:17px;} .bd-hotel-h span{color:#C08A12;} .bd-hotel-h small{font:600 14px 'Inter',sans-serif;color:#5A6078;}
.bd-rates{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;}
.bd-rate,.bd-car{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1.5px solid #C9CFDD;border-radius:9px;background:#fff;padding:9px 12px;cursor:pointer;font:700 15px 'Inter',sans-serif;color:#1E2340;}
.bd-rate small,.bd-car small{font-weight:600;font-size:13px;color:#5A6078;} .bd-rate em,.bd-car em{font-style:normal;font-weight:800;color:#3B2A4F;}
.bd-rate.on{border-color:#6A4A8C;background:#6A4A8C;color:#fff;} .bd-rate.on small,.bd-rate.on em{color:#EDE4F7;}
.bd-cars{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;} .bd-car.on{border-color:#1E8A57;background:#1E8A57;color:#fff;} .bd-car.on small,.bd-car.on em{color:#E1F5EA;}
.bd-prot{border:1px solid #DDE2EC;border-radius:9px;padding:9px 12px;margin-bottom:8px;font:600 15px 'Inter',sans-serif;}
.bd-done{display:flex;gap:14px;padding:16px;} .bd-done-ic{font-size:34px;} .bd-done h4{margin:2px 0 6px;font:800 18px 'Inter',sans-serif;} .bd-done p{margin:3px 0;font:600 15px 'Inter',sans-serif;}
.bd-done-k{color:#1F7A3E;font-weight:800 !important;}
.bd-submit{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;padding:12px 16px;border-radius:12px;background:#FFF4E8;border:1px solid #F2D2B0;}
.bd-submit p{margin:0;font:700 15px 'Inter',sans-serif;}
.bd-result{border-radius:12px;padding:14px 16px;margin-bottom:14px;border:2px solid #A7D8B8;background:#F3FAF5;} .bd-result.fail{border-color:#F0B8B0;background:#FDF5F4;}
.bd-res-h{display:flex;gap:12px;align-items:baseline;} .bd-res-h b{font:900 32px 'Poppins','Inter',sans-serif;} .bd-res-h span{font:800 17px 'Inter',sans-serif;}
.bd-res-p{margin:4px 0 8px;font:600 15px 'Inter',sans-serif;color:#37394A;}
.bd-res-g h5{margin:8px 0 4px;font:800 14px 'Inter',sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#46508A;}
.bd-res-g ul{list-style:none;margin:0;padding:0;} .bd-res-g li{display:flex;gap:8px;font:700 15px/1.4 'Inter',sans-serif;padding:3px 0;}
.wizard-screen:has(#bdRoot) .eli-move{display:none !important;}
.bd-res-g li.ok span{color:#1F7A3E;} .bd-res-g li.no span{color:#B42318;}
`;
document.head.appendChild(st);
})();
