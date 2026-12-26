// Courses, units with notes, and the 39-class plan.
(() => {
const r = String.raw;
const course = (id, name, section, share, weeks) => ({ id, name, section, share, weeks });
SAT.courses = Object.fromEntries([
  course('information-ideas', 'Information and Ideas', 'Reading and Writing', 26, 'Weeks 1 to 4'),
  course('algebra', 'Algebra', 'Math', 35, 'Weeks 1 to 4'),
  course('craft-structure', 'Craft and Structure', 'Reading and Writing', 28, 'Weeks 5 to 7'),
  course('expression', 'Expression of Ideas', 'Reading and Writing', 20, 'Weeks 5 to 7'),
  course('data-analysis', 'Problem-Solving and Data Analysis', 'Math', 15, 'Weeks 5 to 7'),
  course('advanced-math', 'Advanced Math', 'Math', 35, 'Review, week 8'),
  course('conventions', 'Standard English Conventions', 'Reading and Writing', 26, 'Review, week 8'),
  course('geometry', 'Geometry and Trigonometry', 'Math', 15, 'Review, week 9'),
].map((c) => [c.id, c]));

// bank: the skill name to tick in the official question bank. level: difficulty to tick.
SAT.units = {};
const unit = (course, id, name, idea, steps, traps, opt = {}) =>
  (SAT.units[id] = { id, course, name, idea, steps, traps, bank: opt.bank || name, level: opt.level || 'Hard' });

unit('information-ideas', 'central-ideas', 'Central Ideas and Details',
  'The main idea is the one claim every other sentence is there to serve. A detail question only asks what the text says, never what seems likely.',
  ['Read the whole text once. Say its point in under ten words before you look at the choices.',
   'Find the turn: however, yet, but, in fact. The main idea usually sits right after it.',
   'For a detail question, put your finger on the exact words that answer it.',
   'Test your choice: does it cover the whole text, or only one sentence?'],
  ['True, but only one part of the text', 'Too broad: a claim about the whole field', 'Right topic, wrong relationship between the ideas', 'Uses words from the text to say something the text does not'],
  { level: 'Medium' });
unit('information-ideas', 'evidence-text', 'Command of Evidence: Textual',
  'You are matching evidence to one exact claim. The right answer would make a skeptic of that claim change their mind.',
  ['Underline the claim or hypothesis. Restate it as "X causes/changes/exceeds Y".',
   'Note the direction and the groups being compared.',
   'Predict what the evidence would have to show.',
   'Reject any choice that is about a different variable, even if it sounds scientific.'],
  ['Supports a related claim, not this one', 'Same variables, reversed direction', 'Interesting fact with no link to the cause', 'For weaken questions: a choice that strengthens'],
  { bank: 'Command of Evidence', level: 'Medium' });
unit('information-ideas', 'evidence-data', 'Command of Evidence: Quantitative',
  'Most wrong choices read the figure correctly. They fail because they do not answer the claim, so read the claim before the data.',
  ['Read the title, units and column names first.',
   'Find the claim in the text and note which rows or bars it is about.',
   'Check a choice against the claim first, then against the numbers.',
   'If the claim compares, the evidence needs both sides of the comparison.'],
  ['Accurate numbers, wrong claim', 'Compares the wrong pair', 'Mixes up percent and count', 'Gives one side of a comparison only'],
  { bank: 'Command of Evidence', level: 'Medium' });
unit('information-ideas', 'inferences', 'Inferences',
  'The blank is the last step of an argument. The right answer is the one you are forced to accept if the earlier sentences are true.',
  ['List the facts given, one short phrase each.',
   'Ask what they prove when put together. Use every fact.',
   'Pick the most modest choice that follows. Careful wording is a good sign.',
   'Check for new information. A valid conclusion brings none in.'],
  ['Goes one step further than the facts', 'Uses only half of the facts', 'Plausible in real life, absent from the text', 'Reverses cause and effect'],
  { level: 'Medium' });

unit('algebra', 'linear-one-var', 'Linear equations in one variable',
  r`Rewrite the equation as \(ax + b = cx + d\). The number of solutions depends only on whether the \(x\)-coefficients and the constants match.`,
  [r`Clear fractions first by multiplying both sides.`,
   r`\(a \ne c\): one solution. \(a = c\) and \(b \ne d\): none. \(a = c\) and \(b = d\): infinitely many.`,
   r`If the question asks for \(3x + 6\), look for a way to get it without finding \(x\).`,
   r`Substitute your answer back in. It takes five seconds.`],
  [r`Solving for \(x\) when the question asks for another expression`, 'Losing a minus sign when distributing', 'Mixing up no solution and infinitely many']);
unit('algebra', 'linear-functions', 'Linear functions',
  r`In \(f(x) = mx + b\), \(m\) is the change for each 1 unit of \(x\) and \(b\) is the value at \(x = 0\). Most word problems only ask you to name one of them.`,
  [r`From two points: \(m = \dfrac{y_2 - y_1}{x_2 - x_1}\). Write the points down first.`,
   r`From a context: the rate is \(m\), the starting amount is \(b\).`,
   r`Watch the unit of \(x\). "Years after 2010" means \(x = 0\) is 2010.`,
   r`For \(f(x + 2)\), replace every \(x\) with \((x + 2)\), then simplify.`],
  ['Swapping the rate and the starting value', 'Using the first table row as the value at zero', 'Ignoring a unit change such as minutes to hours']);
unit('algebra', 'linear-two-var', 'Linear equations in two variables',
  r`\(Ax + By = C\) has slope \(-\dfrac{A}{B}\) and intercepts \(\dfrac{C}{A}\) and \(\dfrac{C}{B}\). You can often answer without rearranging.`,
  [r`Parallel lines have equal slopes. Perpendicular slopes multiply to \(-1\).`,
   r`In a context, each term is price times quantity. Name what each term means.`,
   r`For an \(x\)-intercept set \(y = 0\). For a \(y\)-intercept set \(x = 0\).`,
   r`A point is on the line only if it makes the equation true.`],
  [r`Forgetting the minus in \(-\frac{A}{B}\)`, 'Using the negative or the reciprocal, but not both, for perpendicular lines', 'Mixing up which quantity each variable counts']);
unit('algebra', 'systems', 'Systems of two linear equations',
  r`Two lines cross once, never, or are the same line. Compare the ratios of the coefficients before you solve anything.`,
  [r`Check whether adding or subtracting the equations gives the answer directly.`,
   r`No solution: \(\dfrac{a_1}{a_2} = \dfrac{b_1}{b_2} \ne \dfrac{c_1}{c_2}\). Infinitely many: all three are equal.`,
   r`With plain numbers, graph both lines in Desmos and click the crossing.`,
   r`Reread what is asked: \(x\), \(y\), or \(x + y\).`],
  [r`Giving \(x\) when the question wants \(y\)`, 'Multiplying only one side of an equation', 'Checking the coefficients but not the constants']);
unit('algebra', 'inequalities', 'Linear inequalities',
  'Solve it like an equation, but flip the sign when you multiply or divide by a negative. In word problems, the last step is usually rounding the correct way.',
  [r`"At least" is \(\ge\). "At most" and "no more than" are \(\le\).`,
   'For systems, a point must satisfy both inequalities. Test the choices.',
   'For a whole-number answer, check the integers on both sides of the boundary.',
   'In Desmos, type the inequality and read the shaded region.'],
  ['Not flipping the sign', 'Rounding 12.4 to 12 when at least 12.4 is needed', 'Treating a dashed boundary as included'],
  { bank: 'Linear inequalities in one or two variables' });
Object.assign(SAT.units['linear-functions'], { bank: 'Linear functions in one variable' });
SAT.units.systems.bank = 'Systems of two linear equations in two variables';

unit('craft-structure', 'words-in-context', 'Words in Context',
  'The text always defines the missing word for you. Choose by meaning in this sentence, not by how advanced the word sounds.',
  ['Cover the choices and fill the blank with your own simple word.', 'Find the clue phrase that forces that meaning.', 'Match your word to a choice, then read the sentence again.'],
  ['A common meaning that does not fit here', 'Right topic, wrong degree or tone', 'A word you do not know that you reject only for that reason']);
unit('craft-structure', 'text-structure', 'Text Structure and Purpose',
  'Ask what the sentence does, not what it says: introduces, qualifies, illustrates, disputes.',
  ['Label each sentence with one verb.', 'For an underlined sentence, compare it with the sentences just before and after.', 'Check both halves of a two-part choice.'],
  ['First half right, second half wrong', 'Describes the content but not its function', 'Claims a criticism where there is only a contrast']);
unit('craft-structure', 'cross-text', 'Cross-Text Connections',
  'Reduce each author to one sentence. The answer is how the second would reply to the first.',
  ['Write Text 1 as "claims that...". Do the same for Text 2.', 'Decide: agree, disagree, or agree with a limit.', 'Pick the choice that matches that relationship and its strength.'],
  ['Too extreme: authors seldom reject everything', 'Attributes one author\'s view to the other', 'Agreement on a point that only one text mentions']);
unit('expression', 'transitions', 'Transitions',
  'The transition names a relationship that already exists between two sentences. Work out the relationship first.',
  ['Read both sentences without the transition.', 'Name it: contrast, cause, example, addition, sequence.', 'If two choices mean the same thing, neither is the answer.'],
  ['Choosing by sound', 'Reading only the sentence with the blank', 'Using "however" when the second sentence is a result']);
unit('expression', 'synthesis', 'Rhetorical Synthesis',
  'The goal in the question is the whole question. Every choice is accurate, but only one does the job asked.',
  ['Read the goal first and underline each part of it.', 'Test each choice against the goal only.', 'Go back to the notes only to break a tie.'],
  ['True and well written, but it misses the goal', 'Meets half of a two-part goal', 'Explains to an audience the goal says already knows'],
  { bank: 'Rhetorical Synthesis' });
unit('data-analysis', 'ratios', 'Ratios, rates and units',
  'Write units next to every number. If the units cancel to the one you want, the setup is right.',
  ['Set up a chain of fractions and cancel units.', r`Square the factor for area: \(1\text{ yd}^2 = 9\text{ ft}^2\).`, 'Check that the size of the answer makes sense.'],
  ['Converting length when the quantity is area', 'Part to part read as part to whole', 'Dividing where you should multiply'],
  { bank: 'Ratios, rates, proportional relationships, and units' });
unit('data-analysis', 'percentages', 'Percentages',
  r`Turn each change into a multiplier: up 20% is \(\times 1.2\), down 20% is \(\times 0.8\).`,
  ['Multiply the multipliers for repeated changes.', 'To go backward, divide by the multiplier.', 'Ask "percent of what?" before calculating.'],
  ['Adding percents from different bases', 'Undoing a 20% rise with a 20% cut', '"Percent of" read as "percent greater than"']);
unit('data-analysis', 'one-var-data', 'One-variable data',
  'The mean follows outliers and the median mostly does not. Standard deviation is about spread, not size.',
  ['For a mean, work with the total: mean times count.', 'For a median in a frequency table, count to the middle position.', 'Compare spreads by looking at how far values sit from the center.'],
  ['Averaging the averages of unequal groups', 'Thinking a shift changes the spread', 'Finding the middle of the frequencies'],
  { bank: 'One-variable data: Distributions and measures of center and spread' });
unit('data-analysis', 'two-var-data', 'Two-variable data',
  'A line of best fit gives predicted values. The points give actual values. Questions often ask for the difference.',
  ['Read the axis scales first.', 'Slope is the predicted change per 1 unit.', 'Linear means equal differences; exponential means equal ratios.'],
  ['Reading a point when the line is asked for', 'Subtracting in the wrong order', 'Assuming the axes start at zero'],
  { bank: 'Two-variable data: Models and scatterplots' });
unit('data-analysis', 'probability', 'Probability',
  '"Given that" or "of those who" changes the denominator. Find the denominator first.',
  ['Circle the group you are choosing from.', 'Use that row or column total as the denominator.', 'Then find how many in that group qualify.'],
  ['Using the grand total for a conditional question', 'Swapping the condition and the event'],
  { bank: 'Probability and conditional probability' });
unit('data-analysis', 'statistics', 'Samples and statistical claims',
  'Random selection lets you generalize to that population. Random assignment lets you claim cause. You need both for both.',
  ['Ask who was sampled. Results apply to that group only.', 'Estimate plus or minus the margin gives the plausible range.', 'No random assignment means no cause.'],
  ['Generalizing past the sampled group', 'Reading the margin of error as a guarantee', 'Claiming cause from a survey'],
  { bank: 'Inference from sample statistics and margin of error; Evaluating statistical claims' });
unit('advanced-math', 'equivalent-expressions', 'Equivalent expressions',
  'If two expressions are equal for every x, their matching coefficients are equal.',
  ['Factor out what is shared first.', 'Match coefficients to find unknown constants.', 'Test a simple value such as 2 to rule out choices.'],
  ['Testing 0 or 1, where several choices agree', 'Dropping the middle term when squaring']);
unit('advanced-math', 'nonlinear-equations', 'Nonlinear equations and systems',
  r`The discriminant \(b^2 - 4ac\) counts the solutions: positive two, zero one, negative none.`,
  ['For a line meeting a parabola once, set them equal and make the discriminant 0.', r`Sum of roots is \(-\frac{b}{a}\); product is \(\frac{c}{a}\).`, 'Check radical equations for false solutions.'],
  ['Keeping a false solution', 'Forgetting to set the equation to zero first'],
  { bank: 'Nonlinear equations in one variable and systems of equations in two variables' });
unit('advanced-math', 'nonlinear-functions', 'Nonlinear functions',
  'Each form shows something different: factored shows zeros, vertex form shows the maximum or minimum, standard form shows the y-intercept.',
  ['Choose the form that displays what is asked.', r`In \(a \cdot b^{t/k}\), the quantity changes by the factor \(b\) every \(k\) units.`, 'Graph in Desmos and click the key points.'],
  ['Shifting the graph the wrong way', 'Reading the growth factor as the growth rate']);
unit('conventions', 'boundaries', 'Boundaries',
  'Decide whether each side of the punctuation is a full sentence. That alone settles most questions.',
  ['Two full sentences: period, semicolon, or comma with and/but/so.', 'A colon or single dash needs a full sentence before it.', 'Extra information takes a matching pair: two commas, two dashes, or two brackets.'],
  ['Comma splice', 'Semicolon before a fragment', 'Opening with a dash and closing with a comma']);
unit('conventions', 'form-structure', 'Form, Structure, and Sense',
  'Find the real subject and ignore everything between it and the verb.',
  ['Cross out phrases between the subject and verb.', 'An opening modifier must describe the very next noun.', 'Match verb tense to the time words nearby.'],
  ['Agreeing with the nearest noun', "its and it's", 'A dangling opening phrase']);
unit('geometry', 'area-volume', 'Area and volume',
  r`Scale lengths by \(k\) and area scales by \(k^2\), volume by \(k^3\).`,
  ['Open the formula sheet instead of guessing.', 'Write the formula before the numbers.', 'Check radius against diameter.'],
  ['Using the diameter as the radius', 'Scaling area by k']);
unit('geometry', 'angles-triangles', 'Lines, angles, and triangles',
  'Look for parallel lines and similar triangles. Similar triangles turn into one proportion.',
  ['Mark equal angles on the figure.', 'Match sides opposite equal angles.', 'An exterior angle equals the sum of the two far interior angles.'],
  ['Matching the wrong sides', 'Trusting a figure that is not to scale']);
unit('geometry', 'right-triangles', 'Right triangles and trigonometry',
  r`\(\sin x = \cos(90^\circ - x)\). If two angles add to 90 degrees, one's sine is the other's cosine.`,
  ['Draw the triangle and label opposite, adjacent and hypotenuse.', 'Similar triangles have equal trig ratios.', 'Know 3-4-5, 5-12-13 and the special triangles.'],
  ['Calculator in the wrong angle mode', 'Swapping sine and cosine']);
unit('geometry', 'circles', 'Circles',
  r`\((x-h)^2 + (y-k)^2 = r^2\) has center \((h, k)\) and radius \(r\).`,
  ['Complete the square to reach that form.', 'Arc and sector are the same fraction of the circle as the central angle.', r`Radians: arc length \(= r\theta\).`],
  [r`Reading \(r^2\) as \(r\)`, 'Sign errors in the center']);

// kind: study (site set when the bank has one, otherwise official), official, errors, mock, mockreview
const study = (unit) => ({ kind: 'study', unit }), official = (unit) => ({ kind: 'official', unit });
SAT.plan = [
  study('central-ideas'), study('linear-one-var'), study('evidence-text'), study('linear-functions'),
  official('central-ideas'), study('linear-two-var'), study('evidence-data'), study('systems'),
  official('evidence-text'), study('inequalities'), study('inferences'), official('linear-two-var'),
  official('inferences'), official('systems'), { kind: 'errors' }, official('linear-functions'),
  study('words-in-context'), study('percentages'), study('text-structure'), study('one-var-data'),
  study('cross-text'), study('two-var-data'), study('transitions'), study('probability'),
  study('synthesis'), study('ratios'), study('statistics'), { kind: 'errors' },
  study('nonlinear-equations'), study('boundaries'), study('nonlinear-functions'), { kind: 'mock', name: 'Full practice test 1' },
  { kind: 'mockreview', name: 'Review practice test 1' }, official('inferences'), study('circles'), { kind: 'mock', name: 'Full practice test 2' },
  { kind: 'mockreview', name: 'Review practice test 2' }, official('evidence-data'), { kind: 'errors' },
];
SAT.className = (c) => c.name || (c.kind === 'errors' ? 'Error log class' : SAT.units[c.unit].name);
SAT.weekOfClass = (i) => Math.floor(i / 4) + 1;
})();
