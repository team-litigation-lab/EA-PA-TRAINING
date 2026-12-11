/* ============================================================
   ✈🏨🚘 TRAVEL & THE TRIP THAT BREAKS, ON BOOKING SITES (Day 3 · Practice Lab, 2026-12-11)
   (the owner: "This should be a simulated booking website so they get to really experience bookings, specially critical
   thinking on those connecting flights … mimic and simulate flight booking websites, car rental sites and hotel booking
   sites … they should be able to activate their critical thinking here especially in connecting flights or redeye flights")

   Elias's Chicago arbitration trip used to be booked by typing an airline, times and a fare into a form, after searching
   real sites. Now it's booked on three simulated sites, inside the activity:
     ✈ Farefinder: a flight search across airlines. Wednesday and Thursday, LGA / JFK / EWR to O'Hare or Midway: nonstops,
       a tight connection in Charlotte with a terminal change, a long one through Detroit, a two-stop budget routing, a
       late-evening flight with only middle seats left, a redeye, a hearing-morning flight. Each shows what a real site
       shows (times, +1 day, layover length and airport, overnight, the fare's change rules), nothing is labelled right or
       wrong. Fares: Basic (no changes, seat at check-in), Main (free changes), Flexible (refundable). A seat map.
     🏨 CityStay: hotels around the Keller Center, each with a pay-now and a free-cancellation rate where the hotel offers it.
     🚘 RideDesk: every leg of ground transport (car service, rideshare, taxi, train), its pickup place and time.
   Every choice fills the trip the activity already grades (index.html tripEntry: fl, ret, ht, gt), so "Check My Trip
   Plan", the night-before cancellation and the review work as before, with three checks added: the seat near the front,
   the airport pickup at the airport he lands at, and Friday's ride to the airport his flight leaves from.
   The sites' own state is saved with the trip (trip-plan → sim). A trip typed in before this keeps its values: each site
   shows it as booked, with "Change this booking".
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof renderToolWizard !== "function" || typeof tripEntry !== "function") return;
const LABEL = "Travel & the Trip That Breaks";
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const pad = n => String(n).padStart(2, "0");
const t12 = s => { if(!s) return ""; let [h, m] = s.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${h}:${pad(m)} ${ap}`; };
const dur = (a, b, plus) => { let m = (+b.slice(0, 2) * 60 + +b.slice(3)) - (+a.slice(0, 2) * 60 + +a.slice(3)) + (plus ? 1440 : 0); return `${Math.floor(m / 60)} h ${pad(m % 60)} m`; };

/* ---------- ✈ Farefinder: the flights (prices are one way, per traveler) ---------- */
const CARRIER = {MA: "Meridian Air", GL: "Gulfline", NB: "Northbound", SV: "Skyvale"};
const FARE_K = [["basic", "Basic", "No changes or refunds · seat assigned at check-in"], ["main", "Main", "Free changes · choose your seat"], ["flex", "Flexible", "Refundable · free changes"]];
const TERMS = {basic: "No changes; the fare is lost if he doesn't fly", main: "Free changes, no refund", flex: "Fully refundable, free changes"};
const OUT = [
  {id: "MA210", day: "Wednesday", cx: "MA", num: "MA 210", from: "LGA", to: "ORD", dep: "08:30", arr: "09:55", stops: 0, p: [289, 352, 449]},
  {id: "GL1180", day: "Wednesday", cx: "GL", num: "GL 1180 · GL 77", from: "LGA", to: "ORD", dep: "11:00", arr: "17:05", stops: 1, lay: [["Detroit (DTW)", "2 h 05 m"]], p: [198, 262, 371]},
  {id: "SV31", day: "Wednesday", cx: "SV", num: "SV 31 · SV 418 · SV 92", from: "EWR", to: "MDW", dep: "12:00", arr: "20:40", stops: 2, lay: [["Atlanta (ATL)", "1 h 15 m"], ["St. Louis (STL)", "1 h 40 m"]], p: [119, 171, null]},
  {id: "NB612", day: "Wednesday", cx: "NB", num: "NB 612", from: "JFK", to: "MDW", dep: "13:45", arr: "15:20", stops: 0, p: [264, 329, 441]},
  {id: "MA428", day: "Wednesday", cx: "MA", num: "MA 428", from: "LGA", to: "ORD", dep: "14:10", arr: "15:35", stops: 0, p: [279, 345, 438]},
  {id: "GL2217", day: "Wednesday", cx: "GL", num: "GL 2217 · GL 884", from: "LGA", to: "ORD", dep: "16:00", arr: "21:10", stops: 1, lay: [["Charlotte (CLT)", "55 m", "Change of terminal"]], p: [159, 214, 330]},
  {id: "NB55", day: "Wednesday", cx: "NB", num: "NB 55", from: "EWR", to: "ORD", dep: "19:50", arr: "21:15", stops: 0, p: [238, 309, 420], full: true},
  {id: "MA902", day: "Wednesday", cx: "MA", num: "MA 902", from: "LGA", to: "ORD", dep: "23:40", arr: "01:05", plus: 1, stops: 0, night: true, p: [189, 236, 352]},
  {id: "MA101", day: "Thursday", cx: "MA", num: "MA 101", from: "LGA", to: "ORD", dep: "06:05", arr: "07:30", stops: 0, p: [219, 268, 389]},
  {id: "MA115", day: "Thursday", cx: "MA", num: "MA 115", from: "LGA", to: "ORD", dep: "08:15", arr: "09:40", stops: 0, p: [209, 259, 377]}
];
const BACK = [
  {id: "MA433", cx: "MA", num: "MA 433", from: "ORD", to: "LGA", dep: "12:30", arr: "15:45", stops: 0, p: [249, 318, 420]},
  {id: "MA437", cx: "MA", num: "MA 437", from: "ORD", to: "LGA", dep: "16:00", arr: "19:15", stops: 0, p: [262, 329, 431]},
  {id: "GL905", cx: "GL", num: "GL 905 · GL 312", from: "ORD", to: "LGA", dep: "17:30", arr: "23:50", stops: 1, lay: [["Charlotte (CLT)", "1 h 10 m"]], p: [149, 205, 318]},
  {id: "MA441", cx: "MA", num: "MA 441", from: "ORD", to: "LGA", dep: "18:30", arr: "21:45", stops: 0, p: [258, 322, 428]},
  {id: "NB77", cx: "NB", num: "NB 77", from: "MDW", to: "JFK", dep: "19:10", arr: "22:25", stops: 0, p: [231, 298, 405]},
  {id: "MA903", cx: "MA", num: "MA 903", from: "ORD", to: "LGA", dep: "22:55", arr: "02:05", plus: 1, stops: 0, night: true, p: [168, 219, 337]}
];
const AIRPORT = {LGA: "New York LaGuardia", JFK: "New York JFK", EWR: "Newark", ORD: "Chicago O'Hare", MDW: "Chicago Midway"};

