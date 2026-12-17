// Renderizadores de cada peça do README. Cada função devolve o texto de um SVG.
import {
  C, BRAND, r, esc, slug, sansW, monoW, wrap, wrapChars, doc, tx, ts, lines, rect, card, lg, rg, pill,
} from './svg-kit.mjs';

const ACCENTS = [C.violet, C.cyan, C.blue, C.mint, C.pink];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const fmt = (n) => Number(n).toLocaleString('pt-BR');
export const dataBR = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
const mesAno = (iso) => { const [y, m] = iso.slice(0, 7).split('-'); return `${MESES[+m - 1]}/${y}`; };

// ───────────────────────── editor filipe.ts ─────────────────────────
function codeTokens(line) {
  const out = [];
  const re = /("(?:[^"\\]|\\.)*")|\b(const|as|let)\b|([A-Za-z_$][\w$]*)(?=\s*:)|([A-Za-z_$][\w$]*)|(\s+)|(.)/g;
  let m;
  while ((m = re.exec(line))) {
    if (m[1]) out.push([m[1], C.mint]);
    else if (m[2]) out.push([m[2], C.violet]);
    else if (m[3]) out.push([m[3], '#7DD3FC']);
    else if (m[4]) out.push([m[4], C.text]);
    else if (m[5]) out.push([m[5], null]);
    else out.push([m[6], '#7A88A8']);
  }
  return out;
}

function editor(x, y, w, code, { fs = 11.5, file = 'filipe.ts' } = {}) {
  const L = code.split('\n');
  const lh = Math.round(fs * 1.9);
  const bar = 32;
  const top = bar + 16;
  const h = top + L.length * lh + 4;
  const cw = fs * 0.6;
  const gx = x + 28;
  const cx = x + 40;
  let s = rect(x + 0.5, y + 0.5, w - 1, h - 1, { rx: 12, fill: '#080D19', stroke: C.line2 });
  s += `<path d="M${x + 12.5} ${y + 0.5}H${x + w - 12.5}A12 12 0 0 1 ${x + w - 0.5} ${y + 12.5}V${y + bar}H${x + 0.5}V${y + 12.5}A12 12 0 0 1 ${x + 12.5} ${y + 0.5}Z" fill="#0D1426"/>`;
  s += `<path d="M${x + 1} ${y + bar}H${x + w - 1}" stroke="${C.line}"/>`;
  ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => { s += `<circle cx="${x + 18 + i * 14}" cy="${y + bar / 2}" r="4.5" fill="${c}"/>`; });
  s += tx(x + w / 2, y + bar / 2 + 4, file, { f: 'm', size: 11, fill: C.muted, anchor: 'middle' });
  let lastBy = 0;
  let lastLen = 0;
  L.forEach((ln, i) => {
    const by = y + top + i * lh + fs * 0.4;
    const len = [...ln].length;
    const body = codeTokens(ln).map(([t, c]) => (c ? `<tspan fill="${c}">${esc(t)}</tspan>` : esc(t))).join('');
    s += `<g class="ln" style="animation-delay:${(0.2 + i * 0.12).toFixed(2)}s">`;
    s += tx(gx, by, String(i + 1), { f: 'm', size: fs, fill: C.faint, anchor: 'end' });
    if (len) {
      s += `<text x="${cx}" y="${r(by)}" class="m" font-size="${fs}" fill="${C.text}" xml:space="preserve" style="white-space:pre" textLength="${r(len * cw)}" lengthAdjust="spacing">${body}</text>`;
    }
    s += '</g>';
    lastBy = by;
    lastLen = len;
  });
  s += `<g class="ln" style="animation-delay:${(0.2 + L.length * 0.12).toFixed(2)}s">${rect(cx + lastLen * cw + 3, lastBy - fs * 0.82, cw, fs * 1.05, { fill: C.violet, attrs: ' class="blink"' })}</g>`;
  const css = '@keyframes lnIn{from{opacity:0;transform:translateX(-6px)}to{opacity:1;transform:translateX(0)}}.ln{animation:lnIn .5s cubic-bezier(.2,.7,.2,1) both}';
  return { svg: s, h, css };
}

