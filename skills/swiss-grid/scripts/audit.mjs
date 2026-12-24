#!/usr/bin/env node
// Measure how well a rendered page keeps to a raster. Needs Playwright.
// Usage: node audit.mjs page.html --lead 24 [--viewport 1440x900] [--raster raster.json] [--shot out.png] [--overlay out.png] [--list]
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve, join } from 'node:path';
import { parseArgs } from 'node:util';
import { construct, toSVG } from './engine.mjs';

let chromium;
for (const base of [import.meta.url, pathToFileURL(join(process.cwd(), 'x.js')).href]) try { ({ chromium } = createRequire(base)('playwright')); break; } catch {}
if (!chromium) { console.error('swiss-grid: the audit needs Playwright (npm i -D playwright && npx playwright install chromium).'); process.exit(1); }

const { values: v, positionals: [page] } = parseArgs({ allowPositionals: true, options: {
  lead: { type: 'string' }, viewport: { type: 'string', default: '1440x900' }, raster: { type: 'string' }, shot: { type: 'string' }, overlay: { type: 'string' }, scale: { type: 'string', default: '1' }, list: { type: 'boolean' } } });
if (!page) { console.error('swiss-grid: give the page to audit.'); process.exit(1); }
const g = v.raster ? JSON.parse(readFileSync(v.raster, 'utf8')) : null;
const lead = Number(v.lead ?? g?.lead ?? 24);
const [width, height] = v.viewport.split('x').map(Number);

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: Number(v.scale) });
await p.goto(/^https?:/.test(page) ? page : pathToFileURL(resolve(page)).href, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(300);
const found = await p.evaluate((lead) => {
  const cx = document.createElement('canvas').getContext('2d'), out = [], caps = {};
  // text-box gives the true cap height; canvas metrics are rounded.
  const capOf = (s) => {
    const key = `${s.fontFamily.split(',')[0].replace(/["']/g, '')} ${s.fontWeight}`;
    if (!caps[key]) { const d = document.createElement('div'); d.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${s.fontStyle} ${s.fontWeight} 1000px/1 ${s.fontFamily};text-box:trim-both cap alphabetic`; d.textContent = 'H'; document.body.append(d); caps[key] = Math.round(d.getBoundingClientRect().height) / 1000; d.remove(); }
    return caps[key];
  };
  const seen = (e) => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0; };
  const W = innerWidth, H = innerHeight, grounds = new Map(), all = [...document.body.querySelectorAll('*')];
  for (const e of all) {
    if (!seen(e) || e.parentElement.closest('svg, [data-pic]')) continue;
    const box = e.getBoundingClientRect(), s = getComputedStyle(e), cls = e.getAttribute('class');
    const name = e.tagName.toLowerCase() + (cls ? '.' + cls.split(' ')[0] : '');
    const edges = { left: box.left, right: box.right, top: box.top, foot: box.bottom };
    if (/^(img|video|svg|canvas)$/i.test(e.tagName) || e.dataset.pic !== undefined) {
      if (box.width >= 48 && box.height >= 48) out.push({ kind: 'picture', name, ...edges, bleed: box.top <= 1 || box.bottom >= H - 1 });
      continue;
    }
    const solid = !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor) || (parseFloat(s.borderTopWidth) && parseFloat(s.borderLeftWidth));
    if (solid && box.width >= 48 && box.height >= 24 && !(box.width >= W - 1 && box.height >= H - 1)) { const o = { kind: 'ground', name, ...edges, bleed: box.top <= 1 || box.bottom >= H - 1 }; grounds.set(e, o); out.push(o); }
    const t = [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim());
    if (!t.length || s.display === 'inline') continue;
    const r = document.createRange();
    r.setStart(t[0], t[0].data.search(/\S/)); r.setEnd(t.at(-1), t.at(-1).data.trimEnd().length);
    const q = [...r.getClientRects()].filter((k) => k.width > 1);
    if (!q.length) continue;
    cx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const a = cx.measureText('H').fontBoundingBoxAscent, size = parseFloat(s.fontSize);
    // The nearest card or button. Its text may be inset as long as the ground itself keeps the raster.
    let c = e; while (c && !grounds.has(c)) c = c.parentElement;
    const card = c && grounds.get(c).foot - grounds.get(c).top <= 8 * lead ? grounds.get(c) : null;
    out.push({ kind: 'text', name, text: t[0].data.trim().slice(0, 28), size, card: card && out.indexOf(card), left: s.textAlign === 'center' || s.textAlign === 'right' ? Math.min(...q.map((k) => k.left)) : box.left + parseFloat(s.paddingLeft),
      right: Math.max(...q.map((k) => k.right)), inkLeft: Math.min(...q.map((k) => k.left)), top: q[0].top + a - capOf(s) * size, foot: q.at(-1).top + a });
  }
  return { out, caps, over: [document.documentElement.scrollWidth, document.documentElement.scrollHeight] };
}, lead);

// A block meets the raster if its top sits on a cap line, its foot on a baseline (1 px tolerance),
// or it runs off the page. Text on a card counts if the card does.
const cap = g ? g.size * g.cap : lead * 0.48;
const dist = (x) => { const m = ((x % lead) + lead) % lead; return Math.min(m, lead - m); };
const edge = (o, ph) => o.bleed || dist(o.top - ph) <= 1 || dist(o.foot - ph - cap) <= 1;
const meets = (o, ph) => edge(o, ph) || (o.card !== null && o.card !== undefined && edge(found.out[o.card], ph));
let phase = g ? g.margin.top : 0, best = -1;
if (!g) for (let ph = 0; ph < lead; ph += 0.5) { const k = found.out.filter((o) => meets(o, ph)).length; if (k > best) { best = k; phase = ph; } }
const on = found.out.filter((o) => meets(o, phase));
const lefts = [];
for (const x of found.out.filter((o) => !(o.bleed && o.left <= 1)).map((o) => o.left).sort((a, c) => a - c)) if (!lefts.length || x - lefts.at(-1) > 2) lefts.push(x);
const texts = found.out.filter((o) => o.kind === 'text'), hits = [];
texts.forEach((a, i) => texts.slice(i + 1).forEach((c) => { if (Math.min(a.right, c.right) - Math.max(a.inkLeft, c.inkLeft) > 2 && Math.min(a.foot, c.foot) - Math.max(a.top, c.top) > 2) hits.push(`"${a.text}" over "${c.text}"`); }));
const columns = g ? Array.from({ length: g.cols }, (_, i) => g.margin.left + i * (g.field.width + g.gutter)) : null;
console.log(JSON.stringify({ blocks: found.out.length, leftEdges: lefts.length, ...(columns && { edgesOnColumns: lefts.filter((x) => columns.some((c) => Math.abs(c - x) <= 2)).length }), onRaster: on.length, share: Math.round((100 * on.length) / found.out.length),
  typeSizes: new Set(texts.map((o) => o.size)).size, collisions: hits.length, lead, phase, capHeights: found.caps, page: found.over, overflows: found.over[0] > width || found.over[1] > height }));
for (const h of hits) if (v.list) console.log(`collision  ${h}`);
if (v.list) for (const o of found.out.filter((o) => !meets(o, phase))) console.log(`off  ${o.kind} ${o.name} "${o.text ?? ''}" left ${o.left.toFixed(1)}, ${((((o.top - phase) % lead) + lead) % lead).toFixed(1)} below a cap line`);
if (v.shot) await p.screenshot({ path: v.shot });
if (v.overlay && g) {
  await p.evaluate((svg) => { const d = document.createElement('div'); d.innerHTML = svg; d.style.cssText = 'position:absolute;inset:0;z-index:99999;pointer-events:none'; document.body.append(d); d.firstChild.style.cssText = 'display:block;width:100%'; }, toSVG(g, { page: false }));
  await p.screenshot({ path: v.overlay });
}
await b.close();
