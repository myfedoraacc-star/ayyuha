// The Trap Museum: the error log as a hall you scroll through. Pulling a handle starts a fight with the questions inside.
const museumHost = document.createElement('div');
museumHost.id = 'museum-host';
let hall = null, hallLoading = null, fightTick = null;
const TRAPS = ['The Locked Book', 'The Crooked Lens', 'The Jaws', 'The Banana Peel', 'The Hourglass', 'The Blind Die'];
const hearts = (n, max) => `<span class="hearts" role="img" aria-label="${n} of ${plural(max, 'heart')} left">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? '' : 'gone'}"></i>`).join('')}</span>`;

const reasonSelect = (id) => { const now = state.misses[id].reason; return `<select id="why-${esc(id)}" data-reason="${esc(id)}" aria-label="Why you missed it">${now ? '' : '<option value="" disabled selected>Why did you miss it?</option>'}${SAT.REASONS.map((r, k) => `<option value="${k}" ${r === now ? 'selected' : ''}>${r}</option>`).join('')}</select>`; };

// The hall fills the page. One slim label at the bottom says what you are looking at; empty stops give the page its scroll.
function museumView() {
  const t = today(), f = state.museum.fight, loose = SAT.loose(state), all = SAT.REASONS.map((_, k) => SAT.trap(state, k, t)), inside = all.reduce((n, x) => n + x.ids.length, 0);
  const touch = matchMedia('(pointer: coarse)').matches, id = loose[0];
  const label = (k) => {
    const { ids, due, status } = all[k], here = f?.k === k, n = Math.min(5, due.length);
    const text = here ? 'Awake. Your fight is saved.' : status === 'empty' ? 'Nothing caught yet.' : status === 'gold' ? 'Beaten.' : `${plural(ids.length, 'question')} inside.${status === 'rest' ? ' Rests until tomorrow.' : f ? ' Finish your other fight first.' : n < ids.length ? ` Fights with ${n}.` : ''}`;
    return `<section class="m-label ${status}" id="trap-${k}"><div><h2>${TRAPS[k]}</h2><p>${SAT.REASONS[k]}. ${text}</p></div>${here || (status === 'ready' && !f) ? `<button class="btn primary" id="pull-${k}" data-act="pull" data-k="${k}">${here ? 'Resume' : 'Open'}</button>` : ''}</section>`;
  };
  const door = id ? `<div class="grow"><h2>${plural(loose.length, 'question')} to sort</h2><p class="m-loose">${preview(SAT.byId[id])}</p></div>${reasonSelect(id)}`
    : `<div><h2>${inside ? `${plural(inside, 'question')} caught` : 'No questions caught'}</h2><p>${touch ? 'Double tap a trap to open it.' : 'Walk with the arrow keys. Double click a trap to open it.'}</p></div>`;
  return shell(`<h1>Trap museum</h1><div class="museum" id="museum"><div class="m-stage"><div id="museum-slot"></div>
    <div class="m-bar"><button class="btn m-go" data-act="walk" data-by="-1" id="m-prev" aria-label="Previous">${icon('left')}</button><div class="m-labels" id="m-labels">
      <section class="m-label">${door}</section>${SAT.REASONS.map((_, k) => label(k)).join('')}
      <section class="m-label"><div><h2>${plural(state.museum.won, 'fight')} won, ${state.museum.lost} lost</h2><p>A win pays 3 rolls. A loss cracks a stone.</p></div><a class="btn" href="#/errors/list">Plain list</a></section>
    </div><button class="btn m-go" data-act="walk" data-by="1" id="m-next" aria-label="Next">${icon('right')}</button></div></div>
    <div class="m-walk" aria-hidden="true">${'<i class="m-stop"></i>'.repeat(8)}</div></div>`, '#/errors');
}

const calmly = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let stopAt = 0, aim = null, aimTimer = null, opening = false;
// Which stop the middle of the window is at, with fractions in between.
function walkTo() {
  const stops = [...document.querySelectorAll('.m-stop')];
  if (!stops.length || deal || opening) return;
  const mid = innerHeight / 2, at = stops.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2; });
  const k = at.findIndex((y) => y > mid), p = k < 0 ? at.length - 1 : k === 0 ? 0 : k - 1 + (mid - at[k - 1]) / (at[k] - at[k - 1]);
  stopAt = Math.round(p);
  document.querySelectorAll('.m-label').forEach((l, i) => l.classList.toggle('on', i === stopAt));
  document.getElementById('m-prev').disabled = stopAt === 0; document.getElementById('m-next').disabled = stopAt === at.length - 1;
  (document.getElementById('museum') ? hall : office)?.scroll(calmly() ? stopAt : p);
}
// Quick presses add up, so three taps go three traps along.
function goStop(k) {
  const stops = document.querySelectorAll('.m-stop');
  if (!stops.length || opening) return;
  aim = Math.max(0, Math.min(stops.length - 1, k)); clearTimeout(aimTimer); aimTimer = setTimeout(() => { aim = null; }, 700);
  stops[aim].scrollIntoView({ block: 'center', behavior: calmly() ? 'auto' : 'smooth' });
}
const walkBy = (n) => goStop((aim ?? stopAt) + n);
addEventListener('scroll', walkTo, { passive: true });
addEventListener('resize', walkTo);
document.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || e.ctrlKey || e.metaKey || e.altKey || deal || !document.querySelector('.museum') || e.target.closest('input, select, #calc, dialog')) return;
  e.preventDefault(); walkBy(e.key === 'ArrowLeft' ? -1 : 1);
});
// One click walks to a stop, two open it. Counted by hand because phones do not all send a double click.
function walkOn(host, view, openAt, first = 0) {
  let tapped = { k: -1, t: 0 };
  host.addEventListener('click', (e) => {
    if (!view() || deal || opening) return;
    const now = Date.now();
    if (tapped.k >= 0 && now - tapped.t < 450) { const { k } = tapped; tapped = { k: -1, t: 0 }; return openAt(k); }
    const r = host.getBoundingClientRect(), k = view().pick(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    tapped = { k, t: now };
    if (k >= 0 && k + first !== stopAt) goStop(k + first);
  });
}
function nudge(id) { const l = document.getElementById(id); l.classList.remove('nudge'); void l.offsetWidth; l.classList.add('nudge'); }
walkOn(museumHost, () => hall, (k) => {
  if (document.getElementById(`pull-${k}`)) return pull(k);
  goStop(k + 1); nudge(`trap-${k}`);   // nothing to fight here: its label says why
}, 1);

function setHall() { SAT.REASONS.forEach((_, k) => { const s = SAT.trap(state, k, today()).status; hall?.set(k, s !== 'empty' && s !== 'gold', s === 'gold'); }); }
async function mountMuseum() {
  const slot = document.getElementById('museum-slot');
  if (!slot || deal) return;
  slot.append(museumHost); walkTo();
  if (!hall) {
    museumHost.innerHTML = '<p class="g-load">Opening the museum</p>';
    try { await gameReady(); } catch (e) { console.warn(e); museumHost.innerHTML = '<p class="g-load">The museum did not load. Check your connection, then open it again.</p>'; return; }
    try { hall ||= new wasm_bindgen.Museum(museumHost); } catch (e) { console.warn(e); museumHost.innerHTML = ''; document.getElementById('museum')?.classList.add('flat'); return; }   // no 3D here: the cards still work
  }
  setHall(); walkTo();
  if (museumHost.isConnected) hall.start();
}

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function pull(k) {
  if (opening) return;
  opening = true;
  const page = document.getElementById('museum');
  try { await gameReady(); } catch (e) { console.warn(e); opening = false; return ask('The fight did not load. Check your connection.', 'Try again', () => pull(k)); }
  // The camera closes in while the handle drops and the trap wakes. Then the question slides up under it.
  const show = hall && !calmly();
  if (show) { page.classList.add('opening'); hall.fight(k); await wait(1300); }
  opening = false;
  const f = document.getElementById('museum') && !deal && (state.museum.fight || SAT.startFight(state, k, today()));
  if (!f) { hall?.fight(undefined); return render(); }
  deal = f; save();
  ui.formulas = false;
  dealBox.classList.toggle('enter', !!show); setTimeout(() => dealBox.classList.remove('enter'), 800);
  showDeal(); hall?.fight(f.k); drawDeal(); hall?.start(); dealBox.querySelector('h1').focus({ preventScroll: true });
  clearInterval(fightTick); let last = Date.now();
  fightTick = setInterval(() => {
    if (deal?.phase !== 'fight') return clearInterval(fightTick);
    const gone = Math.min(5, Math.round((Date.now() - last) / 1000)), id = deal.ids[deal.pos];   // a sleeping laptop costs nothing
    if (!gone) return;
    last = Date.now();
    if (deal.over || deal.checked[id] || deal.late || deal.used.Frost === deal.pos || document.hidden) return;
    deal.left = Math.max(0, deal.left - gone);
    const el = document.getElementById('f-time');
    if (el) { el.textContent = clock(deal.left); el.classList.toggle('low', deal.left <= 15); }
    if (deal.left === 0) { deal.note = SAT.fightLate(deal) === 'blocked' ? 'Time ran out. Your Storm blocked the hit.' : 'Time ran out. It bit you once. You can still answer.'; hall?.strike(); settle(); }
    else if (deal.left % 5 === 0) save();
  }, 1000);
}
// After any blow: is the fight over? The result is saved before it is shown, so closing the page changes nothing.
function settle() {
  const f = deal, how = SAT.fightOver(f);
  if (how) {
    SAT.endFight(state, today());
    let prize = '';
    if (how === 'won') { game.give(3); prize = 'You get <mark>3 rolls</mark> on Campus.'; }
    else { const s = game.crack(dayNumber()); prize = s < 0 ? 'You had no stone to lose.' : `Your ${esc(stones()[s].name)} cracked. You can repair it on Campus from tomorrow.`; }
    deal = { ...f, over: how, prize, gold: SAT.trap(state, f.k, today()).status === 'gold' };
    SAT.addLog(state, `${how === 'won' ? 'Beat' : 'Lost to'} ${TRAPS[f.k].replace('The', 'the')}`, `${f.right} of ${f.ids.length} right${f.freed ? `, ${f.freed} set free` : ''}`);
  }
  save(); document.getElementById('live').textContent = f.note || ''; drawDeal();
}

function drawFight() {
  const f = deal, id = f.ids[f.pos], q = SAT.byId[id], shown = f.checked[id], done = f.over, all = stones(), own = game.counts();
  const keep = document.activeElement?.id, tops = ['pane-a', 'pane-b'].map((p) => document.getElementById(p)?.scrollTop || 0), left = f.ids.length - Object.keys(f.checked).length;
  const powers = Object.keys(SAT.POWERS).map((n) => [n, all.findIndex((s) => s.name === n)]).filter(([, k]) => own[k] > 0);
  const strip = `<div class="f-strip"><div id="f-slot"></div><div class="f-info"><h1 id="deal-title" tabindex="-1">${TRAPS[f.k]}</h1><p>${hearts(f.hearts, f.max)}${f.shield ? '<span class="f-tag">Storm shield</span>' : ''}</p><p class="f-left">${done ? (done === 'won' ? 'Beaten' : 'Still standing') : `${plural(left, 'question')} to go`}</p>${done || shown ? '' : `<p class="f-clock"><span id="f-time" class="${f.left <= 15 ? 'low' : ''}">${f.used.Frost === f.pos ? 'Frozen' : f.late ? 'Time is up' : clock(f.left)}</span></p>`}${f.note && !f.page ? `<p class="f-note" id="f-note">${f.note}</p>` : ''}</div></div>`;
  let main, foot;
  if (done && f.page) {
    main = `<main class="page narrow f-end"><section><h2>${done === 'won' ? (f.gold ? 'Trap beaten, and turned to gold' : 'You won this fight') : 'The trap won this one'}</h2><p class="lead">${f.right} of ${f.ids.length} right.${f.freed ? ` ${plural(f.freed, 'question')} set free.` : ''}</p><p>${f.prize}</p><p>${f.gold ? 'It stays in the hall as a trophy.' : done === 'won' ? 'The questions you got right need one more right answer, on another day, to go free.' : 'It rests until tomorrow. Read the explanations of the ones you missed before then.'}</p></section></main>`;
    foot = '<span></span><span></span><button class="btn primary" id="f-go" data-act="fight-done">Back to the museum</button>';
  } else {
    const head = `<div class="q-head"><span class="num">${f.pos + 1}</span><span>${esc(SAT.units[q.skill].name)}, ${q.level}</span></div>${f.used.Candle === f.pos ? `<div class="f-idea"><strong>The idea</strong>${paras(SAT.units[q.skill].idea)}</div>` : ''}`;
    main = `${ui.formulas && SAT.isMath(q) ? FORMULAS : ''}${questionBody(f, id, head, shown ? `${missedNow(f, id)}${explain(f, id)}${flagBtn(id)}` : '')}`;
    foot = shown || done ? `<span></span><span></span><button class="btn primary" id="f-go" data-act="${done ? 'fight-end' : 'fight-next'}">${done ? 'See the result' : 'Next question'}</button>`
      : `<div class="f-powers">${powers.length ? powers.map(([n, k]) => `<button class="btn" data-act="power" data-n="${n}" id="p-${n}" style="--c:${all[k].color}" title="${SAT.POWERS[n]}" ${f.used[n] !== undefined ? 'disabled' : ''}>${gem(all[k].color)}<span>${n}<small>${f.used[n] !== undefined ? 'Used' : SAT.POWERS[n]}</small></span></button>`).join('') : '<span class="muted">Moss, Candle, Frost, Storm and Glass stones are weapons here. Win them on Campus.</span>'}</div><button class="btn primary" id="check" data-act="fight-answer" ${answered(f, id) ? '' : 'disabled'}>Answer</button>`;
  }
  dealBox.innerHTML = `<div class="exam fight ${done && f.page ? 'over' : ''}"><header class="exam-bar f-bar"><span class="exam-title">${done ? '' : `Question ${f.pos + 1} of ${f.ids.length}`}</span><div class="exam-tools">${done && f.page ? '' : mathTools(id)}${done ? '' : '<button class="btn quiet" data-act="deal-close">Save and leave</button>'}</div></header>${strip}${main}<footer class="exam-foot">${foot}</footer></div>`;
  document.getElementById('f-slot').append(museumHost);
  paintHighlights(); typeset(dealBox);
  ['pane-a', 'pane-b'].forEach((p, i) => { const el = document.getElementById(p); if (el) el.scrollTop = tops[i]; });
  if (keep) document.getElementById(keep)?.focus({ preventScroll: true });
}

function leaveFight() {
  const k = deal.k;
  clearInterval(fightTick); hall?.fight(undefined); closeDeal(); save(); render();
  document.querySelectorAll('.m-stop')[k + 1]?.scrollIntoView({ block: 'center' }); walkTo(); document.getElementById('m-next')?.focus({ preventScroll: true });
}
const FIGHT = {
  pull: (e, d) => pull(+d.k), walk: (e, d) => walkBy(+d.by),
  power: (e, d) => {
    if (!SAT.fightPower(deal, d.n)) { deal.note = { Moss: 'Your hearts are already full.', Frost: 'The time has already run out.', Glass: 'There is no choice to break here.' }[d.n] || ''; return drawDeal(); }
    deal.note = { Moss: 'Moss healed one heart.', Candle: '', Frost: 'Frost stopped the clock for this question.', Storm: 'Storm will block the next hit.', Glass: 'Glass broke one wrong choice.' }[d.n];
    document.getElementById('live').textContent = deal.note; save(); drawDeal();
  },
  'fight-answer': () => {
    const f = deal, id = f.ids[f.pos], own = game.counts();
    if (!answered(f, id) || f.checked[id]) return;
    const freed = f.freed, how = SAT.fightAnswer(state, today());
    f.note = how === 'hit' ? (f.freed > freed ? 'A hit. That question is free.' : 'A hit. Once more on another day and it goes free.') : how === 'blocked' ? 'Not right. Your Storm blocked the hit.' : 'Not right. It bit you.';
    if (how !== 'hit') hall?.strike(); else if (SAT.fightOver(f) === 'won') hall?.beaten(); else hall?.hit(Math.max(0, own.findLastIndex((n) => n > 0)));
    settle(); setHall(); dealBox.querySelector('.reasons, .explain')?.scrollIntoView({ block: 'center' });
  },
  'fight-next': () => { SAT.fightNext(deal); deal.note = ''; ui.formulas = false; closeCalc(); save(); drawDeal(); dealBox.scrollTop = 0; dealBox.querySelector('h1').focus(); },
  'fight-end': () => { deal.page = true; closeCalc(); drawDeal(); dealBox.scrollTop = 0; document.getElementById('f-go').focus(); },
  'fight-done': () => leaveFight(),
};
