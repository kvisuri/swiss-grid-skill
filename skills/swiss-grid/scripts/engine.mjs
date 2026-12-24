// swiss-grid engine: constructs a modular grid from the line of text up.
// Pure functions, no dependencies. The CLI and the case study page both run this file.
// All lengths are in one unit per grid: 'pt' for print, 'px' for screens.

export const MM = 72 / 25.4;
export const FORMATS = {
  a3: [297 * MM, 420 * MM, 'pt'], a4: [210 * MM, 297 * MM, 'pt'], a5: [148 * MM, 210 * MM, 'pt'],
  a6: [105 * MM, 148 * MM, 'pt'], letter: [612, 792, 'pt'],
  square: [1080, 1080, 'px'], story: [1080, 1920, 'px'], slide: [1920, 1080, 'px'],
  desktop: [1440, 900, 'px'], tablet: [834, 1112, 'px'], phone: [390, 844, 'px'],
};

const r2 = (n) => Math.round(n * 100) / 100;

/** Lines lost when `lines` is cut into `rows` equal fields with `gap` empty lines between. */
export function divide(lines, rows, gap = 1) {
  const raw = (lines - (rows - 1) * gap) / rows;
  const field = Math.floor(raw);
  const total = rows * field + (rows - 1) * gap;
  return { raw, field, total, lost: lines - total };
}

/** Every way to cut `lines` into equal fields with nothing left over. */
export function divisions(lines, gap = 1, minRows = 2, minField = 2) {
  const out = [];
  for (let rows = minRows; rows <= lines; rows++) {
    const d = divide(lines, rows, gap);
    if (d.field < minField) break;
    if (d.lost === 0) out.push({ rows, field: d.field });
  }
  return out;
}

/** Type sizes whose leading returns to the text baseline after a whole number of lines. */
export function typeScale(size, lead) {
  const want = size * (size >= 14 ? 0.8 : 0.7);
  const [n, d] = [[1, 2], [2, 3], [3, 4], [1, 1]].find(([a, b]) => (lead * a) / b >= want * 1.1);
  const scale = [
    { role: 'caption', size: r2(Math.round(want * 2) / 2), lead: r2((lead * n) / d), meets: `${d} caption lines = ${n} text lines` },
    { role: 'text', size, lead, meets: 'the unit' },
  ];
  for (const [role, k, tight] of [['subtitle', 2, 1.2], ['title', 3, 1.12], ['display', 6, 1.05]])
    scale.push({ role, size: Math.round((lead * k) / tight), lead: lead * k, meets: `1 ${role} line = ${k} text lines` });
  return scale;
}

