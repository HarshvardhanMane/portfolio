import test from 'node:test';
import assert from 'node:assert/strict';
import { Spring, lean, slowDown, throwSpeed } from '../cursor.js';

const run = (fps, ms) => { const s = new Spring(0); s.goal = 100; for (let t = 0; t < ms; t += 1000 / fps) s.step(1000 / fps); return s; };
test('the ring reaches the cursor quickly and then rests', () => {
  assert.ok(run(60, 200).value > 85); const s = run(60, 1200); assert.equal(s.value, 100); assert.ok(s.resting);
});
test('it moves the same on slow and fast screens', () => { for (const ms of [100, 200, 300]) assert.ok(Math.abs(run(30, ms).value - run(144, ms).value) < 9, ms); });
test('a long pause does not throw it off the page', () => { const s = new Spring(0); s.goal = 100; for (const ms of [5000, 400, 16, 9000]) s.step(ms); assert.ok(s.value >= 0 && s.value < 125 && Number.isFinite(s.value)); });
test('buttons lean a little, never far', () => { assert.equal(lean(100, 100), 0); assert.equal(lean(100, 110), 2); assert.equal(lean(100, 900), 7); assert.equal(lean(100, -900), -7); });
test('a throw slows down and stops', () => { let v = 0.01, n = 0; while (v && n++ < 1000) { const w = slowDown(v, 16); assert.ok(w < v); v = w; } assert.ok(n * 16 < 6000); });
test('throw speed works on fast and slow computers, and waiting is not a throw', () => {
  const drag = gap => Array.from({ length: 6 }, (_, i) => [i * gap, 0, i * gap]); // 1 pixel a ms
  for (const gap of [8, 16, 50, 150]) assert.ok(Math.abs(throwSpeed(drag(gap), 5 * gap + 10)[0] - 1) < 0.01, gap);
  assert.deepEqual(throwSpeed(drag(16), 80 + 300), [0, 0]); assert.deepEqual(throwSpeed([], 10), [0, 0]); assert.deepEqual(throwSpeed([[5, 5, 0]], 5), [0, 0]);
  assert.deepEqual(throwSpeed([[0, 0, 0], [0, 0, 1], [90, 0, 2]], 3), [0, 0]);
});