// ───────────────────── linha de terminal com digitação ─────────────────────
// Cada frase fica num grupo próprio; uma "cortina" da cor da faixa desliza em passos de um caractere
// e leva o cursor na borda. Sem animação (prefers-reduced-motion), a primeira frase aparece inteira.
function typing(x, y, w, phrases, login, { fs = 13, compact = false } = {}) {
  const cw = fs * 0.6;
  const padX = 16;
  const lh = Math.round(fs * 1.75);
  const prompt = compact
    ? [['›', C.violet], [' ', C.muted]]
    : [[login + '@github', C.mint], [':', C.muted], ['~', C.blue], ['$', C.muted], [' ', C.muted]];
  const pText = prompt.map(([s]) => s).join('');
  const pLen = [...pText].length;
  const tx0 = x + padX + pLen * cw;
  const maxChars = Math.floor((x + w - padX - tx0) / cw) - 1;
  const P = phrases.map((p) => wrapChars(p, maxChars));
  const maxL = Math.max(...P.map((l) => l.length));
  const padY = 14;
  const h = padY * 2 + fs + (maxL - 1) * lh + 2;
  const base0 = y + padY + fs * 0.9;

  const CH = 0.045, HOLD = 2.8, LEAD = 0.7, GAP = 0.35;
  let t = 0;
  const seg = P.map((ls) => {
    const s0 = t;
    let tt = s0 + LEAD;
    const parts = ls.map((l) => { const n = [...l].length; const p = { n, t0: tt, t1: tt + n * CH }; tt = p.t1 + 0.12; return p; });
    const e0 = tt + HOLD;
    const e1 = e0 + 0.45;
    t = e1 + GAP;
    return { s0, parts, e0, e1 };
  });
  const T = t;
  const P_ = (v) => `${((v / T) * 100).toFixed(3)}%`;

  let css = '';
  let s = rect(x + 0.5, y + 0.5, w - 1, h - 1, { rx: 10, fill: C.strip, stroke: C.line });
  s += `<text x="${r(x + padX)}" y="${r(base0)}" class="m" font-size="${fs}" xml:space="preserve" style="white-space:pre" textLength="${r(pLen * cw)}" lengthAdjust="spacing">${prompt.map(([a, c]) => ts(a, c)).join('')}</text>`;
  const clip = `<clipPath id="tyc"><rect x="${r(tx0 - 1)}" y="${y + 2}" width="${r(x + w - padX - tx0 + cw + 2)}" height="${r(h - 4)}"/></clipPath>`;

  P.forEach((ls, i) => {
    const sg = seg[i];
    css += `@keyframes ph${i}{0%{opacity:0}${P_(sg.s0)}{opacity:1}${P_(sg.e1)}{opacity:0}100%{opacity:0}}.ph${i}{animation:ph${i} ${r(T)}s step-end infinite}`;
    s += `<g class="ph${i}" style="opacity:${i === 0 ? 1 : 0}">`;
    ls.forEach((ln, j) => {
      const { n, t0, t1 } = sg.parts[j];
      const W = r(n * cw);
      const by = r(base0 + j * lh);
      const curFrom = j === 0 ? sg.s0 : t0;
      const curTo = j < ls.length - 1 ? sg.parts[j + 1].t0 : sg.e1;
      css += `@keyframes cv${i}_${j}{0%{transform:translateX(0)}${P_(t0)}{transform:translateX(0);animation-timing-function:steps(${n},end)}${P_(t1)}{transform:translateX(${W}px)}${P_(sg.e0)}{transform:translateX(${W}px);animation-timing-function:steps(${Math.max(4, Math.ceil(n / 3))},end)}${P_(sg.e1)}{transform:translateX(0)}100%{transform:translateX(0)}}.cv${i}_${j}{animation:cv${i}_${j} ${r(T)}s linear infinite}`;
      css += `@keyframes cu${i}_${j}{0%{opacity:0}${P_(curFrom)}{opacity:1}${P_(curTo)}{opacity:0}100%{opacity:0}}.cu${i}_${j}{animation:cu${i}_${j} ${r(T)}s step-end infinite}`;
      s += `<text x="${r(tx0)}" y="${by}" class="m" font-size="${fs}" fill="${C.text}" xml:space="preserve" style="white-space:pre" textLength="${W}" lengthAdjust="spacing">${esc(ln)}</text>`;
      const showCursor = i === 0 && j === ls.length - 1;
      s += `<g clip-path="url(#tyc)"><g class="cv${i}_${j}" style="transform:translateX(${i === 0 ? W : 0}px)">`;
      s += rect(tx0, by - fs * 1.1, maxChars * cw + cw * 4, fs * 1.55, { fill: C.strip });
      s += `<g class="cu${i}_${j}" style="opacity:${showCursor ? 1 : 0}">${rect(tx0 + 1, by - fs * 0.84, cw * 0.92, fs * 1.08, { fill: C.violet, attrs: ' class="blink"' })}</g>`;
      s += '</g></g>';
    });
    s += '</g>';
  });
  return { svg: s, h, css, defs: clip };
}

