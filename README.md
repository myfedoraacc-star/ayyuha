# Ayyuha SAT course

A private-study SAT course: 39 classes over 10 weeks, original questions, a
timed exam screen, attendance and an error log. No build step, no accounts.
Progress is stored in the browser; use Settings > Backup to move or keep it.

- Open `index.html`, or serve the folder with any static host.
- `js/data/plan.js`: courses, unit notes, class order.
- `js/data/q-*.js`: question banks. A unit with 15 questions automatically
  gets site classes instead of official-practice classes. Add each new file to
  `index.html` and `sw.js`.
- `node --test tests/*.test.js` checks the logic and the banks;
  `python3 tools/check_algebra.py` recomputes every algebra answer.

Not affiliated with College Board. SAT is a trademark of College Board.
Fonts and KaTeX are under their own licenses in `vendor/`.
