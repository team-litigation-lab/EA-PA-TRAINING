/* ============================================================
   🎨 LSH Nexus design standard: the look, and only the look (every LSH course)
   ------------------------------------------------------------
   The brand tokens, type and frames of the LSH Nexus portal, laid over whatever the course's engine draws.
   Presentation only: no route, link, onclick, tab state, saved key, API call or score is touched; every rule is
   CSS on classes the pages already render, so a page this file has never heard of keeps its own look.

     • Colors   Deep Midnight Navy #1A2238 / #1E2742 (bars, heroes, active tabs), Slate Navy #253052 / #2B3654
                (sub-banners, hovers), white cards, canvas #F4F6F9; LSH burnt orange #D97724; gold #E8B84B and the
                gold gradient (active nav tab, Start / Next CTAs).
     • Type     League Spartan in the lesson content (the slides, their header and dock, the Practice Lab pages);
                Plus Jakarta Sans for the rest of the interface and its reading copy; Merriweather 700 for the flagship headers
                only (the module hero title, the Case / Client Profile name, a dossier section heading, the
                Knowledge Check title, the Batch Sheet and Scorecard headers). Tabular numbers on counters.
     • Radii    14px outer cards, 12px lesson / directory cards, 10px dossier tabs and portrait frames, 8px inner
                bars and text boxes, full pills for tags and navigation.
     • Brand    the LSH mark top-left in the bar on every page, and at 64px in the module hero.

   A course's own font file (js/cm-font.js and the like) forces its family with an id-level rule, so the rules
   that set a family here carry the same weight (X below) and come later.
   The same file in every LSH course repo; change it in all of them.
   This copy's selectors are mapped to EA PA's markup: the .client-header-card / .cp-rail / .cp-pane dossier
   (the reference layout, kept as it is), the .ea-topic-bar / .ea-ribbon deck and the .module-card day cards.
   ============================================================ */
