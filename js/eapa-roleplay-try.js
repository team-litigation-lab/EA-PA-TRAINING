/* ============================================================
   💬 A CRISIS ROLEPLAY'S ONE TRY LASTS UNTIL IT'S GRADED
   (a trainee on Day 5: "One try only: you've already submitted this exercise" on the first message of a conversation that
   had never been graded; the owner: "i have reset her attempt but it's not working")
   A Crisis Roleplay is charged when its first message is sent (index.html crSendChat, d6crSendChat), but graded only at
   🗣 End & Get Debrief. The conversation itself isn't kept: a reload, ↺ Restart Scenario or another scenario tab starts it
   over, and the next "first" message was a second submission, refused, though nothing had been graded. A trainer's ↺ Reset
   Attempts gave one more try, spent the same way.
   Now a charged conversation stays open until its debrief is graded (rp-open: action → when it was charged): until then a
   new conversation in the same activity is the same try, not another. Once the debrief is graded the try is final, as
   before. A try spent before this file with no graded debrief (no grade on the activity, no debrief in the work log) is
   given its conversation back the same way.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof useLabAttempt !== "function") return;
const KEY = "rp-open", RX = /^(crSendChat_.+|d6crSendChat)$/;
const toolOf = a => a === "d6crSendChat" ? "projectcompliance6" : String(a).replace(/^crSendChat_/, "");
let open = null;
async function load(){ if(open) return open; let v = null; try{ v = await storeGet(KEY); }catch(e){} open = v && typeof v === "object" ? v : {}; return open; }
function save(){ try{ storeSet(KEY, open); }catch(e){} }
// graded: the activity has its grade, or a debrief for this lab is in the work log
function graded(a){
  const t = toolOf(a), p = (state.practiceProgress || {})[t], part = p && p.parts && p.parts["Crisis Roleplay"];
  if(typeof part === "number") return true;
  return (state.workLog || []).some(w => w && /Crisis Roleplay Debrief/.test(w.label || "") && w.toolId === t && typeof w.score === "number");
}
const __use = useLabAttempt;
useLabAttempt = window.useLabAttempt = async function(dayId, actionId){
  if(!actionId || !RX.test(actionId)) return __use.apply(this, arguments);
  await load();
  // a conversation already charged and not yet graded: the same try
  if(open[actionId]) return true;
  // spent before this file, never graded: its conversation back
  if(state.completedLabActions && state.completedLabActions[actionId] && !graded(actionId)){ open[actionId] = Date.now(); save(); return true; }
  const ok = await __use.apply(this, arguments);
  if(ok){ open[actionId] = Date.now(); save(); }
  return ok;
};
// the debrief graded: the try is final
function closeOn(fn, action){
  if(typeof window[fn] !== "function") return;
  const __f = window[fn];
  window[fn] = async function(){
    const a = action(), t = toolOf(a), before = ((state.practiceProgress || {})[t] || {}).runs || 0;
    const r = await __f.apply(this, arguments);
    const after = ((state.practiceProgress || {})[t] || {}).runs || 0;
    if(after > before){ await load(); if(open[a]){ delete open[a]; save(); } }
    return r;
  };
}
closeOn("crEndDebrief", () => "crSendChat_" + ((typeof toolState !== "undefined" && toolState.cr && toolState.cr.setKey) || ""));
closeOn("d6crEndDebrief", () => "d6crSendChat");
window.eapaRoleplayTry = {load, graded, get open(){ return open; }, set open(v){ open = v; }};
})();