// ───────────────────────────── cabeçalho ─────────────────────────────
export function header(p, mobile = false) {
  const W = mobile ? 420 : 800;
  const X = mobile ? 24 : 40;
  const login = p.usuario.toLowerCase();
  const [first, ...rest] = p.nome.split(' ');
  const [role, focus = ''] = p.titulo.split('|').map((s) => s.trim());
  const place = slug(p.local.split('·')[0]);
  const leftW = mobile ? W - 2 * X : 330;
  const nfs = mobile ? 62 : 80;
  const y0 = mobile ? 40 : 50;
  const n1 = y0 + (mobile ? 70 : 88);
  const n2 = n1 + nfs * 0.93;
  const roleY = n2 + (mobile ? 42 : 48);
  const focusY = roleY + 25;
  const bfs = 14;
  const blh = 21.5;
  const bio = wrap(p.bio, leftW, (s) => sansW(s, bfs));
  const bioY = focusY + 34;
  const leftBottom = bioY + (bio.length - 1) * blh;

  let css = '';
  let defs = '';
  let edSvg = '';
  let stripY;
  if (!mobile) {
    const ed = editor(0, 0, 360, p.codigo, { fs: 11.5 });
    const ey = Math.round((y0 - 14 + leftBottom + 6) / 2 - ed.h / 2);
    edSvg = `<g transform="translate(400 ${ey})">${ed.svg}</g>`;
    css += ed.css;
    stripY = Math.max(leftBottom, ey + ed.h) + 32;
  } else {
    stripY = leftBottom + 30;
  }
  const ty = typing(X, stripY, W - 2 * X, p.frases, login, { fs: mobile ? 12 : 12.5, compact: mobile });
  css += ty.css;
  defs += ty.defs;
  let H = stripY + ty.h + (mobile ? 18 : 34);
  if (mobile) {
    const ed = editor(X, H, W - 2 * X, p.codigo, { fs: 11 });
    edSvg = ed.svg;
    css += ed.css;
    H += ed.h + 24;
  }

  defs += lg('nameG', BRAND, { x1: X, y1: n1 - nfs, x2: X + leftW, y2: n2 + 10, units: 'userSpaceOnUse' });
  defs += rg('gv', C.violet, 0.3, '12%', '0%', '75%');
  defs += rg('gc', C.cyan, 0.13, '100%', '100%', '70%');
  defs += `<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#26314D"/></pattern>`;
  defs += lg('fadeG', [[0, '#fff', 0.85], [1, '#fff', 0.05]], { x2: 0, y2: 1 });
  defs += `<mask id="fade"><rect width="${W}" height="${H}" fill="url(#fadeG)"/></mask>`;
  defs += `<filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>`;

  const shape = (fill, extra = '') => rect(0.5, 0.5, W - 1, H - 1, { rx: 20, fill, attrs: extra });
  let s = shape(C.ink, ` stroke="${C.line}"`) + shape('url(#gv)') + shape('url(#gc)') + shape('url(#dots)', ' mask="url(#fade)"');

  // status
  s += `<circle cx="${X + 4}" cy="${y0 - 4}" r="3.5" fill="${C.mint}"/>`;
  s += tx(X + 16, y0, `${ts(login + '@github', C.soft)}${ts(':', C.muted)}${ts('~/' + place, C.blue)}`, { f: 'm', size: mobile ? 11 : 12, raw: true });

  // nome
  const nameTxt = (yy, t, extra = '') => tx(X - 3, yy, t, { size: nfs, w: 800, fill: 'url(#nameG)', ls: mobile ? -1.5 : -2.5, attrs: extra });
  s += `<g filter="url(#soft)" opacity="0.45">${nameTxt(n1, first)}${nameTxt(n2, rest.join(' '))}</g>`;
  s += nameTxt(n1, first) + nameTxt(n2, rest.join(' '));

  // papel e foco
  s += tx(X, roleY, role, { size: mobile ? 18 : 19, w: 600, fill: C.text });
  const fparts = focus.split('•').map((f) => f.trim()).filter(Boolean);
  s += tx(X, focusY, fparts.map((f, i) => (i ? ts('  •  ', C.violet) : '') + ts(f, C.soft)).join(''), { f: 'm', size: mobile ? 12 : 12.5, raw: true, attrs: ' xml:space="preserve" style="white-space:pre"' });
  s += lines(X, bioY, bio, blh, { size: bfs, fill: C.muted });

  s += edSvg + ty.svg;

  const title = `${p.nome} — ${p.titulo}. ${p.local}. ${p.bio}`;
  return doc(W, H, title, s, { css, defs });
}

// ─────────────────────────── barra de seção ───────────────────────────
export function sectionBar(num, cmd, label, login, mobile = false) {
  const n = String(num).padStart(2, '0');
  const W = mobile ? 420 : 800;
  const defs = lg('acc', [[0, C.violet], [1, C.cyan]], { x2: 0, y2: 1 });
  if (!mobile) {
    const H = 56;
    const fs = 14;
    const cw = fs * 0.6;
    const parts = [[login + '@github', C.mint], [':', C.muted], ['~', C.blue], ['$ ', C.muted], [cmd, C.text]];
    const len = [...parts.map(([a]) => a).join('')].length;
    let s = card(W, H, { rx: 12 }) + rect(1, 14, 3, 28, { rx: 1.5, fill: 'url(#acc)' });
    s += tx(22, 33, n, { f: 'm', size: 13, w: 700, fill: C.violet });
    s += `<text x="60" y="33" class="m" font-size="${fs}" xml:space="preserve" style="white-space:pre" textLength="${r(len * cw)}" lengthAdjust="spacing">${parts.map(([a, c], i) => ts(a, c, i === 4 ? ' font-weight="700"' : '')).join('')}</text>`;
    s += rect(60 + len * cw + 4, 20, cw, 17, { fill: C.violet, attrs: ' class="blink"' });
    s += tx(W - 22, 33, `// ${label.toLowerCase()}`, { f: 'm', size: 12, fill: C.muted, anchor: 'end' });
    return doc(W, H, `${n} · ${label} — ${login}@github:~$ ${cmd}`, s, { defs });
  }
  const H = 68;
  const fs = 14;
  const cw = fs * 0.6;
  const txt = `~$ ${cmd}`;
  const len = [...txt].length;
  let s = card(W, H, { rx: 12 }) + rect(1, 16, 3, 36, { rx: 1.5, fill: 'url(#acc)' });
  s += tx(20, 27, `${ts(n, C.violet, ' font-weight="700"')}${ts('  // ' + label.toLowerCase(), C.muted)}`, { f: 'm', size: 11.5, raw: true, attrs: ' xml:space="preserve" style="white-space:pre"' });
  s += `<text x="20" y="50" class="m" font-size="${fs}" xml:space="preserve" style="white-space:pre" textLength="${r(len * cw)}" lengthAdjust="spacing">${ts('~', C.blue)}${ts('$ ', C.muted)}${ts(cmd, C.text, ' font-weight="700"')}</text>`;
  s += rect(20 + len * cw + 4, 37, cw, 17, { fill: C.violet, attrs: ' class="blink"' });
  return doc(W, H, `${n} · ${label} — ${login}@github:~$ ${cmd}`, s, { defs });
}

