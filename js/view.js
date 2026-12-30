// Shared rendering helpers.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Course text is ours and may hold <em>; a "<" inside math must not start a tag.
const rich = (s) => String(s).replace(/\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]/g, (m) => m.replace(/&/g, '&amp;').replace(/</g, '&lt;'))
  .replace(/\\\((?:(?!\\\)).){1,24}\\\)[.,;:?]/g, '<span class="nb">$&</span>')   // a full stop must not wrap away from a short formula
  .replace(/_{4,}/g, '<span class="blank" role="img" aria-label="blank"></span>');
const paras = (s) => rich(s).split(/\n\n+/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
const typeset = (el) => window.renderMathInElement && renderMathInElement(el, {
  delimiters: [{ left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true }], throwOnError: false,
});
const plural = (n, w, many = w + 's') => `${n} ${n === 1 ? w : many}`;
const day = (key, opts) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', opts); };
const shortDate = (key) => day(key, { day: 'numeric', month: 'short' });
const LETTERS = 'ABCD';

const ICONS = {
  folder: '<path d="M3 6.500A1.5 1.5 0 0 1 4.5 5h4.200l2 2.200h8.800A1.5 1.5 0 0 1 21 8.700v8.800a1.5 1.5 0 0 1-1.5 1.500h-15A1.5 1.5 0 0 1 3 17.500z"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
  pencil: '<path d="m4 20 1-4.500L16.5 4 20 7.5 8.5 19zM14 6.5 17.5 10"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.500v5.500M12 16v.5"/>',
  out: '<path d="M10 5H5v14h14v-5M14 4h6v6M20 4l-9 9"/>',
  check: '<path d="m5 12.5 4.5 4.500L19 7.5"/>',
  flag: '<path d="M6 21V4h12l-3 4.500L18 13H6"/>',
  left: '<path d="m14.500 5.500-6.500 6.500 6.500 6.500"/>', right: '<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  case: '<path d="M4 8.500A1.500 1.500 0 0 1 5.500 7h13A1.500 1.500 0 0 1 20 8.500v9a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 17.500zM9 7V5h6v2M4 12.500h16M12 11.500v2"/>',
  calc: '<rect x="5" y="3.500" width="14" height="17" rx="2.500"/><path d="M8.500 7.500h7M9 12v.1M12 12v.1M15 12v.1M9 16v.1M12 16v.1M15 16v.1"/>',
  home: '<path d="M4 11.500 12 4.500l8 7V19a1 1 0 0 1-1 1h-4.500v-5.500h-5V20H5a1 1 0 0 1-1-1z"/>',
  search: '<path d="M4 6.500h16M4 12h6M4 17.500h5"/><circle cx="15.500" cy="14.500" r="3.700"/><path d="m18.300 17.300 2.700 2.700"/>',
  map: '<path d="M9 5 3.500 7v12L9 17l6 2 5.500-2V5L15 7zM9 5v12M15 7v12"/>',
  level: '<path d="M4.500 19.500v-5M9.500 19.500v-9M14.500 19.500v-7M19.500 19.500V5"/>',
  gem: '<path d="M7.500 4.500h9L21 10l-9 10L3 10zM3 10h18M9 10l3 10 3-10-3-5.500z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.500v2.200M12 18.300v2.200M3.500 12h2.200M18.300 12h2.200M6 6l1.600 1.600M16.400 16.400 18 18M18 6l-1.600 1.600M7.600 16.400 6 18"/><circle cx="12" cy="12" r="6.300"/>',
};
// Rounded app-style icon: yellow for folders, grey for the rest.
const art = (n) => `<svg class="art" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="17" fill="${n === 'folder' ? '#ffd93b' : '#e6e7ea'}"/><g transform="translate(12 12)" fill="none" stroke="#1b1d1f" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</g></svg>`;
const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

const figure = (f) => {
  if (!f) return '';
  const title = f.title ? `<figcaption>${rich(f.title)}</figcaption>` : '';
  if (f.kind === 'table') {
    return `<figure>${title}<div class="scroll"><table class="data"><thead><tr>${f.head.map((h) => `<th scope="col">${rich(h)}</th>`).join('')}</tr></thead>
      <tbody>${f.rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${rich(c)}</td>` : `<th scope="row">${rich(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div></figure>`;
  }
  return `<figure>${title}${f.kind === 'bar' ? barChart(f) : lineChart(f)}</figure>`;
};

const FILLS = ['#1b5680', '#ffd93b', '#ffffff'];
function barChart(f) {
  const W = 520, H = 280, L = 52, B = 44, T = 12;
  const max = Math.max(...f.rows.flatMap((r) => r.slice(1)));
  const mag = 10 ** Math.floor(Math.log10(max / 4)), step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s * 5 >= max);
  const top = Math.ceil(max / step) * step, y = (v) => T + (H - T - B) * (1 - v / top);
  const series = f.head.slice(1), gw = (W - L) / f.rows.length, bw = Math.min(46, (gw * 0.7) / series.length);
  let s = '';
  for (let v = 0; v <= top + step / 2; v += step) {
    s += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? '#d9d9de' : '#1c1a20'}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${+v.toFixed(4)}</text>`;
  }
  f.rows.forEach((r, i) => {
    const x0 = L + gw * i + (gw - bw * series.length) / 2;
    r.slice(1).forEach((v, j) => { s += `<rect x="${x0 + bw * j}" y="${y(v)}" width="${bw - 2}" height="${y(0) - y(v)}" fill="${FILLS[j]}" stroke="#1c1a20"/>`; });
    const words = String(r[0]).split(' '), half = words.length > 1 && r[0].length > 12 ? Math.ceil(words.length / 2) : words.length;
    [words.slice(0, half), words.slice(half)].forEach((w, k) => { s += `<text x="${L + gw * (i + 0.5)}" y="${H - B + 18 + k * 15}" text-anchor="middle">${esc(w.join(' '))}</text>`; });
  });
  const key = series.length > 1 ? `<div class="key">${series.map((n, j) => `<span><i style="background:${FILLS[j]}"></i>${esc(n)}</span>`).join('')}</div>` : '';
  const alt = f.rows.map((r) => `${r[0]}: ${r.slice(1).map((v, j) => `${series[j]} ${v}`).join(', ')}`).join('; ');
  return `<div class="unit">${esc(f.unit || series[0])}</div><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc('Bar chart. ' + alt)}">${s}</svg>${key}`;
}
function lineChart(f) {
  const S = 320, P = 14, w = f.xmax - f.xmin, h = f.ymax - f.ymin;
  const X = (x) => P + ((x - f.xmin) / w) * (S - 2 * P), Y = (y) => P + ((f.ymax - y) / h) * (S - 2 * P);
  const nice = (r) => [1, 2, 5, 10, 20, 50, 100].find((k) => r / k <= 12) || r / 10;
  const sx = nice(w), sy = nice(h);
  let s = '';
  for (let x = Math.ceil(f.xmin / sx) * sx; x <= f.xmax; x += sx) s += `<line x1="${X(x)}" x2="${X(x)}" y1="${P}" y2="${S - P}" stroke="${x ? '#dedee3' : '#1c1a20'}"/>${x ? `<text x="${X(x)}" y="${Y(0) + 13}" text-anchor="middle">${x}</text>` : ''}`;
  for (let y = Math.ceil(f.ymin / sy) * sy; y <= f.ymax; y += sy) s += `<line y1="${Y(y)}" y2="${Y(y)}" x1="${P}" x2="${S - P}" stroke="${y ? '#dedee3' : '#1c1a20'}"/>${y ? `<text x="${X(0) - 4}" y="${Y(y) + 4}" text-anchor="end">${y}</text>` : ''}`;
  const id = 'c' + Math.random().toString(36).slice(2);
  s += `<clipPath id="${id}"><rect x="${P}" y="${P}" width="${S - 2 * P}" height="${S - 2 * P}"/></clipPath><g clip-path="url(#${id})">` +
    f.lines.map((l) => `<line x1="${X(f.xmin)}" y1="${Y(l.m * f.xmin + l.b)}" x2="${X(f.xmax)}" y2="${Y(l.m * f.xmax + l.b)}" stroke="#1b5680" stroke-width="2.5"/>`).join('') + '</g>';
  return `<svg class="chart small" viewBox="0 0 ${S} ${S}" role="img" aria-label="Graph of ${plural(f.lines.length, 'line')} in the xy-plane">${s}</svg>`;
}
