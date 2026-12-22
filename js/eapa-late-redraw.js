/* 🔁 The portal redraws once every add-on has loaded, if it already drew itself without them (the QA crawl, 2026-12-22).
   On a normal connection a lab opened by a link, a reload or a new tab could be drawn by init() as soon as the saved
   progress arrived, before the add-on scripts after js/eapa-updates.js had loaded (that file redraws when it arrives,
   the ones after it didn't). The lab then stayed in its old format: the big navy hero, "Return to Progress", the pill
   tabs, no ACT Email or Live Simulation, until the trainee left it and came back.
   This file is the last script on the page, so when it runs every add-on is in: if the page is already drawn, draw it
   again, on the same activity. Keep its <script> tag last. */
(function(){
  if(typeof render !== "function" || !document.querySelector(".topbar")) return;
  const tool = state && state.view === "tool", label = tool && toolState && toolState.wizardLabels ? toolState.wizardLabels[toolState.wizardIndex || 0] : null;
  render();
  if(label && typeof wizardGoTo === "function" && toolState && toolState.wizardLabels){
    const i = toolState.wizardLabels.indexOf(label);
    if(i > 0) wizardGoTo(i);
  }
})();
