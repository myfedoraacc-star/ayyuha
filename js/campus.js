// The site's side of the campus game: loads the Rust game, shows its question cards and the inventory.
const gameHost = document.createElement('div');
gameHost.id = 'game';
let game = null, gameLoading = null, deal = null;   // deal: the open card, shaped like a class session
const dealBox = document.getElementById('deal');
const dealOpen = () => !dealBox.hidden;
const active = () => deal || state.session;
const fighting = () => deal?.phase === 'fight';
const paint = () => (deal ? drawDeal() : render());
const dayNumber = () => SAT.daysBetween(SAT.START, today()) + 1000;
const LEVELS = ['Easy', 'Medium', 'Hard', 'Expert'], SEALED = 0, CRACKED = 1, SOLVED = 2;

const campusView = () => shell(`<h1>Campus</h1><div id="game-slot"></div>${window.EMBED ? '<p class="test-row"><button class="btn" data-act="test-rolls">Give me 20 test rolls</button> <button class="btn" data-act="tour">Watch every unlock scene</button> <span class="muted">Preview only.</span></p>' : ''}`, '#/campus');
const paintDesk = () => document.documentElement.style.setProperty('--desk', state.game?.desk || '');

const cards = () => game.cards().map((t, k) => { const [stone, st, day, risked, ...q] = t.split(','); return { k, stone: +stone, state: +st, day: +day, risked: risked === '1', q: q.join(',') }; });
const stones = () => game.stones().map((t) => { const [name, odds, color, level] = t.split('|'); return { name, odds, color, level: +level }; });
// A generated question is rebuilt from its number. A question that no longer exists gets a stand-in.
function cardQuestion(id) {
  if (!SAT.byId[id] && id.startsWith('gen:')) {
    const [, name, seed] = id.split(':'), json = game.question(name, +seed);
    if (json) SAT.byId[id] = JSON.parse(json);
  }
  return SAT.byId[id] ? id : cardQuestion('gen:line:1');
}

// A real recording of rain. Browsers allow sound only after a click, so nothing loads before one.
let rainCtx = null, rainGain = null;
function setRain(on) {
  if (!rainCtx) {
    if (!on || navigator.userActivation?.hasBeenActive === false) return;
    rainCtx = new AudioContext(); rainGain = rainCtx.createGain(); rainGain.gain.value = 0; rainGain.connect(rainCtx.destination);
    (window.CAMPUS_RAIN ? window.CAMPUS_RAIN() : fetch('audio/rain.mp3').then((r) => { if (!r.ok) throw new Error(`rain ${r.status}`); return r.arrayBuffer(); })).then((b) => rainCtx.decodeAudioData(b)).then((buffer) => {
      const src = rainCtx.createBufferSource(); src.buffer = buffer; src.loop = true; src.connect(rainGain); src.start();
    }).catch((e) => { console.warn(e); rainCtx = null; });   // try again on the next click
  }
  if (on && rainCtx.state === 'suspended') rainCtx.resume();
  rainGain.gain.setTargetAtTime(on ? 0.5 : 0, rainCtx.currentTime, 0.4);
}

async function loadGame() {
  await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'campus/campus.js'; s.onload = ok; s.onerror = () => no(new Error('campus.js')); document.head.append(s); });
  await wasm_bindgen({ module_or_path: window.CAMPUS_WASM ? await window.CAMPUS_WASM() : 'campus/campus_bg.wasm' });
  const used = () => ((state.game?.save || '').split('|')[9] || '').split(';').map((c) => c.split(',').slice(4).join(',')).filter(Boolean);
  game = new wasm_bindgen.Campus(gameHost, state.game?.save || '', {
    save: (text, desk) => { state.game = { save: text, desk }; save(); paintDesk(); },
    pick: (stone, level) => { const s = names[stone]; SAT.addLog(state, `Found a sealed ${s.name}`, `1 in ${s.odds}, ${LEVELS[level].toLowerCase()} question`); return SAT.pickGame(state, level, used(), makers[Math.min(level, 2)]); },
    rain: setRain,
    // The game is mid-step when it calls these, so answer after it has finished.
    deal: (k) => setTimeout(openCard, 0, k),
    bag: () => setTimeout(openBag, 0),
    mute: (off) => { state.settings.mute = off; save(); },
  });
  game.set_muted(!!state.settings.mute);
  const makers = [0, 1, 2].map((l) => game.makers(l)), names = stones();
}
const gameReady = () => (gameLoading ||= loadGame().catch((e) => { gameLoading = null; game = null; throw e; }));
async function mountGame() {
  const slot = document.getElementById('game-slot');
  if (!slot) return;
  slot.append(gameHost);
  if (!game) {
    gameHost.innerHTML = '<p class="g-load">Loading your campus</p>';
    try { await gameReady(); }
    catch (e) { console.warn(e); gameHost.innerHTML = '<p class="g-load">The game did not load. Check your connection, then open Campus again.</p>'; return; }
  }
  game.sync([...state.done.map((d) => `${d.i}:${d.short ? 1 : 0}`), ...SAT.mockPay(state)].join(), [...SAT.missedWeeks(state, today()).map((x) => x.join(':')), ...SAT.mockCost(state)].join(), dayNumber());
  if (gameHost.isConnected && !dealOpen()) game.resume();
}

