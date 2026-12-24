#!/usr/bin/env node
// Usage: node grid.mjs --format a4 --cols 4 --rows 5 --size 10 --lead 12 --out ./raster
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { FORMATS, construct, divisions, toCSS, toReact, toSVG, verify } from './engine.mjs';

const num = ['width', 'height', 'cols', 'rows', 'gap', 'size', 'lead', 'gutter', 'cap', 'display-cap'];
const text = ['format', 'unit', 'margin', 'out', 'layout', 'compare', 'divide'];
const HELP = `swiss-grid: construct a modular grid from the line of text up

  --format   ${Object.keys(FORMATS).join(' ')}
  --width --height --unit pt|px     custom format instead of --format
  --cols --rows                     fields across and down (4, 5)
  --size --lead                     text size and line height (10/12 pt, 16/24 px)
  --gap                             empty lines between fields (1)
  --gutter --margin t,r,b,l         in the grid's unit; default is counted in lines
  --cap --display-cap               cap height / size of the text and headline faces (0.72)
  --layout items.json               also draw a sketch with these items placed
  --compare 2x4,4x5,4x8             print candidates side by side, write nothing
  --divide 59                       list the exact divisions of a line count
  --out dir                         write raster.css, Raster.tsx, raster.svg, raster.json
  --json                            print the full construction`;

try {
  const { values: v } = parseArgs({ options: { ...Object.fromEntries([...num, ...text].map((k) => [k, { type: 'string' }])), json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } });
  if (v.help) { console.log(HELP); process.exit(0); }
  const spec = {};
  for (const k of num) if (v[k] !== undefined) { spec[k] = Number(v[k]); if (Number.isNaN(spec[k])) throw new Error(`--${k} must be a number, got "${v[k]}".`); }
  if (spec['display-cap']) spec.displayCap = spec['display-cap'];
  if (v.format) spec.format = v.format.toLowerCase();
  if (v.unit) { if (!['pt', 'px'].includes(v.unit)) throw new Error('--unit must be pt or px.'); spec.unit = v.unit; }
  if (v.margin) {
    const m = v.margin.split(',').map(Number);
    if (m.length !== 4 || m.some(Number.isNaN)) throw new Error('--margin takes four numbers: top,right,bottom,left.');
    spec.margin = { top: m[0], right: m[1], bottom: m[2], left: m[3] };
  }

  if (v.divide) {
    const L = Number(v.divide);
    if (!Number.isInteger(L) || L < 1) throw new Error('--divide takes a whole number of lines.');
    const all = divisions(L, spec.gap ?? 1);
    console.log(all.length ? all.map((d) => `${d.rows} fields of ${d.field} lines`).join('\n') : `${L} lines has no exact division.`);
    process.exit(0);
  }
  if (v.compare) {
    for (const pair of v.compare.split(',')) {
      const m = /^(\d+)x(\d+)$/.exec(pair.trim());
      if (!m) throw new Error('--compare takes pairs such as 2x4,4x5.');
      const g = construct({ ...spec, cols: +m[1], rows: +m[2] });
      const good = g.spans.filter((s) => s.verdict === 'good').map((s) => s.span);
      console.log(`${pair.trim().padEnd(6)} ${String(g.fields).padStart(3)} fields   ${g.working.padEnd(22)} ${g.lost} cut   text on ${good.length ? `span ${good.join(' or ')}` : 'no span'}`);
    }
    process.exit(0);
  }

  const g = construct(spec), check = verify(g);
  if (!check.ok) throw new Error(`Construction failed its own check: ${check.off.join(', ')}`);
  if (v.json) console.log(JSON.stringify(g, null, 2));
  else {
    const u = g.unit, f = (x) => Math.round(x * 100) / 100;
    console.log(`${f(g.width)} × ${f(g.height)} ${u}, text ${g.size}/${g.lead}
draft    ${g.draft} lines, ${g.lost} cut
column   ${g.working}
field    ${f(g.field.width)} × ${f(g.field.height)} ${u}, ${g.field.lines} lines
margins  top ${f(g.margin.top)}  right ${f(g.margin.right)}  bottom ${f(g.margin.bottom)}  left ${f(g.margin.left)}
words    ${g.spans.map((s) => `span ${s.span}: ${s.words} (${s.verdict})`).join(', ')}
type     ${g.scale.map((s) => `${s.role} ${s.size}/${s.lead}`).join(', ')}
headline ${g.headline.size}/${g.headline.lead}, one line per row, capitals as tall as the field
check    ${check.checked} edges, 0 off the raster${g.notes.map((t) => `\nnote     ${t}`).join('')}`);
  }
  if (v.out) {
    mkdirSync(v.out, { recursive: true });
    const w = (name, body) => writeFileSync(join(v.out, name), body);
    w('raster.css', toCSS(g)); w('Raster.tsx', toReact(g)); w('raster.svg', toSVG(g, { dims: true })); w('raster.json', JSON.stringify(g, null, 2));
    if (v.layout) w('sketch.svg', toSVG(g, { items: JSON.parse(readFileSync(v.layout, 'utf8')), baselines: false }));
    if (!v.json) console.log(`wrote    ${v.out}`);
  }
} catch (e) { console.error(`swiss-grid: ${e.message}`); process.exit(1); }
