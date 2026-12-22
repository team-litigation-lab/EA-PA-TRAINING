/* Practice Lab activity pages, laid out like the Settlement & Liens practice player (2026-12-11).
   A slim breadcrumb bar ("PRACTICE LAB · DAY 3 · ACTIVITY 2 OF 4 · …", with Save and Lessons in a new tab on the
   right) replaces the big navy hero. The one way back is "← Back to Progress" at the activity's foot (2026-12-17).
   The day's activities sit in a list on the left: numbered, each with its status (Not started /
   ✓ Graded · N%), the open one in navy with an orange number; "🧪 Every activity" goes back to the
   Practice Lab. The main panel opens with the activity's title, centred, and its pills.
   The old pill tabs stay in the page (hidden), so everything that drives them keeps working.
   Loaded after js/eapa-eli-tasks.js, so it is the outermost wrapper of renderToolWizard. */
(function(){
  if(typeof window.toolHead !== "function" || typeof window.renderToolWizard !== "function") return;
  const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const tool = () => (typeof PRACTICE_TOOLS !== "undefined" ? PRACTICE_TOOLS : []).find(x => x.id === state.toolId);
  const dayOf = t => {
    let d = t && t.relates ? parseInt(String(t.relates).replace(/[^0-9]/g, ""), 10) : null;
    if(!d && toolState && toolState.wizardDayId) d = toolState.wizardDayId;
    if(!d && typeof currentLabDay === "function") d = currentLabDay();
    return d || null;
  };
  const labels = () => (toolState && toolState.wizardLabels) || [];
  const idx = () => Math.min(toolState.wizardIndex || 0, Math.max(0, labels().length - 1));
  const graded = (t, label) => {
    const p = ((state.practiceProgress || {})[t.id]) || null;
    if(!p) return null;
    const v = p.parts && p.parts[label];
    if(typeof v === "number") return v;
    if(p.legacy) return typeof p.bestScore === "number" ? p.bestScore : true;
    return null;
  };
  const counted = (t, label) => {
    const a = window.eapaDeckLab && eapaDeckLab.ACTIVITIES && eapaDeckLab.ACTIVITIES[t.id];
    return !a || a.includes(label);
  };
  function status(t, label){
    const g = graded(t, label);
    if(g === true) return {cls:"ok", text:"✓ Graded"};
    if(typeof g === "number") return {cls: g >= 70 ? "ok" : "low", text:`✓ Graded · ${g}%`};
    if(!counted(t, label)) return {cls:"", text:"Practice"};
    return {cls:"", text:"Not started"};
  }

  /* 1. the breadcrumb bar */
  const __head = window.toolHead;
  window.toolHead = function(t){
    const html = __head.apply(this, arguments);
    const tpl = document.createElement("template"); tpl.innerHTML = html;
    const acts = tpl.content.querySelector(".lab-hero-actions");
    const d = dayOf(t);
    // one way back, at the foot of the activity (← Back to Progress): the bar keeps the breadcrumb, Save and Lessons in a new tab
    if(acts) acts.querySelectorAll("button").forEach(b => { if(/Return to (Progress|Day)/.test(b.textContent)) b.remove(); });
    return `
    <nav class="ll-crumbs" aria-label="Where you are">
      <div class="ll-path">
        <span class="ll-trail"><span>Practice Lab</span>${d ? `<span>Day ${d}</span>` : ""}<span id="llCrumbN"></span><b id="llCrumbName">${E(t.title)}</b></span>
      </div>
      <div class="lab-hero-actions ll-actions">${acts ? acts.innerHTML : ""}</div>
    </nav>
    <div class="ll-chips-keep" hidden><div class="lab-chips" id="labChips"></div></div>
    <div class="tool-shell lab-shell ll-shell"><div id="toolBody"></div></div>`;
  };

  /* 2. the day's activities on the left, the activity's title and pills on top */
  const __rtw = window.renderToolWizard;
  renderToolWizard = window.renderToolWizard = function(dayId, parts){
    const html = __rtw.apply(this, arguments);
    // the screens drawn are the wizard's own labels: an inner add-on may add one (the ACT Email, first)
    const ls = labels().length ? labels() : (parts || []).map(p => p && p.label);
    const t = tool(); if(!t || !ls.length) return html;
    const d = dayOf(t);
    return `<div class="ll-grid">
      <aside class="ll-side" aria-label="${d ? `Day ${d}'s activities` : "Activities"}">
        <div class="ll-side-h">${d ? `Day ${d}'s activities` : "This lab's activities"}</div>
        <ol class="ll-list">${ls.map((l, i) => `<li><button type="button" class="ll-item" data-ll="${i}" onclick="wizardGoTo(${i})"><span class="ll-n">${i + 1}</span><span class="ll-t"><b>${E(l)}</b><small class="ll-st"></small></span></button></li>`).join("")}</ol>
        <a class="ll-every" onclick="goto('practice')">🧪 Every activity</a>
      </aside>
      <div class="ll-main">
        <header class="ll-mhead"><h2 id="llTitle"></h2><div class="ll-pills" id="llPills"></div></header>
        ${html}
      </div>
    </div>`;
  };

  /* 3. keep the list, the bar and the pills in step with the open activity and its grades */
  function refresh(){
    if(state.view !== "tool") return;
    const slot = document.getElementById("navBackSlot"); if(slot && slot.innerHTML) slot.innerHTML = "";   // the way back is at the foot
    const t = tool(); if(!t) return;
    const ls = labels(), n = ls.length, i = idx();
    const nEl = document.getElementById("llCrumbN"), nameEl = document.getElementById("llCrumbName");
    if(nEl) nEl.textContent = n ? `Activity ${i + 1} of ${n}` : "";
    if(nameEl) nameEl.textContent = n ? ls[i] : t.title;
    document.querySelectorAll(".ll-item").forEach(b => {
      const k = +b.dataset.ll, st = status(t, ls[k]);
      b.classList.toggle("active", k === i);
      b.setAttribute("aria-current", k === i ? "step" : "false");
      const s = b.querySelector(".ll-st"); if(s){ s.textContent = st.text; s.className = "ll-st " + st.cls; }
    });
    const title = document.getElementById("llTitle"); if(title) title.textContent = ls[i] || t.title;
    const pills = document.getElementById("llPills");
    const on = document.querySelector(".ll-item.active");   // on a phone the list scrolls sideways: keep the open one in view
    if(on && on.parentElement && on.closest(".ll-list") && on.closest(".ll-list").scrollWidth > on.closest(".ll-list").clientWidth){
      const L = on.closest(".ll-list"); L.scrollLeft = Math.max(0, on.parentElement.offsetLeft - 12);
    }
    if(pills && n){
      const st = status(t, ls[i]);
      const lp = window.eapaDeckLab && eapaDeckLab.labProgress ? eapaDeckLab.labProgress(t.id) : null;
      const html = `<span>Activity ${i + 1} of ${n}</span>`
        + `<span class="${st.cls}">${st.text === "Not started" ? "◻ Not started" : E(st.text)}</span>`
        + (lp && lp.total ? `<span>${lp.done} of ${lp.total} graded${lp.best != null ? ` · best ${lp.best}%` : ""}</span>` : "")
        + `<span>🎯 One try · Pass 70%+</span>`;
      if(pills.innerHTML !== html) pills.innerHTML = html;
    }
    // the title is on top now: drop the duplicate "Activity N of M" and the heading that only repeats the name
    document.querySelectorAll("#toolBody .wizard-screen").forEach((sc, k) => {
      const h = sc.querySelector("h3[data-lab-lead]");
      const bare = x => String(x || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
      if(h && bare(h.textContent) && bare(h.textContent) === bare(ls[k])) h.classList.add("ll-dup");
    });
  }
  window.eapaLabLayout = {refresh};
  // the activity's foot is the one way back: "← Back to Progress" beside "← Previous", and on the last activity
  // "✓ Back to Progress". It goes to the day (to the slide the lab was opened from, js/eapa-deck-lab.js), or to the
  // Practice Lab for a lab drawn without its day.
  if(typeof wizardNavHtml === "function"){
    const __nav = wizardNavHtml;
    wizardNavHtml = window.wizardNavHtml = function(){
      const html = __nav.apply(this, arguments), d = (toolState && toolState.wizardDayId) || dayOf(tool());
      const go = d ? `returnToLessonCard(${d})` : `goto('practice')`;
      if(/✓ Return to Progress/.test(html))
        return html.replace(/&larr; Back<\/button>/, "&larr; Previous</button>")
                   .replace(/onclick="[^"]*">✓ Return to Progress/, `onclick="${go}">✓ Back to Progress`);
      return html.replace(/(<button[^>]*>)&larr; Back<\/button>/, `<span class="ll-navl"><button type="button" class="btn btn-ghost nav-progress" onclick="${go}">&larr; Back to Progress</button>$1&larr; Previous</button></span>`);
    };
  }
  const __go = window.wizardGoTo;
  wizardGoTo = window.wizardGoTo = function(){ const r = __go.apply(this, arguments); refresh(); return r; };
  const __after = window.afterRender;
  if(typeof __after === "function") window.afterRender = function(){ const r = __after.apply(this, arguments); refresh(); setTimeout(refresh, 0); setTimeout(refresh, 400); return r; };
  const __bump = window.bumpPracticeProgress;
  if(typeof __bump === "function") bumpPracticeProgress = window.bumpPracticeProgress = function(){
    const r = __bump.apply(this, arguments);
    Promise.resolve(r).then(() => setTimeout(refresh, 50), () => {});
    return r;
  };

  const s = document.createElement("style"); s.id = "eapa-lab-layout"; s.textContent = `
.ll-crumbs{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:#fff;border:1px solid var(--line);border-radius:14px;padding:10px 16px;margin:4px 0 16px;box-shadow:0 1px 2px rgba(30,35,64,.05);}
.ll-path{display:flex;align-items:center;gap:14px;flex-wrap:wrap;min-width:0;}
.ll-back{font-weight:800;font-size:15px;color:var(--navy);cursor:pointer;text-decoration:none;white-space:nowrap;}
.ll-back:hover{color:var(--orange);}
.ll-trail{display:flex;align-items:center;flex-wrap:wrap;gap:0;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#6B7088;}
.ll-trail > *:not(:first-child)::before{content:"·";margin:0 8px;color:#A3A7BA;}
.ll-trail > b{color:var(--navy);text-transform:none;letter-spacing:0;font-size:15px;}
.ll-trail #llCrumbN:empty{display:none;}
.ll-actions .lab-save-status{color:#1F7A4A;font-size:12.5px;font-weight:700;}
.ll-actions .lab-hbtn{background:#fff;color:var(--navy);border:1px solid var(--line);font-weight:700;}
.ll-actions .lab-hbtn:hover{border-color:var(--orange);color:var(--navy);}
.ll-navl{display:inline-flex;gap:8px;flex-wrap:wrap;}
.ll-actions .lab-hbtn:last-child{background:var(--navy);color:#fff;border-color:var(--navy);}
.ll-actions .lab-hbtn:last-child:hover{background:var(--orange);border-color:var(--orange);color:#fff;}
.lab-shell.ll-shell{padding:0 !important;background:transparent !important;border:none !important;box-shadow:none !important;backdrop-filter:none !important;}
.ll-grid{display:grid;grid-template-columns:260px minmax(0,1fr);gap:18px;align-items:start;}
.ll-side{position:sticky;top:84px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 10px;max-height:calc(100vh - 164px);overflow:auto;} /* stops above the 💬 Feedback button in the corner (the crawl, 2026-12-22) */
.ll-side-h{font-size:12.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#6B7088;padding:2px 8px 10px;}
.ll-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;}
.ll-list li{list-style:none;margin:0;padding:0;}
.ll-list li::before{content:none !important;}
.ll-item{display:flex;align-items:flex-start;gap:10px;width:100%;text-align:left;background:transparent;border:1px solid transparent;border-radius:10px;padding:9px 10px;cursor:pointer;font:inherit;color:var(--navy);}
.ll-item:hover{background:#F3F4F9;}
.ll-item .ll-n{flex:0 0 26px;height:26px;border-radius:50%;background:#EEF0F6;color:var(--navy);display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;}
.ll-item .ll-t{display:flex;flex-direction:column;gap:2px;min-width:0;}
.ll-item .ll-t b{font-size:14.5px;font-weight:800;line-height:1.3;color:inherit;}
.ll-item .ll-st{font-size:12.5px;font-weight:700;color:#6B7088;}
.ll-item .ll-st.ok{color:#1F7A4A;}
.ll-item .ll-st.low{color:#B0452F;}
.ll-item.active{background:var(--navy);border-color:var(--navy);color:#fff;}
.ll-item.active .ll-n{background:var(--orange);color:#fff;}
.ll-item.active .ll-st,.ll-item.active .ll-st.ok,.ll-item.active .ll-st.low{color:#C9CDE0;}
.ll-every{display:block;margin:10px 8px 2px;padding-top:10px;border-top:1px solid var(--line);font-weight:800;font-size:14px;color:var(--navy);cursor:pointer;text-decoration:none;}
.ll-every:hover{color:var(--orange);}
.ll-main{background:#fff;border:1px solid var(--line);border-radius:14px;padding:20px 24px 24px;min-width:0;}
.ll-mhead{text-align:center;margin:0 0 16px;}
.ll-mhead h2{font-size:26px;font-weight:800;color:var(--navy);margin:0 0 10px;line-height:1.25;}
.ll-pills{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;}
.ll-pills span{display:inline-flex;align-items:center;gap:6px;background:#F3F4F9;border:1px solid var(--line);color:var(--navy);border-radius:999px;padding:5px 14px;font-size:13.5px;font-weight:800;}
.ll-pills span.ok{background:#EAF6EF;border-color:#A9DABD;color:#1F7A4A;}
.ll-pills span.low{background:#FDEEEA;border-color:#F0B9AC;color:#B0452F;}
.ll-main .wizard-tabs,.ll-main #wizardPartLabel,.ll-main .lab-kicker,.ll-main h3.ll-dup{display:none !important;}
@media(max-width:900px){
  .ll-grid{grid-template-columns:1fr;}
  .ll-side{position:static;max-height:none;}
  .ll-list{flex-direction:row;overflow-x:auto;gap:6px;padding-bottom:4px;}
  .ll-list li{flex:0 0 auto;}
  .ll-item{width:auto;min-width:170px;}
  .ll-main{padding:16px 14px;}
  .ll-mhead h2{font-size:22px;}
}`;
  document.head.appendChild(s);
})();