// ─────────────── sobre: texto, diagrama regra → interface → teste, trajetória ───────────────
function flow(x, y, w, { fs = 12 } = {}) {
  const items = ['o que aparece na tela', 'valores calculados', 'ações disponíveis'];
  const rootY = y + 22;
  const rootH = 34;
  const nodeH = 30;
  const step = 40;
  const nx = x + 40;
  const nw = w - 40;
  const trunkX = x + 18;
  let s = tx(x, y + 10, '// regra → interface → teste', { f: 'm', size: 11, fill: C.muted });
  s += rect(x, rootY, w, rootH, { rx: 9, fill: '#10172A', stroke: C.violet, so: 0.55 });
  s += tx(x + 14, rootY + 22, `${ts('Δ ', C.violet)}${ts('alteração na reserva', C.text)}`, { f: 'm', size: fs, raw: true, attrs: ' xml:space="preserve" style="white-space:pre"' });
  items.forEach((it, k) => {
    const ny = rootY + rootH + 14 + k * step;
    const cy = ny + nodeH / 2;
    const path = `M${trunkX} ${rootY + rootH} V${cy - 8} Q${trunkX} ${cy} ${trunkX + 8} ${cy} H${nx}`;
    s += `<path d="${path}" stroke="${C.line2}" stroke-width="1.5"/>`;
    s += rect(nx, ny, nw, nodeH, { rx: 8, fill: '#0D1426', stroke: C.line2 });
    s += tx(nx + 12, ny + 19.5, it, { f: 'm', size: fs - 0.5, fill: C.soft });
    const pw = 62;
    const px = nx + nw - pw - 6;
    s += rect(px, ny + 6, pw, 18, { rx: 9, fill: C.mint, fo: 0.1, stroke: C.mint, so: 0.4 });
    s += `<rect x="${r(px)}" y="${r(ny + 6)}" width="${pw}" height="18" rx="9" fill="${C.mint}" fill-opacity="0.3" opacity="0"><animate attributeName="opacity" values="0;0;1;0" keyTimes="0;.66;.74;1" dur="2.7s" begin="${(k * 0.9).toFixed(1)}s" repeatCount="indefinite"/></rect>`;
    s += tx(px + pw / 2, ny + 19, '✓ teste', { f: 'm', size: 10.5, fill: C.mint, anchor: 'middle' });
    s += `<circle r="3" fill="${C.cyan}" opacity="0"><animateMotion dur="2.7s" begin="${(k * 0.9).toFixed(1)}s" repeatCount="indefinite" path="${path}" keyPoints="0;1;1" keyTimes="0;.66;1" calcMode="linear"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.06;.62;.68;1" dur="2.7s" begin="${(k * 0.9).toFixed(1)}s" repeatCount="indefinite"/></circle>`;
  });
  const h = rootY - y + rootH + 14 + items.length * step - 10;
  return { svg: s, h };
}

function trajectory(x, y, w, entries, cols) {
  const gap = 16;
  const colW = (w - gap * (cols - 1)) / cols;
  const colors = [C.violet, C.blue, C.cyan, C.pink];
  let s = '';
  let rowY = y;
  let rowH = 0;
  entries.forEach(([k, v], i) => {
    const c = i % cols;
    if (c === 0 && i) { rowY += rowH + 18; rowH = 0; }
    const cx = x + c * (colW + gap);
    const vals = v.split('·').map((t) => t.trim()).flatMap((t) => wrap(t, colW - 18, (q) => sansW(q, 12.5)));
    s += rect(cx + 1, rowY - 9, 7, 7, { fill: colors[i % 4], attrs: ` transform="rotate(45 ${r(cx + 4.5)} ${r(rowY - 5.5)})"` });
    s += tx(cx + 18, rowY, k, { size: 14.5, w: 700, fill: C.text });
    s += lines(cx + 18, rowY + 21, vals, 18, { size: 12.5, fill: C.muted });
    rowH = Math.max(rowH, 21 + (vals.length - 1) * 18 + 4);
  });
  return { svg: s, h: rowY - y + rowH };
}

export function about(p, mobile = false) {
  const W = mobile ? 420 : 800;
  const pad = mobile ? 24 : 36;
  const fs = mobile ? 14.5 : 15;
  const lh = mobile ? 23 : 24;
  const textW = mobile ? W - 2 * pad : 392;
  let s = '';
  let y = pad + fs;
  const paras = p.sobre.map((t) => wrap(t, textW, (q) => sansW(q, fs)));
  paras.forEach((pl, i) => {
    s += lines(pad, y, pl, lh, { size: fs, fill: i === 0 ? C.text : C.soft });
    y += (pl.length - 1) * lh + lh + 10;
  });
  const textBottom = y - lh - 10;
  let bottom;
  if (!mobile) {
    const fx = pad + textW + 40;
    const fl = flow(0, 0, W - pad - fx, {});
    const fy = Math.max(pad - 2, Math.round((pad + textBottom) / 2 - fl.h / 2));
    s += `<g transform="translate(${fx} ${fy})">${fl.svg}</g>`;
    bottom = Math.max(textBottom, fy + fl.h);
  } else {
    const fl = flow(pad, textBottom + 30, W - 2 * pad, { fs: 11.5 });
    s += fl.svg;
    bottom = textBottom + 30 + fl.h;
  }
  const dy = bottom + 30;
  s += rect(pad, dy, W - 2 * pad, 1, { fill: 'url(#div)' });
  const tr = trajectory(pad, dy + 34, W - 2 * pad, Object.entries(p.trajetoria), mobile ? 2 : 4);
  s += tr.svg;
  const H = dy + 34 + tr.h + pad - 6;
  const defs = lg('div', [[0, C.violet, 0.8], [0.5, C.blue, 0.35], [1, C.cyan, 0]]) + rg('ga', C.violet, 0.1, '100%', '0%', '80%');
  const body = card(W, H) + rect(0.5, 0.5, W - 1, H - 1, { rx: 16, fill: 'url(#ga)' }) + s;
  const title = `Sobre. ${p.sobre.join(' ')} Trajetória: ${Object.entries(p.trajetoria).map(([k, v]) => `${k}: ${v}`).join('; ')}.`;
  return doc(W, H, title, body, { defs });
}

