/* 🧪 Next activity on the dashboard (2026-12-17).
   "🧪 Next activity · Day N: <activity>" sits in the footers, never in the banner: the dashboard's bottom row (beside the
   Certificate) and a lab's foot on its last activity (beside ✓ Back to Progress). It is the first Practice Lab activity, in day order,
   on a day the trainee can open, that isn't graded yet (eapaDeckLab.labLeft). It opens the lab on that activity from
   the activity's own slide in the deck (eapaDeckLab.startFromGate), so the lab's "← Back to Progress" returns there.
   With every open day's activities graded, there is no button. Loaded after js/eapa-lab-layout.js. */
(function(){
  if(typeof window.afterRender !== "function") return;
  const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const open = id => (state.isAdmin && !state.adminPreview) || typeof dayUnlocked !== "function" || dayUnlocked(id);

  function next(){
    const L = window.eapaDeckLab; if(!L || typeof L.labLeft !== "function" || typeof DAYS === "undefined") return null;
    for(const d of DAYS){
      if(!open(d.id)) continue;
      const x = L.labLeft(d.id).left[0];
      if(x) return {day: d.id, toolId: x.t.id, part: x.part, label: x.label};
    }
    return null;
  }
  function go(){
    const n = next(); if(!n) return;
    window.eapaDeckLab.startFromGate(n.day, n.toolId, n.part);
  }

  function place(){
    if(state.view !== "dashboard") return;
    const row = document.querySelector(".dash-main .bottom-actions") || document.querySelector(".bottom-actions");
    if(!row) return;
    const n = next(), had = row.querySelector(".ena-btn");
    const html = n ? `🧪 Next activity · Day ${n.day}: ${E(n.label)}` : "";
    if(!n){ if(had) had.remove(); return; }
    if(had){ if(had.innerHTML !== html) had.innerHTML = html; return; }
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-primary ena-btn"; b.innerHTML = html;
    b.title = "Open the next Practice Lab activity you haven't done yet";
    b.onclick = go;
    row.insertBefore(b, row.firstChild);
  }

  // the lab's foot, on its last activity: the next activity not graded yet (skipping the one on screen)
  if(typeof wizardNavHtml === "function"){
    const __nav = wizardNavHtml;
    wizardNavHtml = window.wizardNavHtml = function(i){
      const html = __nav.apply(this, arguments);
      if(!/✓ Back to Progress/.test(html)) return html;
      const L = window.eapaDeckLab, cur = (toolState.wizardLabels || [])[i];
      let n = null;
      if(L && typeof DAYS !== "undefined") for(const d of DAYS){
        if(!open(d.id)) continue;
        const x = L.labLeft(d.id).left.find(x => !(x.t.id === state.toolId && x.label === cur));
        if(x){ n = {day: d.id, toolId: x.t.id, part: x.part, label: x.label}; break; }
      }
      if(!n) return html;
      return html.replace(/(<button[^>]*>✓ Back to Progress)/, `<span class="ll-navl"><button type="button" class="btn btn-ghost ena-foot" onclick="eapaDeckLab.startFromGate(${n.day}, '${E(n.toolId)}', ${n.part})">🧪 Next activity · Day ${n.day}: ${E(n.label)} &rarr;</button>$1`).replace(/(✓ Back to Progress<\/button>)/, "$1</span>");
    };
  }

  const __after = window.afterRender;
  window.afterRender = function(){ const r = __after.apply(this, arguments); place(); setTimeout(place, 0); return r; };
  window.eapaNextActivity = {next, go, place};

  const st = document.createElement("style"); st.id = "eapa-next-activity"; st.textContent = `
.bottom-actions .ena-btn{border-radius:999px;padding:8px 18px;font-size:14px;font-weight:800;max-width:100%;white-space:normal;}
.wizard-nav .ena-foot{font-weight:800;}
`; document.head.appendChild(st);
})();
