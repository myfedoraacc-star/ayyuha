// The built-in calculator: arithmetic and graphs, no key and no network. The top half is pure, so the tests can run it.
var CALC = (() => {
  const FN = { sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round };
  const TRIG = { sin: Math.sin, cos: Math.cos, tan: Math.tan }, ARC = { asin: Math.asin, acos: Math.acos, atan: Math.atan };
  const WORDS = [...Object.keys(FN), ...Object.keys(ARC), ...Object.keys(TRIG), 'pi'].sort((a, b) => b.length - a.length);
  // Text to a function of (x, y). Grammar: sum, product (also unwritten, as in 2x), sign, power, value.
  function parse(text, deg) {
    const s = text.toLowerCase().replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\s+/g, '');
    let i = 0, bars = 0;
    const eat = (c) => s[i] === c && ++i > 0;
    const need = (c) => { if (!eat(c)) throw new Error(`Missing ${c}`); };
    function sum() {
      let a = product();
      for (;;) { if (eat('+')) { const l = a, r = product(); a = (x, y) => l(x, y) + r(x, y); } else if (eat('-')) { const l = a, r = product(); a = (x, y) => l(x, y) - r(x, y); } else return a; }
    }
    function product() {
      let a = signed();
      for (;;) {
        const l = a;
        if (eat('*')) { const r = signed(); a = (x, y) => l(x, y) * r(x, y); }
        else if (eat('/')) { const r = signed(); a = (x, y) => l(x, y) / r(x, y); }
        else if (i < s.length && (/[a-z0-9.(]/.test(s[i]) || (s[i] === '|' && !bars))) { const r = power(); a = (x, y) => l(x, y) * r(x, y); }
        else return a;
      }
    }
    function signed() { if (eat('-')) { const a = signed(); return (x, y) => -a(x, y); } eat('+'); return power(); }
    function power() {
      let a = value();
      while (eat('!')) { const l = a; a = (x, y) => { const n = l(x, y); if (n < 0 || n % 1 || n > 170) return NaN; let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; }; }
      while (eat('%')) { const l = a; a = (x, y) => l(x, y) / 100; }
      if (eat('^')) { const r = signed(); return (x, y) => { const p = a(x, y), n = r(x, y), third = 1 / n; return p < 0 && n % 1 && Math.abs(third - Math.round(third)) < 1e-9 && Math.round(third) % 2 ? -((-p) ** n) : p ** n; }; }
      return a;
    }
    function value() {
      if (eat('(')) { const keep = bars; bars = 0; const a = sum(); need(')'); bars = keep; return a; }
      if (eat('|')) { bars++; const a = sum(); need('|'); bars--; return (x, y) => Math.abs(a(x, y)); }
      const n = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (n) { i += n[0].length; const v = +n[0]; return () => v; }
      const w = WORDS.find((k) => s.startsWith(k, i));
      if (w) {
        i += w.length;
        if (w === 'pi') return () => Math.PI;
        const pow = s[i] === '^' && s[i + 1] === '2' ? (i += 2, 2) : 1;   // sin^2(x)
        const a = s[i] === '(' ? value() : power(), k = deg ? Math.PI / 180 : 1;
        const f = TRIG[w] ? (v) => TRIG[w](v * k) : ARC[w] ? (v) => ARC[w](v) / k : FN[w];
        return (x, y) => f(a(x, y)) ** pow;
      }
      if (eat('x')) return (x) => x;
      if (eat('y')) return (x, y) => y;
      if (eat('e')) return () => Math.E;
      throw new Error(i < s.length ? `Can't read ${s[i]}` : 'Not finished');
    }
    if (!s) throw new Error('Empty');
    const f = sum();
    if (i < s.length) throw new Error(`Can't read ${s[i]}`);
    return { f, x: /x/.test(s.replace(/exp/g, '')), y: /y/.test(s) };
  }
  // A line of the calculator: {value}, a graph {f: y as a function of x}, or a curve {F: zero on the curve}.
  function line(text, deg = false) {
    const parts = text.replace(/^\s*[fgh]\s*\(\s*x\s*\)\s*=/i, 'y=').split('=');
    if (parts.length > 2) throw new Error('One = only');
    if (/[<>≤≥]/.test(text)) throw new Error('Inequalities: graph the = line');
    if (parts.length === 1) {
      const a = parse(parts[0], deg);
      if (a.y) throw new Error('Add = to graph this');
      return a.x ? { f: (x) => a.f(x, 0) } : { value: a.f(0, 0) };
    }
    const [l, r] = parts.map((p) => parse(p, deg)), F = (x, y) => l.f(x, y) - r.f(x, y);
    if (!l.x && !l.y && !r.x && !r.y) return { value: Math.abs(F(0, 0)) < 1e-9 ? 'true' : 'false' };
    if (/^\s*y\s*$/i.test(parts[0]) && !r.y) return { f: (x) => r.f(x, 0) };
    // Straight in y, such as 2x + 3y = 12: solve for y.
    const flat = [-3.1, -0.7, 1.3, 4.9].every((x) => { const a = F(x, 0), b = F(x, 1) - a; return Math.abs(b) > 1e-12 && [2, -3.5].every((y) => Math.abs(F(x, y) - a - b * y) < 1e-7 * (1 + Math.abs(a) + Math.abs(b))); });
    return flat ? { f: (x) => { const a = F(x, 0); return -a / (F(x, 1) - a); } } : { F };
  }
  // Where g is zero between a and b.
  function roots(g, a, b, n = 600) {
    const out = [], add = (x) => { if (!out.some((r) => Math.abs(r - x) < (b - a) / n / 2)) out.push(x); };
    let x0 = a, v0 = g(a);
    for (let k = 1; k <= n; k++) {
      const x1 = a + ((b - a) * k) / n, v1 = g(x1);
      if (v1 === 0) add(x1);
      else if (v0 * v1 < 0) {
        let l = x0, r = x1, vl = v0;
        for (let j = 0; j < 60; j++) { const m = (l + r) / 2, v = g(m); if (vl * v <= 0) r = m; else { l = m; vl = v; } }
        if (Math.abs(g((l + r) / 2)) < Math.min(Math.abs(v0), Math.abs(v1)) + 1e-9) add((l + r) / 2);   // a jump is not a root
      } else if (k > 1 && Math.abs(v0) < 0.2 && Math.abs(v0) <= Math.abs(v1)) {   // it may only touch zero
        let l = x0 - (b - a) / n, r = x1;
        for (let j = 0; j < 80; j++) { const p = l + (r - l) / 3, q = r - (r - l) / 3; if (Math.abs(g(p)) < Math.abs(g(q))) r = q; else l = p; }
        if (Math.abs(g((l + r) / 2)) < 1e-9) add((l + r) / 2);
      }
      x0 = x1; v0 = v1;
    }
    return out.sort((p, q) => p - q);
  }
  const show = (v) => (typeof v !== 'number' ? v : Number.isNaN(v) ? 'undefined' : !Number.isFinite(v) ? (v > 0 ? 'infinity' : '-infinity') : Math.abs(v) >= 1e12 || (v && Math.abs(v) < 1e-6) ? v.toExponential(5) : String(+v.toFixed(Math.abs(v) < 1 ? 7 : 6)));
  // A decimal that is a simple fraction, for grid-in answers.
  const fraction = (v) => { if (typeof v === 'number' && Math.abs(v) < 1e5 && v % 1) for (let d = 2; d <= 999; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-9 * d) return `${Math.round(v * d)}/${d}`; return ''; };
  return { line, roots, show, fraction };
})();
if (typeof module !== 'undefined') module.exports = CALC;