/* ---------- 🏨 CityStay: the hotels ---------- */
const HOTELS = [
  {id: "H1", name: "The Keller House", dist: "Across the street from the Keller Center", walk: 2, stars: 5, food: "Room service, kitchen will do Paleo on request", room: "King, work desk",
    rates: [["now", 372, "Pay now · non-refundable"], ["flex", 412, "Pay at the hotel · free cancellation until 6:00 PM on arrival day"]]},
  {id: "H2", name: "Lakeside Court", dist: "8 min walk to the Keller Center", walk: 8, stars: 4, food: "Breakfast à la carte: eggs, fruit, grilled fish; no dairy needed", room: "King, work desk, quiet floor",
    rates: [["now", 259, "Pay now · non-refundable"], ["flex", 298, "Pay at the hotel · free cancellation until 24 hours before"]]},
  {id: "H4", name: "Rowan Street Hotel", dist: "12 min walk to the Keller Center", walk: 12, stars: 4, food: "No breakfast; cafés nearby", room: "King",
    rates: [["now", 305, "Pay now · non-refundable"], ["flex", null, "Free cancellation: sold out for these dates"]]},
  {id: "H5", name: "The Benton", dist: "15 min by car to the Keller Center", walk: 30, stars: 4, food: "Restaurant closed for renovation (floors 3–6 under works)", room: "King",
    rates: [["now", 239, "Pay now · non-refundable"], ["flex", 265, "Pay at the hotel · free cancellation until 48 hours before"]]},
  {id: "H3", name: "Airport Inn & Suites O'Hare", dist: "35 min by car to the Keller Center, longer at rush hour · free airport shuttle", walk: 35, stars: 3, food: "Free breakfast buffet: pastries, yoghurt, cereal", room: "Double queen",
    rates: [["now", 179, "Pay now · non-refundable"], ["flex", 199, "Pay at the hotel · free cancellation until 24 hours before"]]}
];

