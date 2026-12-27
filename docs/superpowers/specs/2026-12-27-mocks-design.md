# Weekly mocks

**Why.** One student, 1500+ on 6 March. A full test each week makes test day familiar and shows progress. The hard part is starting, so the way in is short: one goal, one signature, start.

**Approaches.** (1) Every mock all-hard and built to one blueprint: picked, because he asked for the hardest questions and equal mocks can be compared. (2) Adaptive like the real test: closer to the real score, but half the questions would be easier. (3) Only official tests: no control over difficulty. The two official tests stay in the plan as the real check.

**Test.** 98 questions: Reading and Writing 27 + 27 in 32 + 32 minutes, a 10-minute break, Math 22 + 22 in 35 + 35 minutes. Every module has the same mix of skills. Nine mocks, Sundays 3 January to 28 February (no class falls on a Sunday), 882 questions, 18 spare.

**Agreement.** Pick one habit goal, read the rules, type your name. The site then goes full screen and has no exit button. A website cannot lock a computer, so leaving is counted instead:
- Leaving full screen, switching tab or window, or closing the page is one exit. The clock keeps running.
- Each exit costs Campus rolls. The third exit voids the mock: no score, no rolls.
- A crash or dead battery is one exit. A module whose time ran out is handed in; the next one starts on return.
- Everything must be done within 3 hours of signing. Questions never reached count as blank.
- A press of Print Screen is noted in the report. Other screenshots cannot be seen by a site. The break is free.

**Report.** Estimated total and sections with a range, right answers per section, the 8 skill areas, exits, the goal, all 98 questions with explanations, and the change since the last mock. The score is an estimate: `SAT.estimate` assumes how hard the questions are. No percentile, because there is no group to compare with.

**Data.** `js/data/mock-N.js`. Questions stay out of the bank until that mock is over, then join it, so misses reach the Trap Museum.

**Checks.** Mock 1's Math answers recomputed by `tools/check_mocks.py`, the others computed and tested by the program that wrote them; every question solved again by a reader who has not seen the key; blueprint, timing, exits and voiding in `tests/mock.test.js`.
