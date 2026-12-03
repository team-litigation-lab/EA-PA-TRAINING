/* ============================================================
   🏅 EA PA's grading: one trainee's numbers and why each one is what it is.
   What the standard 🏅 Scorecard (js/lsh-scorecard.js, set up in js/eapa-scorecard-setup.js) shows for EA PA: the trainer's
   page (Admin → 🏅 Scorecard → 🏅 Scorecards) and the trainee's own 🏅 My Scorecard. The pages are the standard's; this
   file only works out the scores, the same as before:
     • sheet(rec, {data, fb}): each day's Knowledge Check, Quick Checks, Practice Lab (the best graded run of each lab, from
       the saved bests and the work log), random task and slides reached, the day's score (every activity of the day
       together, one not done counting as 0: EAPAScore.dayTotal), the Overall (the average of the days started) and the days passed (a day is passed when its Knowledge Check is passed);
     • scoreRows(day): one graded piece per part of the day's score (Knowledge Check, Quick Checks, each Practice Lab, the
       random task, any Live Roleplay, graded but not counted): its score, why, what was done great, what was wrong and
       what could have been done better, from the grader's notes on the run that got the score.
   The day's numbers come from EAPAScore.dayRow (js/eapa-scorecard.js), as the trainee's dashboard and ranking use.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined") return;
const num = v => typeof v === "number" && !isNaN(v);
const avg = a => { const v = a.filter(num); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
const PASS = 70;
const tierOf = t => typeof displayTier === "function" ? displayTier(t) : (t || "");
const toolName = t => String((t && t.title) || "").replace(/\s*\(.*$/, "");

const slideTotals = {};
function totalSlides(d){
  if(!(d.id in slideTotals)){ try{ slideTotals[d.id] = typeof buildDaySlides === "function" ? buildDaySlides(d).length : 0; }catch(err){ slideTotals[d.id] = 0; } }
  return slideTotals[d.id];
}

/* ---------- one trainee's numbers ---------- */
// own: {data, fb}: the trainee's saved progress (progress:<id>.data) and their trainer feedback by day (feedback:<id>.days)
function sheet(rec, own){
  const x = own || (state.auditExtra || {})[rec.id];
  const data = (x && x.data) || {};
  const src = {dp: data["day-progress"] || rec.dayProgress || {}, pp: data["practice-progress"] || rec.practiceProgress || {}, qa: data["quick-check-answers"] || {}};
  const sp = data["slide-progress"] || {};
  const log = Array.isArray(data["work-log"]) ? data["work-log"] : [];
  const dayRow = window.EAPAScore && EAPAScore.dayRow;
  const days = DAYS.map(d => {
    const r = dayRow ? dayRow(d.id, src) : {dayId: d.id, d, average: null, active: false, tools: []};
    const n = totalSlides(d);
    const seen = Math.min(n, (sp[d.id] || 0) + ((sp[d.id] || src.dp[d.id]) ? 1 : 0));
    const work = log.filter(e => e && e.dayId === d.id && e.kind !== "quiz");
    const quiz = log.filter(e => e && e.dayId === d.id && e.kind === "quiz").slice(-1)[0] || null;
    // the day's Practice Lab outputs count too: every graded lab run in the work log, best per lab, alongside the
    // saved Practice Lab bests (a lab with only a graded output, and no saved best, still scores)
    const tools = (r.tools || []).map(t => Object.assign({}, t));
    work.filter(e => e.kind === "lab" && num(e.score)).forEach(e => {
      const key = e.toolId || e.label;
      let t = tools.find(x => x.t && (x.t.id === key || (!e.toolId && x.t.title === e.label)));
      if(!t){ t = {t: {id: key, title: e.label || "Practice Lab"}, runs: 0, best: null}; tools.push(t); }
      t.best = num(t.best) ? Math.max(t.best, e.score) : e.score;
      t.runs = Math.max(t.runs || 0, work.filter(x => x.kind === "lab" && (x.toolId || x.label) === key).length);
    });
    const practice = avg(tools.map(t => t.best));
    // the day's score counts every activity of the day, one not done as 0 (EAPAScore.dayTotal), once the day is started
    const active = r.active || seen > 0 || work.length > 0;
    const total = window.EAPAScore && EAPAScore.dayTotal ? EAPAScore.dayTotal(Object.assign({}, r, {d, tools}))
      : avg([r.kc, r.qc, practice, r.task].filter(num));
    return Object.assign({}, r, {d, n, seen, work, quiz, tools, practice, pp: src.pp, average: active ? total : null, active});
  });
  const scored = days.filter(r => num(r.average));
  const overall = scored.length ? Math.round(avg(scored.map(r => r.average))) : null;
  return {rec, loaded: !!x, days, overall, passedN: days.filter(r => r.passed).length, fb: (x && x.fb) || {}};
}
function status(s){
  if(!num(s.overall)) return {t: "Not started", c: "none"};
  if(s.overall >= 85) return {t: "Excellent", c: "hi"};
  if(s.overall >= PASS) return {t: "Passing", c: "ok"};
  return {t: "Needs Improvement", c: "lo"};
}