/* ---------- 🚘 RideDesk: every leg on the ground ---------- */
const MODES = [
  ["Car service (pre-booked)", "Car service · sedan", "Chauffeur meets him; tracks the flight; waits 60 min free", 95],
  ["Rideshare (booked ahead)", "Rideshare · scheduled", "Pickup zone at the curb; no flight tracking; driver waits 5 min", 48],
  ["Taxi", "Taxi", "From the taxi rank or hailed; not reserved", 55],
  ["Train / transit", "CTA train", "Blue Line (O'Hare) or Orange Line (Midway) to the Loop, then walk", 5],
  ["Hotel shuttle", "Hotel shuttle", "Only the airport hotel runs one", 0]
];
const LEGS = [
  {k: "in", day: "Wednesday", title: "Airport → hotel", from: [["ORD", "O'Hare arrivals"], ["MDW", "Midway arrivals"]], to: "the hotel"},
  {k: "thu", day: "Thursday", title: "Hotel → Keller Center (hearing morning)", from: [["HOTEL", "His hotel"]], to: "Keller Center"},
  {k: "out", day: "Friday", title: "After the 2:00 PM meeting → airport", from: [["HOTEL", "His hotel"], ["MEET", "Mr. Reyes's office (the meeting)"]], to: [["ORD", "O'Hare departures"], ["MDW", "Midway departures"]]}
];
const TIMES = (() => { const a = []; for(let h = 5; h <= 23; h++) for(const m of [0, 15, 30, 45]) a.push(`${pad(h)}:${pad(m)}`); return a; })();

/* ---------- state: saved with the trip ---------- */
const T = () => tripEntry();
function S(){ const t = T(); t.sim = t.sim || {tab: "air", air: {day: "Wednesday", from: "any", to: "any"}, hotel: {}, ride: {}}; return t.sim; }
const save = () => { clearTimeout(toolState.tripSimT); toolState.tripSimT = setTimeout(() => { try{ tripSave(); }catch(e){} }, 300); };
const flightOf = id => OUT.concat(BACK).find(f => f.id === id);
const outBooked = () => !!(T().fl && T().fl.name), backBooked = () => !!(T().ret && T().ret.name), hotelBooked = () => !!(T().ht && T().ht.name);
const ridesBooked = () => { const g = T().gt || {}; return !!((g.in || {}).mode && (g.thu || {}).mode && (g.out || {}).mode); };
const seatTaken = (fid, row, col) => { if(fid === "NB55") return col === "B" || col === "E" ? row > 20 : true;
  let h = 0; for(const c of fid + row + col) h = (h * 33 + c.charCodeAt(0)) % 1000; return h % 10 < (col === "C" || col === "D" ? (row <= 12 ? 6 : 4) : 5); };

// the trip fields the activity grades, from the sites
function writeFlights(){
  const s = S(), t = T(), o = flightOf(s.air.out), b = flightOf(s.air.back);
  if(o){ const op = o.p[FARE_K.findIndex(f => f[0] === s.air.outFare)] || 0, bp = b ? (b.p[FARE_K.findIndex(f => f[0] === s.air.backFare)] || 0) : 0;
    t.fl = Object.assign(t.fl || {}, {name: `${o.num.split(" · ").map(n => CARRIER[n.slice(0, 2)] + " " + n.slice(3)).join(" / ")}`, day: o.day, dep: o.dep, arr: o.arr, stops: String(o.stops),
      fare: String(op + bp), seat: s.air.outFare === "basic" ? "Assigned at check-in" : s.air.outSeat ? `${/[CD]$/.test(s.air.outSeat) ? "Aisle" : /[AF]$/.test(s.air.outSeat) ? "Window" : "Middle"} ${s.air.outSeat}` : "",
      terms: TERMS[s.air.outFare] || "", from: o.from, to: o.to}); }
  if(b) t.ret = Object.assign(t.ret || {}, {name: `${b.num.split(" · ").map(n => CARRIER[n.slice(0, 2)] + " " + n.slice(3)).join(" / ")}`, dep: b.dep, arr: b.arr, from: b.from, to: b.to, terms: TERMS[s.air.backFare] || ""});
}

