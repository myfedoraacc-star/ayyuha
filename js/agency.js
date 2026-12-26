// The Detective Agency: an office you walk around, cases you read your way through, and jobs that pay for it all.
const officeHost = document.createElement('div');
officeHost.id = 'office-host';
let office = null, dropIn = false;
const COLORS = ['#3296c8', '#d8503a', '#a04fc0', '#46b05a'], TINTS = [.05, .25, .45, .55, .12, .08, .30, .10, .40, .10, .35, .15];
const inCase = () => deal?.phase === 'case';
const caseOf = (w) => SAT.cases.find((c) => c.id === w.id);
const closedCases = () => SAT.cases.filter((c) => state.agency.cases[c.id]?.solved);
const coins = (n) => plural(n, 'coin');

function agencyView() {
  const a = state.agency, next = SAT.UPGRADES[a.owned], job = SAT.nextCase(state), shut = closedCases().length;
  const pinned = job?.work ? Object.keys(job.work.pins).length : 0;
  const label = (k, title, text, buttons = '') => `<section class="m-label" id="stop-${k}"><div><h2>${title}</h2><p>${text}</p></div>${buttons ? `<div class="m-do">${buttons}</div>` : ''}</section>`;
  const labels = [
    label(0, coins(a.coins), next ? `Next: ${next[0]}, ${coins(next[1])}. Each upgrade raises your pay.` : 'The office is complete.', next ? `<button class="btn primary" id="buy" data-act="buy" ${a.coins < next[1] ? 'disabled' : ''}>Buy</button>` : ''),
    !job ? label(1, 'Every case is closed', 'New ones can be written. Ask Claude.') : job.locked ? label(1, `Next: ${esc(job.c.title)}`, `Opens after ${plural(job.locked, 'more upgrade')}. Jobs on the telephone pay for them.`)
      : label(1, esc(job.c.title), job.work ? `${pinned} of 5 notes pinned.` : `A new case. Fee: ${coins(job.c.fee)}.`, `<button class="btn primary" id="open-case" data-act="case-open" data-id="${job.c.id}">${job.work ? 'Continue' : 'Open'}</button>`),
    label(2, shut ? plural(shut, 'closed case') : 'The board', shut ? 'Read them again, with explanations.' : 'Your notes hang here once you open a case.', shut ? '<a class="btn" href="#/agency/files">Files</a>' : ''),
    label(3, 'A job is waiting', `3 questions, ${10 + a.owned} coins each, 10 more for all three.`, '<button class="btn" data-act="job" data-kind="numbers">Numbers</button><button class="btn primary" data-act="job" data-kind="letters">Letters</button>'),
  ];
  return shell(`<h1>Agency</h1><div class="museum" id="agency"><div class="m-stage"><div id="office-slot"></div>
    <div class="m-bar"><button class="btn m-go" data-act="walk" data-by="-1" id="m-prev" aria-label="Previous">${icon('left')}</button><div class="m-labels" id="m-labels">${labels.join('')}</div><button class="btn m-go" data-act="walk" data-by="1" id="m-next" aria-label="Next">${icon('right')}</button></div></div>
    <div class="m-walk" aria-hidden="true">${'<i class="m-stop"></i>'.repeat(labels.length)}</div></div>`, '#/agency');
}
function agencyFilesView() {
  const list = closedCases();
  return shell(`<h1>Closed cases</h1><p><a href="#/agency">Back to the agency</a></p>${list.length ? list.map((c) => { const w = state.agency.cases[c.id]; return `<section><h2>${esc(c.title)}</h2><p>${esc(c.end)}</p><p class="muted">Paid ${coins(w.fee)}. ${w.missed.length ? `${plural(w.missed.length, 'note')} misread.` : 'Every note right.'}</p><button class="btn" data-act="case-open" data-id="${c.id}">Read the evidence again</button></section>`; }).join('') : '<p>None yet.</p>'}`, '#/agency');
}