export function construct(spec = {}) {
  const f = FORMATS[spec.format ?? 'a4'];
  if (!f && !(spec.width && spec.height)) throw new Error(`Unknown format "${spec.format}". Use one of ${Object.keys(FORMATS).join(', ')}, or give width and height.`);
  const width = spec.width ?? f[0], height = spec.height ?? f[1];
  const unit = spec.unit ?? (spec.width ? 'px' : f[2]);
  const size = spec.size ?? (unit === 'pt' ? 10 : 16);
  const lead = spec.lead ?? (unit === 'pt' ? r2(size * 1.2) : Math.round(size * 1.5));
  const cols = spec.cols ?? 4, rows = spec.rows ?? 5, gap = spec.gap ?? 1;
  const cap = spec.cap ?? 0.72;
  for (const [k, v, min] of [['cols', cols, 1], ['rows', rows, 1], ['gap', gap, 1]])
    if (!Number.isInteger(v) || v < min) throw new Error(`${k} must be a whole number of at least ${min}: half lines put neighbouring columns out of step.`);
  if (!(size > 0 && lead > 0 && width > 0 && height > 0)) throw new Error('Width, height, size and lead must be above zero.');
  const gutter = spec.gutter ?? gap * lead;
  // Margins count in lines. Print is asymmetric (inner < top < outer < bottom); a screen has no spine.
  const wish = spec.margin ?? (unit === 'pt' ? { top: 3 * lead, right: 4 * lead, bottom: 6 * lead, left: 2 * lead }
    : { top: 3 * lead, right: Math.min(3 * lead, r2(width * 0.06)), bottom: 3 * lead, left: Math.min(3 * lead, r2(width * 0.06)) });

  // 1. Draft: how many whole lines does the page hold?
  const capH = size * cap;
  const draft = Math.floor((height - wish.top - wish.bottom - capH) / lead + 1e-9) + 1;
  // 2. Correct: cut the draft so every field holds a whole number of lines.
  const d = divide(draft, rows, gap);
  if (d.field < 1) throw new Error(`${rows} rows do not fit: the page holds ${Math.max(0, draft)} lines and ${(rows - 1) * gap} of them would be empty.`);
  const lines = d.total;
  // 3. Fields run from the cap line of their first text line to the baseline of their last.
  const fieldH = capH + (d.field - 1) * lead, pitch = (d.field + gap) * lead;
  const depth = capH + (lines - 1) * lead;
  const fieldW = (width - wish.left - wish.right - (cols - 1) * gutter) / cols;
  if (fieldW <= size) throw new Error(`${cols} columns do not fit: each would be narrower than one character.`);
  const margin = { ...wish, bottom: height - wish.top - depth };

  // About 6 characters a word with its space, at half an em each.
  const spans = Array.from({ length: cols }, (_, i) => {
    const w = (i + 1) * fieldW + i * gutter, words = w / (size * 3);
    return { span: i + 1, width: r2(w), words: r2(words), verdict: words < 5 ? 'too short' : words < 7 ? 'short' : words <= 10 ? 'good' : words <= 13 ? 'long' : 'too long' };
  });
  const notes = [];
  if (d.field < 3) notes.push(`Fields are ${d.field} line${d.field > 1 ? 's' : ''} deep. Fine for a calendar or table; a picture needs ${Math.ceil(5 / (d.field + gap))} rows or more.`);
  if (!spans.some((s) => s.verdict === 'good')) notes.push('No column span gives 7 to 10 words a line. Change the type size, margins or column count.');
  if (lead / size < 1.1) notes.push('Leading is tight for running text.');
  if (lead / size > 1.7) notes.push('Leading is loose: the eye may lose the next line.');
  if (d.lost > 1) {
    // A division is often missed by a line or two. Say what it would take.
    const slack = height - wish.top - wish.bottom - capH - (draft - 1) * lead;
    const more = [1, 2, 3].find((k) => divide(draft + k, rows, gap).lost === 0);
    notes.push(`${d.lost} draft lines went to the bottom margin.${more ? ` ${more} more would give ${rows} × ${divide(draft + more, rows, gap).field} + ${(rows - 1) * gap} = ${draft + more}: take ${Math.ceil(more * lead - slack)} ${unit} off the top and bottom margins.` : ''}`);
  }
  if (Math.min(margin.top, margin.left, margin.right) < 8 * (unit === 'pt' ? 1 : 0)) notes.push('A margin is under 3 mm. Trimming can cut into it.');
  return {
    unit, width, height, size, lead, cap, cols, rows, gap, gutter, margin,
    draft, lines, lost: d.lost, field: { lines: d.field, width: fieldW, height: fieldH }, rowGap: pitch - fieldH, pitch, depth,
    fields: cols * rows, headline: { size: r2(fieldH / (spec.displayCap ?? cap)), lead: r2(pitch) }, spans, scale: typeScale(size, lead), exact: divisions(lines, gap, 2, 3), notes,
    working: `${rows} × ${d.field} + ${(rows - 1) * gap} = ${lines} lines`,
  };
}

/** Rectangle of a placed element; col and row count from 1. */
export function rect(g, col, row, w = 1, h = 1) {
  if (col < 1 || row < 1 || col + w - 1 > g.cols || row + h - 1 > g.rows) throw new Error(`Field ${col},${row} spanning ${w}×${h} leaves the ${g.cols}×${g.rows} grid.`);
  return { x: g.margin.left + (col - 1) * (g.field.width + g.gutter), y: g.margin.top + (row - 1) * g.pitch,
    width: w * g.field.width + (w - 1) * g.gutter, height: (h - 1) * g.pitch + g.field.height };
}