/* ---------- ✈ the flight site ---------- */
function legTable(leg){
  const s = S(), a = s.air, list = leg === "out" ? OUT.filter(f => f.day === a.day && (a.from === "any" || f.from === a.from) && (a.to === "any" || f.to === a.to))
    : BACK.filter(f => (a.bfrom === undefined || a.bfrom === "any" || f.from === a.bfrom));
  if(!list.length) return `<p class="bd-note">No flights match. Widen the airports.</p>`;
  return `<div class="ts-flights">${list.map(f => {
    const chosen = a[leg] === f.id;
    return `<div class="ts-fl${chosen ? " on" : ""}"><div class="ts-fl-main"><div class="ts-times"><b>${t12(f.dep)} – ${t12(f.arr)}${f.plus ? `<sup>+1</sup>` : ""}</b>
      <small>${E(f.from)} → ${E(f.to)} · ${dur(f.dep, f.arr, f.plus)}</small></div>
      <div class="ts-cx"><b>${E(f.num.split(" · ").map(n => CARRIER[n.slice(0, 2)]).filter((x, i, all) => all.indexOf(x) === i).join(", "))}</b><small>${E(f.num)}</small></div>
      <div class="ts-stops"><b>${f.stops === 0 ? "Nonstop" : f.stops === 1 ? "1 stop" : f.stops + " stops"}</b>${(f.lay || []).map(l => `<small>${E(l[1])} in ${E(l[0])}${l[2] ? ` · ${E(l[2])}` : ""}</small>`).join("")}
        ${f.night ? `<small class="ts-tag">🌙 Overnight flight · arrives the next day</small>` : ""}${f.full ? `<small class="ts-tag">Few seats left</small>` : ""}</div></div>
      <div class="ts-fares">${FARE_K.map(([k, n, d], i) => f.p[i] == null ? `<span class="ts-na"><b>${n}</b><small>Not offered</small></span>`
        : `<button type="button" class="ts-fare${chosen && a[leg + "Fare"] === k ? " on" : ""}" onclick="EAPATripSites.pick('${leg}','${f.id}','${k}')"><b>${n} · $${f.p[i]}</b><small>${d}</small></button>`).join("")}</div></div>`; }).join("")}</div>`;
}
function seatMap(){
  const a = S().air, f = flightOf(a.out);
  if(!f) return "";
  if(a.outFare === "basic") return `<p class="bd-note">Basic fare: the seat is assigned at check-in and can't be chosen.</p>`;
  const cell = (r, c) => { const x = seatTaken(f.id, r, c), id = r + c;
    return `<button type="button" class="bd-seat${x ? " x" : ""}${a.outSeat === id ? " on" : ""}${c === "C" || c === "D" ? " aisle" : ""}" ${x ? "disabled" : `onclick="EAPATripSites.seat('${id}')"`} title="${id}${x ? " · taken" : ""}">${x ? "" : c}</button>`; };
  let h = `<div class="bd-plane"><div class="bd-cab">Main Cabin · front</div>`;
  for(let r = 4; r <= 26; r++) h += `<div class="bd-row"><i>${r}</i>${["A", "B", "C"].map(c => cell(r, c)).join("")}<span class="bd-aisle"></span>${["D", "E", "F"].map(c => cell(r, c)).join("")}</div>`;
  return h + `</div><p class="bd-seat-pick">Seat on ${E(f.num)}: <b>${a.outSeat ? E(a.outSeat) : "none chosen"}</b></p><p class="bd-legend"><span class="bd-seat aisle"></span> aisle <span class="bd-seat"></span> window / middle <span class="bd-seat x"></span> taken</p>`;
}
function airHtml(){
  const a = S().air, o = flightOf(a.out), b = flightOf(a.back);
  const ap = (p, label, codes) => `<label class="bd-f"><span>${label}</span><select data-ts="${p}"><option value="any">Any airport</option>${codes.map(c => `<option value="${c}"${a[p.split(".")[1]] === c ? " selected" : ""}>${c} · ${AIRPORT[c]}</option>`).join("")}</select></label>`;
  const total = (o && a.outFare ? o.p[FARE_K.findIndex(x => x[0] === a.outFare)] : 0) + (b && a.backFare ? b.p[FARE_K.findIndex(x => x[0] === a.backFare)] : 0);
  return `<div class="bd-body">
    <div class="bd-grid">${ap("air.from", "From", ["LGA", "JFK", "EWR"])}${ap("air.to", "To", ["ORD", "MDW"])}
      <label class="bd-f"><span>Depart</span><select data-ts="air.day">${["Wednesday", "Thursday"].map(d => `<option${a.day === d ? " selected" : ""}>${d}</option>`).join("")}</select></label>
      <label class="bd-f"><span>Return</span><select disabled><option>Friday</option></select></label></div>
    <h4 class="bd-h4">Departing flights · ${E(a.day)}</h4>${legTable("out")}
    <h4 class="bd-h4">Return flights · Friday</h4>${legTable("back")}
    ${o ? `<h4 class="bd-h4">Choose a seat · departing flight</h4>${seatMap()}` : ""}
    <div class="ts-sum"><span>Trip total (round trip): <b>${total ? "$" + total : "—"}</b></span>
      <span>${o ? `Out: ${E(o.num)} ${t12(o.dep)} · ${E((FARE_K.find(x => x[0] === a.outFare) || [])[1] || "")}` : "No departing flight chosen"}</span>
      <span>${b ? `Back: ${E(b.num)} ${t12(b.dep)} · ${E((FARE_K.find(x => x[0] === a.backFare) || [])[1] || "")}` : "No return flight chosen"}</span></div>
  </div>`;
}