function setOffice() {
  office?.set(state.agency.owned, closedCases().length, true, dropIn); dropIn = false;
  setBoard(deal && inCase() ? deal : SAT.nextCase(state)?.work);
}
// fresh: the place of the note that was just pinned, so that it flies in.
function setBoard(w, fresh = -1) {
  if (!office) return;
  office.people(new Float32Array(w ? TINTS : []));
  SAT.cases[0].evidence.forEach((_, k) => {
    const e = w && caseOf(w).evidence[k], pick = e && w.pins[e.id];
    office.note(k, pick !== undefined, pick === undefined ? -1 : e.notes[pick][0], !!w && (w.solved || w.stamped.includes(e.id)), k === fresh);
  });
}
async function mountAgency() {
  const slot = document.getElementById('office-slot');
  if (!slot || deal) return;
  slot.append(officeHost); walkTo();
  if (!office) {
    officeHost.innerHTML = '<p class="g-load">Opening the office</p>';
    try { await gameReady(); } catch (e) { console.warn(e); officeHost.innerHTML = '<p class="g-load">The office did not load. Check your connection, then open it again.</p>'; return; }
    try { office ||= new wasm_bindgen.Office(officeHost); } catch (e) { console.warn(e); officeHost.innerHTML = ''; document.getElementById('agency')?.classList.add('flat'); return; }
  }
  setOffice(); walkTo();
  if (officeHost.isConnected) office.start();
}
walkOn(officeHost, () => office, (k) => {
  const b = [null, 'open-case', null, null][k];
  if (b && document.getElementById(b)) return document.getElementById(b).click();
  if (k === 2) return document.getElementById('open-case') && SAT.nextCase(state).work ? document.getElementById('open-case').click() : closedCases().length ? go('#/agency/files') : nudge('stop-2');
  if (k === 3) return startJob('letters');   // his weakest area
  nudge(`stop-${k}`);
});

function startJob(kind) {
  const ids = SAT.pickJob(state, kind);
  begin(newSession({ type: 'bank', job: kind, i: null, name: kind === 'numbers' ? 'Agency job: the accounts' : 'Agency job: the letters', ids, warm: ids, phase: 'warmup' }));
}

async function openCase(id) {
  const c = SAT.cases.find((x) => x.id === id), old = state.agency.cases[id];
  if (!c || opening || deal || (!old && SAT.nextCase(state)?.c !== c)) return;
  const page = document.getElementById('agency');
  if (office && page && !calmly()) { opening = true; page.classList.add('opening'); setBoard(old || { ...SAT.openCase({ agency: { cases: {} } }, c) }); office.board(true); await wait(900); opening = false; }
  if (!route().startsWith('#/agency') || deal) return office?.board(false);
  deal = SAT.openCase(state, c); deal.view = 'file'; deal.note = ''; save();
  ui.formulas = false;
  showDeal(); setBoard(deal); office?.board(true); drawDeal(); dealBox.querySelector('h1').focus({ preventScroll: true });
}
function leaveCase() {
  office?.board(false); deal.note = ''; closeDeal(); save(); render();
  document.querySelector('#open-case, #m-next, [data-act=case-open]')?.focus({ preventScroll: true });
}
const noteOf = (w, k) => { const e = caseOf(w).evidence[k]; return w.pins[e.id] === undefined ? null : e.notes[w.pins[e.id]]; };
const statusOf = (w, id) => (w.solved ? (w.missed.includes(id) ? ['no', 'Misread'] : ['ok', 'Right']) : w.stamped.includes(id) ? ['ok', 'Stamped'] : w.marked.includes(id) ? ['no', 'Misread. Look again'] : w.pins[id] !== undefined ? ['', 'Pinned'] : ['', 'Not read yet']);

