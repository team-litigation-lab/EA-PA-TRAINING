/* ============================================================
   🏅 EA PA's Scorecard, the standard LSH way (js/lsh-scorecard.js: the same file in every linear course).
   Every trainee the LSH Training Portal signs in (an approved trainee:<id>) is on the trainer's Scorecard by themselves,
   in their batch (one per date, however it was typed), with their scores, read again once a minute while the page is
   open. This file only plugs EA PA in: its 10 days, its 70% pass mark, the records it grades and how it grades them.

     keys      progress:<id> (day-progress, practice-progress, quick-check-answers, slide-progress, work-log) and
               feedback:<id> (the trainer's feedback by day); and trainee:<id> again, so every 100-key read has a record
               in it even when no one in the batch has started yet (a 100-key read that comes back all empty is taken
               for a failed read by the standard, and the rows shown would stay)
     compute   EA PA's own grading, unchanged (js/eapa-cm-scorecard.js EAPACM.sheet / scoreRows, on EAPAScore.dayRow):
                 a day's score  = every activity of the day together: its Knowledge Check, Quick Checks, each Practice
                                  Lab (the best run) and the random task once it has come up; one not done counts
                                  as 0 (EAPAScore.dayTotal). Shown on a 1–5 scale (percentage ÷ 20, never below 1);
                 a day's result = Passed when its Knowledge Check is passed; Needs work when the Knowledge Check is
                                  below 70%; In progress once anything is done; else Not started;
                 a day's remark = the trainer's feedback for the day (the trainee sees it once sent), else the note
                                  written from the day's scores (EAPAScore.autoRemark);
                 its pieces     = one per part of the day's score, with why it scored that, what went well, what was
                                  wrong and what to do better (a Live Roleplay is graded but not counted);
                 Overall        = the average of the days started so far; Passed when every day is passed and the
                                  Overall is 70% or more, Passing at 70% or more, else Needs work.
     pages     the trainer's: Admin → 🏅 Scorecard → 🏅 Scorecards (js/eapa-admin-shell.js);
               the trainee's: 🏅 Scorecard in the top bar (js/eapa-scorecard.js renderScorecardPage)
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || !window.LSHScorecard || typeof DAYS === "undefined") return;
const num = v => typeof v === "number" && !isNaN(v);
const PASS = (window.EAPACM && EAPACM.PASS) || 70;
const clean = xs => (xs || []).filter(x => x != null && String(x).trim() !== "");
const typing = () => { const a = document.activeElement; return !!(a && (a.tagName === "TEXTAREA" || (a.tagName === "INPUT" && !/^(checkbox|radio|button|submit)$/.test(a.type)) || a.isContentEditable)); };
const when = t => { try{ return t ? new Date(t).toLocaleDateString() : ""; }catch(e){ return ""; } };

function remarkOf(d, f, mine){
  if(f && !(f.auto && !f.editedByTrainer) && (!mine || f.status === "sent")){
    const st = mine ? "" : f.status === "sent" ? (f.readAt ? " (sent · read)" : " (sent)") : " (draft, not sent)";
    const body = f.summary || (f.strengths || [])[0] || "";
    return `✍ Trainer feedback${st}${f.rating ? " · " + f.rating : ""}${body ? ": " + body : ""}`;
  }
  return window.EAPAScore && EAPAScore.autoRemark ? EAPAScore.autoRemark(d, mine) : "";
}
function dayResult(d){
  if(!d.active) return "Not started";
  if(d.passed) return "Passed";
  if(num(d.kc) && d.kc < PASS) return "Needs work";
  return "In progress";
}
// 📚 the day's slides seen (slide-progress: the furthest slide reached; a day passed counts as seen through)
const slidesLine = (data, d, rec) => { try{
  const tot = typeof buildDaySlides === "function" ? buildDaySlides(d).length : 0; if(!tot) return "";
  const sp = (((data || {})["slide-progress"]) || {})[d.id], done = !!((((rec || {}).dayProgress) || {})[d.id] || {}).done;
  return `📚 Slides ${done ? tot : typeof sp === "number" ? Math.min(tot, sp + 1) : 0} / ${tot}`; }catch(e){ return ""; } };
function compute(rec, extra){
  const id = rec.id, mine = !!extra.__mine;
  const data = ((extra["progress:" + id] || {}).data) || {};
  const fb = mine ? (extra.__fb || {}) : (((extra["feedback:" + id] || {}).days) || {});
  // (the freshest trainee record, read with the grades, for the scores kept on it: dayProgress, practiceProgress)
  const r = Object.assign({}, rec, extra["trainee:" + id] || {});
  const s = EAPACM.sheet(r, {data, fb});
  const days = s.days.map(d => ({
    n: d.dayId, score: num(d.average) ? d.average : null, result: dayResult(d), remark: remarkOf(d, fb[d.dayId], mine),
    progress: slidesLine(data, DAYS.find(x => x.id === d.dayId) || {id: d.dayId}, r),
    pieces: EAPACM.scoreRows(d).map(x => ({name: x.name, sub: [x.sub, x.run && x.run.at ? when(x.run.at) : ""].filter(Boolean).join(" · "),
      score: num(x.score) ? x.score : null, why: clean(x.why), great: clean(x.great), wrong: clean(x.wrong), better: clean(x.better)}))
  }));
  const overall = num(s.overall) ? s.overall : null;
  const result = overall == null ? "Not started" : s.passedN === DAYS.length && overall >= PASS ? "Passed" : overall >= PASS ? "Passing" : "Needs work";
  return {days, overall, result};
}
// the signed-in trainee's own records, from this browser (the freshest copy), with only the trainer feedback sent to them
function me(){
  const id = state.traineeId || "__me";
  const data = {"day-progress": state.progress || {}, "practice-progress": state.practiceProgress || {}, "quick-check-answers": state.qcAnswers || {},
    "slide-progress": state.slideProgress || {}, "work-log": state.workLog || []};
  return {rec: {id, name: state.traineeName || "You", batch: state.traineeBatch || "", registeredAt: state.traineeRegisteredAt},
    extra: {__mine: true, __fb: Object.assign({}, state.myFeedback || {}), ["progress:" + id]: {data}}};
}
LSHScorecard.setup({
  course: "EA / PA Training",
  pass: PASS,
  // every score on a 1–5 scale (EAPAScore.five: percentage ÷ 20, never below 1), the 70% pass mark is 3.5
  show: v => (window.EAPAScore && EAPAScore.five ? EAPAScore.five(v) : Math.max(1, Math.min(5, v / 20))).toFixed(1),
  unit: "(1–5)",
  passText: "3.5 / 5",
  days: () => DAYS.map(d => ({n: d.id, title: d.title})),
  keys: id => ["progress:" + id, "feedback:" + id, "trainee:" + id],
  compute,
  list: prefix => sharedList(prefix),
  getMany: keys => sharedGetMany(keys),
  // 💬 a trainer's feedback (scfb:<id>): sharedSet answers false when the server refused it, and the Scorecard says
  // "Not saved" only when the save throws, so it throws here (without it a lost save said "Saved ✓")
  set: async (key, obj) => { if(!(await sharedSet(key, obj))) throw new Error("the server didn't keep it, try again"); return true; },
  me,
  // (the page is redrawn by the app's own render(), never while someone is typing in a text box; a dropdown that keeps
  // focus after a pick, the Scorecard's Batch and Trainee pickers, mustn't hold back the page it just asked for)
  redraw: () => { if(typing()) return; if(typeof render === "function") render(); }
});
})();
