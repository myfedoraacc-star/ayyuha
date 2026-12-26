// Shared rendering helpers.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Course text is ours and may hold <em>; a "<" inside math must not start a tag.
const rich = (s) => String(s).replace(/\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]/g, (m) => m.replace(/&/g, '&amp;').replace(/</g, '&lt;'))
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
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
};
// Desktop-style icons: yellow folder, or a sheet of paper with a small glyph.
const art = (n) => `<svg class="art" viewBox="0 0 48 48" aria-hidden="true">${n === 'folder'
  ? '<path d="M4 11a3 3 0 0 1 3-3h11l4 5h19a3 3 0 0 1 3 3v6H4z" fill="#d9a300" stroke="#8a6800"/><path d="M4 18h40v19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#ffd93b" stroke="#8a6800"/><path d="M4 18.500h40" stroke="#fff0a8"/>'
  : `<path d="M10 4h20l9 9v31H10z" fill="#fff" stroke="#868d94" stroke-width="1.5"/><path d="M30 4v9h9z" fill="#ffd93b" stroke="#868d94" stroke-width="1.5"/><g transform="translate(14.5 19) scale(.82)" fill="none" stroke="#1b5680" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${n === 'file' ? '<path d="M2 4h19M2 10h19M2 16h19M2 22h11"/>' : ICONS[n]}</g>`}</svg>`;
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