function drawCase() {
  const w = deal, c = caseOf(w), id = w.ids[w.pos], e = c.evidence[w.pos], view = w.view, keep = document.activeElement?.id;
  const tops = ['pane-a', 'pane-b', 'file'].map((p) => document.getElementById(p)?.scrollTop || 0);
  const people = (extra) => c.people.map(([name, role], i) => `<li style="--c:${COLORS[i]}">${extra(i)}<span class="who" aria-hidden="true"></span><div><strong>${esc(name)}</strong><small>${esc(role)}</small>${c.evidence.map((x, k) => noteOf(w, k)?.[0] === i ? `<em>${esc(noteOf(w, k)[1])}</em>` : '').join('')}</div></li>`).join('');
  let main, foot;
  if (view === 'read') {
    const shown = w.checked[id], again = w.pins[id] !== undefined && !shown;
    const head = `<div class="q-head"><span class="num">${w.pos + 1}</span><span>${esc(e.title)}</span></div>${w.marked.includes(id) ? '<p class="f-note no">You misread this one. Read it again.</p>' : ''}`;
    main = questionBody(w, id, head, shown ? `${explain(w, id)}${flagBtn(id)}` : '');
    foot = `<button class="btn" data-act="case-file">Case file</button><span class="muted">${again && !w.marked.includes(id) ? 'Changing a note costs 5 coins of the fee' : ''}</span>${shown ? `<button class="btn primary" id="check" data-act="case-step">${w.pos < 4 ? 'Next evidence' : 'Case file'}</button>` : `<button class="btn primary" id="check" data-act="case-pin" ${answered(w, id) && w.ans[id] !== w.pins[id] ? '' : 'disabled'}>${again ? 'Change the note' : 'Pin the note'}</button>`}`;
  } else if (view === 'accuse') {
    main = `<main class="page case" id="file"><section><h2>Who did it?</h2><ul class="people pick">${people((i) => `<input type="radio" name="who" id="who-${i}" value="${i}" data-who aria-label="${esc(c.people[i][0])}" ${w.who === i ? 'checked' : ''}>`)}</ul></section>
      <section><h2>Which note proves it?</h2><ul class="proofs">${c.evidence.map((x, k) => `<li><label><input type="radio" name="proof" id="proof-${k}" value="${x.id}" data-proof ${w.proof === x.id ? 'checked' : ''}><span><strong>${esc(noteOf(w, k)[1])}</strong><small>${esc(x.title)}</small></span></label></li>`).join('')}</ul></section></main>`;
    foot = `<button class="btn" data-act="case-file">Case file</button><span class="muted">A wrong accusation costs 20 coins of the fee</span><button class="btn primary" id="check" data-act="case-accuse" ${w.who === undefined || !w.proof ? 'disabled' : ''}>Accuse</button>`;
  } else {
    const evidence = c.evidence.map((x, k) => { const [kind, t] = statusOf(w, x.id), n = noteOf(w, k); return `<li><button data-act="case-read" data-k="${k}" id="ev-${k}"><span class="num">${k + 1}</span><span class="stem"><strong>${esc(x.title)}</strong>${n ? `<small>${esc(n[1])}</small>` : ''}</span><span class="${kind || 'muted'}">${t}</span></button></li>`; }).join('');
    main = `<main class="page case" id="file">${w.solved ? `<section><h2>Solved</h2><p>${esc(c.end)}</p><p>${w.fresh ? `You earned <mark>${coins(w.fee)}</mark> and <mark>3 rolls</mark> on Campus.` : `Paid ${coins(w.fee)}.`}</p></section>` : `<section><h2>What happened</h2><p>${esc(c.brief)}</p></section>`}
      <h2>Evidence</h2><ul class="found evidence">${evidence}</ul><section><h2>Suspects</h2><ul class="people">${people(() => '')}</ul></section></main>`;
    const first = w.ids.findIndex((x) => w.pins[x] === undefined || w.marked.includes(x));
    foot = w.solved ? '<span></span><span></span><button class="btn primary" id="check" data-act="deal-close">Back to the agency</button>'
      : `<span class="muted">Fee now: ${coins(SAT.caseFee(c, w))}</span><span></span>${first >= 0 ? `<button class="btn ${SAT.allPinned(w) ? '' : 'primary'}" data-act="case-read" data-k="${first}" id="check">${w.pins[w.ids[first]] === undefined ? (first ? 'Read the next one' : 'Read the first one') : 'Read it again'}</button>` : ''}${SAT.allPinned(w) ? '<button class="btn primary" data-act="case-judge" id="judge">Make an accusation</button>' : ''}`;
  }
  dealBox.innerHTML = `<div class="exam casework"><header class="exam-bar f-bar"><h1 id="deal-title" class="exam-title" tabindex="-1">${esc(c.title)}</h1><div class="exam-tools">${w.solved ? '' : '<button class="btn quiet" data-act="deal-close">Save and leave</button>'}</div></header>
    ${view === 'read' ? '' : `<div class="f-strip ${office ? '' : 'none'}"><div id="f-slot"></div></div>${w.note ? `<p class="c-note" id="c-note">${esc(w.note)}</p>` : ''}`}${main}<footer class="exam-foot">${foot}</footer></div>`;
  if (view !== 'read' && office) { document.getElementById('f-slot').append(officeHost); office.start(); }
  paintHighlights(); typeset(dealBox);
  ['pane-a', 'pane-b', 'file'].forEach((p, i) => { const el = document.getElementById(p); if (el) el.scrollTop = tops[i]; });
  if (keep) document.getElementById(keep)?.focus({ preventScroll: true });
}
const show = (view, note = '') => { deal.view = view; deal.note = note; if (note) document.getElementById('live').textContent = note; const f = document.getElementById('file'); if (f) f.scrollTop = 0; save(); drawDeal(); dealBox.scrollTop = 0; dealBox.querySelector('h1').focus({ preventScroll: true }); };
const AGENCY = {
  buy: () => { const got = SAT.buy(state); if (!got) return; SAT.addLog(state, `Agency: bought ${got.toLowerCase()}`, `${coins(state.agency.coins)} left`); dropIn = true; save(); render(); document.getElementById('live').textContent = `${got} bought`; },
  job: (e, d) => startJob(d.kind),
  'case-open': (e, d) => openCase(d.id),
  'case-file': () => show('file'), 'case-judge': () => { deal.who = undefined; deal.proof = undefined; show('accuse'); },
  'case-read': (e, d) => { deal.pos = +d.k; show('read'); },
  'case-step': () => { if (deal.pos < 4) { deal.pos++; show('read'); } else show('file'); },
  'case-pin': () => {
    const w = deal, k = w.pos, how = SAT.pinNote(w);
    if (!how) return;
    SAT.addLog(state, `${caseOf(w).title}: pinned a note`, caseOf(w).evidence[k].title);
    show('file', how === 'stamped' ? 'Three of your notes are right. They are stamped, with explanations.' : !SAT.allPinned(w) ? 'Pinned.' : w.stamped.length ? 'All five are pinned. Who did it?' : 'All five are pinned, but fewer than three hold up. Look again.');
    setBoard(w, k);
    // The stamp lands after the note has.
    if (how === 'stamped' && office && !calmly()) { w.ids.forEach((x, i) => { if (w.stamped.includes(x)) { const n = noteOf(w, i); office.note(i, true, n[0], false, i === k); } }); setTimeout(() => { if (deal === w) w.ids.forEach((x, i) => { if (w.stamped.includes(x)) office.note(i, true, noteOf(w, i)[0], true, false); }); }, 1300); }
  },
  'case-accuse': () => {
    const w = deal, c = caseOf(w), who = w.who, how = SAT.accuse(state, c, who, w.proof);
    if (how === 'solved') {
      game?.give(3); w.fresh = true; SAT.addLog(state, `Solved ${c.title}`, `${coins(w.fee)}${w.missed.length ? `, ${plural(w.missed.length, 'note')} misread` : ''}`);
      show('file', `Case closed. It was ${c.people[who][0]}.`);
    } else {
      SAT.addLog(state, `${c.title}: a wrong accusation`, c.people[who][0]);
      show('file', how === 'misread' ? 'That does not hold. The evidence you misread is marked.' : 'Your notes are all right, but that is not where they lead. Think again.');
    }
    setBoard(w); office?.accuse(who, how === 'solved');
  },
};
document.addEventListener('change', (e) => {
  if (!inCase()) return;
  if ('who' in e.target.dataset) deal.who = +e.target.value; else if ('proof' in e.target.dataset) deal.proof = e.target.value; else return;
  drawDeal();
});