/* ---------- 🏨 the hotel site ---------- */
function hotelHtml(){
  const h = S().hotel, t = T();
  const typed = t.ht && t.ht.name && !h.id ? `<p class="bd-note">Booked earlier: <b>${E(t.ht.name)}</b>, $${E(t.ht.rate)} a night, ${t.ht.cancel === "free" ? "free cancellation" : "non-refundable"}. Choose a rate below to change it.</p>` : "";
  return `<div class="bd-body">${typed}<p class="bd-sub">Chicago Loop · Wednesday → Friday · 2 nights · 1 guest</p>
    ${HOTELS.map(ho => `<div class="bd-hotel${h.id === ho.id ? " on" : ""}"><div class="bd-hotel-h"><b>${E(ho.name)}</b><span>${"★".repeat(ho.stars)}</span><small>${E(ho.dist)}</small></div>
      <p class="ts-hinfo">🛏 ${E(ho.room)} · 🍽 ${E(ho.food)}</p>
      <div class="bd-rates">${ho.rates.map(([k, p, d]) => p == null ? `<span class="bd-rate ts-off"><b>${k === "flex" ? "Free cancellation" : "Pay now"}</b><small>${E(d)}</small></span>`
        : `<button type="button" class="bd-rate${h.id === ho.id && h.rate === k ? " on" : ""}" onclick="EAPATripSites.hotel('${ho.id}','${k}')"><b>${k === "flex" ? "Free cancellation" : "Pay now"}</b><small>${E(d)}</small><em>$${p} / night</em></button>`).join("")}</div></div>`).join("")}
  </div>`;
}