(function(){
"use strict";
if(document.getElementById("lshNexusDesign")) return;
var link = document.createElement("link");
link.rel = "stylesheet"; link.id = "lshNexusFonts";
link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Merriweather:wght@700;900&family=League+Spartan:wght@400;500;600;700;800;900&display=swap";
document.head.appendChild(link);

// id-level weight, more than a course's own "everything in one family" rule, without !important wars on specificity
var X = ":not(#lshNx):not(.lshNx1):not(.lshNx2):not(.lshNx3):not(.lshNx4)";
var SANS = "'Plus Jakarta Sans','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
var LESSON = "'League Spartan',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
var SERIF = "'Merriweather',Georgia,'Times New Roman',serif";
// the flagship headers that take the serif
var SERIF_SEL = [
  ".dash-hero h1", ".dash-hero h1 *",                         // module hero title
  ".client-header-card .client-header-text h2",               // Client Profile name
  ".cp-intro > h2", ".cp-pane > h3", ".lshx-serif",           // dossier section headings
  "#knowledgeCheckAnchor",                                    // Knowledge Check title
  ".sc-head h1", ".lsc-hero h2"                               // Scorecard headers
];
// twice the weight: above the "everything in Plus Jakarta Sans" rule below, which carries X once
function scoped(list){ return list.map(function(s){ return "html body " + s + X + X + X; }).join(",\n"); }

var css = `
:root{
  --lshx-navy:#1A2238; --lshx-navy2:#1E2742; --lshx-slate:#253052; --lshx-slate2:#2B3654;
  --lshx-white:#FFFFFF; --lshx-canvas:#F4F6F9;
  --lshx-orange:#D97724; --lshx-gold:#E8B84B; --lshx-gold2:#E5A93B;
  --lshx-gold-grad:linear-gradient(135deg,#E8B84B 0%,#D49A2A 100%);
  --lshx-ink:#1A2238; --lshx-copy:#1E293B; --lshx-muted:#64748B; --lshx-on-dark:#CBD5E1; --lshx-amber:#B45309;
  --lshx-line:#E2E8F0; --lshx-line2:#CBD5E1;
  --lshx-shadow:0 4px 20px rgba(26,34,56,.06);
  --lshx-r-outer:14px; --lshx-r-card:12px; --lshx-r-tab:10px; --lshx-r-bar:8px; --lshx-r-pill:9999px;
  --font-ui:${SANS};
}

/* ---------- type: Plus Jakarta Sans everywhere a course had its own family; Merriweather on the flagship headers */
html body${X}, html body :not(code):not(pre):not(kbd):not(samp):not(.cert-sig):not(.wd-page):not(.wd-page *)${X}{font-family:${SANS} !important;}
/* the lesson content keeps the course's standard lesson face, League Spartan: the slides, their header and dock, and the 🧪 Practice Lab pages they open */
html body .lesson-stage${X}${X}, html body .lesson-stage :not(code):not(pre):not(kbd):not(samp)${X}${X}{font-family:${LESSON} !important;}
${scoped(SERIF_SEL)}{font-family:${SERIF} !important;letter-spacing:0 !important;}
html body{background-color:var(--lshx-canvas);}
html body .slide-nav .slide-counter, html body .slide-nav [class*="step"], html body .xa-n,
html body [class*="pct"], html body [class*="score"], html body .stat, html body .kpi b{font-variant-numeric:tabular-nums;}

/* ---------- the top bar: Deep Midnight Navy, 56px, the mark top-left on every page, gold track title */
html body .topbar{background:var(--lshx-navy) !important;border-bottom:1px solid rgba(232,184,75,.22) !important;}
html body .topbar-inner{min-height:56px !important;padding-top:6px !important;padding-bottom:6px !important;}
html body.lsh-logo-in-hero .topbar .brand-mark{display:block !important;}
html body .topbar .brand{gap:14px !important;align-items:center;}
html body .topbar .brand .brand-mark, html body .topbar .brand .brand-mark.brand-logo{height:36px !important;width:auto !important;}
html body .topbar .brand-text b{color:var(--lshx-gold) !important;font-weight:800 !important;font-size:12px !important;
  letter-spacing:.08em !important;text-transform:uppercase;white-space:nowrap;}
@media(max-width:1599px){ html body .topbar .brand-text{display:none !important;} }
@media(min-width:1600px){ html body .topbar .brand-text{display:block !important;} }
html body .topbar .nav{background:rgba(255,255,255,.04);border-radius:var(--lshx-r-pill);}
html body .topbar .nav > button, html body .topbar .nav .lsh-grp > button{border-radius:var(--lshx-r-pill) !important;}
html body .topbar .nav > button:not(.active):hover, html body .topbar .nav .lsh-grp:not(.active) > button:hover{background:var(--lshx-slate2) !important;}
html body .topbar .nav > button.active, html body .topbar .nav .lsh-grp.active > button{background:var(--lshx-gold-grad) !important;
  color:var(--lshx-navy) !important;border-color:transparent !important;font-weight:800 !important;}

/* ---------- the module hero: navy, 14px, a warm amber glow on the right edge, the mark at 64px */
html body .dash-hero{background:radial-gradient(120% 140% at 100% 50%, rgba(217,119,36,.28) 0%, rgba(217,119,36,0) 45%), var(--lshx-navy) !important;
  border-radius:var(--lshx-r-outer) !important;}
html body .dash-hero.has-lsh-logo{padding-left:140px !important;}
html body .dash-hero.has-lsh-logo > .lsh-hero-logo{height:64px !important;left:48px !important;}
html body .dash-hero h1${X}{color:#FFFFFF !important;font-weight:700 !important;font-size:clamp(22px,2.1vw,30px) !important;line-height:1.25 !important;}
html body .dash-hero p:not(.eyebrow), html body .dash-hero .dash-hero-sub{color:#E2E8F0 !important;}
html body .dash-hero .eyebrow{color:var(--lshx-gold) !important;border-radius:var(--lshx-r-pill) !important;}
@media(max-width:1000px){ html body .dash-hero.has-lsh-logo{padding-left:120px !important;} html body .dash-hero.has-lsh-logo > .lsh-hero-logo{left:32px !important;} }
@media(max-width:560px){ html body .dash-hero.has-lsh-logo{padding-left:96px !important;} html body .dash-hero.has-lsh-logo > .lsh-hero-logo{height:48px !important;left:16px !important;} }

/* ---------- radii: 14px outer cards, 12px day (lesson) cards; the frames and their glass stay the course's own */
html body main .card:not(.card .card):not(.stat):not(.module-card):not(.overlay *):not(.lesson-stage *):not(#lessonSlideWrap *)${X}{border-radius:var(--lshx-r-outer) !important;}
html body .dash-main .module-card${X}{border-radius:var(--lshx-r-card) !important;}

/* ---------- gold CTAs: Start, Next, Open */
html body .slide-nav .btn-next${X}, html body .slide-nav button.btn-primary${X}, html body .lshx-cta${X},
html body .dash-main .module-card .mc-grid > .module-start-btn:not(:disabled)${X}, html body .tool-card .tool-open-btn${X}{
  background:var(--lshx-gold-grad) !important;color:var(--lshx-navy) !important;border-color:transparent !important;font-weight:800 !important;}
html body .dash-main .module-card .mc-grid > .module-start-btn:not(:disabled):hover${X}, html body .dash-main .module-card:hover .mc-grid > .module-start-btn:not(:disabled)${X}{
  background:linear-gradient(135deg,#F0C764 0%,#DCA533 100%) !important;color:var(--lshx-navy) !important;}

/* ---------- the Client Profile (EA PA's layout is the reference; only its colors, type and radii change here):
   the navy hero with an 88px portrait in a 1.5px gold frame, the serif name, the 12 dossier tabs, the solid card */
html body main .card.client-header-card${X}{background:linear-gradient(135deg,var(--lshx-navy) 0%,var(--lshx-navy2) 100%) !important;
  border-color:var(--lshx-navy) !important;border-radius:var(--lshx-r-outer) !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;}
html body .client-header-card .client-photo-img${X}, html body .client-header-card .client-avatar-svg${X}{width:88px !important;height:88px !important;
  border-radius:var(--lshx-r-tab) !important;border:1.5px solid var(--lshx-gold) !important;box-sizing:border-box;object-fit:cover;}
html body .client-header-card .client-header-text h2${X}${X}{color:#FFFFFF !important;font-weight:700 !important;}
html body .client-header-card .client-header-text p${X}{color:#E2E8F0 !important;}
html body .client-header-card .client-tagline${X}{color:var(--lshx-gold) !important;font-style:italic !important;font-weight:600 !important;}
@media(max-width:760px){ html body .client-header-card .client-photo-img${X}, html body .client-header-card .client-avatar-svg${X}{width:72px !important;height:72px !important;} }
/* dossier tabs: the 6-column grid stays; 10px tabs, white with a light border, the active one navy with a pin */
html body .cp-rail button${X}{border-radius:var(--lshx-r-tab) !important;background:#FFFFFF !important;color:var(--lshx-navy) !important;
  border:1px solid var(--lshx-line) !important;font-weight:700 !important;box-shadow:none !important;}
html body .cp-rail button:hover${X}{border-color:var(--lshx-gold) !important;background:#FFFFFF !important;}
html body .cp-rail button.on${X}{background:var(--lshx-navy) !important;color:#FFFFFF !important;border-color:var(--lshx-navy) !important;}
html body .cp-rail button.on:not(:first-child)::before{content:"📌 ";}
/* the open card: solid white (nothing of the photo behind shows through), 14px, a 3px gold top edge, amber eyebrow */
html body main .card.cp-pane${X}{background:#FFFFFF !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;
  border-radius:var(--lshx-r-outer) !important;border-top:3px solid var(--lshx-gold) !important;}
html body .cp-pane .cib-tag${X}{color:var(--lshx-orange) !important;font-weight:700 !important;letter-spacing:.06em !important;text-transform:uppercase;}
html body .cp-pane > h3${X}${X}${X}, html body .cp-intro > h2${X}${X}${X}{color:var(--lshx-navy) !important;font-weight:700 !important;}
html body .cp-pane li, html body .cp-intro p{color:var(--lshx-copy) !important;}
html body .cp-intro b{color:var(--lshx-amber) !important;}

/* ---------- lesson deck: the header pill, the slate sub-banner with its gold edge, the light dock */
html body .lesson-stage .ea-topic-bar{border-radius:var(--lshx-r-pill) !important;}
html body .lesson-stage .ea-ribbon{background:var(--lshx-slate2) !important;border-bottom:2px solid var(--lshx-gold) !important;border-radius:var(--lshx-r-bar) !important;color:#FFFFFF !important;}
html body .slide-nav .btn-ghost{border-radius:var(--lshx-r-pill) !important;}
html body .slide-nav .slide-counter{border-radius:var(--lshx-r-pill) !important;}

/* ---------- Knowledge Check: the serif title */
html body #knowledgeCheckAnchor${X}{color:var(--lshx-navy) !important;}
html body #knowledgeCheckAnchor .tag${X}{border-radius:var(--lshx-r-pill) !important;}
html body textarea{border-radius:var(--lshx-r-bar);}

/* ---------- Scorecard headers: the serif title */
html body .sc-head h1${X}{color:var(--lshx-navy) !important;}

/* ---------- status pills, ready for any page that tags a module or a lesson */
.lshx-pill{display:inline-flex;align-items:center;gap:6px;border-radius:var(--lshx-r-pill);padding:3px 10px;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;}
.lshx-pill.available{background:#DCFCE7;color:#15803D;}
.lshx-pill.soon{background:#F1F5F9;color:#64748B;}
.lshx-pill.free{background:#FEF3C7;color:#B45309;}
.lshx-pill.online{background:#064E3B;color:#FFFFFF;text-transform:none;letter-spacing:0;}
.lshx-pill.online::before{content:"";width:7px;height:7px;border-radius:50%;background:#34D399;box-shadow:0 0 6px #34D399;}
.lshx-callout-coach{background:#FFFBEB;border:1px solid #FDE68A;border-radius:var(--lshx-r-bar);}
.lshx-callout-ref{background:#EFF6FF;border:1px solid #BFDBFE;border-radius:var(--lshx-r-bar);}
`;
var st = document.createElement("style"); st.id = "lshNexusDesign"; st.textContent = css;
// last in <head>, after the course styles other scripts add as the page starts (moved again once it has loaded)
document.head.appendChild(st);
var last = function(){ document.head.appendChild(st); };
document.addEventListener("DOMContentLoaded", last);
window.addEventListener("load", last);
})();
