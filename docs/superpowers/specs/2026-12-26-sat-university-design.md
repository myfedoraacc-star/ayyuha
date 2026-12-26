# SAT University: design

Status: first version built 26 Dec 2026. The bank has 635 questions
and covers every unit, so no class needs another site for its questions.

## Why
One user. Test on 6 Mar 2027 (register by 19 Feb).
Studies on a laptop in a cafe. Wants it to feel like a formal university course.
Starting is the hard part; after getting going, quitting is unlikely.

## Goals
- Open the site, press one button, and today's class begins.
- Courses and units laid out like Drive folders.
- Original question bank at real-test tone, with explanations.
- Roadmap to 6 Mar, attendance record, error log.

## Not doing
Accounts, sync, payments, marketing pages, badges or confetti, phone-first layout.
Anti-goals: a menu to get lost in; copied College Board questions; a wrong answer key.

## Screens
1. Today: the class, its place in the roadmap, attendance, "Start class".
2. Courses: Course > Unit > Notes / Practice / Unit quiz / Mistakes.
3. Exam: passage left, question right (R&W); timer, mark for review,
   cross out, question navigator, calculator and formula sheet (Math).
4. Review: every miss with explanation; pick the reason; class completes after this.
5. Roadmap and error log. Missed questions return in later warm-ups.

## Class (about 60 min)
3 easy warm-up questions, short unit notes, 12 timed questions, review.
Minimum day: 5 questions plus their review, recorded as "short".
Default 4 classes a week (owner can change).

## Look
Adapted from One UI (OneUIProject/oneui-design, MIT): soft grey page, borderless white cards with 26px
corners, grouped lists, a side menu, pill buttons and switches. Yellow replaces its blue and marks what matters:
next step, selection, key idea. Phones get the menu behind a button.
Exam screen follows the digital test's working layout so test day is familiar.
Own name, colours and type; no College Board logo, branding or pixel copy.
Design work uses the ui-ux-pro-max, frontend-design and ui-design-review skills.

## Courses (the 8 content areas; units are their skills)
| Priority | Course | Questions |
|---|---|---|
| 1 | Information and Ideas | 160 |
| 2 | Algebra | 130 |
| 3 | Craft and Structure | 90 |
| 4 | Expression of Ideas | 70 |
| 5 | Problem-Solving and Data Analysis | 70 |
| - | Advanced Math | 30 |
| - | Geometry and Trigonometry | 25 |
| - | Standard English Conventions | 25 |

Total 600 (about 15 per class over 40 classes). Mostly medium and hard.

## Roadmap
| Weeks | Dates | Focus |
|---|---|---|
| 1-4 | 28 Dec - 24 Jan | Information and Ideas, Algebra |
| 5-7 | 25 Jan - 14 Feb | Craft, Expression, Data Analysis |
| 8-10 | 15 Feb - 6 Mar | Official mocks in Bluebook, error log, light review |

## Question quality
Original only. Math answers checked by code. R&W answers solved a second time
blind; disagreements are rewritten or dropped. A "flag question" button.
Written unit by unit, one week ahead of the roadmap, Information and Ideas first.

## Approaches
- A (chosen): static site, progress in the browser with file backup. Least to set
  up and break; no sync.
- B: same plus Supabase login and sync. More moving parts for one user.
- C: planner only, practice in College Board tools. No own question bank.

## Technical (builder's call)
Static HTML/CSS/JS, questions as JSON files, works offline after first load,
answers saved on every click. Hosting: GitHub Pages if the repo allows it.
To check at build time: calculator embedding terms (Desmos may need a key).

## Additions (26 Dec)
- **Google Drive:** every course and unit folder has an "Open in Drive" link to a
  folder the owner pastes in. No Google sign-in or API.
- **Question bank page:** all questions, filtered by topic, difficulty and progress, for untimed or timed practice.
  A later class on a topic uses new questions first, then new ones from the same course, then repeats.
- **Official questions:** not copied or scraped into the site or repo. Only the full practice tests are taken elsewhere.
- **Calculator:** embed Desmos with the owner's own API key (desmos.com/my-api).

## Campus game (26 Dec, second version)
- A roll gives a sealed stone, 1 in 6 to 1 in 10,000, 21 stones. Rarity sets the question: easy, medium, hard, expert.
- Right wins the stone. Wrong cracks it; it can be repaired from the next day. Any question can be saved for later.
- Every card stays in the inventory with its explanation.
- Risk: stake a stone just won on a harder question for the next one up. Losing cracks the original.
- Luck: 3 first-try answers in a row multiply rare odds by 1.5, 6 by 2. Printed odds always include it.
- 6 rolls per class, 3 per short class, 3 for the first visit of a day, 10 to start. A right answer gives the roll
  back, so a run lasts until a miss; fused and risked stones give none. Within 8 rolls one is always rare.
- What is already owned never changes the odds, and a question never comes from another level. A missed class costs 3 after its week ends, never a stone.
- Fuse 2 spares into a sealed stone of the next rarity. Simulated with full attendance and realistic
  accuracy, playing every roll to the end: half finish the set by class 26, 87% by the last class.
- Questions are original or generated. The @satashkent books were not used: they say they contain
  real SAT exam questions and are not affiliated with College Board.
- Each stone lights part of the campus; the story runs First year to Graduate. A stone can
  colour the campus and the card on Today.
- Visual rules from the owner: procedural models, emissive light, particles, reflections,
  translucency, depth of field.
- Rust for the game only; the study site stays as it is.
- Sound: one real rain recording, no generated sounds. Silent on question cards and off the page; the choice is remembered.
- History: every class, practice set, found, won and cracked stone, with times. In Claude, saves also go to the
  viewer's private store, so they follow the account.
- Saves: the Desmos key never leaves the browser, not in backups and not in the account copy. Two devices that both
  moved on are merged. An unreadable save is kept, never overwritten.
- Depth: carved models in Sculta, moon shadows, corner shading, and brick, block, slate and wood surfaces.

## Trap Museum and calculator (26 Dec)

- The error log page becomes a hall. Scroll moves the camera past six traps, one per miss reason. A plain list stays one tap away.
- A fight asks up to five due questions. Hearts: half the questions, rounded up, at most three. Time is test pace and a quarter;
  running out costs one heart once. A trap rests until the next day after a fight. An emptied trap turns gold.
- Owned stones are weapons, once per fight each: Moss heals, Candle shows the idea, Frost stops the clock, Storm blocks a hit,
  Glass breaks a wrong choice. They are not used up.
- A win pays 3 rolls. A loss cracks the stone won last, repairable from the next day.
- Fights are saved, so a reload resumes them. The question area stays as quiet as in class. No sounds.
- Calculator: the site has its own, everywhere. The old one needed a Desmos key and opened behind Campus questions.
- After feedback: the hall has one slim label at the bottom, never a card over the traps. Arrow keys and the arrow buttons walk,
  one click walks to a trap, a double click or double tap opens it with the camera closing in. "Why did you miss it?" is asked
  right after every miss, in the question bank, warm-ups, Campus and fights, and can be changed in the plain list.
