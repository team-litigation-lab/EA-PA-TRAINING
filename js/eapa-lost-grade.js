/* ============================================================
   A TRY WHOSE GRADE NEVER CAME BACK IS GIVEN BACK
   Before the grader had room for its whole reply (index.html runRubricEvaluation, 2000 tokens), a long Calendar Conflict
   Resolver week or Proactive EA Task List could be cut off part-way ("Unterminated string in JSON"): the trainee's one try
   was spent and no grade was saved, so the page said "submitted" with nothing to show. Every graded run is written to the
   work log (index.html wrapEvaluators → logWork, its label); a try marked used with no graded run under its label never got
   its grade, so it is given back once, on load. A work log at its 300-entry cap may have dropped old runs: it is left alone.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined") return;
// the one-try action → the label its graded run is logged under (the start of it)
const LOST = { submitCalendar: "Calendar Conflict Resolver", proactiveTaskList: "Proactive EA Task List" };
function graded(label){ return (state.workLog || []).some(w => w && w.kind === "lab" && typeof w.label === "string" && w.label.indexOf(label) === 0 && w.score != null); }
async function giveBack(){
  const done = state.completedLabActions; if(!done || !state.traineeId) return [];
  if(!Array.isArray(state.workLog) || state.workLog.length >= 300) return [];
  const back = Object.keys(LOST).filter(id => done[id] && !graded(LOST[id]));
  if(!back.length) return [];
  back.forEach(id => { delete done[id]; });
  try{ await storeSet("completed-lab-actions", done); }catch(e){}
  try{ if(typeof syncToLedger === "function") await syncToLedger(); }catch(e){}
  try{ if(typeof refreshLabAttemptBanners === "function") refreshLabAttemptBanners(); }catch(e){}
  try{ toast(`Your ${back.map(id => LOST[id]).join(" and ")} wasn't graded last time, so your try is back: submit it again.`); }catch(e){}
  return back;
}
// (ready: settles once the on-load pass has run, or after a minute without a signed-in trainee)
let n = 0, done_;
const ready = new Promise(r => { done_ = r; });
window.eapaLostGrade = {giveBack, LOST, ready};
(function wait(){
  if(typeof state !== "undefined" && state.storageReady && state.traineeId) giveBack().then(done_, done_);
  else if(n++ < 120) setTimeout(wait, 500); else done_([]);
})();
})();
