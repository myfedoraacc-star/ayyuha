// The Trap Museum: the error log as a hall you scroll through. Pulling a handle starts a fight with the questions inside.
const museumHost = document.createElement('div');
museumHost.id = 'museum-host';
let hall = null, hallLoading = null, fightTick = null;
const TRAPS = [
  ['The Locked Book', 'It holds what you had not learned yet.'], ['The Crooked Lens', 'It bends the question while you read it.'], ['The Jaws', 'They wait behind the choice that looks right.'],
  ['The Banana Peel', 'You knew this one. Your foot slipped.'], ['The Hourglass', 'It runs faster when you look at it.'], ['The Blind Die', 'It answers when you do not.'],
];
const hearts = (n, max) => `<span class="hearts" role="img" aria-label="${n} of ${plural(max, 'heart')} left">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? '' : 'gone'}"></i>`).join('')}</span>`;

function museumView() {
  const t = today(), f = state.museum.fight, loose = SAT.loose(state), all = SAT.REASONS.map((_, k) => SAT.trap(state, k, t)), inside = all.reduce((n, x) => n + x.ids.length, 0), gold = all.filter((x) => x.status === 'gold').length;
  const card = (k) => {
    const { ids, due, status } = all[k], here = f?.k === k, n = Math.min(5, due.length);
    const text = here ? 'It is awake, and the fight is waiting where you left it.' : status === 'empty' ? 'Nothing caught yet.' : status === 'gold' ? 'Beaten. It stays here in gold until you miss a question this way again.'
      : status === 'rest' ? `${plural(ids.length, 'question')} inside. It rests until tomorrow.` : `${plural(ids.length, 'question')} inside. ${n < ids.length ? `It fights with ${n}.` : ''}`;
    return `<section class="m-stop" id="trap-${k}"><div class="m-card ${status}"><p class="m-no">Exhibit ${k + 1}</p><h2>${TRAPS[k][0]}</h2><p>${TRAPS[k][1]}</p><p class="m-why">${SAT.REASONS[k]}</p><p>${text}</p>
      ${here || (status === 'ready' && !f) ? `<button class="btn primary big" id="pull-${k}" data-act="pull" data-k="${k}">${here ? 'Go back to the fight' : 'Pull the handle'}</button>` : status === 'ready' ? '<p class="m-small">Finish the fight you started first.</p>' : ''}</div></section>`;
  };
  return shell(`<h1>Trap museum</h1><div class="museum" id="museum"><div class="m-stage" id="museum-slot"></div><div class="m-walk">
    <section class="m-stop first"><div class="m-card"><h2>${inside ? `${plural(inside, 'question')} caught` : gold ? 'Every trap is beaten' : 'No traps set yet'}</h2>
      <p>${inside || gold ? 'Every question you miss is kept in one of six traps, by the reason you missed it. Pull a handle to fight for it. Right twice in a row and the question goes free.' : 'Miss a question anywhere on this site and it lands in one of six traps. For now, look around.'}</p>
      ${gold ? `<p><mark>${gold} of 6 in gold</mark></p>` : ''}
      ${loose.length ? `<div class="m-desk"><h3>Front desk</h3><p>${plural(loose.length, 'question')} with no reason yet. Why did you miss ${loose.length === 1 ? 'it' : 'them'}?</p>${loose.slice(0, 3).map((id) => `<label class="m-loose"><strong>${esc(SAT.units[SAT.byId[id].skill].name)}</strong><span>${preview(SAT.byId[id])}</span><select id="why-${esc(id)}" data-reason="${esc(id)}"><option value="" disabled selected>Pick a reason</option>${SAT.REASONS.map((r, k) => `<option value="${k}">${r}</option>`).join('')}</select></label>`).join('')}</div>` : ''}
      <p class="m-small">Scroll to walk through, or <a href="#/errors/list">see it as a plain list</a>.</p></div></section>
    ${SAT.REASONS.map((_, k) => card(k)).join('')}
    <section class="m-stop last"><div class="m-card"><h2>${state.museum.won ? `${plural(state.museum.won, 'fight')} won` : 'The way out'}</h2><p>${state.museum.lost ? `${plural(state.museum.lost, 'fight')} lost. ` : ''}A win pays 3 rolls. A loss cracks the stone you won last, until you repair it on Campus.</p><div class="actions"><a class="btn" href="#/errors/list">Plain list</a><a class="btn" href="#/campus">Campus</a></div></div></section></div></div>`, '#/errors');
}

// Which exhibit the middle of the window is at, with fractions in between.
function walkTo() {
  if (!hall || !museumHost.isConnected || deal) return;
  const mid = innerHeight / 2, at = [...document.querySelectorAll('.m-stop')].map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2; });
  let k = at.findIndex((y) => y > mid), p = k < 0 ? at.length - 1 : k === 0 ? 0 : k - 1 + (mid - at[k - 1]) / (at[k] - at[k - 1]);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) p = Math.round(p);
  hall.scroll(p);
}
addEventListener('scroll', walkTo, { passive: true });
addEventListener('resize', walkTo);

function setHall() { SAT.REASONS.forEach((_, k) => { const s = SAT.trap(state, k, today()).status; hall?.set(k, s !== 'empty' && s !== 'gold', s === 'gold'); }); }
async function mountMuseum() {
  const slot = document.getElementById('museum-slot');
  if (!slot || deal) return;
  slot.append(museumHost);
  if (!hall) {
    museumHost.innerHTML = '<p class="g-load">Opening the museum</p>';
    try { await gameReady(); } catch (e) { console.warn(e); museumHost.innerHTML = '<p class="g-load">The museum did not load. Check your connection, then open it again.</p>'; return; }
    try { hall ||= new wasm_bindgen.Museum(museumHost); } catch (e) { console.warn(e); museumHost.innerHTML = ''; document.getElementById('museum')?.classList.add('flat'); return; }   // no 3D here: the cards still work
  }
  setHall(); walkTo();
  if (museumHost.isConnected) hall.start();
}

async function pull(k) {
  try { await gameReady(); } catch (e) { console.warn(e); return ask('The fight did not load. Check your connection.', 'Try again', () => pull(k)); }
  if (!document.getElementById('museum') || deal) return;
  const f = state.museum.fight || SAT.startFight(state, k, today());
  if (!f) return render();
  deal = f; save();
  ui.formulas = false;
  showDeal(); hall?.fight(f.k); drawDeal(); hall?.start(); dealBox.querySelector('h1').focus();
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
    SAT.addLog(state, `${how === 'won' ? 'Beat' : 'Lost to'} ${TRAPS[f.k][0].replace('The', 'the')}`, `${f.right} of ${f.ids.length} right${f.freed ? `, ${f.freed} set free` : ''}`);
  }
  save(); document.getElementById('live').textContent = f.note || ''; drawDeal();
}

function drawFight() {
  const f = deal, id = f.ids[f.pos], q = SAT.byId[id], shown = f.checked[id], done = f.over, all = stones(), own = game.counts();
  const keep = document.activeElement?.id, tops = ['pane-a', 'pane-b'].map((p) => document.getElementById(p)?.scrollTop || 0), left = f.ids.length - Object.keys(f.checked).length;
  const powers = Object.keys(SAT.POWERS).map((n) => [n, all.findIndex((s) => s.name === n)]).filter(([, k]) => own[k] > 0);
  const strip = `<div class="f-strip"><div id="f-slot"></div><div class="f-info"><h1 id="deal-title" tabindex="-1">${TRAPS[f.k][0]}</h1><p>${hearts(f.hearts, f.max)}${f.shield ? '<span class="f-tag">Storm shield</span>' : ''}</p><p class="f-left">${done ? (done === 'won' ? 'Beaten' : 'Still standing') : `${plural(left, 'question')} to go`}</p>${done || shown ? '' : `<p class="f-clock"><span id="f-time" class="${f.left <= 15 ? 'low' : ''}">${f.used.Frost === f.pos ? 'Frozen' : f.late ? 'Time is up' : clock(f.left)}</span></p>`}${f.note && !f.page ? `<p class="f-note" id="f-note">${f.note}</p>` : ''}</div></div>`;
  let main, foot;
  if (done && f.page) {
    main = `<main class="page narrow f-end"><section><h2>${done === 'won' ? (f.gold ? 'Trap beaten, and turned to gold' : 'You won this fight') : 'The trap won this one'}</h2><p class="lead">${f.right} of ${f.ids.length} right.${f.freed ? ` ${plural(f.freed, 'question')} set free.` : ''}</p><p>${f.prize}</p><p>${f.gold ? 'It stays in the hall as a trophy.' : done === 'won' ? 'The questions you got right need one more right answer, on another day, to go free.' : 'It rests until tomorrow. Read the explanations of the ones you missed before then.'}</p></section></main>`;
    foot = '<span></span><span></span><button class="btn primary" id="f-go" data-act="fight-done">Back to the museum</button>';
  } else {
    const head = `<div class="q-head"><span class="num">${f.pos + 1}</span><span>${esc(SAT.units[q.skill].name)}, ${q.level}</span></div>${f.used.Candle === f.pos ? `<div class="f-idea"><strong>The idea</strong>${paras(SAT.units[q.skill].idea)}</div>` : ''}`;
    main = `${ui.formulas && SAT.isMath(q) ? FORMULAS : ''}${questionBody(f, id, head, shown ? `${explain(f, id)}${flagBtn(id)}` : '')}`;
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
  document.getElementById(`trap-${k}`)?.scrollIntoView({ block: 'center' }); document.getElementById(`pull-${k}`)?.focus({ preventScroll: true });
}
const FIGHT = {
  pull: (e, d) => pull(+d.k),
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
    settle(); setHall(); dealBox.querySelector('.explain')?.scrollIntoView({ block: 'center' });
  },
  'fight-next': () => { SAT.fightNext(deal); deal.note = ''; ui.formulas = false; closeCalc(); save(); drawDeal(); dealBox.scrollTop = 0; dealBox.querySelector('h1').focus(); },
  'fight-end': () => { deal.page = true; closeCalc(); drawDeal(); dealBox.scrollTop = 0; document.getElementById('f-go').focus(); },
  'fight-done': () => leaveFight(),
};