// ──────────────────────── cartões de foco ────────────────────────
const FOCUS_ICONS = [
  // front-end: janela com </>
  '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M2 8.5h20M9.5 11.5 7 14l2.5 2.5M14.5 11.5 17 14l-2.5 2.5"/>',
  // back-end: fila de mensagens
  '<rect x="3" y="3" width="18" height="5" rx="1.5"/><rect x="3" y="9.5" width="18" height="5" rx="1.5"/><rect x="3" y="16" width="18" height="5" rx="1.5"/><path d="M6.5 5.5h.01M6.5 12h.01M6.5 18.5h.01" stroke-width="2.6"/>',
  // IA: agente ligado a fontes de contexto
  '<circle cx="12" cy="12.5" r="3.2"/><circle cx="4.5" cy="5" r="2"/><circle cx="19.5" cy="5" r="2"/><circle cx="12" cy="21" r="1.8"/><path d="M6 6.5 9.6 10.2M18 6.5l-3.6 3.7M12 15.7v3.5"/>',
];
export function focusCards(list) {
  const W = 264;
  const pad = 22;
  const tw = W - 2 * pad;
  const prep = list.map((f) => ({
    f,
    head: wrap(f.titulo, tw, (q) => sansW(q, 18, 700)),
    desc: wrap(f.texto, tw, (q) => sansW(q, 13.5)),
  }));
  const hOf = ({ head, desc }) => pad + 40 + 30 + 28 + (head.length - 1) * 23 + 26 + (desc.length - 1) * 21 + pad;
  const H = Math.max(...prep.map(hOf));
  return prep.map(({ f, head, desc }, i) => {
    const acc = f.estudo ? C.amber : [C.violet, C.cyan, C.blue][i % 3];
    const defs = lg('top', [[0, acc], [1, acc, 0]]) + rg('gl', acc, f.estudo ? 0.08 : 0.14, '0%', '0%', '90%') +
      `<clipPath id="cc"><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="16"/></clipPath>`;
    let s = f.estudo
      ? card(W, H, { fill: '#0C101B', stroke: C.amber, so: 0.45, dash: '5 5' })
      : card(W, H) + `<rect width="${W}" height="3" fill="url(#top)" clip-path="url(#cc)"/>`;
    s += rect(0.5, 0.5, W - 1, H - 1, { rx: 16, fill: 'url(#gl)' });
    s += rect(pad, pad, 40, 40, { rx: 11, fill: acc, fo: 0.1, stroke: acc, so: 0.35 });
    s += `<g transform="translate(${pad + 8} ${pad + 8})" stroke="${acc}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none">${FOCUS_ICONS[i % FOCUS_ICONS.length]}</g>`;
    if (f.estudo) {
      const label = 'em estudo';
      s += pill(W - pad - (monoW(label, 10.5) + 30), pad + 9, label, C.amber, { size: 10.5, dot: true }).svg;
    }
    let y = pad + 40 + 30;
    s += tx(pad, y, f.area, { f: 'm', size: 12, fill: acc });
    y += 28;
    s += lines(pad, y, head, 23, { size: 18, w: 700, fill: C.text });
    y += (head.length - 1) * 23 + 26;
    s += lines(pad, y, desc, 21, { size: 13.5, fill: C.soft });
    const alt = `${f.area}: ${f.titulo}. ${f.texto}`;
    return { file: slug(f.area), alt, svg: doc(W, H, alt, s, { defs }) };
  });
}

// ──────────────────────── cartões de projetos ────────────────────────
function chipsLayout(tags, maxW, size = 11) {
  const rows = [[]];
  let x = 0;
  for (const t of tags) {
    const w = monoW(t, size) + 18;
    if (x && x + w > maxW) { rows.push([]); x = 0; }
    rows[rows.length - 1].push({ t, x, w });
    x += w + 6;
  }
  return rows;
}

