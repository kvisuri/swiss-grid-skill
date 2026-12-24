// node --test scripts/
import test from 'node:test';
import assert from 'node:assert/strict';
import { construct, divide, divisions, rect, toCSS, verify, FORMATS } from './engine.mjs';

test('book example: 57 draft lines in 4 fields become 55', () => {
  assert.deepEqual(divide(57, 4), { raw: 13.5, field: 13, total: 55, lost: 2 });
});
test('book example: 53 lines hold 9 fields of 5 or 6 of 8', () => {
  const d = divisions(53).map((x) => `${x.rows}x${x.field}`);
  assert.ok(d.includes('9x5') && d.includes('6x8'));
});
test('book example: 59 lines divide five ways into 4+ fields of 4+ lines', () => {
  assert.deepEqual(divisions(59, 1, 4, 4).map((x) => [x.rows, x.field]), [[4, 14], [5, 11], [6, 9], [10, 5], [12, 4]]);
});
test('every field edge meets the text, across formats and divisions', () => {
  let built = 0;
  for (const format of Object.keys(FORMATS)) for (const cols of [1, 2, 3, 4, 6]) for (let rows = 1; rows <= 12; rows++) for (const gap of [1, 2]) {
    let g; try { g = construct({ format, cols, rows, gap }); } catch { continue; }
    assert.deepEqual(verify(g).off, [], `${format} ${cols}x${rows} gap ${gap}`); built++;
  }
  assert.ok(built > 800, `only ${built} built`);
});
test('half lines and overflow are refused', () => {
  assert.throws(() => construct({ gap: 0.5 }), /half lines/);
  assert.throws(() => construct({ rows: 80 }), /do not fit/);
  assert.throws(() => rect(construct(), 4, 1, 2), /leaves/);
});
test('CSS resets never outrank a single class, and phones keep their own grid', () => {
  assert.doesNotMatch(toCSS(construct()), /\.raster :is\(/);
  assert.doesNotMatch(toCSS(construct({ format: 'phone', cols: 4, rows: 10 })), /@media/);
  assert.match(toCSS(construct({ format: 'desktop' })), /max-width: 640px/);
});
test('a near miss says how much margin buys the division', () => {
  const near = construct({ width: 1080, height: 1528, cols: 7, rows: 13, size: 24, lead: 28, margin: { top: 56, right: 56, bottom: 56, left: 56 } });
  const px = Number(/take (\d+) px/.exec(near.notes.join(' '))[1]);
  const fixed = construct({ width: 1080, height: 1528, cols: 7, rows: 13, size: 24, lead: 28, margin: { top: 56, right: 56, bottom: 56 - px, left: 56 } });
  assert.equal(fixed.lost, 0);
});