/** Prove it: every field edge must sit on a cap line or a baseline of the text column. */
export function verify(g) {
  const off = [], cap = g.size * g.cap;
  const near = (v) => Math.abs(v - Math.round(v)) < 1e-6;
  for (let r = 1; r <= g.rows; r++) {
    const b = rect(g, 1, r), top = (b.y - g.margin.top) / g.lead, foot = (b.y + b.height - g.margin.top - cap) / g.lead;
    if (!near(top)) off.push(`row ${r} top`);
    if (!near(foot)) off.push(`row ${r} foot`);
  }
  const right = rect(g, g.cols, 1);
  if (Math.abs(right.x + right.width + g.margin.right - g.width) > 1e-6) off.push('right margin');
  const last = rect(g, 1, g.rows);
  if (Math.abs(last.y + last.height + g.margin.bottom - g.height) > 1e-6) off.push('bottom margin');
  return { ok: off.length === 0, checked: g.rows * 2 + 2, off };
}

const n = (v) => String(Math.round(v * 1000) / 1000);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function toCSS(g) {
  const u = g.unit, m = g.margin, narrow = Math.max(1, Math.floor(g.cols / 2));
  const cap = g.scale[0];
  return `/* swiss-grid: ${g.fields} fields, ${g.cols} × ${g.rows}. ${g.working}. */
${u === 'pt' ? `@page { size: ${n(g.width)}pt ${n(g.height)}pt; margin: 0; }\n` : ''}.raster {
  --lead: ${n(g.lead)}${u};
  --cap: ${n(g.size * g.cap)}${u}; /* cap height of the text */
  --field: ${n(g.field.height)}${u}; /* cap line of line 1 to baseline of line ${g.field.lines} */
  --row-gap: ${n(g.rowGap)}${u};
  --gutter: ${n(g.gutter)}${u};
  box-sizing: border-box;
  display: grid;
  ${u === 'pt' ? `width: ${n(g.width)}pt;\n  height: ${n(g.height)}pt;` : `width: 100%;\n  max-width: ${n(g.width)}px;`}
  padding: ${n(m.top)}${u} ${n(m.right)}${u} ${n(m.bottom)}${u} ${n(m.left)}${u};
  grid-template-columns: repeat(${g.cols}, minmax(0, 1fr));
  grid-template-rows: repeat(${g.rows}, var(--field));
  grid-auto-rows: var(--field);
  gap: var(--row-gap) var(--gutter);
  font-size: ${n(g.size)}${u};
  line-height: var(--lead);
}
.raster > * {
  grid-column: var(--col, auto) / span var(--w, 1);
  grid-row: var(--row, auto) / span var(--h, 1);
  min-width: 0;
  margin: calc(var(--line, 0) * var(--lead)) 0 0; /* --line: start this many lines below the field top */
  text-box: trim-both cap alphabetic; /* first line touches the field top, last stands on its foot */
}
/* Text of any size whose first baseline should share a line with its neighbours. */
.raster > .stand { margin-block-start: calc(var(--line, 0) * var(--lead) + var(--cap) - 1cap); }
/* A ground (card, band, session) that is --lines deep, from a cap line to a baseline. */
.raster > .ground { align-self: start; height: calc(var(--cap) + (var(--lines) - 1) * var(--lead)); text-box: normal; }
/* A list of links or controls, each two lines tall. */
.raster > .controls { text-box: normal; margin-block-start: calc(var(--line, 0) * var(--lead) + var(--cap) / 2 - var(--lead)); line-height: calc(var(--lead) * 2); }
/* A headline with one line in each row, capitals as tall as the field. */
.raster > .headline { font-size: ${n(g.headline.size)}${u}; line-height: calc(var(--field) + var(--row-gap)); }
:where(.raster) :where(p, h1, h2, h3, ul, ol, figure) { margin: 0; font-size: inherit; font-weight: inherit; }
:where(.raster > img, .raster > video, .raster > svg, .raster > figure > img) { display: block; width: 100%; height: 100%; object-fit: cover; }
${g.scale.filter((s) => s.role !== 'text').map((s) => `.raster .${s.role} { font-size: ${n(s.size)}${u}; line-height: ${s.role === 'caption' ? `calc(var(--lead) * ${n(s.lead / g.lead)})` : `calc(var(--lead) * ${s.lead / g.lead})`}; } /* ${s.meets} */`).join('\n')}
${u === 'px' && g.width > 640 && narrow < g.cols ? `
@media (max-width: 640px) {
  .raster { grid-template-columns: repeat(${narrow}, minmax(0, 1fr)); grid-template-rows: none; }
  .raster > * { grid-column: auto / span min(var(--w, 1), ${narrow}); grid-row: auto / span var(--h, 1); }
}
` : ''}`;
}