const SUBS = {accuracy: "Accuracy", presence: "Executive presence", risk: "Risk & confidentiality", efficiency: "Efficiency",
  bluf: "BLUF", composure: "Composure", act: "ACT protocol"};
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const level = v => v >= 85 ? "Proficient" : v >= PASS ? "Developing" : "Requires Remediation";
const F = v => (window.EAPAScore && EAPAScore.five ? EAPAScore.five(v) : Math.max(1, Math.min(5, v / 20))).toFixed(1);
const passLine = v => v >= PASS ? `${F(v)} / 5 (${Math.round(v)}%): 3.5 passes, so this passes.` : `${F(v)} / 5 (${Math.round(v)}%): below the 3.5 pass mark.`;
function subsLine(e){
  const xs = Object.entries((e && e.subs) || {}).filter(([k, v]) => SUBS[k] && num(v)).map(([k, v]) => `${SUBS[k]} ${v}%`);
  return xs.length ? `By area: ${xs.join(" · ")}.` : "";
}
// the run whose notes explain a score: the run that got it (the best), else the best-scoring run, else the latest
function runFor(runs, score){
  const hit = runs.filter(e => num(e.score) && e.score === score);
  if(hit.length) return hit[hit.length - 1];
  return runs.slice().sort((x, y) => (y.score || 0) - (x.score || 0))[0] || null;
}
function scoreRows(r){
  const rows = [], D = `Day ${r.dayId}`;
  // Knowledge Check
  if(num(r.kc)){
    const q = r.quiz, missed = (q && q.missed) || [], hasN = q && num(q.correct) && num(q.total);
    rows.push({name: "Knowledge Check", sub: `best of ${plural(r.tries, "attempt")}`, score: r.kc,
      why: [`Best score of ${plural(r.tries, "attempt")}${num(r.firstTry) && r.tries > 1 ? ` (first try ${r.firstTry}%)` : ""}.`,
        hasN ? `Latest try: ${q.correct} of ${q.total} questions right.` : "", passLine(r.kc)],
      great: r.kc >= 90 ? ["Knew the day's key points cold."] : r.kc >= PASS ? ["Got most of the day's key points right."]
        : hasN && q.correct ? [`${q.correct} of ${q.total} questions right.`] : [],
      wrong: missed.length ? missed.map(m => `Missed: ${m}`) : r.kc < 100 ? [`${100 - r.kc}% of the questions answered wrong (which ones wasn't recorded for this attempt).`] : [],
      better: r.kc >= 100 ? [] : [`Re-read ${D}'s slides on ${missed.length ? "the questions missed" : "the points missed"}, then retake the Knowledge Check${r.kc >= PASS ? " to lift the score" : ""}.`]});
  } else rows.push({name: "Knowledge Check", sub: "not taken yet", score: null, why: ["Not taken yet: it counts as 0 in the day's score."], great: [], wrong: [],
    better: [`Finish ${D}'s slides, then take its Knowledge Check (3.5 / 70% passes).`]});
  // Quick Checks
  if(r.qcTotal){
    const bad = r.qcTotal - r.qcRight;
    rows.push({name: "Quick Checks", sub: "on the slides", score: r.qc,
      why: [`${r.qcRight} of ${r.qcTotal} Quick Checks on ${D}'s slides answered right.`, passLine(r.qc)],
      great: r.qcRight ? [`${plural(r.qcRight, "Quick Check")} answered right.`] : [],
      wrong: bad ? [`${plural(bad, "Quick Check")} answered wrong.`] : [],
      better: bad ? ["Pause on each Quick Check and re-read the slide it follows before answering."] : []});
  }
  // each Practice Lab
  r.tools.forEach(t => {
    const id = t.t && t.t.id, name = toolName(t.t);
    const runs = r.work.filter(e => e.kind === "lab" && num(e.score) && (e.toolId === id || (!e.toolId && e.label === (t.t && t.t.title))));
    if(!num(t.best)){ rows.push({name, sub: "Practice Lab · not run yet", score: null, why: ["Not run yet: it counts as 0 in the day's score."], great: [], wrong: [],
      better: [`Open ${name} in the Practice Lab and complete every part.`]}); return; }
    const e = runFor(runs, t.best), noted = e && ((e.strengths || []).length || (e.gaps || []).length || (e.growth || []).length);
    const scores = runs.map(x => x.score + "%");
    // every activity of the lab, as the Knowledge Check counts them (js/eapa-deck-lab.js): graded, and what's still to do
    const all = (window.eapaDeckLab && eapaDeckLab.ACTIVITIES[id]) || [], marks = (((r.pp || {})[id] || {}).parts) || {};
    const legacy = window.eapaDeckLab && eapaDeckLab.isLegacy ? eapaDeckLab.isLegacy((r.pp || {})[id]) : !!(((r.pp || {})[id] || {}).legacy);   // graded before activities were counted one by one: done as it was
    const todo = legacy ? [] : all.filter(l => typeof marks[l] !== "number");
    rows.push({name, sub: `Practice Lab · best of ${plural(t.runs || runs.length || 1, "run")}`, score: t.best, run: e,
      why: [legacy ? "Graded before the lab was counted activity by activity: it counts as complete, as it was." : all.length ? `${all.length - todo.length} of ${all.length} activities graded${todo.length ? "" : ": the lab is complete"}.` : "",
        `Best of ${plural(t.runs || runs.length || 1, "run")}${scores.length > 1 ? ` (${scores.join(", ")})` : ""}.`,
        `Graded ${(e && e.tier && tierOf(e.tier)) || level(t.best)}.`, subsLine(e), passLine(t.best)],
      great: noted ? (e.strengths || []) : t.best >= PASS ? [`Passed at ${t.best}%: most of the lab done right.`] : [],
      wrong: noted ? (e.gaps || []) : t.best < 100 ? [`${100 - t.best}% of the points were lost. Which items were missed wasn't recorded: this run was scored before the lab kept its notes.`] : [],
      better: (todo.length ? [`Still to do: ${todo.join(", ")} (the Knowledge Check opens once every activity is graded).`] : [])
        .concat(noted ? (e.growth || []) : t.best < 100 ? ["Run the lab again: the next run records, item by item, what went well and what to do better."] : []),
      bare: !noted});
  });
  // the random task
  if(num(r.task)){
    const runs = r.work.filter(e => e.kind === "task"), e = runFor(runs, r.task), missed = !!(e && /missed/i.test(e.label || ""));
    rows.push({name: "Random task", sub: "the interruption during the day", score: r.task,
      why: [missed ? "The task wasn't answered in time, so it scored 0%." : `Graded ${(e && e.tier && tierOf(e.tier)) || level(r.task)}.`, passLine(r.task)],
      great: r.task >= PASS ? ["Acknowledged the interruption, planned it and closed it out in time."] : [],
      wrong: missed ? ["The task was missed: not answered before it ran out of time."] : r.task < PASS ? ["The interruption wasn't acknowledged, planned and closed out in time."] : r.task < 100 ? ["A step of the response was thin or late."] : [],
      better: r.task >= 100 ? [] : ["Acknowledge it fast, jot a three-step plan, then resolve it before going back to the lesson."]});
  }
  // a roleplay or live simulation: graded, but not part of the day's score
  const other = {};
  r.work.filter(e => e.kind === "roleplay" && num(e.score)).forEach(e => { (other[e.label || "Roleplay"] = other[e.label || "Roleplay"] || []).push(e); });
  Object.entries(other).forEach(([name, runs]) => {
    const best = Math.max(...runs.map(e => e.score)), e = runFor(runs, best);
    rows.push({name, sub: `Live Roleplay · best of ${plural(runs.length, "run")}`, score: best, run: e,
      why: [`Graded ${(e.tier && tierOf(e.tier)) || level(best)}.`, subsLine(e), "Not counted in the day's score."],
      great: e.strengths || [], wrong: e.gaps || [], better: e.growth || []});
  });
  return rows;
}
window.EAPACM = {sheet, status, scoreRows, PASS};
})();