export function projectCards(featured, wip) {
  const W = 398;
  const pad = 24;
  const tw = W - 2 * pad;
  const all = [...featured.map((p) => ({ p, kind: 'featured' })), ...wip.map((p) => ({ p, kind: 'wip' }))];
  const prep = all.map(({ p, kind }) => {
    const desc = wrap(p.descricao, tw, (q) => sansW(q, 13.5));
    const chips = chipsLayout(p.tags, tw);
    return { p, kind, desc, chips };
  });
  const hOf = ({ desc, chips }) => pad + 88 + (desc.length - 1) * 21 + 26 + chips.length * 28 - 6 + pad;
  const sizes = { featured: 0, wip: 0 };
  prep.forEach((q) => { sizes[q.kind] = Math.max(sizes[q.kind], hOf(q)); });
  return prep.map(({ p, kind, desc, chips }, i) => {
    const H = sizes[kind];
    const acc = ACCENTS[i % ACCENTS.length];
    const [a, b] = p.tipo.split('·').map((t) => t.trim());
    const category = (kind === 'featured' ? p.tipo : b || a).toLowerCase();
    const defs = rg('gl', acc, 0.16, '100%', '0%', '85%');
    let s = card(W, H) + rect(0.5, 0.5, W - 1, H - 1, { rx: 16, fill: 'url(#gl)' });
    s += tx(pad, pad + 12, category, { f: 'm', size: 11, fill: acc });
    const pl = kind === 'featured' && p.url
      ? `${new URL(p.url).hostname} ↗`
      : a;
    const pc = kind === 'featured' ? acc : C.amber;
    const pw = monoW(pl, 10.5) + 18 + (kind === 'wip' ? 12 : 0);
    s += pill(W - pad - pw, pad - 3, pl, pc, { size: 10.5, dot: kind === 'wip' }).svg;
    s += tx(pad, pad + 56, p.nome, { size: 26, w: 700, fill: C.text, ls: -0.4 });
    s += lines(pad, pad + 88, desc, 21, { size: 13.5, fill: C.soft });
    const cy0 = H - pad - chips.length * 28 + 6;
    chips.forEach((row, ri) => row.forEach(({ t, x }) => { s += pill(pad + x, cy0 + ri * 28, t, acc, { size: 11 }).svg; }));
    const alt = `${p.nome} (${p.tipo}). ${p.descricao} Tecnologias: ${p.tags.join(', ')}.`;
    return { file: slug(p.nome), kind, url: p.url, alt, svg: doc(W, H, alt, s, { defs }) };
  });
}

// ──────────────────────── cartões de estudos ────────────────────────
export function studyCards(estudos) {
  const W = 398;
  const pad = 22;
  const tw = W - 2 * pad;
  const prep = Object.entries(estudos).map(([k, v]) => ({ k, v, desc: wrap(v, tw, (q) => sansW(q, 13.5)) }));
  const H = Math.max(...prep.map(({ desc }) => pad + 66 + (desc.length - 1) * 21 + pad + 2));
  return prep.map(({ k, v, desc }) => {
    let s = card(W, H, { fill: '#0C101B', stroke: C.amber, so: 0.45, dash: '5 5' });
    s += pill(pad, pad - 4, 'em estudo', C.amber, { size: 10.5, dot: true }).svg;
    s += tx(pad, pad + 44, k, { size: 18, w: 700, fill: C.text });
    s += lines(pad, pad + 68, desc, 21, { size: 13.5, fill: C.soft });
    return { file: slug(k), alt: `Em estudo: ${k}. ${v}`, svg: doc(W, H, `Em estudo: ${k}. ${v}`, s) };
  });
}

// ─────────────────────────── métricas ───────────────────────────
export function metrics(st, mobile = false) {
  const t = st.totals;
  const snap = st.source === 'snapshot';
  const scope = st.includesPrivate ? 'inclui privados' : 'repositórios públicos';
  const items = [
    { v: fmt(t.contributions), l: 'contribuições', sub: `desde ${mesAno(st.since)}`, c: C.violet },
    { v: fmt(t.longestStreak), u: t.longestStreak === 1 ? 'dia' : 'dias', l: 'maior sequência', sub: 'dias seguidos', c: C.blue },
    { v: fmt(t.commits), l: 'commits', sub: snap ? 'total no perfil' : scope, c: C.cyan },
    { v: fmt(t.pullRequests), l: 'pull requests', sub: snap ? 'total no perfil' : 'abertos', c: C.mint },
    { v: fmt(t.issues), l: 'issues', sub: snap ? 'total no perfil' : 'abertas', c: C.pink },
  ];
  const W = mobile ? 420 : 800;
  const gap = 10;
  const tileH = 118;
  const cells = mobile
    ? [{ x: 0, y: 0, w: W }, ...[0, 1, 2, 3].map((k) => ({ x: (k % 2) * ((W + gap) / 2), y: (tileH + gap) * (1 + Math.floor(k / 2)), w: (W - gap) / 2 }))]
    : items.map((_, k) => ({ x: k * ((W - gap * 4) / 5 + gap), y: 0, w: (W - gap * 4) / 5 }));
  let s = '';
  items.forEach((it, k) => {
    const { x, y, w } = cells[k];
    s += rect(x + 0.5, y + 0.5, w - 1, tileH - 1, { rx: 14, fill: C.panel, stroke: C.line });
    s += rect(x + 18, y + 18, 20, 3, { rx: 1.5, fill: it.c });
    s += tx(x + 17, y + 64, it.v, { size: 34, w: 800, fill: C.text, ls: -0.8 });
    if (it.u) s += tx(x + 18 + sansW(it.v, 34, 800) + 4, y + 64, it.u, { size: 15, w: 600, fill: C.muted });
    s += tx(x + 18, y + 88, it.l, { size: 13.5, w: 600, fill: it.c });
    s += tx(x + 18, y + 105, it.sub, { size: 11.5, fill: C.muted });
  });
  const gridH = mobile ? tileH * 3 + gap * 2 : tileH;
  const cap = snap
    ? `captura do perfil @${st.login} em ${dataBR(st.updatedAt)}`
    : `GitHub GraphQL API · atualizado em ${dataBR(st.updatedAt)}`;
  s += tx(W - 4, gridH + 22, cap, { f: 'm', size: 10.5, fill: C.faint, anchor: 'end' });
  const H = gridH + 30;
  const title = `Atividade no GitHub (${cap}): ${items.map((it) => `${it.l} ${it.v}${it.u ? ' ' + it.u : ''}`).join(', ')}.`;
  return doc(W, H, title, s);
}