const union = (k) => Array.from({ length: k }, (_, i) => i + 1).join(' | ');
export function toReact(g) {
  return `import type { CSSProperties, ReactNode } from 'react';
import './raster.css';

type Col = ${union(g.cols)};
type Row = ${g.unit === 'px' ? 'number' : union(g.rows)};

export function Raster({ children }: { children: ReactNode }) {
  return <div className="raster">{children}</div>;
}

interface FieldProps {
  col?: Col;
  row?: Row;
  /** Width in fields */
  w?: Col;
  /** Height in fields. One field holds ${g.field.lines} lines. */
  h?: Row;
  /** Start this many lines below the field top */
  line?: number;
  /** Depth of a ground, in lines */
  lines?: number;
  kind?: 'stand' | 'ground' | 'controls' | 'headline' | 'title' | 'subtitle' | 'display' | 'caption';
  children: ReactNode;
}

export function Field({ col, row, w = 1, h = 1, line, lines, kind, children }: FieldProps) {
  const style = { '--col': col, '--row': row, '--w': w, '--h': h, '--line': line, '--lines': lines } as CSSProperties;
  return <div className={kind} style={style}>{children}</div>;
}
`;
}

/**
 * Draw the grid, or a small sketch when items are given.
 * item: { kind: 'pic'|'block'|'text'|'title'|'caption', col, row, w, h, art?, fill?, label?, lines? }
 */
