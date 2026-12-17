// Primitivas compartilhadas pelos SVGs do perfil.
// Os SVGs são exibidos via <img> no GitHub: nada de JavaScript, fontes externas ou links internos.
// Toda animação é CSS ou SMIL embutido, e `prefers-reduced-motion` desliga as animações CSS.

export const C = {
  ink: '#070A12',
  panel: '#0B111F',
  strip: '#090E1A',
  line: '#1B2540',
  line2: '#27324F',
  text: '#E8EEF9',
  soft: '#B6C2D9',
  muted: '#7F8BA6',
  faint: '#4A5675',
  violet: '#A78BFA',
  blue: '#60A5FA',
  cyan: '#22D3EE',
  mint: '#5EEAD4',
  amber: '#FBBF24',
  pink: '#F472B6',
};

export const SANS = "'Segoe UI Variable Display','Segoe UI',-apple-system,BlinkMacSystemFont,Inter,'Helvetica Neue',Arial,sans-serif";
export const MONO = "'JetBrains Mono','Cascadia Code','SF Mono',ui-monospace,Menlo,Consolas,'Liberation Mono',monospace";
export const BRAND = [[0, '#C4B5FD'], [0.35, C.violet], [0.7, C.blue], [1, C.cyan]];

export const r = (n) => Math.round(n * 100) / 100;

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const slug = (s) =>
  String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Largura aproximada de texto sem serifa (valores conservadores para Segoe UI, SF e Helvetica).
const N1 = new Set([..."iljI.,;:'!|"]);
const N2 = new Set([...'tfr()[]{}-·/"']);
const WIDE = new Set([...'mwMW@%']);
export function sansW(s, size, weight = 400) {
  let u = 0;
  for (const ch of String(s)) {
    if (ch === ' ') u += 0.27;
    else if (N1.has(ch)) u += 0.25;
    else if (N2.has(ch)) u += 0.35;
    else if (WIDE.has(ch)) u += 0.84;
    else if (/[A-ZÀ-ÖØ-Ý]/.test(ch)) u += 0.64;
    else if (/\d/.test(ch)) u += 0.56;
    else u += 0.52;
  }
  return u * size * (weight >= 600 ? 1.06 : 1);
}
export const monoW = (s, size) => [...String(s)].length * size * 0.6;

export function wrap(text, max, measure) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (!cur || measure(t) <= max) cur = t;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
export const wrapChars = (text, max) => wrap(text, max, (s) => [...s].length);

const BASE_CSS = `.s{font-family:${SANS}}.m{font-family:${MONO}}
@keyframes blink{0%,55%{opacity:1}56%,100%{opacity:0}}.blink{animation:blink 1.1s infinite}`;
const REDUCED = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';

export function doc(w, h, title, body, { css = '', defs = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${r(w)}" height="${r(h)}" viewBox="0 0 ${r(w)} ${r(h)}" fill="none" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs>${defs}</defs>
<style>${BASE_CSS}${css}${REDUCED}</style>
${body}
</svg>
`;
}

export function tx(x, y, s, o = {}) {
  const { size = 14, f = 's', fill = C.text, w, anchor, ls, op, raw = false, attrs = '' } = o;
  return `<text x="${r(x)}" y="${r(y)}" class="${f}" font-size="${size}" fill="${fill}"${w ? ` font-weight="${w}"` : ''}${
    anchor ? ` text-anchor="${anchor}"` : ''}${ls != null ? ` letter-spacing="${ls}"` : ''}${op != null ? ` opacity="${op}"` : ''}${attrs}>${raw ? s : esc(s)}</text>`;
}
export const ts = (s, fill, extra = '') => `<tspan fill="${fill}"${extra}>${esc(s)}</tspan>`;
export const lines = (x, y, arr, lh, o) => arr.map((l, i) => tx(x, y + i * lh, l, o)).join('');

export function rect(x, y, w, h, o = {}) {
  return `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}"${o.rx != null ? ` rx="${o.rx}"` : ''} fill="${o.fill || 'none'}"${
    o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 1}"` : ''}${o.so != null ? ` stroke-opacity="${o.so}"` : ''}${
    o.fo != null ? ` fill-opacity="${o.fo}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.op != null ? ` opacity="${o.op}"` : ''}${o.attrs || ''}/>`;
}
export const card = (w, h, o = {}) =>
  rect(0.5, 0.5, w - 1, h - 1, { rx: o.rx ?? 16, fill: o.fill || C.panel, stroke: o.stroke || C.line, dash: o.dash, so: o.so, sw: o.sw });

export const lg = (id, stops, { x1 = 0, y1 = 0, x2 = 1, y2 = 0, units } = {}) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${units ? ` gradientUnits="${units}"` : ''}>${stops
    .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a !== 1 ? ` stop-opacity="${a}"` : ''}/>`)
    .join('')}</linearGradient>`;
export const rg = (id, color, a, cx, cy, rr) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${rr}"><stop offset="0" stop-color="${color}" stop-opacity="${a}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

// Pílula de texto monoespaçado (etiquetas de tecnologia, status, links).
export function pill(x, y, label, color, { size = 11, h = 22, padX = 9, dot = false, fill = true } = {}) {
  const w = monoW(label, size) + padX * 2 + (dot ? 12 : 0);
  const body =
    rect(x, y, w, h, { rx: h / 2 > 8 ? 7 : h / 2, fill: fill ? color : 'none', fo: 0.1, stroke: color, so: 0.38 }) +
    (dot ? `<circle cx="${r(x + padX + 3)}" cy="${r(y + h / 2)}" r="3" fill="${color}"/>` : '') +
    tx(x + padX + (dot ? 12 : 0), y + h / 2 + size * 0.36, label, { f: 'm', size, fill: color });
  return { svg: body, w };
}