// ─────────────────────────── linguagens ───────────────────────────
export function languages(st, mobile = false) {
  const W = mobile ? 420 : 800;
  const pad = 24;
  const L = st.languages;
  const withPct = L.items.every((i) => typeof i.pct === 'number');
  const method = withPct
    ? `por volume de código em repositórios próprios${st.includesPrivate ? ' · inclui privados' : ''}`
    : `ranking por commits · captura de ${dataBR(st.updatedAt)}`;
  let s = '';
  s += tx(pad, pad + 14, 'Linguagens mais usadas', { size: 15, w: 600, fill: C.text });
  let y;
  if (mobile) { s += tx(pad, pad + 34, method, { f: 'm', size: 10, fill: C.muted }); y = pad + 54; }
  else { s += tx(W - pad, pad + 13, method, { f: 'm', size: 10.5, fill: C.muted, anchor: 'end' }); y = pad + 34; }
  const iw = W - 2 * pad;
  if (withPct) {
    let bx = pad;
    s += `<clipPath id="bar"><rect x="${pad}" y="${y}" width="${iw}" height="10" rx="5"/></clipPath><g clip-path="url(#bar)">`;
    L.items.forEach((it) => { const w = (it.pct / 100) * iw; s += rect(bx, y, Math.max(w - 2, 1), 10, { fill: it.color || C.muted }); bx += w; });
    s += '</g>';
    y += 38;
    const cols = mobile ? 2 : 3;
    const colW = iw / cols;
    L.items.forEach((it, k) => {
      const cx = pad + (k % cols) * colW;
      const cy = y + Math.floor(k / cols) * 26;
      s += `<circle cx="${r(cx + 5)}" cy="${r(cy - 4.5)}" r="5" fill="${it.color || C.muted}"/>`;
      s += tx(cx + 18, cy, it.name, { size: 13.5, w: 600, fill: C.text });
      s += tx(cx + colW - 22, cy, `${it.pct.toFixed(1).replace('.', ',')}%`, { f: 'm', size: 12, fill: C.muted, anchor: 'end' });
    });
    y += Math.ceil(L.items.length / cols) * 26 - 8;
  } else {
    let cx = pad;
    let cy = y;
    L.items.forEach((it, k) => {
      const label = `${String(k + 1).padStart(2, '0')}  ${it.name}`;
      const w = monoW(label, 12) + 22;
      if (cx + w > W - pad) { cx = pad; cy += 34; }
      s += rect(cx, cy, w, 26, { rx: 8, fill: C.violet, fo: 0.08, stroke: C.line2 });
      s += tx(cx + 11, cy + 17.5, `${ts(String(k + 1).padStart(2, '0'), C.violet)}${ts('  ' + it.name, C.text)}`, { f: 'm', size: 12, raw: true, attrs: ' xml:space="preserve" style="white-space:pre"' });
      cx += w + 8;
    });
    y = cy + 26;
  }
  const H = y + pad;
  const body = card(W, H) + s;
  const title = `Linguagens mais usadas (${method}): ${L.items.map((i) => (withPct ? `${i.name} ${i.pct.toFixed(1)}%` : i.name)).join(', ')}.`;
  return doc(W, H, title, body);
}

