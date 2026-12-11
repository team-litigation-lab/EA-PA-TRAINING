/* ============================================================
   💾 A CRISIS ROLEPLAY CONVERSATION SURVIVES A RELOAD (2026-12-11)
   The try was already kept open until its debrief is graded (js/eapa-roleplay-try.js), but the conversation itself lived
   only in the page: a reload, a dropped connection or a closed tab lost every message. Now each conversation is saved as
   it goes (rp-chat: lab → {scenario, history, at}), with the trainee's progress, so it follows them to another device too.
   Opening the lab again picks up where they left off: the same scenario tab, every message.
   It's cleared when the conversation ends on purpose: ↺ Restart Scenario, another scenario tab, or a graded debrief.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof renderCrisisRoleplaySection !== "function") return;
const KEY = "rp-chat";
let saved = null;
async function load(){ if(saved) return saved; let v = null; try{ v = await storeGet(KEY); }catch(e){} saved = v && typeof v === "object" ? v : {}; return saved; }
function persist(){ try{ storeSet(KEY, saved); }catch(e){} }
const ts = () => (typeof toolState !== "undefined" && toolState) || {};
// the two roleplays: the shared one (keyed by its lab) and Day 6's own
const KINDS = {
  cr:   { lab: () => ts().cr && ts().cr.setKey, st: () => ts().cr, list: () => ts().cr && CRISIS_SCENARIO_SETS[ts().cr.setKey],
          tabs: "crTabs", win: "crChatWindow", body: "crScenarioBody", draw: () => crRenderChatWindow(), script: id => typeof renderCrScenarioBody === "function" ? renderCrScenarioBody(ts().cr.setKey, id) : "" },
  c6cr: { lab: () => "projectcompliance6", st: () => ts().c6cr, list: () => typeof DAY6_CRISIS_SCENARIOS !== "undefined" ? DAY6_CRISIS_SCENARIOS : [],
          tabs: "d6crTabs", win: "d6crChatWindow", body: "d6crScenarioBody", draw: () => d6crRenderChatWindow(), script: id => typeof renderD6CrScenarioBody === "function" ? renderD6CrScenarioBody(id) : "" }
};
const talked = h => Array.isArray(h) && h.some(m => m && m.role === "ea");
const clean = h => (h || []).filter(m => m && !m.pending && !/^\[Connection issue/.test(m.text || "")).map(m => ({role: m.role, text: String(m.text || "")}));

let restoring = false;
function save(kind){
  if(restoring) return;
  const k = KINDS[kind], st = k.st(), lab = k.lab(); if(!st || !lab || !saved) return;
  const h = clean(st.chatHistory);
  if(!talked(h)) return;
  saved[lab] = {scenario: st.activeScenario, history: h, at: Date.now()}; persist();
}
async function clear(kind, lab){
  lab = lab || KINDS[kind].lab(); if(!lab) return;
  await load(); if(saved[lab]){ delete saved[lab]; persist(); }
}
// put a saved conversation back once the roleplay is on the page (only over a conversation that hasn't started)
async function restore(kind){
  const k = KINDS[kind], lab = k.lab(); if(!lab) return;
  await load();
  const s = saved[lab], st = k.st();
  if(!s || !st || !talked(s.history) || talked(st.chatHistory)) return;
  if(!(k.list() || []).some(x => x.id === s.scenario)) return;
  if(!document.getElementById(k.win)) return;
  st.activeScenario = s.scenario;
  st.chatHistory = s.history.map(m => ({...m}));
  const list = k.list(), title = (list.find(x => x.id === s.scenario) || {}).title;
  const tabs = document.getElementById(k.tabs);
  if(tabs) tabs.querySelectorAll("button").forEach(b => b.classList.toggle("active", b.textContent === title));
  const body = document.getElementById(k.body); if(body) body.innerHTML = k.script(s.scenario);
  restoring = true; try{ k.draw(); } finally { restoring = false; }
  const win = document.getElementById(k.win);
  if(win && !win.previousElementSibling?.classList?.contains("rp-resumed")){
    win.insertAdjacentHTML("beforebegin", `<div class="rp-resumed">💾 Picked up where you left off. Keep going, or press <b>End &amp; Get Debrief</b> when you're done.</div>`);
  }
}
window.eapaRoleplaySave = {load, restore, clear, get saved(){ return saved; }, set saved(v){ saved = v; }};

// drawing the roleplay: restore after it lands on the page
function afterDraw(fnName, kind){
  if(typeof window[fnName] !== "function") return;
  const __f = window[fnName];
  window[fnName] = function(){ const html = __f.apply(this, arguments); setTimeout(() => restore(kind), 0); setTimeout(() => restore(kind), 600); return html; };
}
afterDraw("renderCrisisRoleplaySection", "cr");
afterDraw("renderDay6CrisisRoleplaySection", "c6cr");

// every message drawn: saved
const __crDraw = crRenderChatWindow;
crRenderChatWindow = window.crRenderChatWindow = function(){ const r = __crDraw.apply(this, arguments); load().then(() => save("cr")); return r; };
if(typeof d6crRenderChatWindow === "function"){
  const __d6Draw = d6crRenderChatWindow;
  d6crRenderChatWindow = window.d6crRenderChatWindow = function(){ const r = __d6Draw.apply(this, arguments); load().then(() => save("c6cr")); return r; };
}
// starting over on purpose (↺ Restart Scenario, another scenario tab): the saved conversation goes too
const __crStart = crStartRoleplay;
crStartRoleplay = window.crStartRoleplay = function(){ clear("cr"); return __crStart.apply(this, arguments); };
if(typeof d6crStartRoleplay === "function"){
  const __d6Start = d6crStartRoleplay;
  d6crStartRoleplay = window.d6crStartRoleplay = function(){ clear("c6cr"); return __d6Start.apply(this, arguments); };
}
// the debrief graded: the conversation is done
function doneOn(fnName, kind){
  if(typeof window[fnName] !== "function") return;
  const __f = window[fnName];
  window[fnName] = async function(){
    const lab = KINDS[kind].lab(), before = ((state.practiceProgress || {})[lab] || {}).runs || 0;
    const r = await __f.apply(this, arguments);
    if((((state.practiceProgress || {})[lab] || {}).runs || 0) > before) await clear(kind, lab);
    return r;
  };
}
doneOn("crEndDebrief", "cr");
doneOn("d6crEndDebrief", "c6cr");

const st = document.createElement("style"); st.id = "eapa-roleplay-save"; st.textContent = `
.rp-resumed{background:#EAF6EF;border:1px solid #A9DABD;color:#1F5E3B;border-radius:10px;padding:8px 12px;margin:0 0 10px;font-size:13.5px;font-weight:700;}`;
document.head.appendChild(st);
})();
