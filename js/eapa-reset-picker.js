/* ============================================================
   ↺ RESET ATTEMPTS ASKS WHICH ACTIVITIES (the owner: "the reset attempt button should ask which of the activities
   should be reset")
   A trainer's ↺ Reset Attempts opens a list of the Practice Lab activities the trainee has already submitted, by day;
   the trainer ticks the ones to give back (or ☑ All) and confirms. Only those can be submitted once more: the reset is
   kept on the trainee record as labResetActions (the action ids) beside labAttemptsResetAt, and js/eapa-attempt-reset.js
   grants a retry on those alone. A reset made before this file (no labResetActions) still covers every exercise.
   ACTIONS names each one-try action: the day and the activity it is.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined") return;
// each one-try action (useLabAttempt's id): [day, activity]; the per-day ones are made below
const ACTIONS = {
  reviewD1ActEmail: [1, "ACT Email"], reviewD1DossierAI: [1, "Client Dossier"],
  runFm2Prompt: [2, "Prompt Engineering"], reviewFm2Plan: [2, "The Full Scenario"], finishEmailSim: [2, "Inbox Triage"],
  submitCalendar: [3, "Calendar Conflict Resolver"], checkCalendarPrompt: [3, "Daily Briefing Prompt"],
  generateProactiveTasks: [3, "Proactive EA Tasks (generated)"], proactiveTaskList: [3, "Proactive EA Tasks"], reviewTripCrisis: [3, "Travel & the Trip That Breaks"], bookingDesk: [3, "Booking Desk"],
  tmPushback: [4, "Prioritize the Day"], reviewOutboundCalls: [4, "Prospect Call Log"], reviewLeadGenPlan: [4, "Lead Generation Practice"],
  endIntakeCallDebrief: [4, "Live Intake Call Simulator"], emailOutreachSim: [4, "Email Outreach Simulator"],
  reviewI5Binder: [5, "Home Binder"], familyTrip: [5, "Family Trip: Spain"],
  checkC6Recovery: [6, "Recovery Memo"], d6crSendChat: [6, "Crisis Roleplay"], reviewComplianceAuditResponse: [6, "Compliance Audit Simulation"], checkC6FlMemo: [6, "Florida Satellite Office"],
  checkSoa: [7, "Trust Ledger Reconciliation"], submitAttnDetail: [7, "Attention to Detail Test"],
  reviewAi8Containment: [8, "Contain the Leak"], reviewCrisisRecommendation: [8, "Recommendation & Action Plan"], reviewCrisisClient: [8, "The Client Conversation"],
  checkC9Invite: [9, "Event Invite & Registration Form"], checkC9Notes: [9, "Meeting Notes & Action Items"], checkC9Review: [9, "Negative Review Response"],
  checkS10Campaign: [10, "Campaign Math"],
  actHabit: [null, "ACT Email (an earlier day)"]
};
const TOOL_DAY = {calendar: 3, coldcalling4: 4, insurance5: 5, projectcompliance6: 6, financial: 7, accessincident8: 8, compliance9: 9, socialmedia10: 10};
function info(id){
  id = String(id || "");
  if(ACTIONS[id]) return {id, day: ACTIONS[id][0], label: ACTIONS[id][1]};
  const auto = window.eapaCheckOnce && window.eapaCheckOnce.CHECKS[id];   // the auto-checked exercises (js/eapa-check-once.js, loaded later)
  if(auto) return {id, day: auto[0], label: auto[1]};
  let m;
  if((m = /^liveSim(\d+)$/.exec(id))) return {id, day: +m[1], label: "Live Simulation"};
  if((m = /^actHabit(\d+)$/.exec(id))) return {id, day: +m[1], label: "ACT Email"};
  if((m = /^crSendChat_(.+)$/.exec(id))) return {id, day: TOOL_DAY[m[1]] || (typeof toolIdToDayId === "function" ? toolIdToDayId(m[1]) : null), label: "Crisis Roleplay"};
  return {id, day: null, label: id};
}
window.eapaLabActions = {info, dayOf: id => info(id).day};

/* ---------- the trainer's picker ---------- */
const esc_ = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const __reset = window.resetTraineeLabAttempts;
async function submitted(id){
  // the trainee's submitted actions: their record's copy, then their own saved list (whichever has more)
  let rec = null, own = null;
  try{ rec = await sharedGet("trainee:" + id); }catch(e){}
  try{ if(typeof sharedGetMany === "function"){ const p = (await sharedGetMany(["progress:" + id]))[0]; own = p && p.data && p.data["completed-lab-actions"]; } }catch(e){}
  const done = Object.assign({}, (rec && rec.completedLabActions) || {}, own && typeof own === "object" ? own : {});
  return {rec, ids: Object.keys(done).filter(k => done[k])};
}
function close(){ const m = document.getElementById("rpModal"); if(m) m.remove(); }
async function open(traineeId){
  close();
  const wrap = document.createElement("div"); wrap.id = "rpModal"; wrap.className = "rp-back";
  wrap.innerHTML = `<div class="rp-box" role="dialog" aria-modal="true" aria-labelledby="rpTitle"><h3 id="rpTitle">↺ Reset Attempts</h3><p class="rp-sub">Reading what they've submitted…</p></div>`;
  wrap.addEventListener("click", ev => { if(ev.target === wrap) close(); });
  document.body.appendChild(wrap);
  const {rec, ids} = await submitted(traineeId);
  const box = wrap.querySelector(".rp-box"); if(!box) return;
  const name = (rec && (rec.fullName || rec.name)) || "this trainee";
  const items = ids.map(info).sort((a, b) => (a.day || 99) - (b.day || 99) || a.label.localeCompare(b.label));
  const byDay = {}; items.forEach(x => { (byDay[x.day || "other"] = byDay[x.day || "other"] || []).push(x); });
  box.innerHTML = `<h3 id="rpTitle">↺ Reset Attempts: ${esc_(name)}</h3>
    <p class="rp-sub">Which activities should ${esc_(name.split(" ")[0])} be able to submit again? Each one ticked can be submitted <b>once more</b>; the rest stay final.</p>
    ${items.length ? `<label class="rp-all"><input type="checkbox" onchange="eapaResetPicker.all(this.checked)"> <b>All ${items.length} submitted activities</b></label>
      <div class="rp-list">${Object.keys(byDay).map(d => `<div class="rp-day"><b>${d === "other" ? "Other" : "Day " + esc_(d)}</b>${byDay[d].map(x =>
        `<label><input type="checkbox" class="rp-cb" value="${esc_(x.id)}" onchange="eapaResetPicker.count()"> ${esc_(x.label)}</label>`).join("")}</div>`).join("")}</div>`
      : `<p class="rp-none">${esc_(name)} hasn't submitted any Practice Lab activity yet: there is nothing to reset.</p>`}
    <div class="rp-btns"><button type="button" class="btn btn-ghost btn-sm" onclick="eapaResetPicker.close()">Cancel</button>
      ${items.length ? `<button type="button" class="btn btn-navy btn-sm" id="rpGo" disabled onclick="eapaResetPicker.go('${esc_(traineeId)}')">Reset the ticked activities</button>` : ""}</div>`;
}
function picked(){ return [...document.querySelectorAll("#rpModal .rp-cb:checked")].map(x => x.value); }
function count(){
  const n = picked().length, b = document.getElementById("rpGo"), all = document.querySelector("#rpModal .rp-all input");
  if(b){ b.disabled = !n; b.textContent = n ? `Reset ${n} activit${n === 1 ? "y" : "ies"}` : "Reset the ticked activities"; }
  if(all) all.checked = n && n === document.querySelectorAll("#rpModal .rp-cb").length;
}
function all(on){ document.querySelectorAll("#rpModal .rp-cb").forEach(x => { x.checked = on; }); count(); }
async function go(traineeId){
  const ids = picked(); if(!ids.length) return;
  const b = document.getElementById("rpGo"); if(b){ b.disabled = true; b.textContent = "Resetting…"; }
  const rec = await sharedGet("trainee:" + traineeId);
  if(!rec){ if(b){ b.disabled = false; b.textContent = "Try again"; } return; }
  rec.labResetRequestedAt = null;   // answered
  rec.labAttemptsGlobal = 0;
  rec.labAttemptsByDay = {};
  rec.labAttemptsResetAt = new Date().toISOString();
  rec.labResetActions = ids;        // only these: js/eapa-attempt-reset.js
  await sharedSet("trainee:" + traineeId, rec);
  if(state.adminData){
    const i = state.adminData.findIndex(x => x.id === traineeId);
    if(i !== -1) state.adminData[i] = rec;
    const w = document.getElementById("adminRowsWrap"); if(w && typeof renderAdminRows === "function") w.innerHTML = renderAdminRows();
  }
  close();
  if(typeof render === "function" && state.view === "admin") try{ render(); }catch(e){}
  toast(`Reset for ${rec.name || "the trainee"}: ${ids.map(x => { const k = info(x); return (k.day ? "Day " + k.day + " " : "") + k.label; }).join(", ")}. Their open page updates within about 10 seconds.`);
}
window.eapaResetPicker = {open, close, all, count, go, submitted};
// the row's ↺ Reset Attempts (index.html, js/eapa-admin-shell.js) opens the picker
window.resetTraineeLabAttempts = resetTraineeLabAttempts = function(traineeId){ return open(traineeId); };
window.resetTraineeLabAttempts.__all = __reset;   // (the old reset: every exercise)

const st = document.createElement("style"); st.id = "eapa-reset-picker"; st.textContent = `
.rp-back{position:fixed;inset:0;z-index:9000;background:rgba(20,23,40,.55);display:flex;align-items:center;justify-content:center;padding:16px;}
.rp-box{background:#fff;border-radius:14px;max-width:620px;width:100%;max-height:86vh;overflow:auto;padding:20px 22px;box-shadow:0 30px 60px -20px rgba(0,0,0,.5);font-family:'Inter',Arial,sans-serif;color:#1E2340;}
.rp-box h3{margin:0 0 6px;font:900 21px/1.25 'Poppins','Inter',sans-serif;color:#1E2340;}
.rp-sub{margin:0 0 12px;font:600 15px/1.45 'Inter',sans-serif;color:#2B3147;} .rp-none{font:700 15px/1.45 'Inter',sans-serif;padding:12px;border-radius:10px;background:#F4F6FB;}
.rp-all{display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:10px;background:#FFF4E8;border:1px solid #F2D2B0;font:600 15px 'Inter',sans-serif;cursor:pointer;}
.rp-list{display:flex;flex-direction:column;gap:10px;margin:12px 0;}
.rp-day{border:1px solid #E1E5EE;border-radius:10px;padding:8px 12px;} .rp-day > b{display:block;font:800 14px 'Inter',sans-serif;color:#B5651F;text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px;}
.rp-day label{display:flex;align-items:center;gap:8px;padding:5px 0;font:700 15px 'Inter',sans-serif;cursor:pointer;}
.rp-box input[type=checkbox]{width:18px;height:18px;accent-color:#1E2340;}
.rp-btns{display:flex;justify-content:flex-end;gap:8px;margin-top:6px;}
`;
document.head.appendChild(st);
})();