// The panel. Its lines and view stay while the page is open.
function openCalcPanel(body) {
  const COLORS = ['#0b5cad', '#a8261d', '#1a6640', '#7a4bb0', '#8a5a00'], lines = ['', ''], view = { x: 0, y: 0, w: 20 };
  let deg = false, parsed = [], marks = [], hover = null;
  body.innerHTML = `<div class="ck"><div class="ck-graph"><canvas tabindex="0" role="img" aria-label="Graph. Drag to move, scroll to zoom. Arrow keys move, plus and minus zoom."></canvas><p class="ck-at" aria-hidden="true"></p><div class="ck-zoom"><button class="btn" data-ck="in" aria-label="Zoom in">+</button><button class="btn" data-ck="out" aria-label="Zoom out">−</button><button class="btn" data-ck="home">Reset</button></div></div>
    <div class="ck-side"><ol class="ck-lines"></ol><div class="ck-row"><button class="btn" data-ck="add">Add line</button><label><input type="checkbox" data-ck-deg>Degrees</label></div><p class="ck-points" role="status"></p><p class="hint">Try 3/7 + 2, y = 2x + 1, x^2 + y^2 = 25 or sqrt(48).</p></div></div>`;
  const $ = (q) => body.querySelector(q), canvas = $('canvas'), g = canvas.getContext('2d'), list = $('.ck-lines');
  const rows = () => { list.innerHTML = lines.map((t, k) => `<li style="--c:${COLORS[k % COLORS.length]}"><i></i><input data-k="${k}" value="${esc(t)}" aria-label="Line ${k + 1}" autocomplete="off" autocapitalize="off" spellcheck="false"><output></output></li>`).join(''); };
  const width = () => canvas.clientWidth || 300, height = () => canvas.clientHeight || 200, unit = () => width() / view.w;
  const X = (x) => width() / 2 + (x - view.x) * unit(), Y = (y) => height() / 2 - (y - view.y) * unit();
  const x0 = () => view.x - view.w / 2, x1 = () => view.x + view.w / 2, tall = () => height() / unit();
  function read() {
    parsed = lines.map((t) => { if (!t.trim()) return {}; try { return CALC.line(t, deg); } catch (e) { return { error: e.message }; } });
    list.querySelectorAll('output').forEach((o, k) => { const p = parsed[k], f = CALC.fraction(p.value); o.textContent = p.error || (p.value === undefined ? '' : `= ${CALC.show(p.value)}${f ? ` or ${f}` : ''}`); o.className = p.error ? 'no' : ''; });
    draw();
  }
  function points() {
    const fs = parsed.filter((p) => p.f), out = [], a = x0(), b = x1(), put = (x, y, t) => { x = Math.abs(x) < 1e-9 ? 0 : x; y = Math.abs(y) < 1e-9 ? 0 : y; if (Number.isFinite(y) && Math.abs(y - view.y) < tall() / 2) out.push({ x, y, t }); };
    fs.forEach((p, i) => {
      fs.slice(i + 1).forEach((q) => CALC.roots((x) => p.f(x) - q.f(x), a, b).slice(0, 12).forEach((x) => put(x, p.f(x), 'cross')));
      parsed.filter((q) => q.F).forEach((q) => CALC.roots((x) => q.F(x, p.f(x)), a, b).slice(0, 12).forEach((x) => put(x, p.f(x), 'cross')));
      CALC.roots(p.f, a, b).slice(0, 12).forEach((x) => put(x, 0, 'zero'));
      const h = view.w / 1e5, turn = CALC.roots((x) => (p.f(x + h) - p.f(x - h)) / h, a, b).slice(0, 8);
      if (turn.length < 8) turn.forEach((x) => { const v = p.f(x), l = p.f(x - view.w / 200), r = p.f(x + view.w / 200); if ((v - l) * (v - r) > 1e-12) put(x, v, 'turn'); });   // a highest or lowest point
      if (a < 0 && b > 0) put(0, p.f(0), 'start');
    });
    return out;
  }
  const at = (p) => `(${+p.x.toFixed(4)}, ${+p.y.toFixed(4)})`;
  function draw() {
    const w = width(), h = height(), r = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.font = '12px "Noto Sans", sans-serif';
    const raw = view.w / (w / 55), mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * mag).find((s) => s >= raw), lineAt = (a, b, c, d, color, lw) => { g.strokeStyle = color; g.lineWidth = lw; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    const ax = Math.min(Math.max(X(0), 0), w), ay = Math.min(Math.max(Y(0), 0), h);
    for (let k = Math.ceil(x0() / step); k * step <= x1(); k++) { lineAt(X(k * step), 0, X(k * step), h, '#e6e7ea', 1); }
    for (let k = Math.ceil((view.y - tall() / 2) / step); k * step <= view.y + tall() / 2; k++) lineAt(0, Y(k * step), w, Y(k * step), '#e6e7ea', 1);
    lineAt(X(0), 0, X(0), h, '#1b1d1f', 1.3); lineAt(0, Y(0), w, Y(0), '#1b1d1f', 1.3);
    g.fillStyle = '#5c6166'; g.textAlign = 'center';
    for (let k = Math.ceil(x0() / step); k * step <= x1(); k++) if (k && X(k * step) > 14 && X(k * step) < w - 14) g.fillText(+(k * step).toPrecision(6), X(k * step), Math.min(ay + 15, h - 5));
    g.textAlign = ax > 40 ? 'right' : 'left';
    for (let k = Math.ceil((view.y - tall() / 2) / step); k * step <= view.y + tall() / 2; k++) if (k) g.fillText(+(k * step).toPrecision(6), ax > 40 ? ax - 5 : ax + 5, Y(k * step) + 4);
    parsed.forEach((p, k) => {
      g.strokeStyle = COLORS[k % COLORS.length]; g.lineWidth = 2.5; g.beginPath();
      if (p.f) {
        let last = null;
        for (let i = 0; i <= w; i++) { const v = p.f(x0() + i / unit()), y = Y(v), ok = Number.isFinite(v) && Math.abs(y) < 1e5; if (ok) { if (last !== null && Math.abs(y - last) < h * 1.5) g.lineTo(i, y); else g.moveTo(i, y); } last = ok ? y : null; }
      } else if (p.F) {
        // Marching squares: join the places where the sign changes along each small square's edges.
        const c = 4, n = Math.ceil(w / c), m = Math.ceil(h / c), val = (i, j) => p.F(x0() + (i * c) / unit(), view.y + tall() / 2 - (j * c) / unit());
        let top = Array.from({ length: n + 1 }, (_, i) => val(i, 0));
        for (let j = 0; j < m; j++) {
          const low = Array.from({ length: n + 1 }, (_, i) => val(i, j + 1));
          for (let i = 0; i < n; i++) {
            const e = [], cut = (a, b, ex, ey, fx, fy) => { if ((a < 0) !== (b < 0) && Number.isFinite(a) && Number.isFinite(b)) { const t = a / (a - b); e.push([(ex + (fx - ex) * t) * c, (ey + (fy - ey) * t) * c]); } };
            cut(top[i], top[i + 1], i, j, i + 1, j); cut(top[i + 1], low[i + 1], i + 1, j, i + 1, j + 1); cut(low[i], low[i + 1], i, j + 1, i + 1, j + 1); cut(top[i], low[i], i, j, i, j + 1);
            for (let q = 0; q + 1 < e.length; q += 2) { g.moveTo(...e[q]); g.lineTo(...e[q + 1]); }
          }
          top = low;
        }
      }
      g.stroke();
    });
    marks = points();
    for (const p of marks) { g.beginPath(); g.arc(X(p.x), Y(p.y), p === hover ? 6 : 4.5, 0, 7); g.fillStyle = p.t === 'cross' ? '#1b1d1f' : '#85898e'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
    const by = (t) => marks.filter((p) => p.t === t).slice(0, 6).map(at).join(', '), cross = by('cross'), zero = by('zero'), turn = by('turn');
    $('.ck-points').innerHTML = [cross && `They cross at <b>${cross}</b>`, zero && `Zeros: ${zero}`, turn && `Highest or lowest: ${turn}`].filter(Boolean).join('<br>');
  }
  const zoom = (k, px = width() / 2, py = height() / 2) => { const w = Math.min(1e6, Math.max(1e-3, view.w * k)), s = w / view.w, mx = x0() + px / unit(), my = view.y + tall() / 2 - py / unit(); view.x = mx + (view.x - mx) * s; view.y = my + (view.y - my) * s; view.w = w; draw(); };
  const add = () => { lines.push(''); rows(); read(); list.lastElementChild.querySelector('input').focus(); };
  body.addEventListener('input', (e) => { if (e.target.dataset.k) { lines[+e.target.dataset.k] = e.target.value; read(); } });
  body.addEventListener('change', (e) => { if ('ckDeg' in e.target.dataset) { deg = e.target.checked; read(); } });
  body.addEventListener('keydown', (e) => {
    if (e.target.dataset.k && e.key === 'Enter') { const n = list.querySelector(`[data-k="${+e.target.dataset.k + 1}"]`); if (n) n.focus(); else add(); }
    if (e.target !== canvas) return;
    const s = view.w / 10, mv = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
    if (mv) { view.x += mv[0]; view.y += mv[1]; draw(); e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(0.7); else if (e.key === '-') zoom(1.4);
  });
  body.addEventListener('click', (e) => { const k = e.target.closest('[data-ck]')?.dataset.ck; if (k === 'add') add(); else if (k === 'in') zoom(0.7); else if (k === 'out') zoom(1.4); else if (k === 'home') { Object.assign(view, { x: 0, y: 0, w: 20 }); draw(); } });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 0.87, e.offsetX, e.offsetY); }, { passive: false });
  // One finger or the mouse drags; two fingers pinch.
  const hold = new Map();
  canvas.addEventListener('pointerdown', (e) => { hold.set(e.pointerId, [e.offsetX, e.offsetY]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    const p = hold.get(e.pointerId);
    if (p && hold.size === 1) { view.x -= (e.offsetX - p[0]) / unit(); view.y += (e.offsetY - p[1]) / unit(); }
    else if (p) { const o = [...hold].find(([id]) => id !== e.pointerId)[1], d = (a) => Math.hypot(a[0] - o[0], a[1] - o[1]) || 1; zoom(d(p) / d([e.offsetX, e.offsetY]), o[0], o[1]); }
    if (p) hold.set(e.pointerId, [e.offsetX, e.offsetY]);
    hover = marks.find((m) => Math.hypot(X(m.x) - e.offsetX, Y(m.y) - e.offsetY) < 14) || null;
    if (p) draw();
    $('.ck-at').textContent = hover ? at(hover) : '';
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => hold.delete(e.pointerId));
  new ResizeObserver(draw).observe(canvas);
  rows(); read();
}