export function toSVG(g, { items = [], fields = true, baselines = true, page = true, dims = false, id = 'r', colors = {} } = {}) {
  const c = { paper: '#ffffff', ink: '#111111', line: '#f42a0c', accent: '#f42a0c', mid: '#8a8a8a', ...colors };
  const s = Math.max(g.width, g.height) / 1000, out = [], cap = g.size * g.cap;
  if (page) out.push(`<rect width="${n(g.width)}" height="${n(g.height)}" fill="${c.paper}"/>`);
  if (baselines) {
    let d = '';
    for (let i = 0; i < g.lines; i++) d += `M${n(g.margin.left)} ${n(g.margin.top + cap + i * g.lead)}H${n(g.width - g.margin.right)}`;
    out.push(`<path d="${d}" stroke="${c.line}" stroke-width="${n(s * 0.5)}" opacity=".45"/>`);
  }
  items.forEach((it, i) => {
    const b = rect(g, it.col, it.row, it.w, it.h), R = (x, y, w, h, f, o = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}"${o}/>`;
    if (it.kind === 'block') out.push(R(b.x, b.y, b.width, b.height, c[it.fill ?? 'accent'] ?? it.fill));
    if (it.kind === 'pic') {
      const k = `${id}-${i}`, w = b.width, h = b.height, m = Math.min(w, h), bg = c[it.fill ?? 'mid'], fg = it.fill === 'ink' ? c.paper : c.ink;
      let a = '';
      if (it.art === 'sun') a = `<circle cx="${n(b.x + w * 0.62)}" cy="${n(b.y + h * 0.5)}" r="${n(m * 0.36)}" fill="${fg}"/>`;
      else if (it.art === 'arcs') for (let q = 5; q > 0; q--) a += `<circle cx="${n(b.x)}" cy="${n(b.y + h)}" r="${n((Math.max(w, h) * q) / 5)}" fill="${q % 2 ? fg : bg}"/>`;
      else if (it.art === 'stairs') for (let q = 0; q < 6; q++) a += R(b.x + (w * q) / 6, b.y + h - (h * (q + 1)) / 7, w / 6 + 0.2, (h * (q + 1)) / 7, fg);
      else if (it.art === 'slant') for (let q = -4; q < 9; q++) a += `<path d="M${n(b.x + (w * q) / 5)} ${n(b.y + h)}l${n(w * 0.8)} ${n(-h)}h${n(w / 10)}l${n(-w * 0.8)} ${n(h)}z" fill="${fg}"/>`;
      else if (it.art === 'half') a = `<path d="M${n(b.x)} ${n(b.y + h / 2)}a${n(w / 2)} ${n(w / 2)} 0 0 1 ${n(w)} 0z" fill="${fg}"/><path d="M${n(b.x)} ${n(b.y + h / 2)}h${n(w)}v${n(h / 2)}h${n(-w)}z" fill="${c.accent}"/>`;
      out.push(`<clipPath id="${k}">${R(b.x, b.y, w, h, '#000')}</clipPath><g clip-path="url(#${k})">${R(b.x, b.y, w, h, bg)}${a}</g>`);
    }
    if (it.kind === 'text' || it.kind === 'caption') {
      const sc = it.kind === 'caption' ? g.scale[0] : g.scale[1], total = Math.floor((b.height - sc.size * g.cap) / sc.lead + 1e-6) + 1, xh = sc.size * 0.52;
      const count = Math.min(total, it.lines ?? total);
      let d = '';
      for (let q = 0; q < count; q++) {
        const y = b.y + sc.size * g.cap + q * sc.lead, end = q === count - 1 ? 0.45 : 0.86 + 0.14 * Math.abs(Math.sin((q + 1) * 12.9898 + i * 7.1));
        d += `M${n(b.x)} ${n(y - xh / 2)}h${n(b.width * end)}`;
      }
      out.push(`<path d="${d}" stroke="${c.ink}" stroke-width="${n(xh)}" opacity="${it.kind === 'caption' ? 0.55 : 0.8}"/>`);
    }
    if (it.kind === 'title') {
      const k = it.k ?? 3, lead = g.lead * k, size = lead / 1.08;
      String(it.label ?? 'Title').split('\n').forEach((t, q) => out.push(`<text x="${n(b.x - size * 0.05)}" y="${n(b.y + size * g.cap + q * lead)}" font-size="${n(size)}" font-weight="700" letter-spacing="${n(-size * 0.03)}" font-family="'Inter Tight',Helvetica,Arial,sans-serif" fill="${c[it.fill ?? 'ink']}">${esc(t)}</text>`));
    }
  });
  if (fields) {
    let d = '';
    for (let y = 1; y <= g.rows; y++) for (let x = 1; x <= g.cols; x++) { const b = rect(g, x, y); d += `M${n(b.x)} ${n(b.y)}h${n(b.width)}v${n(b.height)}h${n(-b.width)}z`; }
    out.push(`<path d="${d}" fill="none" stroke="${c.line}" stroke-width="${n(s)}"/>`);
  }
  if (dims) {
    const b = rect(g, 1, 1), t = (x, y, v) => `<text x="${n(x)}" y="${n(y)}" font-size="${n(s * 14)}" font-family="Helvetica,Arial,sans-serif" fill="${c.line}">${v}</text>`;
    out.push(t(b.x + s * 6, b.y + s * 18, `${r2(b.width)} × ${r2(b.height)} ${g.unit}`), t(b.x + s * 6, b.y + s * 36, `${g.field.lines} lines`));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(g.width)} ${n(g.height)}">${out.join('')}</svg>`;
}
