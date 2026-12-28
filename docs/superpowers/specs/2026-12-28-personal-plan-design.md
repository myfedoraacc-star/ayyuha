# A plan of your own: design

Date: 2026-12-28. Asked for: "customized for the user: they can either upload their latest test or perform a mock to see weaknesses", then ideas criticised until nothing serious is left.
For: students of the Musa education blog who study for the SAT, mostly on phones, with different scores, targets and test dates.

## What exists

39 classes in one fixed order, written for one student and one date (6 March 2027). 635 bank questions in 29 topics. Nine mocks, every question hard. No accounts: everything stays in the browser.

## Rounds

**Round 1. Upload the report, reorder the 39 classes.** What is wrong with it:
1. A report has eight areas, the site has 29 topics. It cannot know which topic inside an area is weak.
2. A PDF that does not read is a dead end.
3. The other door, a full mock, is 2 h 15 min before any help, and all its questions are hard: a 500 student learns only that everything is weak.
4. The date, the target (1500) and the weeks are still one person's.
5. Finished classes are stored by their number in the list, so a new order would corrupt old progress.

**Round 2. One question, three doors, a plan by weight and gap.** "Do you have a score report?" Yes: PDF, screenshots, or tap the bars by hand. No: a short check. A full mock stays possible. What is still wrong:
1. Three questions per area is a small sample. Saying "you are weak at Circles" after one miss is false precision.
2. A plan made on day one is stale by week two.
3. A plan that reshuffles after every answer cannot be trusted or planned around.
4. Weak only is not enough: 15 points of gap in Geometry (15% of Math) is worth less than in Algebra (35%).

**Round 3. An estimate that says how sure it is, and a plan that changes once a week with a reason.** What is still wrong:
1. Supply. Some topics have 8 to 15 questions and a class takes 12. Three classes on Cross-Text would repeat themselves.
2. Difficulty. Classes serve new questions of any level, so a weak student gets hard ones first.
3. A student with three weeks and one with five months cannot have the same number of classes.
4. The report has a name on it, and the site is public.
5. Setup itself is the hard part for someone who struggles to start.

**Round 4. Caps, levels, dates in the save, nothing uploaded.** A fresh critic read it against the code. Ten serious faults, all accepted:
1. At 12 questions a class the bank gives about 42 classes and far fewer near one level. *Classes are 8 questions. A topic only gets classes its new questions near your level can fill. The rest are mixed reviews.*
2. Some topics have only hard questions. *A topic waits until your level fits its questions.*
3. "Weakest three topics" is not known from eight areas. *Setup names areas. Topics are named only after answers.*
4. Thirty minutes of testing before any help. *The check is 16 questions, about 20 minutes, then a plan. Eight more are optional. "Start now" has equal weight.*
5. "Not booked" had no length. *Ten weeks, labelled, no countdown.*
6. Repeating a question would fake progress. *Only a first try moves a level.*
7. The official Bluebook tests vanished. *One in plans of 10 classes or more, two from 24, each with a review.*
8. A 1480 student got an empty plan. *The stronger section carries part of the target, spare days are mixed hard sets, and skipping beats the one-third rule.*
9. One student's dates everywhere. *Start, test and target live in the save. Mocks after the test are hidden. Weeks past 20 are never charged.*
10. A new order could corrupt a save. *Finished classes keep their place and store their topic. New ones come after. Never offered during a class.*

**Round 5. The design below.** What is left is stated as a limit, not hidden: levels are estimates, a photo can be misread (so you always confirm), and a real report PDF was not available to test with.

## The design

### Setup (`#/start`, new visitors)
One choice per screen, with Back:
1. **Your test**: 6 March, 1 May, 5 June 2027, later dates, or "not booked yet". Target score.
2. **Your days**: four filled in.
3. **Find your weak spots**: four equal doors with their time. My score report (1 minute). Quick check (16 questions, 20 minutes). Full mock (2 h 25). Start now and find out as I go.
4. Report: choose a PDF or screenshots and the eight bars fill in, or tap them. Nothing counts until "This is right". The file is read on the device and never kept.
5. **Your plan**: weakest areas first, what gets less time, and "Start class 1".

### Level
200 to 800 per area and per topic. It starts at the report's band (or 550), and each first try moves it by how surprising it was: a miss on an easy question costs a lot, a right answer on one gives almost nothing. A topic leans on its area until it has answers of its own. Shown as a bar with "First guess", "Getting clearer" or "Clear".

### Plan
- Length: class days from today to the test, at most 48 classes.
- Every eighth class and the last go over missed questions. Bluebook tests as above.
- Each other class goes to the topic with most to gain: its share of the test, times its gap to the target, falling by nearly half after each class it gets.
- Most to gain comes first, with never more than two classes in a row from one section.
- Planned again after every fourth class, a mock, a report or a check, or when days or dates change. Today and History say what comes next.
- Today says why: "Algebra is about 35% of Math, and it is one of your weakest areas."

### My level (`#/level`)
Areas, topics, how sure. New report. Eight more questions.

### Old progress
Keeps its 39 classes, dates and 12-question sets. Today offers "Make this plan yours".

## Not doing
Accounts, a server, or sending a report anywhere. Reading a mock from another site. A score prediction from the level.

## Kept safe
The Desmos key rule, the exam screens, the campus rules (class numbers stay under 50, weeks under 21), and the rule that no College Board question enters the site.
