# Ayyuha SAT course

A private-study SAT course that plans itself around each student: original questions, a
timed exam screen, attendance and an error log. No build step, no accounts.
Progress is stored in the browser; use Settings > Backup to move or keep it.

- Open `index.html`, or serve the folder with any static host.
- `js/data/plan.js`: courses, unit notes, class order.
- `js/data/q-*.js`: the question bank, 1,784 questions. Classes, the Question bank page and Campus all draw from it.
  Add each new file to `index.html` and `sw.js`.
- `node --test tests/*.test.js` checks the logic and the banks;
  `python3 tools/check_algebra.py` recomputes every algebra answer.

## Personal plan

A new student picks a test date and days, then adds a score report, answers 16 questions, sits a full mock, or just starts.
The site estimates a level in eight areas and fills the days before the test (48 classes at most) with the topics that are worth most.
It plans again after every fourth class, mock or report. Levels are estimates for planning, not scores.

- `js/level.js`: levels, targets, the plan and the report reader's text rules, with tests. `js/start.js`: the pages.
- A report is read on the device: PDF text with pdf.js, screenshots with Tesseract. Both load only when a file is chosen. The file is not kept.
- `js/data/q-math-basics.js`: easy and medium Math. `tools/make_math_basics.py` writes it, `tools/check_math_basics.py` answers it again from the printed text (needs sympy).
- `js/data/q-math-hard.js`: 728 hard Math questions from 91 patterns, written by `tools/make_math_hard.py` and answered again from the printed text by `tools/check_math_hard.py`. `js/data/q-verbal-hard.js`: 321 written by hand.

## A class

Warm-up (3 easier questions), notes with one problem solved step by step, two guided questions with hints, a timed set, then every miss.

- `js/data/examples.js`: the solved problems, one per topic. Hints are the topic's own method steps. A question answered with a hint does not move the level.
- `SAT.calendar` in `js/level.js`: the class days as a calendar file with a reminder.

## Campus game

`game/` is a Rust game (WebGL 2, no engine) compiled to `campus/`. Classes earn
rolls. A roll finds one of twenty-one stones and a question of matching difficulty; a
right answer wins the stone, gives the roll back and lights part of the campus. Sixteen
stones have their own unlock scene, and students, a whale, a fox and an owl move in.

- `game/src/rules.rs`: odds, rewards and penalties, with tests. The odds shown are the real odds.
- `game/src/quiz.rs`: 21 kinds of generated math question. `tools/check_generated.py` solves them again from their text.
- `game/src/shaders.rs`: carved surfaces, shadows and the rest of the look.
- `js/data/q-game-*.js`: the 500 questions that Campus draws from. `tools/make_game_math.py` writes
  the second math file and `tools/check_game_math_2.py` answers it again from the printed text. `js/campus.js`: question card and inventory.
- `game/models/`: Sculta scripts for the 3D models. `python3 game/models/build.py <sculta cli>` rebuilds them.
- `game/build.sh`: runs the tests and rebuilds `campus/`.

## Trap Museum

The error log, as a hall you scroll through. Six exhibits, one per reason for a miss, hold the questions missed for it.
Pulling a handle starts a fight with up to five of them. Right twice in a row frees a question. A win pays three rolls,
a loss cracks the stone won last. The plain list is at `#/errors/list`.

- `js/core.js` (`SAT.trap` to `SAT.endFight`): the rules, with tests. `js/museum.js`: the page and the fight screen.
- `game/src/museum.rs`: how each trap moves, and the walk. `game/src/museum_page.rs`: its canvas.
- `HALL` in `game/src/shaders.rs`: the museum's materials, water, lamps and steam.

## Detective Agency

One room, two halves. Jobs (3 questions each) earn coins, coins buy eight upgrades, upgrades open the next case. A case is five
pieces of evidence with one question each; every answer pins a note, and the right notes point at one of four suspects.

- `js/data/cases.js`: the cases. **Spoilers.** To add one, copy the shape; a test checks that it has exactly one solution.
- `js/core.js` (`SAT.UPGRADES` to `SAT.accuse`): the rules, with tests. `js/agency.js`: the page and the case screen.
- `game/src/office.rs`: the room, the board and the camera. `game/src/office_page.rs`: its canvas. `ROOM` in the shaders: its light.

## Weekly mocks

Nine full tests, one each Sunday from 3 January, every question hard. The student signs an agreement, the page goes full screen,
and every exit is counted; the third voids the mock. The score is an estimate (`SAT.estimate`), not a College Board score.

- `js/data/mock-N.js`: the questions. **Spoilers.** They join the question bank once that mock is over. Add each new file to `index.html` and `sw.js`.
- `js/core.js` (`SAT.MODULES` to `SAT.mockCost`): the rules. `js/mock.js`: the agreement, the test and the report.
- Checks: every question was solved again by a reader without the key. `python3 tools/check_mocks.py` also works out mock 1's Math again (needs sympy).
  Math in mocks 2 to 9 comes from 136 question types; a type returns with new numbers after about three weeks.

## Calculator

`js/calc.js` is a small graphing calculator that needs no key and works offline. With a Desmos key in Settings, Desmos takes its place.

Not affiliated with College Board. SAT is a trademark of College Board.
Look: hairlines, soft depth, a see-through title bar and compact controls, like a desktop app. It began from
github.com/OneUIProject/oneui-design (MIT, Copyright (c) 2022 Yanndroid & BlackMesa123). No fonts, icons or images were copied
from either. The interface font is the system's own on Apple devices and Inter (SIL Open Font License) elsewhere.
Rain: "Rain" by alex36917 (freesound.org/s/524605), edited by Porrumentzio for
github.com/rafaelmardojai/blanket, CC BY; shortened and looped here.
Fonts, KaTeX, pdf.js (Apache 2.0, Mozilla) and Tesseract.js with its English data (Apache 2.0) are under their own licenses in `vendor/`.