// ──────────────────────── calendário de contribuições ────────────────────────
const LEVELS = { NONE: '#131A2A', FIRST_QUARTILE: '#2B2468', SECOND_QUARTILE: '#4B3BB3', THIRD_QUARTILE: '#7D6CF7', FOURTH_QUARTILE: '#67E8F9' };
export function calendar(st, mobile = false) {
  const W = mobile ? 420 : 800;
  const pad = 22;
  const cal = st.calendar;
  const weeks = cal ? (mobile ? cal.weeks.slice(-26) : cal.weeks) : Array.from({ length: mobile ? 26 : 53 }, () => Array.from({ length: 7 }, () => null));
  const left = pad + 30;
  const pitch = (W - pad - left) / weeks.length;
  const cell = Math.min(11, pitch - 2.5);
  const top = pad + 50;
  let s = tx(pad, pad + 14, mobile ? 'Contribuições nos últimos 6 meses' : 'Contribuições no último ano', { size: 15, w: 600, fill: C.text });
  if (cal) {
    const total = mobile ? weeks.flat().reduce((a, d) => a + (d ? d.count : 0), 0) : cal.total;
    s += tx(W - pad, pad + 14, `${ts(fmt(total), C.text, ' font-weight="700"')}${ts(' contribuições', C.muted)}`, { f: 'm', size: 12, anchor: 'end', raw: true });
  }
  let lastMonth = -1;
  let lastX = -99;
  weeks.forEach((wk, wi) => {
    const x = left + wi * pitch;
    const first = wk.find(Boolean);
    if (first) {
      const mo = +first.date.slice(5, 7) - 1;
      if (mo !== lastMonth && x - lastX > 26) { s += tx(x, top - 10, MESES[mo], { f: 'm', size: 10, fill: C.muted }); lastX = x; }
      lastMonth = mo;
    }
    wk.forEach((d, di) => {
      if (cal && !d) return;
      const wd = d ? d.weekday : di;
      s += rect(x, top + wd * pitch, cell, cell, { rx: 2.5, fill: LEVELS[d?.level] || LEVELS.NONE });
    });
  });
  [['seg', 1], ['qua', 3], ['sex', 5]].forEach(([n, i]) => { s += tx(pad, top + i * pitch + cell - 1.5, n, { f: 'm', size: 10, fill: C.muted }); });
  const gridBottom = top + 7 * pitch;
  let y = gridBottom + 18;
  const lx = W - pad - 5 * 14 - 34;
  s += tx(lx - 8, y + 9, 'menos', { f: 'm', size: 10, fill: C.muted, anchor: 'end' });
  Object.values(LEVELS).forEach((c, i) => { s += rect(lx + i * 14, y, 11, 11, { rx: 2.5, fill: c }); });
  s += tx(lx + 5 * 14 + 4, y + 9, 'mais', { f: 'm', size: 10, fill: C.muted });
  if (!cal) {
    s += rect(W / 2 - 190, top + 2.5 * pitch - 14, 380, 34, { rx: 9, fill: C.ink, stroke: C.line2 });
    s += tx(W / 2, top + 2.5 * pitch + 7, 'o calendário aparece após a primeira execução da Action', { f: 'm', size: 11, fill: C.soft, anchor: 'middle' });
  }
  const H = y + 11 + pad;
  const title = cal
    ? `Calendário de contribuições: ${fmt(cal.total)} contribuições no último ano, atualizado em ${dataBR(st.updatedAt)}.`
    : 'Calendário de contribuições: gerado pela GitHub Action na primeira execução.';
  return doc(W, H, title, card(W, H) + s);
}

// ─────────────────────────── contato ───────────────────────────
export function contact(p, st, mobile = false) {
  const W = mobile ? 420 : 800;
  const pad = mobile ? 24 : 36;
  const fs = mobile ? 15 : 17;
  const lh = mobile ? 24 : 27;
  const msg = wrap(p.contato, mobile ? W - 2 * pad : 600, (q) => sansW(q, fs));
  let s = lines(pad, pad + fs + 2, msg, lh, { size: fs, fill: C.text });
  let y = pad + fs + 2 + (msg.length - 1) * lh + 30;
  s += rect(pad, y, W - 2 * pad, 1, { fill: 'url(#div)' });
  y += 28;
  const sig = `${p.nome} · ${p.local.split('·')[0].trim()}`;
  s += tx(pad, y, sig, { size: 13, w: 600, fill: C.soft });
  const note = `README gerado por GitHub Actions · ${dataBR(st.updatedAt)}`;
  if (mobile) { y += 20; s += tx(pad, y, note, { f: 'm', size: 10, fill: C.faint }); }
  else s += tx(W - pad, y, note, { f: 'm', size: 10.5, fill: C.faint, anchor: 'end' });
  const H = y + pad - 6;
  const defs = lg('div', [[0, C.violet, 0.8], [0.5, C.blue, 0.35], [1, C.cyan, 0]]) + rg('gc', C.cyan, 0.12, '100%', '100%', '80%');
  return doc(W, H, `Contato. ${p.contato}`, card(W, H) + rect(0.5, 0.5, W - 1, H - 1, { rx: 16, fill: 'url(#gc)' }) + s, { defs });
}

// ─────────────────────────── botões de link ───────────────────────────
const ICONS = {
  github: (c) => `<path fill="${c}" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>`,
  linkedin: () => `<rect width="16" height="16" rx="3" fill="#0A66C2"/><g fill="#fff" transform="translate(1.6 1.4) scale(.8)"><circle cx="3.6" cy="3.4" r="1.7"/><rect x="2.1" y="6" width="3" height="8.4"/><path d="M7.3 6h2.9v1.2c.5-.8 1.4-1.4 2.6-1.4 2 0 3 1.3 3 3.6v5H12.9V9.9c0-1-.4-1.6-1.2-1.6-.9 0-1.4.7-1.4 1.6v4.5h-3z"/></g>`,
  portfolio: (c) => `<g stroke="${c}" stroke-width="1.4" fill="none"><circle cx="8" cy="8" r="7"/><ellipse cx="8" cy="8" rx="3" ry="7"/><path d="M1 8h14"/></g>`,
  email: (c) => `<g stroke="${c}" stroke-width="1.4" fill="none" stroke-linejoin="round"><rect x="1" y="2.5" width="14" height="11" rx="2"/><path d="M1.8 4 8 8.7 14.2 4"/></g>`,
};
export function linkButton(kind, label) {
  const fs = 13;
  const w = Math.round(16 + 16 + 10 + sansW(label, fs, 600) + 18);
  const h = 40;
  const color = { github: C.text, linkedin: C.text, portfolio: C.cyan, email: C.violet }[kind];
  const s = card(w, h, { rx: 12, stroke: C.line2 }) + `<g transform="translate(16 12)">${ICONS[kind](color)}</g>` + tx(42, 25, label, { size: fs, w: 600, fill: C.text });
  return doc(w, h, label, s);
}