function showDeal() {
  game.pause();
  dealBox.hidden = false; app.inert = true; document.body.classList.add('in-deal');
}
function closeDeal(how) {
  if (!dealOpen()) return;
  dealBox.hidden = true; dealBox.innerHTML = ''; app.inert = false; deal = null; document.body.classList.remove('in-deal'); closeCalc();
  if (how === undefined) return;
  game.reveal(how); game.resume();
  document.getElementById('g-roll')?.focus();
}
function openCard(k) {
  if (!document.getElementById('game-slot')) return;
  const c = cards()[k];
  if (!c) return;
  const id = cardQuestion(c.q), q = SAT.byId[id], solved = c.state === SOLVED;
  deal = { ...newSession({ phase: 'deal', ids: [id] }), k, stone: c.stone, risked: c.risked, right: null, review: solved, hl: {} };
  if (solved) { deal.ans[id] = q.type === 'grid' ? q.answer[0] : q.answer; deal.checked[id] = true; }
  ui.formulas = false;
  showDeal(); drawDeal(); dealBox.querySelector('h1').focus();
}
const gem = (color) => `<i class="gem" style="--c:${color}"></i>`;

function drawDeal() {
  if (fighting()) return drawFight();
  if (inCase()) return drawCase();
  const s = deal, id = s.ids[0], q = SAT.byId[id], all = stones(), st = all[s.stone], shown = s.checked[id];
  const keep = document.activeElement?.id, tops = ['pane-a', 'pane-b'].map((p) => document.getElementById(p)?.scrollTop || 0);
  const next = nextOpen(s.k), up = all[s.stone + 1];
  const head = `<div class="q-head"><span>${esc(SAT.units[q.skill].name)}</span><span class="muted">${LEVELS[st.level]}</span></div>`;
  let after = '', foot;
  if (shown && !s.review) {
    after = `<p class="verdict ${s.right ? 'ok' : 'no'}">${s.right ? `Right. The ${esc(st.name)} is yours.` : `Not this time. ${s.fell ? `Your ${esc(st.name)} cracked.` : `The ${esc(st.name)} cracked.`} You can repair it from tomorrow.`}</p>`;
    foot = `<span></span><span></span><div class="foot-row">${s.right && up && game.can_risk(s.k) ? `<button class="btn" data-act="deal-risk">Risk it for ${esc(up.name)}</button>` : ''}${next === undefined ? '' : `<button class="btn" data-act="deal-next" data-k="${next}">Next question</button>`}<button class="btn primary" data-act="deal-done">${s.right ? 'Take the stone' : 'Back to campus'}</button></div>`;
  } else if (s.review) foot = '<span></span><span></span><button class="btn primary" data-act="deal-bag">Back to inventory</button>';
  else foot = `<button class="btn" data-act="deal-close">${s.risked ? 'Decide later' : 'Save for later'}</button><span class="muted">${s.risked ? `Your ${esc(all[s.stone - 1].name)} is at stake` : ''}</span><button class="btn primary" id="check" data-act="deal-check" ${answered(s, id) ? '' : 'disabled'}>Answer</button>`;
  dealBox.innerHTML = `<div class="exam" style="--c:${st.color}"><header class="exam-bar deal-bar"><h1 id="deal-title" class="exam-title" tabindex="-1">${gem(st.color)}${esc(st.name)}<small>1 in ${st.odds}</small></h1><div></div><div class="exam-tools">${mathTools(id)}</div></header>
    ${ui.formulas && SAT.isMath(q) ? FORMULAS : ''}${questionBody(s, id, head, after + (shown ? `${s.review ? '' : missedNow(s, id)}${explain(s, id)}${flagBtn(id)}` : ''))}<footer class="exam-foot">${foot}</footer></div>`;
  paintHighlights(); typeset(dealBox);
  ['pane-a', 'pane-b'].forEach((p, i) => { const el = document.getElementById(p); if (el) el.scrollTop = tops[i]; });
  if (keep) document.getElementById(keep)?.focus({ preventScroll: true });
}
const nextOpen = (not) => cards().find((c) => c.k !== not && game.can_open(c.k, dayNumber()))?.k;

