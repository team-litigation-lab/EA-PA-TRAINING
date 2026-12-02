/* ============================================================
   🗺 The day's roadmap: the day's agenda slide (Day N · Today's agenda), with every section a way into the deck.

   • ⌂ Roadmap (the bar under a lesson's slide) and ← Back to roadmap (the Knowledge Check's footer) open the day's
     agenda, not the dashboard.
   • On the agenda, each section is a link: it opens that section's first topic in the deck.
   • ← Back to roadmap at the top of a day opens its agenda (on the agenda, the dashboard), and every topic in a day card's
     ☰ Topics list opens that topic's slide.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof buildDaySlides !== "function") return;
function agendaIndex(d){ const i = buildDaySlides(d).findIndex(s => s && s.type === "agenda"); return i < 0 ? 0 : i; }
// the day's agenda slide (the dashboard if there's no day open)
function roadmap(dayId){
  const d = DAYS.find(x => x.id === (dayId || state.dayId));
  if(!d){ goto("dashboard"); return; }
  if(state.view !== "day" || state.dayId !== d.id) goto("day", d.id);
  state.dayViewMode = "slides"; state.quizSubmitted = false; state.slideInterstitial = null;
  state.lessonSlide = agendaIndex(d); state.slidePage = 0;
  window.scrollTo({top: 0}); render();
}
// a section of the agenda: its first topic's first slide
function openSection(dayId, k){
  const d = DAYS.find(x => x.id === dayId); if(!d || typeof daySections !== "function") return;
  const s = daySections(d)[k]; if(!s || !s.items.length) return;
  const slides = buildDaySlides(d), i = slides.findIndex(x => x && x.type === "topic" && x.lessonIndex === s.items[0]);
  if(i < 0) return;
  if((state.maxSlideReached || 0) < i) state.maxSlideReached = i;
  if(typeof goToSlide === "function") goToSlide(i); else { state.lessonSlide = i; render(); }
}
// one topic of the day: its first slide (from the dashboard's ☰ Topics list too)
function openTopic(dayId, li){
  const d = DAYS.find(x => x.id === dayId); if(!d) return;
  if(typeof dayUnlocked === "function" && !dayUnlocked(d.id)){ goto("day", d.id); return; }
  document.querySelectorAll(".topics-overlay").forEach(o => o.remove());
  const i = buildDaySlides(d).findIndex(x => x && x.type === "topic" && x.lessonIndex === li);
  if(state.view !== "day" || state.dayId !== d.id) goto("day", d.id);
  state.dayViewMode = "slides"; state.quizSubmitted = false; state.slideInterstitial = null;
  if(i < 0){ state.lessonSlide = agendaIndex(d); window.scrollTo({top: 0}); render(); return; }
  if((state.maxSlideReached || 0) < i) state.maxSlideReached = i;
  state.lessonSlide = i; state.slidePage = 0; window.scrollTo({top: 0}); render();
}
// "← Back to roadmap" at the top of the day: the day's agenda; on the agenda itself, the dashboard
function back(dayId){
  const d = DAYS.find(x => x.id === dayId);
  if(d && state.view === "day" && state.dayId === d.id && state.dayViewMode === "slides" && state.lessonSlide === agendaIndex(d)){ goto("dashboard"); return; }
  roadmap(dayId);
}
if(typeof renderDay === "function"){
  const __day = renderDay;
  renderDay = window.renderDay = function(id){
    const out = __day.apply(this, arguments);
    if(typeof out !== "string" || (typeof dayUnlocked === "function" && !dayUnlocked(id))) return out;
    return out.replace(/<a class="back-link" onclick="goto\('dashboard'\)">&larr; Back to roadmap<\/a>/g, `<a class="back-link" onclick="eapaRoadmap.back(${+id})" title="The day's roadmap: its agenda">&larr; Back to roadmap</a>`);
  };
}
// the dashboard's ☰ Topics: every topic opens its slide in the deck
if(typeof showDayTopics === "function"){
  const __topics = showDayTopics;
  showDayTopics = window.showDayTopics = function(dayId){
    const r = __topics.apply(this, arguments);
    const modal = [...document.querySelectorAll(".topics-overlay")].pop();
    if(modal && (typeof dayUnlocked !== "function" || dayUnlocked(dayId))) modal.querySelectorAll("ol").forEach(ol => {
      const start = (parseInt(ol.getAttribute("start"), 10) || 1) - 1;
      [...ol.children].forEach((li, n) => { li.classList.add("xa-go"); li.setAttribute("role", "button"); li.tabIndex = 0; li.title = "Open this topic in the deck";
        const go = () => openTopic(dayId, start + n);
        li.addEventListener("click", go); li.addEventListener("keydown", e => { if(e.key === "Enter" || e.key === " "){ e.preventDefault(); go(); } }); });
    });
    return r;
  };
}
// the agenda's sections become links into the deck
if(typeof renderDayAgenda === "function"){
  const __agenda = renderDayAgenda;
  renderDayAgenda = window.renderDayAgenda = function(d){
    const out = __agenda.apply(this, arguments);
    if(typeof out !== "string") return out;
    let k = 0;
    return out.replace(/(<ol class="xa-list">)([\s\S]*?)(<\/ol>)/, (_, a, list, z) => a + list.replace(/<li>/g, () => {
      const n = k++; return `<li class="xa-go" role="button" tabindex="0" title="Open this part of the deck" onclick="eapaRoadmap.openSection(${d.id}, ${n})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();eapaRoadmap.openSection(${d.id}, ${n})}">`; }) + z);
  };
}
// ⌂ Roadmap under the slide: the day's agenda
if(typeof dayFootLinksInner === "function"){
  const __foot = dayFootLinksInner;
  dayFootLinksInner = window.dayFootLinksInner = function(){
    return String(__foot.apply(this, arguments)).replace(/onclick="goto\('dashboard'\)" title="Back to the roadmap"/, `onclick="eapaRoadmap.open()" title="The day's roadmap: its agenda"`);
  };
}
window.eapaRoadmap = {open: roadmap, openSection, openTopic, back, agendaIndex};

const st = document.createElement("style"); st.id = "eapa-roadmap"; st.textContent = `
.xa-list li.xa-go,.topics-modal li.xa-go{cursor:pointer;transition:background .15s, box-shadow .15s;border-radius:12px;}
.xa-list li.xa-go:hover,.xa-list li.xa-go:focus-visible,.topics-modal li.xa-go:hover,.topics-modal li.xa-go:focus-visible{background:#FFF4E8;box-shadow:inset 4px 0 0 #DB8437;outline:none;}
`;
(document.head || document.documentElement).appendChild(st);
})();