/* ---------- 🚘 the ground transport site ---------- */
function rideHtml(){
  const r = S().ride, g = T().gt || {};
  const opt = (v, cur) => `<option value="${E(v[0])}"${cur === v[0] ? " selected" : ""}>${E(v[1])}</option>`;
  return `<div class="bd-body"><p class="bd-sub">Book every leg on the ground. Prices are one way.</p>
    ${LEGS.map(L => { const x = r[L.k] || {}, booked = !!(g[L.k] || {}).mode;
      const fromSel = `<label class="bd-f"><span>Pick up at</span><select data-ts="ride.${L.k}.from"><option value="">Select</option>${L.from.map(v => opt(v, x.from)).join("")}</select></label>`;
      const toSel = Array.isArray(L.to) ? `<label class="bd-f"><span>Drop off at</span><select data-ts="ride.${L.k}.to"><option value="">Select</option>${L.to.map(v => opt(v, x.to)).join("")}</select></label>` : `<label class="bd-f"><span>Drop off at</span><input value="${E(L.to)}" disabled></label>`;
      return `<div class="ts-leg${booked ? " ok" : ""}"><div class="ts-leg-h"><b>${E(L.day)} · ${E(L.title)}</b><span>${booked ? `✓ Booked · ${E(g[L.k].mode)}${g[L.k].time ? " · " + t12(g[L.k].time) : ""}` : "Not booked"}</span></div>
        <div class="ts-modes">${MODES.map(([m, n, d, p]) => `<label class="bd-radio${x.mode === m ? " ts-on" : ""}"><input type="radio" name="ts-${L.k}" data-ts="ride.${L.k}.mode" value="${E(m)}"${x.mode === m ? " checked" : ""}><span><b>${E(n)}${p ? ` · $${p}` : " · free"}</b><small>${E(d)}</small></span></label>`).join("")}</div>
        <div class="bd-grid">${fromSel}${toSel}<label class="bd-f"><span>Pickup time</span><select data-ts="ride.${L.k}.time"><option value="">Select</option>${TIMES.map(tm => `<option value="${tm}"${x.time === tm ? " selected" : ""}>${t12(tm)}</option>`).join("")}</select></label></div>
        <button type="button" class="bd-btn" onclick="EAPATripSites.ride('${L.k}')">${booked ? "Update this ride" : "Book this ride"}</button></div>`; }).join("")}
  </div>`;
}

/* ---------- the browser ---------- */
const SITES = [["air", "✈", "Farefinder", "farefinder.example/flights?NYC-CHI", () => outBooked() && backBooked()], ["hotel", "🏨", "CityStay", "citystay.example/chicago-loop", hotelBooked], ["ride", "🚘", "RideDesk", "ridedesk.example/chicago", ridesBooked]];
function inner(){
  const s = S(), cur = SITES.find(x => x[0] === s.tab) || SITES[0];
  return `<div class="bd-browser"><div class="bd-tabs" role="tablist">${SITES.map(([k, ic, n, , ok]) => `<button type="button" role="tab" class="bd-tab${k === cur[0] ? " on" : ""}" onclick="EAPATripSites.tab('${k}')">${ic} ${n}<span class="bd-st${ok() ? " ok" : ""}">${ok() ? "✓ Booked" : "Not booked"}</span></button>`).join("")}</div>
    <div class="bd-url"><span>🔒</span>${E(cur[3])}</div>
    <div class="bd-site ts-site-${cur[0]}"><div class="bd-brand">${cur[1]} ${cur[2]}</div>${cur[0] === "air" ? airHtml() : cur[0] === "hotel" ? hotelHtml() : rideHtml()}</div></div>`;
}
function draw(){ const el = document.getElementById("tsRoot"); if(el) el.innerHTML = inner(); }
function pick(leg, id, fare){ const a = S().air; a[leg] = id; a[leg + "Fare"] = fare; if(leg === "out") a.outSeat = ""; writeFlights(); save(); draw(); }
function seat(id){ S().air.outSeat = id; writeFlights(); save(); draw(); }
function hotel(id, rate){
  const h = S().hotel, ho = HOTELS.find(x => x.id === id), r = ho.rates.find(x => x[0] === rate); h.id = id; h.rate = rate;
  const t = T(); t.ht = Object.assign(t.ht || {}, {name: ho.name, walk: String(ho.walk), rate: String(r[1]), cancel: rate === "flex" ? "free" : "nonref", food: ho.food});
  save(); draw();
}
function ride(k){
  const x = (S().ride[k]) || {}, L = LEGS.find(l => l.k === k);
  if(!x.mode || !x.from || !x.time || (Array.isArray(L.to) && !x.to)){ toast("Choose how he gets there, where he's picked up, the drop-off and the time first."); return; }
  const t = T(); t.gt = t.gt || {}; t.gt[k] = Object.assign(t.gt[k] || {}, {mode: x.mode, time: x.time, from: x.from, to: x.to || ""});
  save(); draw();
}
function tab(k){ S().tab = k; save(); draw(); }
document.addEventListener("change", ev => { const el = ev.target; if(!el || !el.dataset || !el.dataset.ts) return;
  const ks = el.dataset.ts.split("."); let o = S(); ks.slice(0, -1).forEach(k => { o = o[k] = o[k] || {}; }); o[ks[ks.length - 1]] = el.value; save(); draw(); });