function openBag() {
  if (!document.getElementById('game-slot')) return;
  deal = null; closeCalc();
  const all = stones(), list = cards().reverse(), day = dayNumber();
  const card = (c) => {
    const s = all[c.stone], q = SAT.byId[cardQuestion(c.q)], can = game.can_open(c.k, day);
    const note = c.state === SOLVED ? 'Solved' : c.state === SEALED ? 'Sealed' : can ? 'Cracked, ready to repair' : 'Cracked, repair it tomorrow';
    return `<li><button class="card s${c.state}" style="--c:${s.color}" data-act="deal-open" data-k="${c.k}" ${can || c.state === SOLVED ? '' : 'disabled'}>${gem(s.color)}<strong>${esc(s.name)}</strong><span>${esc(SAT.units[q.skill].name)}</span><small>${LEVELS[s.level]}. ${note}</small></button></li>`;
  };
  const group = (title, l, empty) => `<section><h2>${title} <span class="muted">${l.length}</span></h2>${l.length ? `<ul class="cards">${l.map(card).join('')}</ul>` : `<p class="muted">${empty}</p>`}</section>`;
  const by = (n) => list.filter((c) => c.state === n);
  dealBox.innerHTML = `<div class="exam"><header class="exam-bar deal-bar"><h1 id="deal-title" class="exam-title" tabindex="-1">Inventory</h1><div></div><div class="exam-tools"><button class="btn" data-act="deal-close">Back to campus</button></div></header>
    <main class="page bag">${group('Sealed', by(SEALED), 'Roll for a stone, then solve its question to win it.')}${group('Cracked', by(CRACKED), 'Stones you miss land here. Answer them on a later day to repair them.')}${group('Solved', by(SOLVED), 'Every question you solve stays here, with its explanation.')}</main></div>`;
  showDeal(); dealBox.scrollTop = 0; dealBox.querySelector('h1').focus();
}

const DEAL = {
  'test-rolls': () => game?.give(20), tour: () => game?.tour(),
  'deal-open': (e, d) => openCard(+d.k), 'deal-next': (e, d) => openCard(+d.k), 'deal-bag': () => openBag(),
  // Leaving after an answer still plays its result on the campus.
  'deal-close': () => (fighting() ? leaveFight() : inCase() ? leaveCase() : closeDeal(deal && deal.right !== null ? (deal.right ? 1 : 2) : 0)),
  'deal-done': () => closeDeal(deal.right ? 1 : 2),
  'deal-check': () => {
    const s = deal, id = s.ids[0];
    if (!answered(s, id) || s.checked[id]) return;
    const right = SAT.isRight(SAT.byId[id], s.ans[id]);
    if (!game.can_open(s.k, dayNumber())) return openBag();
    const name = stones()[s.stone].name;
    SAT.addLog(state, right ? `Won ${name}` : `Cracked ${s.risked ? stones()[s.stone - 1].name : name}`, SAT.units[SAT.byId[id].skill].name);
    game.answer(s.k, right, dayNumber());
    if (!id.startsWith('gen:')) SAT.record(state, id, right, today());   // the question bank and the error log know it too
    s.right = right; s.checked[id] = true; s.fell = s.risked && !right; s.stone = cards()[s.k].stone;
    document.getElementById('live').textContent = right ? 'Right' : 'Not right';
    drawDeal(); dealBox.querySelector('.verdict')?.scrollIntoView({ block: 'center' });
  },
  'deal-risk': () => { const k = deal.k; if (game.risk(k)) openCard(k); },
};
