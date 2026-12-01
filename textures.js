// Generative "case study" artwork for each project tile, drawn on canvas.
// Every drawing scales off the tile height (u = 1% of h) so the same seed
// renders identically at thumbnail and hi-res sizes.

export function rng(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const KIND_POOL = ['poster', 'pattern', 'swatches', 'phone', 'web', 'manifesto', 'icons', 'cards', 'chart', 'specimen'];
export const WIDE_OK = ['poster', 'pattern', 'web', 'manifesto', 'phone', 'chart'];

const F = {
  display: (wt, px) => `${wt} ${px}px "Bricolage Grotesque", sans-serif`,
  serif: (px, it) => `${it ? 'italic ' : ''}400 ${px}px "Instrument Serif", serif`,
  sans: (wt, px) => `${wt} ${px}px Inter, sans-serif`,
  mono: (px) => `500 ${px}px "Roboto Mono", monospace`,
  syne: (wt, px) => `${wt} ${px}px Syne, sans-serif`,
};

function hex2rgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lum(h) {
  const [r, g, b] = hex2rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
export function pick(bg, ...opts) { return opts.reduce((best, o) => (contrast(bg, o) > contrast(bg, best) ? o : best)); }
function alpha(hex, a) { const [r, g, b] = hex2rgb(hex); return `rgba(${r},${g},${b},${a})`; }
export function isDark(hex) { return lum(hex) < 0.18; }

function fit(c, text, maxW, px, fontFn) {
  c.font = fontFn(px);
  const m = c.measureText(text).width;
  if (m > maxW) { px = (px * maxW) / m; c.font = fontFn(px); }
  return px;
}
function wrap(c, text, maxW) {
  const words = text.split(' ');
  const lines = []; let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}
function shadow(c, blur, oy, a = 0.35) { c.shadowColor = `rgba(0,0,0,${a})`; c.shadowBlur = blur; c.shadowOffsetY = oy; }
function noShadow(c) { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function shuffle(a, R) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ── Brand glyphs ─────────────────────────────────────────────
export function glyph(c, type, x, y, s, c1, c2) {
  c.save(); c.translate(x, y); c.fillStyle = c1; c.strokeStyle = c1; c.lineCap = 'round'; c.lineJoin = 'round';
  switch (type) {
    case 'ring':
      c.lineWidth = s * 0.17; c.beginPath(); c.arc(0, 0, s * 0.36, 0, Math.PI * 2); c.stroke();
      c.fillStyle = c2; c.beginPath(); c.arc(s * 0.27, -s * 0.27, s * 0.13, 0, Math.PI * 2); c.fill(); break;
    case 'half':
      c.beginPath(); c.arc(0, s * 0.06, s * 0.45, Math.PI, 0); c.closePath(); c.fill();
      c.fillStyle = c2; rr(c, -s * 0.45, s * 0.16, s * 0.9, s * 0.13, s * 0.06); c.fill(); break;
    case 'tri':
      c.beginPath(); c.moveTo(0, -s * 0.44); c.lineTo(s * 0.46, s * 0.38); c.lineTo(-s * 0.46, s * 0.38); c.closePath(); c.fill();
      c.fillStyle = c2; c.beginPath(); c.arc(0, s * 0.12, s * 0.12, 0, Math.PI * 2); c.fill(); break;
    case 'diamond':
      c.rotate(Math.PI / 4); c.fillRect(-s * 0.32, -s * 0.32, s * 0.64, s * 0.64);
      c.fillStyle = c2; c.fillRect(-s * 0.11, -s * 0.11, s * 0.22, s * 0.22); break;
    case 'star': {
      c.beginPath(); const r = s * 0.48, q = s * 0.06;
      c.moveTo(0, -r); c.quadraticCurveTo(q, -q, r, 0); c.quadraticCurveTo(q, q, 0, r); c.quadraticCurveTo(-q, q, -r, 0); c.quadraticCurveTo(-q, -q, 0, -r); c.fill();
      c.fillStyle = c2; c.beginPath(); c.arc(s * 0.3, -s * 0.3, s * 0.08, 0, Math.PI * 2); c.fill(); break;
    }
    case 'bars':
      [0.4, 0.65, 0.9].forEach((hgt, i) => { c.fillStyle = i === 2 ? c2 : c1; rr(c, -s * 0.42 + i * s * 0.3, s * 0.45 - s * hgt, s * 0.22, s * hgt, s * 0.05); c.fill(); }); break;
    case 'dot2':
      c.beginPath(); c.arc(-s * 0.14, 0, s * 0.3, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 0.9; c.fillStyle = c2; c.beginPath(); c.arc(s * 0.16, 0, s * 0.3, 0, Math.PI * 2); c.fill(); break;
    case 'arch':
      c.beginPath(); c.moveTo(-s * 0.38, s * 0.44); c.lineTo(-s * 0.38, -s * 0.04); c.arc(0, -s * 0.04, s * 0.38, Math.PI, 0); c.lineTo(s * 0.38, s * 0.44); c.closePath(); c.fill();
      c.fillStyle = c2; c.beginPath(); c.moveTo(-s * 0.16, s * 0.44); c.lineTo(-s * 0.16, s * 0.1); c.arc(0, s * 0.1, s * 0.16, Math.PI, 0); c.lineTo(s * 0.16, s * 0.44); c.closePath(); c.fill(); break;
    case 'leaf':
      c.rotate(-Math.PI / 4); c.beginPath(); c.ellipse(0, 0, s * 0.22, s * 0.46, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = c2; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(0, -s * 0.36); c.lineTo(0, s * 0.4); c.stroke(); break;
    case 'wave':
      c.lineWidth = s * 0.11;
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = i === 1 ? c2 : c1; c.beginPath();
        const yy = -s * 0.28 + i * s * 0.28;
        c.moveTo(-s * 0.44, yy);
        c.bezierCurveTo(-s * 0.2, yy - s * 0.18, 0, yy + s * 0.18, s * 0.2, yy); c.quadraticCurveTo(s * 0.34, yy - s * 0.1, s * 0.44, yy); c.stroke();
      } break;
    case 'arrow':
      c.lineWidth = s * 0.16; c.beginPath(); c.moveTo(-s * 0.4, s * 0.4); c.lineTo(s * 0.34, -s * 0.34); c.stroke();
      c.beginPath(); c.moveTo(-s * 0.1, -s * 0.38); c.lineTo(s * 0.38, -s * 0.38); c.lineTo(s * 0.38, s * 0.1); c.stroke();
      c.fillStyle = c2; c.beginPath(); c.arc(-s * 0.36, s * 0.36, s * 0.09, 0, Math.PI * 2); c.fill(); break;
    default:
      c.beginPath(); c.arc(0, 0, s * 0.4, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

// ── Tile kinds ───────────────────────────────────────────────
const K = {};

K.wordmark = (c, w, h, p, R) => {
  const u = h / 100, P = p.pal;
  const flip = R() < 0.4;
  const bg = flip ? P.ink : P.bg, fg = flip ? P.bg : P.ink;
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  const gs = 24 * u;
  const px = fit(c, p.name, w * 0.6, 20 * u, (s) => F.display(700, s));
  const tw = c.measureText(p.name).width;
  const total = gs + 5 * u + tw;
  const x0 = (w - total) / 2;
  glyph(c, p.glyph, x0 + gs / 2, h / 2, gs, P.a1, pick(P.a1, P.a3, bg));
  c.fillStyle = fg; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillText(p.name, x0 + gs + 5 * u, h / 2 + px * 0.04);
  c.font = F.mono(3.4 * u); c.fillStyle = alpha(fg, 0.55); c.textBaseline = 'alphabetic';
  c.fillText('BRAND MARK — ' + p.year, 6 * u, h - 6 * u);
  c.textAlign = 'right'; c.fillText(p.sector.toUpperCase(), w - 6 * u, h - 6 * u);
  c.textAlign = 'left'; c.fillText('Nº ' + String(p.n).padStart(2, '0'), 6 * u, 9 * u);
};

K.poster = (c, w, h, p, R) => {
  const u = h / 100, P = p.pal;
  const bg = [P.a1, P.a2, P.a3][Math.floor(R() * 3)];
  const fg = pick(bg, P.ink, P.bg, '#111111', '#ffffff');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = fg; c.font = F.mono(3.4 * u); c.textBaseline = 'top';
  c.fillText('Nº ' + String(p.n).padStart(2, '0'), 5 * u, 5 * u);
  c.textAlign = 'center'; c.fillText(p.sector.toUpperCase(), w / 2, 5 * u);
  c.textAlign = 'right'; c.fillText(String(p.year), w - 5 * u, 5 * u);
  c.fillRect(5 * u, 11 * u, w - 10 * u, 0.4 * u);
  glyph(c, p.glyph, w - 15 * u, 28 * u, 16 * u, fg, bg === P.a1 ? P.a3 : P.a1);
  const word = p.name.split(' ')[0].toUpperCase();
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const px = fit(c, word, w - 10 * u, 52 * u, (s) => F.syne(800, s));
  c.fillText(word, 4.4 * u, h - 15 * u);
  c.font = F.serif(6 * u, true);
  c.fillText(p.headline, 5 * u, h - 5.5 * u);
  void px;
};

K.pattern = (c, w, h, p, R) => {
  const P = p.pal, mode = Math.floor(R() * 3);
  const bg = R() < 0.5 ? P.bg : P.ink;
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  const cols = [P.a1, P.a2, P.a3, bg === P.bg ? P.ink : P.bg];
  const s = h / 4;
  for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
    c.save(); c.translate(x + s / 2, y + s / 2);
    c.fillStyle = cols[Math.floor(R() * cols.length)];
    if (mode === 0) {
      c.rotate(Math.PI / 4); rr(c, -s * 0.6, -s * 0.19, s * 1.2, s * 0.38, s * 0.19); c.fill();
    } else if (mode === 1) {
      c.beginPath(); c.rect(-s / 2, -s / 2, s, s); c.clip();
      c.rotate(Math.floor(R() * 4) * Math.PI / 2);
      c.beginPath(); c.moveTo(-s / 2, -s / 2); c.arc(-s / 2, -s / 2, s, 0, Math.PI / 2); c.closePath(); c.fill();
    } else {
      c.beginPath(); c.arc(0, 0, s * (0.14 + R() * 0.3), 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
};

K.swatches = (c, w, h, p) => {
  const u = h / 100, P = p.pal;
  const list = [['Primary', P.a1], ['Ink', P.ink], ['Paper', P.bg], ['Accent', P.a2], ['Signal', P.a3]];
  const bw = w * 0.42, hw = (w - bw) / 2;
  const blocks = [[0, 0, bw, h], [bw, 0, hw, h / 2], [bw + hw, 0, hw, h / 2], [bw, h / 2, hw, h / 2], [bw + hw, h / 2, hw, h / 2]];
  blocks.forEach(([x, y, bwid, bh], i) => {
    const col = list[i][1];
    c.fillStyle = col; c.fillRect(x, y, bwid + 1, bh + 1);
    const fg = pick(col, '#111111', '#ffffff');
    c.fillStyle = fg; c.font = F.sans(600, (i === 0 ? 5.4 : 3.6) * u);
    c.fillText(list[i][0], x + 4 * u, y + bh - (i === 0 ? 11 : 9) * u);
    c.font = F.mono((i === 0 ? 3.6 : 2.8) * u); c.fillStyle = alpha(fg, 0.7);
    c.fillText(col.toUpperCase(), x + 4 * u, y + bh - 4 * u);
  });
};

function appUI(c, x, y, w, h, p, i, u) {
  const P = p.pal; const dark = i % 2 === 1;
  const sb = dark ? P.ink : P.bg; const fg = pick(sb, P.ink, P.bg, '#111111', '#ffffff');
  c.save(); rr(c, x, y, w, h, 5 * u); c.clip();
  c.fillStyle = sb; c.fillRect(x, y, w, h);
  c.fillStyle = '#0b0b0b'; rr(c, x + w * 0.34, y + 2 * u, w * 0.32, 3.2 * u, 1.6 * u); c.fill();
  glyph(c, p.glyph, x + 6.5 * u, y + 13 * u, 6 * u, P.a1, P.a3);
  c.fillStyle = fg; c.textBaseline = 'middle'; c.textAlign = 'left';
  fit(c, p.name, w - 16 * u, 3.6 * u, (s) => F.display(700, s)); c.fillText(p.name, x + 11 * u, y + 13 * u);
  c.textBaseline = 'alphabetic';
  fit(c, p.stat, w - 8 * u, 8.5 * u, (s) => F.display(700, s)); c.fillText(p.stat, x + 4 * u, y + 30 * u);
  c.font = F.mono(2.3 * u); c.fillStyle = alpha(fg, 0.6); c.fillText(p.statLabel.toUpperCase(), x + 4 * u, y + 35 * u);
  c.fillStyle = P.a1; rr(c, x + 4 * u, y + 39 * u, w - 8 * u, 17 * u, 3 * u); c.fill();
  const cf = pick(P.a1, '#ffffff', '#111111');
  const bw = (w - 14 * u) / 7;
  for (let k = 0; k < 7; k++) {
    const bh = (3 + ((k * 37 + i * 11 + p.n * 5) % 10)) * u;
    c.fillStyle = alpha(cf, k === 5 ? 0.95 : 0.42);
    rr(c, x + 7 * u + k * bw, y + 53 * u - bh, bw * 0.55, bh, 0.6 * u); c.fill();
  }
  for (let k = 0; k < 3; k++) {
    const ry = y + 62 * u + k * 7.5 * u;
    c.fillStyle = [P.a2, P.a3, P.a1][k]; c.beginPath(); c.arc(x + 7 * u, ry, 2.4 * u, 0, Math.PI * 2); c.fill();
    c.fillStyle = alpha(fg, 0.75); c.fillRect(x + 11 * u, ry - 1.6 * u, w * 0.34, 1.3 * u);
    c.fillStyle = alpha(fg, 0.3); c.fillRect(x + 11 * u, ry + 0.8 * u, w * 0.2, 1 * u);
    c.fillStyle = alpha(fg, 0.85); c.textAlign = 'right'; c.font = F.mono(2.2 * u);
    c.fillText(['+12%', '−3%', '+48'][k], x + w - 4 * u, ry + 0.8 * u); c.textAlign = 'left';
  }
  c.restore();
}

K.phone = (c, w, h, p, R) => {
  const u = h / 100, P = p.pal;
  const bg = R() < 0.5 ? P.a2 : P.a3;
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = alpha(pick(bg, '#000000', '#ffffff'), 0.08);
  c.beginPath(); c.arc(w * 0.8, h * 0.2, h * 0.55, 0, Math.PI * 2); c.fill();
  const n = w / h > 2 ? 3 : (R() < 0.5 ? 1 : 2);
  const pw = h * 0.44, ph = h * 0.86, gap = 7 * u;
  const total = n * pw + (n - 1) * gap; const x0 = (w - total) / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (pw + gap), y = h * 0.07 + (i % 2 ? 3 * u : -2 * u);
    shadow(c, 6 * u, 3 * u, 0.35); c.fillStyle = '#0d0d0d'; rr(c, x, y, pw, ph, 7 * u); c.fill(); noShadow(c);
    appUI(c, x + 1.6 * u, y + 1.6 * u, pw - 3.2 * u, ph - 3.2 * u, p, i, u);
  }
};

K.web = (c, w, h, p, R) => {
  const u = h / 100, P = p.pal;
  const bg = R() < 0.5 ? P.a3 : P.a2;
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  const x = 7 * u, y = 9 * u, ww = w - 14 * u, wh = h;
  shadow(c, 8 * u, 3 * u, 0.3); c.fillStyle = P.bg; rr(c, x, y, ww, wh, 2.6 * u); c.fill(); noShadow(c);
  const fg = pick(P.bg, P.ink, '#111111', '#ffffff');
  c.fillStyle = alpha(fg, 0.07); c.fillRect(x, y, ww, 6 * u);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(x + 4 * u + i * 3.4 * u, y + 3 * u, 1.1 * u, 0, Math.PI * 2); c.fill(); });
  // nav
  glyph(c, p.glyph, x + 7 * u, y + 13 * u, 5 * u, P.a1, P.a3);
  c.fillStyle = fg; c.font = F.display(700, 3.2 * u); c.textBaseline = 'middle'; c.fillText(p.name, x + 11 * u, y + 13 * u);
  c.font = F.mono(2.1 * u); c.textAlign = 'right';
  ['WORK', 'ABOUT', 'SHOP'].forEach((t, i) => c.fillText(t, x + ww - 6 * u - i * 10 * u, y + 13 * u));
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  // hero
  const leftW = ww * (w / h > 2 ? 0.45 : 0.55);
  c.font = F.serif(12 * u, false);
  let lines = wrap(c, p.headline, leftW - 6 * u);
  let fs = 12 * u;
  while (lines.length > 3 && fs > 6 * u) { fs *= 0.88; c.font = F.serif(fs, false); lines = wrap(c, p.headline, leftW - 6 * u); }
  lines.forEach((l, i) => c.fillText(l, x + 6 * u, y + 30 * u + i * fs * 0.95));
  const py = y + 30 * u + lines.length * fs * 0.95 + 2 * u;
  c.fillStyle = alpha(fg, 0.22);
  [0.9, 0.75, 0.5].forEach((f, i) => c.fillRect(x + 6 * u, py + i * 3.6 * u, (leftW - 10 * u) * f, 1.3 * u));
  c.fillStyle = P.a1; rr(c, x + 6 * u, py + 13 * u, 20 * u, 6.4 * u, 3.2 * u); c.fill();
  c.fillStyle = pick(P.a1, '#111111', '#ffffff'); c.font = F.mono(2.2 * u); c.textBaseline = 'middle';
  c.fillText('GET STARTED', x + 9 * u, py + 16.2 * u); c.textBaseline = 'alphabetic';
  // image
  const ix = x + leftW, iy = y + 20 * u, iw = ww - leftW - 6 * u, ih = h - iy - 6 * u;
  c.fillStyle = P.a2; rr(c, ix, iy, iw, ih + 10 * u, 2.4 * u); c.fill();
  c.save(); rr(c, ix, iy, iw, ih + 10 * u, 2.4 * u); c.clip();
  c.fillStyle = P.a1; c.beginPath(); c.arc(ix + iw * 0.75, iy + ih * 0.9, ih * 0.7, 0, Math.PI * 2); c.fill();
  glyph(c, p.glyph, ix + iw * 0.38, iy + ih * 0.45, Math.min(iw, ih) * 0.5, P.ink, P.a3);
  c.restore();
};

K.manifesto = (c, w, h, p) => {
  const u = h / 100, P = p.pal;
  const bg = isDark(P.bg) ? P.bg : (isDark(P.ink) ? P.ink : '#121212');
  const fg = pick(bg, P.bg, P.ink, '#ffffff');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  glyph(c, p.glyph, 9 * u, 10 * u, 7 * u, P.a1, P.a3);
  c.fillStyle = alpha(fg, 0.6); c.font = F.mono(2.8 * u); c.fillText(p.name.toUpperCase() + ' — MANIFESTO', 15 * u, 11 * u);
  let fs = 7.2 * u; c.font = F.sans(500, fs);
  let lines = wrap(c, p.blurb, w - 16 * u);
  while (lines.length * fs * 1.22 > h - 30 * u && fs > 3 * u) { fs *= 0.92; c.font = F.sans(500, fs); lines = wrap(c, p.blurb, w - 16 * u); }
  c.fillStyle = fg;
  lines.forEach((l, i) => c.fillText(l, 8 * u, 24 * u + fs + i * fs * 1.22));
  c.fillStyle = P.a1; c.fillRect(8 * u, h - 8 * u, 10 * u, 0.8 * u);
};

function icon(c, k, x, y, s) {
  c.beginPath();
  switch (k % 10) {
    case 0: c.arc(x, y, s / 2, 0, Math.PI * 2); break;
    case 1: c.roundRect(x - s / 2, y - s / 2, s, s, s * 0.2); break;
    case 2: c.moveTo(x, y - s / 2); c.lineTo(x + s / 2, y + s / 2); c.lineTo(x - s / 2, y + s / 2); c.closePath(); break;
    case 3: c.moveTo(x - s / 2, y); c.lineTo(x + s / 2, y); c.moveTo(x, y - s / 2); c.lineTo(x, y + s / 2); break;
    case 4: c.arc(x, y + s * 0.15, s / 2, Math.PI, 0); c.closePath(); break;
    case 5: c.arc(x, y, s / 2, 0, Math.PI * 2); c.moveTo(x + s * 0.13, y); c.arc(x, y, s * 0.13, 0, Math.PI * 2); break;
    case 6: c.moveTo(x - s / 2, y + s * 0.2); c.lineTo(x - s / 4, y - s * 0.2); c.lineTo(x, y + s * 0.2); c.lineTo(x + s / 4, y - s * 0.2); c.lineTo(x + s / 2, y + s * 0.2); break;
    case 7: c.moveTo(x - s / 2, y); c.lineTo(x + s / 2, y); c.moveTo(x + s * 0.12, y - s * 0.36); c.lineTo(x + s / 2, y); c.lineTo(x + s * 0.12, y + s * 0.36); break;
    case 8: { const r = s / 2, q = s * 0.08; c.moveTo(x, y - r); c.quadraticCurveTo(x + q, y - q, x + r, y); c.quadraticCurveTo(x + q, y + q, x, y + r); c.quadraticCurveTo(x - q, y + q, x - r, y); c.quadraticCurveTo(x - q, y - q, x, y - r); break; }
    case 9: c.ellipse(x, y, s / 2, s * 0.3, 0, 0, Math.PI * 2); c.moveTo(x + s * 0.12, y); c.arc(x, y, s * 0.12, 0, Math.PI * 2); break;
  }
}

K.icons = (c, w, h, p, R) => {
  const u = h / 100, P = p.pal;
  c.fillStyle = P.bg; c.fillRect(0, 0, w, h);
  const fg = pick(P.bg, P.ink, '#111111', '#ffffff');
  const rows = 3, cols = Math.max(3, Math.round((w / h) * 3));
  const cw = w / cols, ch = h / rows, s = Math.min(cw, ch) * 0.4;
  c.lineWidth = 1.4 * u; c.strokeStyle = fg; c.lineCap = 'round'; c.lineJoin = 'round';
  const order = shuffle([...Array(10).keys()], R);
  let k = 0;
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const x = q * cw + cw / 2, y = r * ch + ch / 2;
    icon(c, order[k % 10], x, y, s);
    if (R() < 0.28) { c.fillStyle = [P.a1, P.a2, P.a3][k % 3]; c.fill(); }
    c.stroke(); k++;
  }
  c.strokeStyle = alpha(fg, 0.12); c.lineWidth = 0.3 * u;
  for (let q = 1; q < cols; q++) { c.beginPath(); c.moveTo(q * cw, 0); c.lineTo(q * cw, h); c.stroke(); }
  for (let r = 1; r < rows; r++) { c.beginPath(); c.moveTo(0, r * ch); c.lineTo(w, r * ch); c.stroke(); }
};

K.cards = (c, w, h, p, R) => {
  const u = h / 100, P = p.pal;
  const bg = R() < 0.5 ? P.a2 : P.a3;
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  const ch = h * 0.44, cw = ch * 1.75;
  // back card
  c.save(); c.translate(w / 2 + 10 * u, h / 2 + 8 * u); c.rotate(0.12);
  shadow(c, 5 * u, 3 * u, 0.3); c.fillStyle = P.ink; rr(c, -cw / 2, -ch / 2, cw, ch, 1.6 * u); c.fill(); noShadow(c);
  const bf = pick(P.ink, P.bg, '#ffffff', '#111111');
  c.fillStyle = P.a1; c.fillRect(-cw / 2, -ch / 2, 2.4 * u, ch);
  c.fillStyle = bf; c.font = F.sans(600, 3.4 * u); c.fillText('Alex Morgan', -cw / 2 + 7 * u, -ch / 2 + 10 * u);
  c.font = F.mono(2.3 * u); c.fillStyle = alpha(bf, 0.7);
  ['Creative Director', 'alex@' + p.slug.replace(/-/g, '') + '.co', '+1 555 010 4410'].forEach((t, i) => c.fillText(t, -cw / 2 + 7 * u, -ch / 2 + 16 * u + i * 4.6 * u));
  c.restore();
  // front card
  c.save(); c.translate(w / 2 - 9 * u, h / 2 - 7 * u); c.rotate(-0.1);
  shadow(c, 6 * u, 4 * u, 0.35); c.fillStyle = P.bg; rr(c, -cw / 2, -ch / 2, cw, ch, 1.6 * u); c.fill(); noShadow(c);
  glyph(c, p.glyph, -cw / 2 + 11 * u, 0, 12 * u, P.a1, P.a3);
  c.fillStyle = pick(P.bg, P.ink, '#111111', '#ffffff');
  fit(c, p.name, cw - 30 * u, 6.4 * u, (s) => F.display(700, s)); c.textBaseline = 'middle';
  c.fillText(p.name, -cw / 2 + 21 * u, 0);
  c.restore();
};

K.chart = (c, w, h, p, R) => {
  const u = h / 100, P = p.pal;
  const bg = isDark(P.bg) ? P.bg : '#131313';
  const fg = pick(bg, P.bg, P.ink, '#ffffff');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = alpha(fg, 0.55); c.font = F.mono(2.8 * u); c.fillText(p.statLabel.toUpperCase(), 6 * u, 10 * u);
  c.textAlign = 'right'; c.fillText('LAST 12 WEEKS', w - 6 * u, 10 * u); c.textAlign = 'left';
  c.fillStyle = fg; fit(c, p.stat, w * 0.5, 16 * u, (s) => F.display(700, s)); c.fillText(p.stat, 6 * u, 28 * u);
  c.fillStyle = P.a1; c.font = F.mono(3 * u); c.fillText('▲ ' + (8 + Math.floor(R() * 30)) + '%', 6 * u, 35 * u);
  const n = Math.round((w / h) * 9), bw = (w - 12 * u) / n;
  const base = h - 8 * u, maxH = h * 0.44;
  const vals = []; let v = 0.3;
  for (let i = 0; i < n; i++) { v = Math.min(1, Math.max(0.15, v + (R() - 0.35) * 0.25)); vals.push(v); }
  vals.forEach((val, i) => { c.fillStyle = i === n - 1 ? P.a3 : alpha(P.a1, 0.35 + 0.6 * (i / n)); rr(c, 6 * u + i * bw, base - val * maxH, bw * 0.62, val * maxH, 0.8 * u); c.fill(); });
  c.strokeStyle = P.a2; c.lineWidth = 0.7 * u; c.beginPath();
  vals.forEach((val, i) => { const x = 6 * u + i * bw + bw * 0.31, y = base - val * maxH - 6 * u; i ? c.lineTo(x, y) : c.moveTo(x, y); });
  c.stroke();
  c.strokeStyle = alpha(fg, 0.15); c.lineWidth = 0.3 * u; c.beginPath(); c.moveTo(6 * u, base); c.lineTo(w - 6 * u, base); c.stroke();
};

K.specimen = (c, w, h, p, R) => {
  const u = h / 100, P = p.pal;
  const bg = R() < 0.5 ? P.bg : P.a2;
  const fg = pick(bg, P.ink, '#111111', '#ffffff');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = fg; c.font = F.serif(70 * u, true); c.fillText('Aa', 4 * u, h * 0.76);
  const x = w * 0.56;
  c.font = F.mono(2.6 * u); c.fillStyle = alpha(fg, 0.6);
  c.fillText(['DISPLAY — SERIF ITALIC', 'HEADLINE — GROTESK', 'TEXT — MONO'][Math.floor(R() * 3)], x, 12 * u);
  c.fillStyle = fg; c.font = F.sans(500, 3.6 * u);
  ['ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ', 'abcdefghijklm', 'nopqrstuvwxyz', '0123456789 &?!'].forEach((t, i) => c.fillText(t, x, 22 * u + i * 6.4 * u));
  [P.a1, P.a2, P.a3].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(x + 3 * u + i * 7.5 * u, h - 10 * u, 2.8 * u, 0, Math.PI * 2); c.fill(); });
  c.strokeStyle = alpha(fg, 0.2); c.lineWidth = 0.3 * u; c.beginPath(); c.moveTo(4 * u, h * 0.8); c.lineTo(w - 4 * u, h * 0.8); c.stroke();
};

export function drawTile(kind, project, w, h, seed) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const R = rng(seed);
  (K[kind] || K.wordmark)(ctx, w, h, project, R);
  return cv;
}

export { shuffle };