/* ---------- three more checks on the plan ---------- */
const __hard = tripHardChecks;
tripHardChecks = window.tripHardChecks = function(){
  const r = __hard.apply(this, arguments), t = T(), g = t.gt || {}, at = (sec, ok, label, fix) => r.checks.push({ok, label, fix, sec});
  // "Non-refundable, no changes" read as changeable (it has "refund" in it): a fare he can't change can't pass
  const ch = r.checks.find(c => c.label === "The fare can change if the hearing moves");
  if(ch && /no changes|non-?refundable/i.test((t.fl || {}).terms || "") && !/free changes/i.test((t.fl || {}).terms || "")) ch.ok = false;
  if(t.fl && t.fl.name){
    const row = parseInt(String(t.fl.seat || "").replace(/\D/g, ""), 10);
    at("The flight out", /aisle/i.test(t.fl.seat || "") && row > 0 && row <= 12, "His aisle seat is near the front of the cabin", `Seat: ${t.fl.seat || "not chosen"}.`);
  }
  if(t.fl && t.fl.to && (g.in || {}).from) at("Ground transport", g.in.from === t.fl.to, "The airport pickup is at the airport he lands at", "The pickup waits at a different airport from the one he lands at.");
  if(t.ret && t.ret.from && (g.out || {}).to) at("Ground transport", g.out.to === t.ret.from, "Friday's ride goes to the airport his flight home leaves from", "Friday's ride drops him at a different airport from his flight home.");
  return r;
};

/* ---------- the activity: the sites in place of the form ---------- */
function sitesSection(){
  const t = tripState();
  return `<h3 class="trip-h">1–3. Book the flights, the hotel and every ride</h3>
    <p class="ts-lead">Search and book on the three sites the way you would for him. Nothing is marked right or wrong: hold every option against his schedule and the firm's policy above, especially the connections, the overnight flights and the change rules.</p>
    <div class="bd-app ts-app" id="tsRoot">${inner()}</div>
    <label class="trip-lbl">Why these flights, and if anything breaks the cap, the seat rule or the nonstop rule, the reason you'd put on file</label>
    <textarea id="tripFlightWhy" class="trip-why" oninput="tripNote('flightWhy', this.value)">${E(t.flightWhy || "")}</textarea>
    <label class="trip-lbl">The rides: who's booked, the confirmation details he needs, and what happens if the flight is late</label>
    <textarea class="trip-why" oninput="tripField('gt.notes', this.value)">${E(((tripEntry().gt) || {}).notes || "")}</textarea>
    <label class="trip-lbl">Why this hotel: distance, what he eats, and what happens to the booking if the trip moves</label>
    <textarea id="tripHotelWhy" class="trip-why" oninput="tripNote('hotelWhy', this.value)">${E(t.hotelWhy || "")}</textarea>
    `;
}
const __wiz = renderToolWizard;
renderToolWizard = window.renderToolWizard = function(dayId, parts){
  if(state.view === "tool" && state.toolId === "calendar" && Array.isArray(parts)){
    parts = parts.map(p => {
      if(!p || p.label !== LABEL || typeof p.html !== "string") return p;
      let html = p.html;
      const a = html.indexOf('<h3 class="trip-h">1. Identify the flights</h3>'), b = html.indexOf('<h3 class="trip-h">4. Thursday');
      if(a < 0 || b < 0) return p;
      html = html.slice(0, a) + sitesSection() + html.slice(b);
      html = html.replace(/<b>search real options<\/b>[\s\S]*?the flight out and home/, "<b>book it on the three sites below</b>, then put in front of him the flight out and home");
      return Object.assign({}, p, {html});
    });
  }
  return __wiz.call(this, dayId, parts);
};
window.EAPATripSites = {pick, seat, hotel, ride, tab, draw, OUT, BACK, HOTELS, state: S};

