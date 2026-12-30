# LSH EA PA Track

## 🔐 Sign in on the Main Portal only

Trainees sign in once, on the LSH Training Portal, and open this program from there: this site shows no sign-in form to someone who arrives from the Portal. An administrator signed in on the Portal opens it as a trainer from the Portal's ticket, with no second password; signed in some other way, they type the admin password (`MASTER_ADMIN_PASSWORD`). The Portal sends them here with a signed, short-lived ticket (`?ticket=…`); `js/portal-gate.js` posts it to `/api/auth/portal`, and the Worker signs a trainee in (same `trainee:<id>` records, so every current registration, progress and approval is kept) (an administrator's ticket `{r: "a", n, p, exp}` signs them in as a trainer, once per ticket). Someone who opens this site's link directly sees a note with a **Go to the LSH Training Portal** button instead of the form, and the Worker refuses a name + batch typed here (403 `portal-required`), except to renew the session of a trainee already signed in on that device. Someone who opens the link directly gets the *Admin Portal* tab, where an admin types the admin password.

**Everyone lands on the dashboard.** A trainee and a trainer both open the program on 📚 Dashboard, whether they arrive from the Portal or sign in here. A trainer used to be taken straight to the Admin screen, so they never saw the program the way their trainees do; Admin is still one click away on the top bar (🛡 Admin). A trainee who left off inside a lesson or a lab still reopens there — the dashboard's **▶ Resume where you left off** is the way back in. It's `js/portal-gate.js`, the same file in every LSH course repo (Foundational-Training already did this).

