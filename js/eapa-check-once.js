/* ============================================================
   🎯 THE AUTO-CHECKED EXERCISES ARE ONE TRY TOO (the QA crawl, 2026-12-22; the owner's decision)
   Nineteen Practice Lab exercises are checked in the page, not by the AI grader: the matching, sorting, checklist and
   math ones (CHECKS below). They sat under the "One try · Pass or Fail" banner, yet each click of their Check button
   saved another run: a blank Engagement Rate check saved 0%, a second check saved again, and the dashboard's average
   counted both. Now:
     • a blank or incomplete submission is refused with a message and saves nothing (each check's own "first" toast;
       the Engagement Rate and Event Follow-Up checks, which had none, have one in index.html);
     • the first real submission is the score. It spends the exercise's one try (useLabAttempt, under the check's own
       name, so a trainer's ↺ Reset Attempts can give it back: js/eapa-reset-picker.js names each one). A later check
       still shows its feedback, but the score saved stays the first one.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || window.eapaCheckOnce || typeof bumpPracticeProgress !== "function") return;
// the check (its Check button's function) → [day, activity]
const CHECKS = {
  checkD1Dossier: [1, "Client Dossier"], checkD1Tracker: [1, "Preference Trackers"],
  checkFm2Checklist: [2, "Anticipate the Real Need"],
  checkI5Category: [5, "Classify the Risk"], checkI5Strategy: [5, "Match the Strategy"],
  checkC6License: [6, "Compliance Risk"], checkC6Kpi: [6, "Operational Warning Signs"], checkComplianceAudit: [6, "Compliance Audit Simulation"], checkC6Fl: [6, "Florida Satellite Office"],
  checkAudit: [7, "Invoice & Bill Audit"], checkInvAging: [7, "Invoice Follow-Up"],
  checkAi8Audit: [8, "Least-Privilege Access Audit"], checkAi8Verify: [8, "Verify Before You Disclose"], checkCrisisTriage: [8, "The Firm Is Exposed — Size It"],
  checkC9Reg: [9, "Event Follow-Up"], checkC9Cle: [9, "CLE Compliance Dashboard"], checkC9Awards: [9, "Awards Tracker"],
  checkS10Rates: [10, "Engagement Rate"], checkS10Versions: [10, "Version Matching"]
};
// the check running now: its score, when it reaches bumpPracticeProgress, is a real submission (it got past the check's
// own "answer everything first")
let running = null;
Object.keys(CHECKS).forEach(fn => {
  const inner = window[fn];
  if(typeof inner !== "function" || inner.__checkOnce) return;
  const once = async function(){
    const me = {actionId: fn, day: CHECKS[fn][0]};
    running = me;
    try{ return await inner.apply(this, arguments); }
    finally{ if(running === me) running = null; }
  };
  once.__checkOnce = true;
  window[fn] = once;
});
const __bump = bumpPracticeProgress;
bumpPracticeProgress = window.bumpPracticeProgress = async function(toolId, score){
  const me = running;
  if(me && typeof score === "number" && (typeof toolIdToDayId !== "function" || toolIdToDayId(toolId) === me.day)){
    running = null;
    // already submitted: useLabAttempt says the result is final; the feedback shown stays, the saved score doesn't change
    if(!(await useLabAttempt(me.day, me.actionId))) return;
    state.lastLabAttempt = null;   // (graded on the spot: nothing for a failed AI review to give back)
  }
  return __bump.apply(this, arguments);
};
window.eapaCheckOnce = {CHECKS};
})();
