/* ============================================================
   ↺ A trainer's "Reset Attempts" really gives the trainee another go (e.g. after a tech issue).

   The course is one try per exercise (LAB_ATTEMPT_CAP is 0, js/eapa-one-try.js), so the old reset (attempt count back to
   0 of 0) changed nothing, and a reset made while the trainee was away was skipped as "older than this page".
   Now each reset is a retry grant: every Practice Lab exercise the trainee already submitted can be submitted once more.
   • The grant is the reset's time (labAttemptsResetAt on the trainee record): a newer reset is a new grant. Resets from
     before this file (more than 30 days old) grant nothing.
   • Exercises used under the grant are kept in "lab-retry-grant" {at, used: {action: true}} (a personal key, so it
     follows the trainee to any device). Scores keep their best, as always.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof useLabAttempt !== "function" || typeof applyLabAttemptReset !== "function") return;
const KEY = "lab-retry-grant", MAX_AGE = 30 * 864e5;
const grant = () => { const g = state.labRetryGrant; return g && g.at ? g : null; };
async function save(g){ state.labRetryGrant = g; try{ await storeSet(KEY, g); }catch(e){} }
async function load(){
  if(state.labRetryGrant !== undefined) return;
  state.labRetryGrant = null;
  try{ const g = await storeGet(KEY); if(g && g.at && !state.labRetryGrant) state.labRetryGrant = g; }catch(e){}
}
// a reset on the record that this trainee hasn't been granted yet
async function take(rec){
  await load();
  const at = rec && rec.labAttemptsResetAt;
  if(!at || Date.now() - new Date(at).getTime() > MAX_AGE) return false;
  const g = grant();
  if(g && g.at >= at) return false;
  await save({at, used: {}});
  return true;
}

const __apply = applyLabAttemptReset;
applyLabAttemptReset = window.applyLabAttemptReset = async function(rec){
  const fresh = await take(rec);
  const r = await __apply.apply(this, arguments);
  return r || fresh;
};
showLabAttemptReset = window.showLabAttemptReset = async function(){
  state.labResetRenderPending = true;
  toast("🔁 Your trainer reset your Practice Lab: each exercise you already submitted can be submitted once more.");
};

// with a grant, the lab's Repeat buttons are open (useLabAttempt below still allows each exercise only once more)
const __left = labAttemptsRemaining;
labAttemptsRemaining = window.labAttemptsRemaining = function(){
  const n = __left.apply(this, arguments);
  return n > 0 || !grant() ? n : 1;
};

const __use = useLabAttempt;
useLabAttempt = window.useLabAttempt = async function(dayId, actionId){
  await load();
  const repeat = actionId && state.completedLabActions && state.completedLabActions[actionId];
  if(!repeat) return __use.apply(this, arguments);
  // a repeat: check the record for a reset this device hasn't seen yet
  if(!grant() && state.traineeId && typeof sharedGet === "function"){
    try{ const rec = await sharedGet("trainee:" + state.traineeId); if(rec) await applyLabAttemptReset(rec); }catch(e){}
  }
  const g = grant();
  if(!g || (g.used || {})[actionId]){
    toast("One try only: you've already submitted this exercise, and its result is final (Pass or Fail). If something went wrong, ask your trainer to reset your attempts.");
    return false;
  }
  await save({at: g.at, used: Object.assign({}, g.used, {[actionId]: true}), last: {actionId, t: Date.now()}});
  const ok = await __use.apply(this, arguments);
  if(!ok) await save({at: g.at, used: Object.assign({}, g.used)});
  return ok;
};
// a submission refunded moments later (blocked input, AI error) gives the retry back too
if(typeof refundLastLabAttempt === "function"){
  const __refund = refundLastLabAttempt;
  refundLastLabAttempt = window.refundLastLabAttempt = function(){
    const la = state.lastLabAttempt, g = grant();
    const r = __refund.apply(this, arguments);
    if(la && la.wasRepeat && g && g.last && g.last.actionId === la.actionId && Date.now() - g.last.t < 15000){
      const used = Object.assign({}, g.used); delete used[la.actionId];
      save({at: g.at, used});
    }
    return r;
  };
}
window.eapaAttemptReset = {take, grant};
})();