- **🔓 A trainee is never signed out for being idle; a trainer stays signed in until 8 hours with no activity** (the Training Portal's rule): closing the tab or the browser doesn't sign anyone out, a trainer or a trainee. A trainee's session token lasts 30 days (`TRAINEE_SESSION_HOURS` in `worker.js`), a trainer's 8 hours (`SESSION_IDLE_HOURS`), and a page of the course that is open and in view renews it every 10 minutes (`/api/auth/refresh`, `js/lsh-session.js`, loaded in `<head>`; it asks nothing while the tab is in the background). **Log out** or access revoked on the Portal ends it at once, and so do 8 hours with no page of the course open for a trainer; a token that has run out is never renewed (the trainee comes back in from the Portal, a trainer signs in again), and a page opens signed out instead of failing. A trainer's token is kept like a trainee's (localStorage), not for the tab only, and a trainee's ticket on that device drops it. `js/lsh-session.js` is the same file in every LSH course repo; change it in all of them. The Portal's ticket itself is still good for a few minutes, once. `.github/scripts/sso.cjs` checks 7 hours idle signed in and 9 hours idle signed out.
- **🛡 A trainee can't copy, print or screenshot the course** (to keep the material from being reproduced): `js/lsh-no-copy.js` (the same file in every LSH course) puts a faint watermark with the trainee's name and the date over the page, so a screenshot or a phone photo shows whose it was; turns off copy, cut, right-click, dragging and selecting text outside answer boxes (typing, selecting and pasting in a box still work); blanks a printed page and refuses Ctrl/⌘+P, S, U; and Print Screen and the screenshot shortcuts the page can see blank it for a moment and say so. A web page can't stop the system's own screenshot tools or a camera: the watermark is what makes those traceable. It is on only for a signed-in trainee: a trainer, an admin, a trainer in 👁 Trainee view and the sign-in screen are unrestricted. `js/lsh-no-copy-wire.js` tells it who is signed in (the page's `state` after every render; on a page of its own, the session kept in the browser) and puts the watermark inside a lesson shown full screen too. A trainee's 🖨 Print on 🏅 My Scorecard prints it, watermark and all (it calls `lshNoCopy.printOwn()`, which lets that one print through; Ctrl/⌘+P stays off); their certificate's Print and every ⬇ Download still work. Checked by `.github/scripts/no-copy.cjs`.
- **Turning it on:** set `PORTAL_SSO_SECRET` (same value as the Portal) and the admin password (`MASTER_ADMIN_PASSWORD`, the Portal's master admin password: the one admin password on every platform) as Worker secrets. `ADMIN_PASSPHRASE` is no longer read, and the page has no built-in password of its own. Until both are set, `/api/auth/status` reports `portalOnly: false` and the old name + batch form stays.
- **Which tickets are taken (`p`, `SSO_REQUIRE_AUDIENCE`):** a Portal ticket names the program it is for (`p`, the topic key `EA  PA TRAINING-OUTSOURCED MANP`). A ticket whose `p` is another program, a tool, or a course's tool link (`p: "tool"`) is refused (`code: audience`), and every ticket, a trainee's, a trainer's or the Sign-in check's, works once. A ticket with no `p` is still taken while the rollout is under way. **Set `SSO_REQUIRE_AUDIENCE` to `1` on every program once the Portal and all programs are deployed**: from then on a ticket with no `p` is refused too. **Single use is best-effort here.** The Worker marks a used ticket in KV (a read, then a write); KV is eventually consistent, so two uses of one ticket within a few seconds of each other, from different places, could both get in. Case Management uses a Durable Object for this and Standard Training its RECORD_GUARD; this course has neither binding.
- **Admin password checks:** only `MASTER_ADMIN_PASSWORD`. Spaces or line breaks around it, quotes pasted around the whole password, invisible characters and curly quotes or long dashes are ignored, in the stored secret and in what's typed, so a password that only worked from the browser's saved copy works typed too. `/version` (its detail is for a signed-in admin: **🔧 Worker status** in 🛡 Admin → ⚙ Settings & Reports; signed out it shows only the build and the deployment, never which secrets are set) says if the stored password had any of these (never the password itself), and if `ADMIN_PASSPHRASE` is still set and can be deleted. Both admin password boxes have a **Show** button. Without `SESSION_SECRET`, sessions are signed with the admin password, so changing it signs everyone out (trainees come back in from the Portal).
- **Ticket format:** `base64url(JSON {first, last, b: <batch>, u, full, p, exp, j})` (`p` must be `EA  PA TRAINING-OUTSOURCED MANP` or absent; `full`, the whole registered name, is kept as the record's `fullName` and used on the certificate) + `.` + `base64url(HMAC-SHA256(key = "portal-sso:" + secret, message = that text))`, good for 10 minutes at most. The Portal makes it (`functions/api/launch.js` there).
- **Engine hooks:** `js/portal-gate.js` is loaded in `<head>`; `index.html` calls it in four places (the server status, the trainee sign-in request, `renderLogin`, and boot). Course repos built from this page (Foundational-Training's `build/build.py`) skip their own patch when these are already here. It's the same `js/portal-gate.js` in every LSH course repo.

The 10-day EA/PA training course: a Cloudflare Worker (`worker.js`) serving `index.html`, with its records in the `LSH_KV` KV namespace and trainees' saved progress in R2 (see "Where records are kept").

**🛡 Admin Master Control looks like the 🏅 Scorecard** (`js/eapa-admin-shell.js`). On every tab (⚙ Settings & Reports, 📁 Batch Folders and each batch, 📋 SOP Reference, ✏️ Content Studio, 🎬 Videos):
- the tab's title, intro and buttons sit in the same navy banner as the Scorecard's;
- the tab strip is the Scorecard's underlined sub-tabs;
- the content is in one solid white panel, with white cards and navy-header tables, instead of frosted glass over the photo.

**🏠 Main Portal (admins):** while an admin is signed in, the top bar has **🏠 Main Portal** and the Admin screen has **← Back to Main Portal** (next to Log out). Both open the LSH Training Portal's LSH Academy Index (`https://cm-training-activity.pages.dev/programs.html`), where admins open each program. Trainees and the 👁 Trainee view don't show them. It's `js/portal-link.js`, the same file in every LSH course repo (EA-PA-TRAINING, Case-Management-Training, propertydamageclaimstraining, Foundational-Training); change it in all of them.

**🧭 The top bar, organized (every course):** buttons that do the same kind of thing share one menu, the way the Training Portal keeps everything else under ⚙ System Management. **📁 Case File** is one tab for the Case File (or Claim File), 📁 Documents and 🗂 Workspace, which share a row of tabs at the top of their pages; **📚 Guides ▾** holds Notes, Handouts and the Facilitator Guide (whichever the page has; the blueprints are on the Main Portal); **📋 My Sheets ▾** holds the Task Tracker and Monitoring Sheet; **⛶ View ▾** holds ⧉ Open in a new tab and ⛶ Full screen. A menu is made only when two or more of its buttons are on the bar. It's `js/lsh-topbar.js`, loaded last, the same file in every LSH course repo; change it in all of them.


### ♻ Restore progress (Admin)
Each trainee row in Admin has **♻ Restore**. It lists every older copy of that trainee's progress: other records with the same name (a trainee who signed in under another batch or spelling gets a new record, and the old one keeps their work), the daily copy kept in KV, and the backup the server keeps when a save has fewer finished days (`backup:progress:<id>`). **Another record** checks any trainee by hand. **Restore** merges the copy in, keeping the current state first in `backup:restore:<id>`: finished days, scores, submissions, notes and slide progress are added and nothing is lost. The trainee's open page takes the restored progress on its next save (`progress-restore:<id>`), so it never writes the old state back.

The window shows when each record was last saved from the trainee's page; if another record with the same name was active more recently, it says so (that's the record their page uses, so restore into that one).

**Same trainee, new batch code.** Trainee ids are name + batch, and the Portal signs trainees in with its own batch codes (e.g. `B091826`). A trainee registered here under another batch used to get a new, empty record on their first Portal sign-in. Now, when that record is missing or empty, the Portal sign-in uses their other record with the same name that has progress (the most recently active if several). The link is kept in `trainee-alias:<new id>`, the record takes the Portal's batch, and the empty duplicate is removed (its progress copy is kept in `backup:progress:<id>`). It's checked once per record.

**A trainee whose sign-in can't be renewed** (for example after the signing secret changed: without `SESSION_SECRET`, sessions are signed with `MASTER_ADMIN_PASSWORD`) sees a bar telling them to open EA/PA again from the Training Portal, instead of an empty page. To renew every such session automatically, set `PREVIOUS_SESSION_SECRET` in Cloudflare to the value sessions were signed with before (the old admin passphrase, if `SESSION_SECRET` wasn't set). It renews trainee sessions only, never admin ones. Remove it once everyone has been back. `/version` shows what signs sessions now.

The server also stops it happening: a trainee's own save can't drop finished days, practice tools or submissions from their record (only an admin can).

## 🔠 Slide type, the Case Management / Foundational way

The lesson deck's type is set the way the Case Management and Foundational Training decks set it (`js/eapa-deck-type.js`, loaded last): body text (steps, principles, list items, card text, Quick Check options) in Inter 500 at 18px, bold at 700, which shows at 16px on a 1366 × 768 laptop (the deck is laid out at 1240 × 540 and scaled, 0.9 there); the topic's key line in Fraunces 600 at 22px; headings and card labels in Poppins 800 at 19–24px; kickers, section labels and the page badge at 13–15px (they were 10–12px). Diagrams the deck can't split over pages (a process row, a side-by-side compare, a long section list) take 16px, and one still taller than its page is drawn smaller, that block alone, to 80% at the least (as the Case Management decks' zoomToFit). A slide that doesn't fit continues on the next page, so the ten days run 927 pages on the 1240 × 540 deck; every agenda stays one page. Phones keep their own sizes. Remove the `<script>` tag to go back.

## 🎬 Narrated day videos

Every day card on the dashboard has **▶ Video**: the day's lesson deck as the room sees it, narrated slide by slide in a natural American English voice from the trainer's speaker notes (compressed where they repeat), with captions, a slide picker, speed and full screen. Trainees see 🔒 Video until a trainer unlocks it in Admin → 🛡 Admin Master Control → 🎬 Videos, for every batch or one batch (`settings:openvideos`); trainers always see it. Ten videos, 27–45 minutes each, in `videos/`. How they're made and rebuilt: `build/video/README.md`.

## 🃏 The lesson deck card

Every lesson slide sits on one navy glass card over the page's background, the same card as the Case Management course's Case Flow slides: the **Topic Bar** (e.g. *Topic 2 of 30*) and the progress dots in a dark pill across the top, the **ribbon** with the slide's title under them, and the slide itself on a white sheet. Line ornaments sit at the card's top-right and bottom-left corners and in the sheet's bottom-right. Previous / Next sit under the card, and on a desktop the presenter stands in the side column under the lesson's controls. The top bar and the page background are unchanged. It's `js/eapa-deck-card.js`, loaded last; it wraps `renderDaySlideshow`, so full screen and the Presenter slides window get it too.

## 👁 Up next: preview the next slide

Rest the mouse on **Next** (without clicking) and a small copy of the next slide appears above it, with its title and step number (*Up next · Step 6 of 114*), so the trainer knows what's coming before moving on. On a long slide it says *Next page · 3 of 4 of this slide*; on the last slide, *Knowledge Check*. **👁 Peek next**, beside Next, pins the preview open (or press **N**); it stays up, following each new slide, until it's turned off, and the choice is remembered per browser (`eapa-peek-next`).

It works on the lesson page, in full screen and on the Presenter view console's Next. It never appears in the slides window shared in Meet, so with Presenter view only the trainer sees it; when sharing the lesson tab itself, the room sees it too. Phones and touch screens don't get it. It's `js/eapa-next-preview.js`, loaded after the deck card: the preview is the next slide's own content drawn at the deck's size (960 × 540) and scaled down, inert, and removed before any slide is drawn.

## 🖥 Practice Lab activities in app windows

The calendar, the Gmail-style inbox, the Excel-style trackers, the calls and the roleplay chats already look like the tools an EA uses. Every other lab activity now sits in the window of the app the task happens in (`js/eapa-lab-apps.js`, loaded last; remove its `<script>` tag to go back): Day 1's dossier on a page in **Docs**, the ACT email in **Mail**, gatekeeping at the **Front Desk**; Day 4's *Prioritize the Day* as a **Tasks** list (and the reply to the partner in Mail); Day 9's invitation in Mail with the registration questions in **Forms**; the trust ledger and bills in **Ledger**, the access audit in an **Admin Console**, the license sweep in a **State Business Portal**, KPI and CLE tables in **Insights**, prompts in an **AI Assistant**, call logs and leads in a **CRM**, reviews in **Reviews**, social metrics in **Social Studio**. App names are generic. Only the frame is new: each activity's fields, buttons and results move into the window as they are (same ids, handlers and grading), its intro and any briefing card stay above it, and 📝 My Notes stays outside. The mapping is `PARTS` (`"<tool id>:<activity label>"` → app, window title).

## 🎯 Practice during the session

Each Practice Lab activity's slide now sits **inside the lesson it practices**, right after that topic (after its Quick Check when it has one), so trainees practice during the session instead of only at the end of the day: Day 1's *Gatekeeping Practice* follows *Scripts That Redirect Without Alienating*, Day 7's *Trust Ledger Reconciliation* follows *Trust Account Reconciliation Discipline*, Day 8's *Contain the Leak* follows *Containing a Confidentiality Leak*, and so on. The slide says so (*Day 7 · Practice in the session · Activity 1 of 5*, *🎯 Practice it now: you've just covered …*), and ▶ Start, the grade, ← Back to the same slide and the day completing itself all work as before.

- The map is `AFTER_TOPIC` in `js/eapa-deck-lab.js` (activity → topic title). Activities with no topic of their own (every day's *Crisis Roleplay*, Day 4's *Prioritize the Day*, Day 10's *Marketing Plan*) stay at the end of the day, before the Knowledge Check.
- Topic titles are keys: renaming a topic moves its activity back to the end, and `.github/scripts/deck-lab.cjs` fails until `AFTER_TOPIC` is updated.
- **The Practice Lab comes before the Knowledge Check.** A day's ✍️ Knowledge Check opens only once every activity of that day's Practice Lab is graded. Until then it shows **Finish Day N's Practice Lab first**: each activity, ✓ with its best mark or ▶ Start, which opens the lab on that activity from its own slide in the deck. A trainer is never held (👁 Trainee view is), nor is a day whose Knowledge Check is already passed. Every lab activity saves its mark when graded, so no one can be locked out (`kcHeld` / `labLeft` in `js/eapa-deck-lab.js`; checked by `.github/scripts/deck-lab.cjs`).
- **✈🏨🚗 The Booking Desk** (`js/eapa-booking-desk.js`, Day 3's lab after *Travel & the Trip That Breaks*; its deck slide follows *Loyalty Programs & Travel Preferences*). Elias asks for a two-day D.C. trip and the trainee books it on three simulated sites: **Meridian Air** (search, a fare grid, traveler details with his SkyPass and Known Traveler numbers, a seat map, the meal, payment), **Halden Hotels** (hotel and rate, guest and Halden Honors number, room requests, payment) and **Crestline Car Rental** (locations and times, vehicle class, driver and Crestline Express number, waiver and fuel, payment). Every detail is in his 🔐 Travel Profile beside the sites, view only (read it and type it), with a closed SkyPass number and a personal card as traps. One try: the three bookings are graded on 27 details against his request and profile, each said plainly when wrong, without the answer. The brands and numbers are fictional. A trainee who had graded the rest of Day 3's lab before it shipped isn't held by it (`ADDED` in `js/eapa-deck-lab.js`), and a saved place past its slide moves on by one, once (`migrateAddedSlides`). Checked by `.github/scripts/booking-desk.cjs`.
- **✈🏨🚘 Travel & the Trip That Breaks in the 🧳 Travel Desk** (`js/eapa-trip-sites.js`, Day 3's lab). The activity page is the brief at full width (Elias's email, *The trip so far* as tiles, Check My Trip Plan and the night-before crisis); the booking happens in the **Travel Desk**, a full-screen simulator it opens: the steps on the left (flights, hotel, ground transport, Thursday's day sheet, the reasons on file), the sites in the middle, and on the right his week, Wednesday to Friday, with his fixed commitments and everything booked drawn on it as it's booked (nothing marked right or wrong), or the brief; the airfare and nightly rate against the caps in the header. Elias's Chicago hearing trip is booked on simulated sites in place of the old flight/hotel/ride form: **Farefinder** (Wednesday and Thursday flights from LGA, JFK and EWR into O'Hare and Midway, with Basic, Main and Flexible fares and their change rules, a seat map; among them a connection through Charlotte with 55 minutes and a terminal change, a two-stop, a redeye and a flight with only middle seats left), **CityStay** (hotels by distance from the Keller Center, food and a pay-now or free-cancellation rate) and **RideDesk** (the airport pickup, Thursday's car and Friday's ride, each from and to a real place). The bookings fill the trip plan the activity already grades, which now also checks the aisle is near the front, the pickup is at the airport he lands at and Friday's ride goes to the airport he leaves from; a "Non-refundable, no changes" fare no longer passes as changeable. Checked by `.github/scripts/trip-sites.cjs`.
- **🇪🇸 Family Trip: Spain** (`js/eapa-family-trip.js`, Day 5's lab after the *Home Binder*; its deck slide follows *International Travel Risk & Duty of Care*). The PA's household side: Sarah Thorne emails the family's spring break (Mar 26 – Apr 4, 2027: Madrid, the train to Seville, a car for Ronda, Barcelona, home) and the trainee books it for all four in the **🧳 Travel Desk**, a full-screen simulator opened from the activity page (as Day 3's): the page is the brief (Sarah's email, the trip so far as tiles, *Send the plan to Sarah*); the desk has the five steps on the left, the sites in the middle, and on the right the ten days as booked, the family file or Sarah's email, with the flights' and hotels' totals in its header. It books on simulated sites from the 🔐 Family Travel File (names as on the passports, dates of birth, passport numbers and expiry, SkyPass, Known Traveler and Halden Honors numbers, the cards, Leo's peanut allergy, Barnaby's sitter): **Farefinder** (the overnight flight out against a later nonstop, a 50-minute Lisbon connection with passport control and a London self-transfer on separate tickets; Seville to Barcelona; home; fares with and without bags, every traveler's passport details, a 2-4-2 seat map for each long flight, meals, the allergy), **Vía Rápida** (the train: departure, a table for four, the children's fares, a refundable fare), **StayFinder** (a hotel in each city, rooms that do and don't sleep four, the rate, Halden Honors), **Crestline Europe** (an automatic, a child seat and a booster by age, Sarah as driver, the waiver her personal Visa doesn't cover abroad) and **the itinerary** (a line for every day, with the bookings filled in, and the checklist: each passport, where Maya's expires too soon for Spain; Barnaby; the car to JFK; the Madrid airport transfer; the auto-injectors). One try: *Send the plan to Sarah* grades about 50 details, each said plainly when wrong, without the answer. A trainee who had graded the rest of Day 5's lab before it shipped isn't held by it (`ADDED`). Saved as it's typed (`family-trip`). Checked by `.github/scripts/family-trip.cjs`.
- **🧭 Practice Lab activity pages, practice-player style** (`js/eapa-lab-layout.js`). Every lab opens with a breadcrumb bar (*← Back to the Practice Lab · Practice Lab · Day N · Activity k of n · its name*, with Lessons in a new tab, Save and Return to Day N), the day's activities listed on the left (numbered, each with *Not started* or *✓ Graded · N%*, the open one in navy with an orange number, *🧪 Every activity* under the list) and the activity's title centred over its pills (Activity k of n, its status, how many are graded, One try · Pass 70%+). Click an activity in the list to open it. On a phone the list sits above the activity and scrolls sideways. Checked by `.github/scripts/lab-layout.cjs`.
- **🔁 A late redraw** (`js/eapa-late-redraw.js`, the last script on the page). On a normal connection the portal can draw a lab opened by a link, a reload or a new tab before the add-ons after `js/eapa-updates.js` arrive; it used to stay in its old format (the big navy hero, *Return to Progress*, the pill tabs, no ACT Email) until the trainee left it. Once every add-on is in, the portal redraws on the same activity. The smoke test opens every lab with the update and layout scripts delayed and fails a lab in the old format.
- **💾 Crisis Roleplay conversations survive a reload** (`js/eapa-roleplay-save.js`). Each conversation is saved as it goes, with the trainee's progress (`rp-chat`), so a reload, a dropped connection or another device picks up where they left off: the same scenario tab, every message, and a *Picked up where you left off* note. ↺ Restart Scenario, another scenario tab or a graded debrief clears it. The try itself stays open until the debrief is graded (`js/eapa-roleplay-try.js`). Checked by `.github/scripts/roleplay-save.cjs`.
- **✉️ The ACT email habit** (`js/eapa-act-habit.js`). Day 1 teaches the ACT email (Acknowledge · Clarify · Timeline), and from then on every day's work starts with one. Every lab opens with an **ACT Email** activity: on Day 1 it's the voice note, now the lab's first activity, practiced in the deck after *The ACT Email Framework*. On Days 2–10, Elias hands over the day's work in a message as unstructured as real ones (for example, the Chicago arbitration moving up on Day 3, the trust account not matching on Day 7), and the trainee answers with an ACT email before any of the day's work. It's graded on Acknowledge, Clarify and Timeline by the AI rubric, opens in the mail app, and its slide comes first in the deck, right after the day's agenda (`AT_START` in `js/eapa-deck-lab.js`; saved places on those days move on by one slide, once). Like every activity, the day's Knowledge Check waits for it. The messages and what a good reply covers are in `DAYS_ACT`.
- **✍️ The Knowledge Check, the Standard way** (`js/eapa-kc-standard.js`). Each day asks **20 questions**, spread evenly across its bank (`d.quizBank`: the built-in questions plus any the Content Studio publishes). The question and answers are large and high-contrast on a solid white card, and the chosen answer is orange. One navy **footer bar** holds ← Back to roadmap, ← Back to lessons and 📑 Review lessons in a new tab on the left, and the question's ← Back and Next → (or Submit) on the right; there are no other buttons around the check. Results already recorded keep their scores.
- **🗺 The day's roadmap** (`js/eapa-roadmap.js`). **⌂ Roadmap** under a lesson's slide and **← Back to roadmap** in the Knowledge Check's footer open the day's agenda slide (Day N · Today's agenda), not the dashboard. On the agenda each section is a link: click it (or press Enter on it) to open that section's first topic in the deck.
- **Existing trainees keep their progress.** A lab with a graded run from before activities were counted one by one (and before each day opened with an ACT email) stays done: its Knowledge Check isn't held and its card says Completed. This is marked once per trainee as `legacy` on the lab in practice-progress (`markLegacyLabs` in `js/eapa-deck-lab.js`). Trainees who start after the change do every activity.
- **Day 6 · 🌴 Florida Satellite Office** (the sixth activity of Business Compliance & Project Recovery; in the deck after *Business Licensing & Permits*). Elias opens a Miami office in eight weeks. **1. The opening checklist** (auto-graded): 12 items, each *Do it before opening* or *Don't* (a trap), with why once checked. The items are the Florida Bar-licensed attorney for Florida work (and the unlicensed-practice trap), foreign qualification on Sunbiz with a registered agent, county and city local business tax receipts, a Florida IOTA trust account (and the trap of using the New York IOLA account), reemployment-tax registration, no Florida income-tax withholding, no sales tax on legal fees, workers' comp, The Florida Bar's advertising rules, and malpractice cover. **2. Brief Elias** (AI-graded): a BLUF memo with owners, timing and the two biggest risks. The items are in `FL_SATELLITE_ITEMS` in `index.html`. They teach where to look, not legal advice: the activity tells trainees to confirm each one with the official source.
- Saved places move with their slide: the first time a trainee signs in after this change, their place and furthest slide on each day are moved to the same slides in the new order (`migrateLabsInline`, once per day, flagged `deck-lab-inline:<day>` in `day-order-migrated`), and the furthest slide never moves back.

## 🎨 Slide colour, graphics and icons

Every lesson slide on every day gets colour, pictures and icons from `js/eapa-deck-color.js` (loaded last; removing its `<script>` tag puts the slides back as they were):

- **Topic dividers** show the topic's own illustration (the `image` picked for each topic in `build/slides/dN.json`, drawn from `js/eapa-deck-art.js`) beside the title, on a peach band, with a navy kicker pill and a navy / orange / green bar.
- **Topic slides**: a small topic icon in the header, and each section has its own colour and icon — 💡 *Core Principles* (navy, the key line as a callout), 🧭 *Step-by-Step* (orange, tinted step cards), ✅ *Best Practices & Pitfalls* (green; Do this cards green, Watch out cards orange).
- **Agenda**: each section's tile shows its first topic's illustration, with a colour edge.
- **Quick Checks**: lettered A–D options, each with its own colour. **Practice Lab** and **Meet the client** slides get the same colours and an illustration.
- **Contrast**: text on the slides meets WCAG AA (4.5:1, or 3:1 for large text). Small orange text uses the deep orange `#A34E14` (5.3:1 on white), never the brand orange `#DB8437` (2.9:1), and the orange boxes that carry white text use the deep orange too.

## ✨ The elite deck look

The lesson deck wears the Training Portal's new look (LSH Academy Index, LSH Elev8, LSH Atlas), from `js/eapa-deck-elite.js` (loaded after the deck colour file; it adds CSS only, so removing its `<script>` tag puts the deck back as it was). Design only: no slide's words, order, pictures, questions, scores or saved places change, and every slide splits into the same pages.

- **The card** has the LSH blue-gold frame (a 4px rounded outline, navy along the top fading to gold at the bottom) round a deep-navy face; the old line ornaments are gone.
- **The Topic Bar** is an uppercase mono tag with an orange marker; the **progress dots** sit in a slim pill (seen steps gold, the current one orange-to-gold); the **ribbon** is the title over a short orange-to-gold rule.
- **The white sheet** has soft elevation and a navy-to-orange hairline along its top; its headings use Inter instead of the serif, at the same sizes; step cards, agenda tiles and title slides get soft shadows.
- **Controls**: glass pills on the card (Presenter view the one warm button); under the slide, pill buttons, a mono step counter and **Next** as the dark-navy primary button with an orange underline. Text stays at WCAG AA; transitions and slide-in stop under `prefers-reduced-motion`.

## Where each day's content lives

Each day has its own folder, `js/days/day1/` … `js/days/day10/`, with three files:

| File | What's in it |
| --- | --- |
| `lessons.js` | The topics (lessons), Quick Checks, Knowledge Check questions, discussion question and extra-learning boxes. |
| `notes.js` | The trainer's speaker notes for Presenter view and the Speaker Notes PDF (Admin → SOP Reference). |
| `scripts.js` | The spoken script and scenario for every slide. |

To change a day, edit only that day's folder, so one day's edit can't break another day. After an edit, raise that file's `?v=` number in `index.html` so browsers fetch the new copy.

**Sections.** Each topic's `section` groups it with the topics around it (e.g. Day 2's *Email Management*, Day 4's *Email Outreach & Marketing*). Each section opens with one title slide (*Day N · Section X of Y*, its name and its topics); the topic slides themselves show only *Day · Topic*.

**One slide per topic.** So a day leaves time for its Practice Lab and Knowledge Check, each topic is one slide: its ① Core Principles and ② Step-by-Step. Its ③ Best Practices & Pitfalls and ④ Go Deeper stay in the day's 📖 Lesson Notes (📖 Full notes on the bar under the slide) and in the trainer's notes, and the spoken script ends with the topic's closing question and scenario (what used to be its Part 2). It's the `ONE_SLIDE_TOPICS` switch in `index.html` (set it to `false` for a divider and two parts per topic again); saved places from before move over (`DAY_LAYOUTS` "one-slide-topics"). All ten days went from 994 steps to 427.

**Blocks.** A topic with a `block` title opens a new part of the day with its own divider slide (*Day N · Part X of Y*, the block's title and its topics, or its sections when it has several). No day uses blocks at the moment: Day 4's two parts (*Time Management & Productivity* and *Data & Outreach*) ended when its time-management topics moved to the start of Day 3, so Day 4 runs as one part (2026-11-25). To add one, set `"block": "<title>"` on the part's first topic.

**Slides and Lesson Notes.** A topic slide shows each point's key line (`slideBrief` in `js/eapa-updates.js`: the first sentence, without bracketed asides, cut at a dash or colon when still long); "This connects directly to …" lines and the Go Deeper box stay off the slide. The full text of every topic is each day's **📖 Lesson Notes** in Handouts (Read, or ⬇ PDF), and **📖 Full notes** on the bar under a topic slide (next to Previous) opens it at that topic. Write the full text in `lessons.js`; the slide's short version follows on its own.

**The standard deck card.** Every lesson slide is drawn on the one LSH deck card: a white page with the angled burnt-orange wedge down the left edge, the deep-navy wedge in the bottom-left corner and the Legal Support Help mark top right. It is the `#lessonSlideWrap` block in `index.html` (the card, its `::before` orange wedge and its `::after` navy wedge), so it applies to every day, every topic, Quick Checks and dividers at once — there is no per-day slide styling. The left and right padding keeps the copy clear of the wedges and the mark; on phones (760px and narrower) the wedges and the mark shrink with it.

**One size for the deck.** Every lesson slide is laid out at one size, 960 × 540 (16:9), with fixed type, on a laptop, a large screen, in full screen and in the slides window shared in Meet. The whole slide is then scaled to fit, the way a slide deck is (`deckRescale` in `js/eapa-updates.js`): the same scale for every slide on a screen. Nothing grows or shrinks with the window, so a slide splits into the same pages everywhere, and a resize or full screen only changes the scale; the slide is never laid out again, so it doesn't flicker. A slide that doesn't fit continues on the next page; a diagram is never split. Phones (760px and narrower) keep a scrolling page.

**Moving a Quick Check to another topic on the same day.** Change its `afterIndex` and add it to `QC_ANCHOR_MOVES` in `index.html` (`[day, the topic it used to follow, question]`), so saved answers and places move with it.

A few rules keep saved progress safe:
- **Titles are keys.** Topic titles must stay unique within a day, because notes, scripts and saved progress are matched by title.
- **Adding or reordering topics.** A trainee's saved place and Quick Check answers are keyed by topic position. So when topics are added or reordered, also add the day's previous title order to the next entry in `DAY_LAYOUTS` in `index.html`. That moves each trainee's saved place to the same topic.
- **New Quick Check on an existing topic.** Give it `"addedIn": "<id of the newest DAY_LAYOUTS entry>"`, so older saved layouts are rebuilt without it.
- **Moving a topic to another day.** Move its entry in `lessons.js` (with its Quick Check, Knowledge Check questions and extra-learning box) and its `notes.js` / `scripts.js` entries, renaming their `"<day>::<title>"` keys, then add a `DAY_LAYOUTS` entry as above for both days. Saved places and Quick Check answers follow the topic to its new day by title.
- **Missing files.** If a day's `lessons.js` doesn't load, the rest of the portal still starts and a banner asks the trainee to refresh.

## 🕘 Attendance

**Attendance is not taken in this course.** It is centralized on the LSH Training Portal: **Master
Control → 🕘 Attendance** (`/attendance.html`), which takes and reviews attendance for every program,
per program per batch. This course has no Admin → 🕘 Attendance tab (`js/attendance.js` is gone), so
there is no second place to take it and no copy of that file to keep in step.

What this course still does for attendance:

- **Automatic Time In.** The Worker's `/api/checkin` records a trainee's first visit each day (Eastern
  time) as `checkin:<YYYY-MM-DD>:<trainee id>` = `{timeIn, at, name, batch, training}` — each trainee
  their own key, so a room signing in at once never overwrites one another; the same values are in the
  key's KV metadata for the portal; kept 40 days. The portal's page shows it marked "auto" until a
  trainer sets a Time In. `js/checkin.js` sends it (when the page opens, when the trainee comes back to the tab, and on
  their first click of the day) with the day they're on, "Day N: <title>", the name the Portal's Training list uses.
- **Portal simulator grades.** The Portal keeps a trainee's simulator grades for this course in `simresults:<id>` (the
  Executive Week calendar's final score, the Backup Drive); the trainee may read their own, and the dashboard band shows
  them as the **Simulators** card (`js/sim-results.js`).
- **A deleted trainee's progress doesn't come back.** Progress lives in R2 (`eapa/progress:<id>`), which the Portal's Revoke
  can't reach; when the Portal signs in someone with no trainee record under that id, any progress left there is deleted
  first, so it never returns to whoever registers under that name and batch next.
- **The records live in this course's KV**, with no key prefix: `attendance:<batch key>:<YYYY-MM-DD>` (`_none` for
  no batch) = `{batch, date, day, training, rows:{<trainee id>:{name, training, timeIn, timeOut,
  status, note, at, by}}}`. The portal reads and writes them directly, and keeps the attendance
  Google Sheet's **Platform Attendance** tab in step both ways. Only admins can read or write them.

The statuses, the per-batch summaries, the CSV downloads and the Google Sheet sync are all documented
in the Training Portal's README.
## 📉 Staying under Cloudflare's daily request limit

On Cloudflare's free plan, Workers and Pages Functions get **100,000 requests a day for the whole account**: this portal's Worker (everything under `/api/` and `/version`) and the other LSH sites on the same account (LSH CaseWorks's Pages Functions, for one) share it. When it runs out, the Worker answers 429 ("Error 1027") until 00:00 UTC: pages still load, but sign-in, saving and the trainer's screens don't work. The Workers Paid plan ($5 a month) raises the limit to 10 million requests a month. Usage is under **Workers & Pages** in the Cloudflare dashboard. Static files (the page, `js/`, images) are free and don't count.

So an open page asks the server sparingly (`POLL` in `index.html`), and not at all while its tab is in the background. When it's back, whatever came due runs then; a quick look at another tab (Google Meet) asks nothing:

| What | How often | Before |
|---|---|---|
| A trainee's access and new tasks (`startApprovalPolling`) | every minute: their record, and the tasks for every unlocked day in one request | every 45 s, one request per day, also in the background |
| A Practice Lab attempt reset (`liveTick`) | every minute (the minute check above counts) | every 10 s |
| Trainer feedback and Focus items | every 2 minutes | every 45 s |
| Waiting for approval | every 15 s | every 8 s |
| Admin: Trainee Audit, Rankings, Trainee Feedback | every minute, every trainee in one request | every 30 s, one request per trainee |
| A new version (`/version`) | every 3 minutes (a change is confirmed 20 s later) | every 45 s |

Lists of records (the Trainee Audit, trainee feedback, tasks) are read with `/api/storage/get-many` (up to 100 keys, the same rules as `/api/storage/get` for each key), not one request per record. A trainee is signed out as revoked only when the server answers that their record is gone or not approved: a server that doesn't answer (offline, or the daily limit) no longer signs anyone out.

## 🗄 Where records are kept (KV and R2)

The `LSH_KV` namespace is shared by every LSH training program, the Training Portal, Ring Channel and the HR mock calls (EA/PA keys have no prefix; every other program has its own, such as `ft:`, `cm:`, `pd:`, `md:`, `ln:`, as listed in the Portal's `functions/_programs.js`), and free Workers KV allows **1,000 writes a day** for the whole account: past that, saving fails until 00:00 UTC. A trainee's progress (`progress:<id>`, the copy of their work the portal saves a few seconds after each change) is by far the most-written record, so `worker.js` keeps it in **R2** instead (the `DOCUMENTS` binding, bucket `lshtraining`, under `eapa/`; about a million writes a month free):

- KV still gets a copy of each trainee's progress **at most once a day**, so the nightly backup (which exports KV) has everyone's progress from the last day. If KV's writes have run out for the day, the save still goes to R2 and the next one makes the copy.
- Progress saved before the move, or not yet copied over, is read from KV; lists include both; deleting removes both.
- Everything else stays in KV. The LSH Training Portal reads `trainee:`, `feedback:`, `tfeedback:` and `checkin:` from the namespace directly (its program progress and attendance pages), so those can't move without changing the Portal too.
- Without the R2 binding, everything stays in KV as before.

Code: `dataGet` / `dataPut` / `dataDelete` in `worker.js`. Test: `.github/scripts/storage.mjs`.

## Checks (GitHub Actions)

`.github/workflows/checks.yml` runs on every pull request and every push to `main`. A red **Checks** status means something is broken, and the log says what:

- **Syntax, files and build:**
  - every JavaScript file and inline `<script>` must parse;
  - every local file a page loads must exist;
  - JSON must be valid;
  - the Worker must build (`wrangler deploy --dry-run`; nothing is deployed);
  - **where records are kept** (`.github/scripts/storage.mjs`): 30 progress saves write R2 each time and KV once (a day later, once more); with KV's writes used up, saving still works; progress saved in KV before the move is still read and listed; deleting clears both; trainee records and feedback stay in KV; without R2 everything stays in KV.
- **Smoke test in a browser:** serves the site through `worker.js` with an in-memory KV store (`.github/scripts/server.mjs`), signs in as a trainee, and renders every lesson slide, knowledge check, page and practice tool at desktop and phone width. Then it opens every practice tool directly (as a lab opened in its own tab) with `js/eapa-updates.js` arriving late, the way it does on a normal connection. It fails on any page error, an empty lab or a page that scrolls sideways (`.github/scripts/smoke.cjs`).
- **Presenter view** (`.github/scripts/presenter.cjs`): opens Presenter view as a trainer and watches the slides window you share in Google Meet, which must never flicker.
  - Next draws the slide once, cutting straight in with no slide-in or fade.
  - The console re-drawing (its live copy reconnecting) doesn't draw the slides window again.
  - A long slide's next and previous pages change in place.
  - A resize, even to a narrow or very wide window, only scales the slides: the slides window holds the slides page (`?audience=stage`) in a frame laid out at a fixed 1280 × 720 and scales that frame to fit, centred on navy, so the tablet and phone layouts never apply and nothing moves, wraps or overlaps. The slide isn't drawn or laid out again and keeps its 960 × 540 size and its pages. The console's live copy is laid out at the same 1280 × 720.
  - The slides window never reloads itself for a new version mid-class. The console's **Update now** banner is there instead; after updating, press ↗ Re-open slides window.
- **Every slide fits on one screen** (`.github/scripts/fit.cjs`): every page of every slide of every day, on a laptop (1366 × 768) and a large screen (1920 × 1080). The slide and its Previous / Next bar end inside the window, nothing in the slide is cut off or shrunk, every slide is laid out at 960 × 540 with one scale per screen, and every slide splits into the same pages on both screens.
- **Server requests** (`.github/scripts/requests.cjs`): `get-many` gives a trainee only their own and public records, an Admin every one, and refuses more than 100 keys. With the checks sped up, a trainee's page reads the tasks for every day in one request and their record about once per check, checks for a new version rarely, and asks nothing while the tab is in the background (catching up when it's back) or on a quick switch to another tab and back. A server that doesn't answer doesn't sign the trainee out; a revoke does. The Trainee Audit reads every trainee in two requests.
- **⧉ Side by side** (`.github/scripts/splitscreen.cjs`): every day offers **⧉ Beside the slide**; the day's Lesson Notes and its handout open in the frame on the right with the slide still live and clear of it on the left; the slide is scaled down to the room it has left and grows back on ✕ Close; the edge drags and the width is remembered; a screen under 900px never splits.
- **Graded calls** (`.github/scripts/graded-calls.cjs`): a trainee reads their own `callsim:` record (kept by the Training Portal), never another trainee's, and can't write it; the dashboard band's Graded calls card shows — and 0 lines without graded calls, and the best on each line averaged with them.

To run the same checks locally:

```
node .github/scripts/check-site.mjs
node .github/scripts/storage.mjs
node .github/scripts/server.mjs 8787 &      # then, with Playwright installed:
node .github/scripts/smoke.cjs http://localhost:8787/
node .github/scripts/presenter.cjs http://localhost:8787/
node .github/scripts/requests.cjs http://localhost:8787/
node .github/scripts/graded-calls.cjs http://localhost:8787/
node .github/scripts/scorecard-new-trainees.cjs http://localhost:8787/
node .github/scripts/splitscreen.cjs http://localhost:8787/
```

`.assetsignore` keeps `worker.js`, the Wrangler config, `.github` and Markdown files from being published with the site.

## Nightly backup

`.github/workflows/backup.yml` runs every night (07:17 UTC ≈ 3 AM Eastern; also **Actions → Nightly backup → Run workflow**). `.github/scripts/backup.mjs` exports:

- `kv-courses.json` — every key in the shared KV namespace (`b121aa…`): the records of every LSH program that uses it (EA/PA's have no prefix; the others start with their own, such as `ft:` or `cm:`) and of the Training Portal, Ring Channel and HR mock calls. EA/PA trainees' progress is kept in R2, with a copy in KV at most a day old (see "Where records are kept"), so it's in here as of the last day;
- `d1-cms.sql`, `d1-portal-logins.sql`, `d1-portal-activities.sql` — the LSH CaseWorks and Training Portal databases (`wrangler d1 export`);

into `lsh-backup-<date>.tar.gz`, uploads it to a Google Drive folder, deletes copies there older than 60 days, and also keeps a 14-day copy as a GitHub Actions artifact. A failed backup turns the run red (GitHub emails you). Not included: LSH CaseWorks's R2 document storage.

**Setup (once):**

1. **Cloudflare token** — Cloudflare → My Profile → API Tokens → Create Token → *Custom token*: Account → **Workers KV Storage: Read** and **D1: Read** (for the CM deploy workflow the same token can also carry **Workers Scripts: Edit**). Save it in this repo: Settings → Secrets and variables → Actions → **New repository secret** `CLOUDFLARE_API_TOKEN`.
2. **Google service account** — console.cloud.google.com → pick/create a project → APIs & Services → enable **Google Drive API** → IAM & Admin → Service Accounts → Create → Keys → Add key → JSON. Save the whole JSON file's contents as the secret `GOOGLE_SERVICE_ACCOUNT_JSON`.
3. **Drive folder** — service accounts have no Drive storage of their own, so use a **Shared Drive** (Google Workspace): create one (e.g. "LSH Backups"), add the service account's email (`…@….iam.gserviceaccount.com`) as **Content manager**, open the folder and copy the ID from its address (`drive.google.com/drive/folders/<ID>`). Save it as the variable (or secret) `GDRIVE_FOLDER_ID`.
4. Run it once by hand (Actions → Nightly backup → Run workflow) and check the folder.

**Restore:** `wrangler kv key put --namespace-id=b121aa911590471bbad351d03274d7f4 <key> <value>` for single keys (values are in `kv-courses.json`), `wrangler d1 execute <database> --remote --file=d1-<name>.sql` into an empty database.

## 📖 Handouts, Orientation and the Blueprint

- **Handouts → 📖 Lesson Notes:** one card per day with the full text of every topic (see *Slides and Lesson Notes* above).
- **Handouts → Templates & Checklists:** one per day (`HANDOUT_CONTENT` in `index.html`; Days 1–4 are set in `js/eapa-updates.js` to follow today's days: Day 1 command hierarchy, gatekeeping, BLUF and the Three C's; Day 2 inbox triage and safe AI use; Day 3 travel and court deadlines; Day 4 prioritizing the day and client data cleanup).
- **No blueprint opens inside this portal.** Every blueprint is read on the **Main Portal's 🧭 Blueprint page**; the old `#/blueprint` and `#/orientation` addresses forward there, and the top bar carries neither.
  - **The Trainee blueprint PDF** (`/blueprint.pdf`, also in Handouts): built from this course's trainee slides (`trainee` in `js/blueprint-content.js`) by the shared engine (`LSHBlueprint.doc('trainee')`), on the same navy cover band, numbered contents and points / where to find it / tip layout as every other LSH blueprint — as real text, not page images. The Portal's Blueprint page links to it.
  - **It republishes itself after every deploy**, not only when `APP_BUILD` changes: the published copy is matched against `APP_BUILD` and the Worker's deployment id (`/version`), and the first admin page open after a deploy rebuilds it in the background (`js/lsh-blueprint-course.js`).
  - **Changing the wording:** both decks' slides are in `js/blueprint-content.js`. `js/lsh-blueprint.js` is the same file on every LSH platform and `js/lsh-blueprint-course.js` the same on every LSH course: change either in one, copy it to all.
  - **Test:** `.github/scripts/blueprint.cjs`.
- **Admin → SOP Reference:** each day's session plan ends with the take-home Lesson Notes; the Facilitator Guide's daily rhythm points trainees to them at the close.

## 🎨 Lesson slide background

Every lesson slide sits on the LSH slide template:
- navy background;
- the grey plaid band with the Legal Support Help logo across the top left;
- the orange rule under the band;
- orange line-art waves on both edges.

The files are in `img/lesson-bg/`: `lsh-logo.png` (the standardized LSH logo, the same file as `js/lsh-logo-dark.png`, on a transparent background), `wave-left.svg` and `wave-right.svg`. The CSS is the "Lesson slide background" block near the end of `js/eapa-updates.js`. It styles `.lesson-stage`, so the trainee view, full screen and the Presenter slides window shared in Meet all get it.

The slide-progress dots sit inside the band, so slides keep most of their height. The band is 50–72 px tall, depending on screen height. At 1366×768 slides split into about 4% more pages than without it; at 1920×1080 there's no change.

## ← One way back from a Practice Lab activity, and 🧪 Next activity

**One way back.** A lab activity used to offer three ways out: *← Back to Day N* above the page, *← Back to the Practice Lab* in the breadcrumb bar and *Return to Day N* on its right. Now there is one, at the activity's foot: **← Back to Progress** beside **← Previous**, and on the last activity **✓ Back to Progress**. It goes to the day, to the slide the lab was opened from when it came from the deck (`returnToLessonCard`, `js/eapa-deck-lab.js`), or to the Practice Lab for a lab drawn without its day. The breadcrumb bar keeps the trail, 📑 Lessons in a new tab and 💾 Save; the 🧪 Every activity link under the list stays. It's `js/eapa-lab-layout.js`; `.github/scripts/lab-layout.cjs` checks that each lab has exactly one way back and where it goes.

**🧪 Next activity.** **🧪 Next activity · Day N: <activity>** sits in the footers, never in the banner: the dashboard's bottom row (beside the 🎓 Certificate) and a lab's foot on its last activity (beside ✓ Back to Progress). It is the first Practice Lab activity, in day order, on a day the trainee can open, that isn't graded yet (`eapaDeckLab.labLeft`). It opens the lab on that activity from the activity's own slide (`eapaDeckLab.startFromGate`), so ← Back to Progress returns there. With every open day's activities graded, there is no button. It's `js/eapa-next-activity.js`; `.github/scripts/next-activity.cjs` checks it.

## ⧉ Side by side (every day)

The Case Management course's split screen, ported here as `js/eapa-toolframe.js` and wired to what this course has. On every day, Day 1 to Day 10, the lesson stage's top bar carries **⧉ Beside the slide**: it opens that day's material in a frame on the right while the slide, its steps and its Previous / Next bar stay live on the left.

- **📖 Day N Lesson Notes** — the full text of every topic (`lessonNotesHtml`, exported from `js/eapa-updates.js`), so a trainee reads the long version while the slide stays on screen instead of behind an overlay.
- **Day N handout** — the day's handout (`handoutHtml`), or the admin's own file when one is linked for that day on the Handouts page.
- **📞 Call Sim** and **🏠 Training Portal** — the Portal's pages sign the trainee in with the Portal's own cookie, which a frame doesn't send, so these open in their own window, the same rule the CM course follows for LSH Sims.

The frame's bar has **⧉ Side by side** (on or off), **🖥 Second screen** (its own window — on another screen when the browser can say where one is, after the trainee allows it) and **✕ Close**. Drag the frame's left edge to resize it; the width and the on/off choice are remembered per browser (`eapa-tf-w`, `eapa-tf-split`). The frame starts under the top bar and moves with it, and the slide is scaled down to the room it has left (`deckRescale`, through a `resize` event), so it still fits on one screen beside the frame. Esc closes a full-width pane; side by side it stays, since the trainee is working in both. Under 900px wide there is no room for two columns: the button isn't offered and a pane opens full width.

The button is added to whatever lesson stage is on screen rather than to each day's template (the way `js/portal-link.js` adds its top-bar buttons), so no day's content has to know about it and every day gets it at once. Slide content can also call the frame directly, with the same names the CM course uses: `openPane(key, url, name, icon, mode)` for a page by address, `openPaneHTML(key, html, name, icon, mode)` for the course's own HTML, `openTool(id, mode)` for a Portal tool, and `closeToolFrame()`. `mode` is `"split"`, `"full"`, `"tab"`, or left out to follow the trainee's last choice.

`.github/scripts/splitscreen.cjs` checks it on every day: the button is there, the notes and the handout open beside the slide, the slide stays live and clear of the frame, the slide is rescaled and grows back on Close, the edge drags and the width is kept, and a narrow screen never splits.

## ◫ Day 3 Practice Lab: the Calendar Conflict Resolver

Activity 1 is built like the Training Portal's **Google Calendar Sim** (a Google Calendar look-alike; no real Google). The week sits in a calendar card with its own bar (the Calendar mark, *October 12 – 16, 2026*, Week, **+ Create**, Reset to original), a sidebar with **+ Create**, the October mini month with the practice week selected, and **My calendars** — one box per priority, which shows or hides those events (the check always grades every event, hidden or not). The week itself is Google's grid: day names over date circles with Thursday the 15th as today, the hour rail, hour lines, and events as Google event chips laid out in side-by-side lanes where they overlap, each one outlined in red while it still clashes.

The brief above the calendar is two short columns (*Look past the obvious clashes* / *Decide every event*, `.cal-brief`), about 165px instead of the 400px the prose version took, and the hour is 60px tall (`CAL_PX_PER_HR`), so the week itself gets the height: event titles and times are readable without opening them. On a phone the two columns stack.

**The week's collisions are not all double-bookings.** Ten events were added to `CAL_EVENTS` (appended, never reordered — saved edits are keyed by position) so the week tests reading rather than spotting: prep and a final review scheduled *after* the deposition, board call and filing deadline they serve; in-person commitments across town with their travel time written into the location, including an 8:30am breakfast before a 9am start; a court-set hearing time and a clerk's window that close at a fixed hour; the paralegal needed in two rooms at once; a family commitment the dossier says Elias doesn't miss; the same trust ledger reviewed three times in one week; and two client calls booked into one slot by different people. The review's grading notes name each of these, so the trainee is credited for the ones they caught and told which ones they walked past.

**Nothing in the week is sorted out for the trainee.** The lab no longer counts the overlaps, outlines them in red, or lists them: finding the collisions and deciding what belongs on a managing attorney's calendar *is* the exercise. `calFindConflicts` still exists, but only `submitCalendar` and the PDF read it, at review time.

- **Drag** an event to another day or time (it snaps to the half hour); a blue slot and its start time follow the pointer.
- **Click** an event for Google's detail card: its day, time, location and type, the three priority colors, **⇄ Move** (the exact day/time dialog) — and the decision: **✓ Keep** on his calendar, **⇢ Delegate** (to the paralegal, the receptionist, co-counsel, another attorney, billing, or the EA) or **✕ Take off** his calendar (declined, cancelled, handled in writing, pushed to next week). Delegating or taking something off asks for one line on *why*; keeping it doesn't. A block the trainee added themselves can be deleted outright instead.
- A delegated or removed event stays visible on the week, faded and struck through with a ⇢ or ✕, so the trainee sees what they've taken off him. **Your Decisions** under the calendar groups them (staying with the attorney / delegated / off his calendar) with the person, the reason and **↩ Undo**.
- **Check My Plan** is an AI rubric review of the judgment, not a conflict count (one of the 3 attempts, `runRubricEvaluation`). It reads the finished week, every decision and reason, the events left undecided, and the double-bookings still on his calendar — worked out at review time, never shown before — and grades whether they protected court, deposition, filing-deadline, client-consultation and emergency time, fixed clashes by moving the lower-priority side, delegated the right work to a plausible person, and wrote reasons specific to the event. Clearing the week by delegating or deleting most of it scores low.
- On a phone the sidebar folds away (**+ Create** moves into the bar) and the week scrolls sideways inside the card, so the page itself never scrolls sideways.

Saved with the trainee's work: `calendar-edits`, `calendar-custom` and `calendar-decisions`; **Download My Work** includes the week, every decision with its reason and the review.

### 🚪 The program opens on the dashboard

Signing in, being approved, arriving from the LSH Portal and reopening a tab all land on the **Dashboard**; Client Profile is a tab like any other. Resuming is untouched: a trainee who left off inside a lesson or a lab still reopens there, and the skip that used to avoid resuming onto the landing page now names the dashboard instead. Only a trainee with no bookmark — a first sign-in, or anyone who has not yet opened a day — lands on the dashboard outright.

### 🗂 The Trainee Audit lives in the batch folder

A trainee's audit row is in the folder of the batch they registered in, not in a cohort-wide list behind a batch dropdown. A batch folder's first tab is **🗂 Trainee Audit**: the same rows as before, with the same search and sort, over that batch only — including when a keystroke or the 30-second poll redraws them, which is where a scoped list most easily widens back out by accident. The admin tab that used to hold them is **Settings & Reports** and keeps what is genuinely cohort-wide: certificate signatories, pending registrations, the daily-review setting and the cohort report.

A record with no batch is no longer a normal state: signing in requires a valid Batch ID, and the admin repair pass no longer blanks a batch it cannot read — blanking was itself producing the state we disallow, and the raw value is what a trainer needs to fix it. The **⚠ Needs a batch** folder therefore appears only when such records exist, above a note explaining that they are older records; each leaves for its own folder as soon as it has a real Batch ID.

### 🖥 The Client Profile fits one screen

The dossier is twelve sections — the *Read This First* note and eleven reference sections, including *Non-Negotiables* (the rules that are never broken, family vs. business among them) — and as a stacked grid it ran well past the fold. It is now a rail beside a single pane: the rail lists the sections, the pane shows the one that is open, and `cpFit()` sizes the pane to whatever the window has left under the hero and the header card. Long sections flow in two columns, and the pane's text steps down to a readable floor if a section still runs past the bottom, so the rule survives a trainer editing the dossier. Phones and narrow windows (900px and under) keep the stacked, scrolling layout. The client header card is a light card with dark ink: it previously set a navy gradient that the later glass rule overrode, which left white lettering on near-white. Checked at 1366×768, 1920×1080 and 1474×761 by `.github/scripts/client-profile-fit.cjs`, which also holds the card's three lines to AA.

### 🖥 The trainee dashboard fits one screen

On a desktop or laptop the dashboard shows everything without scrolling: the hero and step dots, the ten day cards, the stats band, the **Competency profile** — now one compact row of eight skills (labels on one line, full name on hover) placed **above** Resume / Certificate — and the Resume / Certificate row. **▶ Resume where you left off** is always there: it goes back to the saved lesson slide or lab part, and when nothing is saved yet (a first visit, a new device) it opens the next day to do. The rules are the *Dashboard: one screen* block at the end of `js/eapa-updates.js` (loaded last, so it wins): tighter day cards from 1100px wide, and on shorter screens (860px tall and under — a 1366×768, or a larger screen at 125% scaling) a smaller ribbon, smaller step dots and tighter cards. Checked at 1474×761, 1366×768, 1536×864 and 1920×1080. Phones and narrow windows keep their scrolling layout.

### ✈ Day 3, Part 4: a business trip that can go wrong

The old family-holiday itinerary (blank forms, links to flight-search screenshots, a check that passed anyone who typed "aisle") is replaced by a work trip with fixed anchors: a Chicago arbitration the tribunal set for **Thursday 9:00 AM**, a client meeting the next day, and a Wednesday 9:00–10:30 client call he can't be in the air for. The firm's travel policy caps fares at $750 and hotels at $320 a night, requires nonstop and refundable court travel, and Elias flies aisle, no redeye before he appears.

1. **Book the flight** from eight fares (`FLIGHT_OPTIONS`). Seven each break exactly one rule — lands on hearing morning, connects, redeye, over the cap, middle seats only, in the air during the client call — and one is compliant. The trainee writes a line of why: if the fare breaks policy, that line is the written reason on file.
2. **Book the hotel** from five (`HOTEL_OPTIONS`), trading distance, price, food, refundability and a renovation; one is fully compliant.
3. **Thursday hour by hour**: car, arrival 30 minutes before, run-through, the fixed hearing, a debrief buffer.
   **Check My Trip Plan** shows 17 hard constraints (`tripHardChecks`, no AI call) and unlocks part 4.
4. **It falls apart the night before** (`TRIP_DISRUPTION`): the flight is cancelled at 9:42 PM, the rebooking lands after the hearing starts, the tribunal has refused one continuance, and the client is in the air. The trainee picks a first move from five (`TRIP_RECOVERY`), writes the action plan with owners, deadlines and a fallback running in parallel, a **BLUF note to Elias**, and the **message to the client tonight**. One rubric review (`reviewTripCrisis`, one of the 3 attempts) grades the booking and the night together: margin before a fixed time, the parallel backstop, putting over-cap spend and continuances to the people who own them, and client messaging that neither panics nor over-promises.

Saved as `trip-plan`; **Download My Work** carries the choices, the reasons, the hard constraints and the review.

### 🚨 Day 8, Parts D–F: Firm Risk & Crisis Response

The Day 8 lab (now **Access, Incident & Firm Crisis Simulator**) gains three parts after *Contain the Leak*. The scenario (`CRISIS_SCENARIO`): Friday's production in *Halvorsen Logistics v. Dunmore Freight* sent 63 privileged settlement-strategy emails to opposing counsel; Halvorsen is 38% of the firm's revenue; Elias is in the air until 11:15.

- **D. The Firm Is Exposed — Size It.** Eight signals land before 8:00 AM (`CRISIS_SIGNALS`): the clawback letter with its 10-day clock, the client's GC who already suspects, a reporter, the malpractice policy's 72-hour notice clause, the associate about to email the other side, the IT export log, today's client QBR, and a $184,000 invoice due out. For each: how fast (now / today / hold) and whose desk. Checked against a key with the reason shown for every row, right or wrong (`checkCrisisTriage`, no AI call).
- **E. Recommendation & Action Plan.** Three ways to play the first 24 hours (`CRISIS_OPTIONS`) — front-foot it with the client, contain first and brief later, or lead with the press narrative. The trainee recommends one in a **BLUF memo to Elias** with the trade-offs of all three and the decisions only he can make, plus an action plan with owners and deadlines. Rubric review (`reviewCrisisRecommendation`).
- **F. The Client Conversation.** The follow-up email to Halvorsen's GC for Elias's signature — fact not speculation, the firm owns it, no one named or blamed, no liability admitted or outcome promised — then her hard reply (`CRISIS_PUSHBACK`: who did this, write off the fees, we may move everything), which the trainee answers for Elias: each demand met directly, the line held where it has to be, the door kept open. Rubric review (`reviewCrisisClient`).

Saved as `crisis-firm`; **Download My Work** on Part F produces the triage, the memo, the plan, the exchange and the reviews. The trainer run of show (`SOP_LAB_ACTIVITIES` in `js/eapa-updates.js`) lists the new parts.

## 📞 Day 4 Practice Lab: simulated prospect calls and lead sourcing

**Prospective Client Intake Call Log (activity 2):** each prospect row has a **📞 Call** button. The trainee rings the prospect and talks by voice (Chrome or Edge) or by typing, using the same call engine as the Live Intake Call Simulator. Each prospect picks up differently:
- Alex Kim: a busy referral who asks "do I have a case?"
- Maria Lopez: a wary web lead, worried about confidentiality and cost.
- John Carter: not ready, so the goal is a dated follow-up.
- Emily Davis: voicemail.
- David Wong: his office manager Tanya screens the call.

The prospect hangs up when the call is naturally over. The date fills itself in, and the trainee logs the outcome, follow-up and notes. **Review My Calls** grades every call and the log together (one Practice Lab attempt). Transcripts are saved (`outbound-calls`) and included in Download My Work. A call costs one AI request per reply and none to start.

**Lead Generation Practice (activity 3):** the scenario is a Data Privacy & Cybersecurity practice launching in New York.
1. **Pick your sources:** within a 6-hour weekly budget. Bought lists and scraped numbers lose points.
2. **Build the lead list:** decide on 12 raw leads (hot, warm, nurture, conflicts hold or skip), including a conflict with the Harlow matter, a duplicate, a competitor, an out-of-area company and a do-not-contact.
3. **Write the plan:** AI-reviewed, with the trainee's own sources and list as context.

Steps 1 and 2 are scored on the page and use no AI requests. The code is the last two blocks of `js/eapa-updates.js` (`OB_PROSPECTS`, `LG_SOURCES`, `LG_LEADS`).

## 📞 The Call Sim (☎ LSH Voice) and graded calls

The Call Sim is **☎ LSH Voice's** — the training phone itself (the lshringchannel repo). The **📞 Call Sim (☎ LSH Voice)** card in the Live Roleplay hub and in the Intake Call Simulator section opens it signed in through the Training Portal (`/api/launch?tool=ringchannel&to=calls&program=EA`, plus `&line=` for the card's line), in its own tab: the phone rings, the trainee answers with a headset and works the call with the phone's own keys (mute, hold, transfer) and 🔎 Case lookup, and the call is graded on that line's Mock Calls Metrics. A graded call (a caller unknown until the debrief) is reported to the Portal's `/api/call-results`, so it still counts in this course.

**Note on the call packs:** LSH Voice's scenario library is the Foundational pack on three lines (Reception and Calendar Management on the Main Line, Intake on the Intake Line), so a card naming an EA / PA line it doesn't have (Executive Calls, Gatekeeping & Stakeholders, Legal Operations, Lifestyle & Estate, Revenue & Outreach) lands the trainee on the phone's line picker until those calls are added on LSH Voice itself — a trainer writes them in its **📚 Scenarios**, or they are ported into its `src/scenarios.js`.

## 🏅 The Scorecard: the standard LSH Scorecard (`js/lsh-scorecard.js`)

The trainer's **Admin → 🏅 Scorecard → 🏅 Scorecards** and the trainee's own **🏅 Scorecard** (top bar, the button under the dashboard band, or **Full ranking →** on the Ranking card) are the standard LSH Scorecard, `js/lsh-scorecard.js`: **the same file in every linear LSH course** (all but Foundational Training). Never edit it here: change it in one course and copy it to all. EA PA plugs in with one call, `LSHScorecard.setup({...})` in `js/eapa-scorecard-setup.js`.

- **Every trainee, by themselves.** Every approved `trainee:<id>` (not rejected, archived or merged) is on the Scorecard, with nothing done by hand: a trainee the Portal signs in appears with their scores, and a new batch appears in the picker. Batch IDs typed any way (`b 11-28-26`, `B112826`, day-first `B281126`) are one batch, shown `B112826`. While the page is open it reads everything again once a minute and redraws only when something changed (**↻ Refresh** reads at once). A key the store lists with no record behind it (KV's list lags behind a delete) never stops the others from being taken in.
- **The trainer's page**: a navy hero (the batch and trainee pickers, the count of trainees and passing, ⬇ Download CSV, ↻ Refresh), 🏅 Scores (a row per trainee: Day 1–10, Overall, Result), then the picked trainee's card: each day with its score, result and remark, and every graded piece with 🧾 why it scored that, ⭐ done well, ❌ what was wrong and 💡 what to do better.
- **The trainee's page**: the pass mark, their Overall and Result, their row and their card; then 📊 Weekly Progress and 🏆 Ranking (`js/eapa-scorecard.js`), as before.
- **EA PA's scoring is unchanged** (`js/eapa-cm-scorecard.js`, on `EAPAScore.dayRow`): a day's score is the average of its Knowledge Check, Practice Lab (the best run of each lab), Quick Checks and random task; a day is **Passed** when its Knowledge Check is passed (**Needs work** below 70%); the Overall is the average of the days scored; the result is **Passing** at 70% (**Passed** once every day is passed), else **Needs work**. A day's remark is the trainer's feedback for it (the trainee sees it once sent), else the note written from its scores. Live Roleplays are graded and explained but not counted. Read per trainee: `trainee:<id>`, `progress:<id>`, `feedback:<id>`.
- **Admin → Trainee Audit → View Detail → 🏅 Scorecard** still shows the Score Card, Weekly Progress and Ranking tables for one trainee, with each day's feedback status.
- Checked by `.github/scripts/scorecard-new-trainees.cjs` (new trainees and batches taken in by themselves) and `.github/scripts/admin-scorecard.cjs`.

A graded call counts here. The Training Portal (its `/api/call-results`) keeps the trainee's graded calls in `callsim:<trainee id>` (no key prefix; a trainee on an older id is found through `trainee-alias:`), by line, and the Worker lets the trainee read it but never write it. The dashboard band's **Graded calls** card (`js/graded-calls.js`) shows the best graded call on each line, averaged, with the lines and calls taken; each line's best is in its tooltip. It's read once a page load and again when the trainee comes back to the tab (at most every two minutes).

## 🔄 New versions (auto-update)

Every open page checks every 3 minutes for a new deploy. When one is found, the page shows a banner with **Update now**. It reloads on its own only when it's safe: nobody has clicked, typed or scrolled for 2 minutes, and no call, quiz, pop-up or Presenter view is open. Lab answers are saved before the reload and put back after it, including the Day 4 dropdowns and the **📝 My Notes** card in Prioritize the Day. The 2-minute wait is in the "Calmer auto-update" block at the end of `js/eapa-updates.js`. Before it, a page reloaded within seconds of a deploy whenever nobody was typing, which trainees saw as the page flickering.

Lab work that isn't a plain text box is saved under its own key so a reload keeps it: Day 4's call transcripts (`outbound-calls`) and Day 6's 15-case Compliance Audit (`c6-audit`: Clean / Issue Found, risk levels and written actions). Both keys sync to the trainee's account with the other personal keys (`PERSONAL_KEYS` in `index.html`) and are cleared on sign-out. When a Day 6 check finds something missing, it names the cases and scrolls to the first one.

## 👤 Practice Lab reviews follow Elias Thorne's profile

Every AI review in the Practice Labs (written labs, roleplay calls, intake calls and quick practice) gets Elias Thorne's full client profile (`CLIENT_DOSSIER_MD`, built from `CLIENT_PROFILE_DOC` in `index.html`) and grades the work against it. The code is the last block of `js/eapa-updates.js`:
- Contradicting his stated preferences or standing rules loses Accuracy points. These include his channel ranking, BLUF style, Paleo diet, black coffee, aisle seat and no connecting flights, the approval threshold, confidentiality, protected calendar blocks, and family and household details.
- Applying a profile detail without being told earns Presence points.
- Each review names at least one point starting with "Elias's profile:". The report shows these in bold, under a "Graded against Elias Thorne's client profile" tag.
- Day 2's checklist scoring doesn't use AI, so it isn't tagged.

## The AI: Claude first, Gemini as the fallback

Every AI feature (grading, the call and email simulators, chat, tracker reviews, trainer tools) calls `/api/claude` (or `/api/ai`) on the Worker, which sends it to **Anthropic Claude** when `ANTHROPIC_API_KEY` is set (also read as `ANTHROPIC_KEY`, `CLAUDE_API_KEY` or `CLAUDE_KEY`): chat and tracker reviews on `claude-haiku-5-5`, grading and trainer tools on `claude-sonnet-5-5` (`CLAUDE_MODEL`, if set, is grading's first choice). If Claude is busy, rate-limited or its key is refused, the same request goes to the Gemini pool below (or the shared gateway). `/version` shows the provider and which key it found. A refused AI key is reported as a 502 with its reason, never as a sign-in problem.

## AI relay for the Training Portal

`worker.js` → `/api/ai-relay` lets the LSH Training Portal's LSH Sims (Call Sim, Calendaring, Email Replies) send their Gemini calls from this Worker's US placement, since Gemini refuses some regions the Portal's Pages Functions run in (e.g. Hong Kong). It takes the same body as `/api/claude` (plus `json` and `temperature`) and uses this Worker's key pool. It only answers requests carrying `X-Relay-Key` equal to the secret **`AI_RELAY_SECRET`**; set the same value on the Portal's Pages project (see Training-Portal `SIMULATORS.md`). Without the secret the endpoint returns 403.

**Gemini region refusals.** Gemini answers 400 *User location is not supported* for some regions. The Worker is placed in the US (`wrangler.json`), but placement is best-effort, so a refused call is sent again from **`GeminiRelay`**, a Durable Object pinned to western North America (`locationHint: "wnam"`, binding `GEMINI_RELAY`), and that Worker instance keeps using it. The relay only forwards to `generativelanguage.googleapis.com`. A Durable Object can't be created by a branch preview build, so a PR that changes its class shows a red *Workers Builds* preview; the `main` deploy applies it.

**The Gemini key pool.** Every Gemini secret set on this Worker is in the pool: `GEMINI_API_KEY` and any numbered one — `GEMINI_API_KEY1`, `GEMINI_API_KEY14`, `GEMINI_API_KEY15`, `GEMINI_API_KEY16`, as many as you have. The pool is read from the Worker's environment (`geminiPool` in `worker.js`), so a key added in Cloudflare joins the rotation on the next deploy with no code change, and a key removed leaves it. Each request starts on the next key in turn; a key that hits a per-minute limit rests a minute, a daily limit an hour, and one out of credits or with billing off rests an hour, with the request moving on to the next key. `/version` lists the pool and which keys are resting. Give each key its own Google Cloud project: free-tier limits are per project.

- `AI_GATEWAY_SECRET` (optional Secret, the same value as on the Portal): every AI call goes to the Main Portal's shared AI gateway, one master key pool and one shared budget for all call flows. Without it this Worker uses its own `GEMINI_API_KEY` pool.

## 🎨 The standard page style

This program's look is the LSH standard, shared with the Training Portal and
the other four programs. The block that carries it sits at the end of the
`<style>` in `index.html`, marked **"The LSH standard page style"**, and is
byte-identical in all five programs.

**It is a vendored copy, not a link.** The Portal's `theme.css` — and the
"The standard page style" section of the Portal's README — is the source of
truth. Change it there first, then copy the block down into each program. The
copy is deliberate: every program deploys on its own, and no other site's
deploy can restyle this one.

What it does:

- The page sits on a photo behind a wash. Each program keeps **its own image**,
  pointed at by its own `body::before`; only the strength is shared (`.40`).
- The panels on top of it are translucent (`--surface-glass`, `--surface-blur`),
  so the backdrop carries on underneath instead of stopping at every card.
- The colour rules in the block are what the backdrop costs, not decoration.
  Text must clear WCAG AA (4.5:1, or 3:1 at 24px / 18.7px bold) against the
  **photo**, not against a white card that is no longer white. That is why
  `--ink-soft` is `#2B2F3E` rather than the `#5B6178` tuned for white, why
  orange is never used as lettering on the photo, and why a label on an orange
  fill is dark rather than white.

Changing any surface here means re-checking contrast against the photo. The
audit that produced these numbers screenshots each view twice — normally and
with every glyph transparent — and scores each text run against the pixels
actually behind its own lettering.

## 🧑‍💼 Staff edition (self-paced)

LSH staff take this same course from its Staff card on the LSH Training Portal: same site, nothing a trainer runs. The Portal's ticket names the topic `STAFF EA  PA TRAINING-OUTSOURCED MANP`; `worker.js` (`editionEnv`) then keeps their records under `eapastaff:`, apart from the trainees', and `js/lsh-staff.js` opens every video, hides rankings, Batch Sheet, Presenter view and trainer feedback, and says staff / admin instead of trainee / trainer. Nothing changes for trainees and trainers. Checked by `.github/scripts/staff-records.mjs` and `staff-walk.cjs`.