const st = document.createElement("style"); st.id = "eapa-trip-sites"; st.textContent = `
.ts-app .bd-f{display:flex !important;flex-direction:column !important;align-items:stretch !important;gap:4px !important;margin:0 !important;font:700 14px 'Inter',sans-serif !important;}
.ts-app .bd-f > span{display:block;}
.ts-app .bd-radio{display:flex !important;flex-direction:row !important;}
.ts-lead{margin:0 0 10px;font:600 16px/1.5 'Inter',sans-serif;color:#37394A;}
.ts-app{margin-bottom:14px;}
.ts-site-air .bd-brand{background:linear-gradient(90deg,#0E4C5C,#1B8AA6);} .ts-site-hotel .bd-brand{background:linear-gradient(90deg,#5A2D1E,#A0522D);} .ts-site-ride .bd-brand{background:linear-gradient(90deg,#222831,#4A5568);}
.ts-flights{display:flex;flex-direction:column;gap:8px;}
.ts-fl{border:1.5px solid #D5DCE8;border-radius:10px;padding:10px 12px;background:#fff;} .ts-fl.on{border-color:#1B8AA6;background:#F2FAFC;}
.ts-fl-main{display:grid;grid-template-columns:minmax(170px,1.2fr) minmax(140px,1fr) minmax(170px,1.3fr);gap:10px;align-items:start;margin-bottom:8px;}
.ts-times b{font:800 17px 'Inter',sans-serif;color:#1E2340;} .ts-times sup{color:#B42318;font-size:12px;margin-left:2px;}
.ts-fl small{display:block;font:600 13.5px/1.4 'Inter',sans-serif;color:#4A5070;} .ts-cx b,.ts-stops b{font:800 15px 'Inter',sans-serif;color:#1E2340;}
.ts-tag{display:inline-block !important;margin-top:3px;background:#EEF1F7;border-radius:6px;padding:1px 6px;}
.ts-fares{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;}
.ts-fare,.ts-na{display:flex;flex-direction:column;align-items:flex-start;text-align:left;border:1.5px solid #B9D3DC;border-radius:8px;background:#fff;padding:7px 9px;cursor:pointer;font:700 14px 'Inter',sans-serif;color:#0E4C5C;}
.ts-fare small,.ts-na small{font:600 12.5px 'Inter',sans-serif;color:#4A5070;} .ts-fare.on{background:#1B8AA6;border-color:#1B8AA6;color:#fff;} .ts-fare.on small{color:#E3F4F8;}
.ts-na{cursor:default;opacity:.6;border-style:dashed;}
.ts-sum{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:12px;padding:10px 12px;border-radius:10px;background:#F2FAFC;border:1px solid #CFE6EC;font:700 15px 'Inter',sans-serif;}
.ts-hinfo{margin:-2px 0 8px;font:600 14px 'Inter',sans-serif;color:#4A5070;}
.bd-rate.ts-off{opacity:.55;cursor:default;border-style:dashed;}
.ts-leg{border:1.5px solid #D5DCE8;border-radius:10px;padding:10px 12px;margin-bottom:10px;} .ts-leg.ok{border-color:#A7D8B8;background:#F6FBF8;}
.ts-leg-h{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-bottom:8px;font:800 15.5px 'Inter',sans-serif;} .ts-leg-h span{font:700 13.5px 'Inter',sans-serif;color:#1F7A3E;}
.ts-modes{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px;margin-bottom:8px;} .ts-modes .bd-radio{margin:0;} .ts-modes .bd-radio.ts-on{border-color:#4A5568;background:#F3F4F7;}
@media(max-width:760px){.ts-fl-main{grid-template-columns:1fr;} .ts-fares{grid-template-columns:1fr;}}
`;
document.head.appendChild(st);
})();
