import test from 'node:test';
import assert from 'node:assert/strict';
import { Tour, stops, ease } from '../tour.js';
import { text } from '../text.js';
import { projects } from '../knowledge.js';

test('plays every stop once, in order, then ends', () => {
  const t = new Tour([100, 200, 100]), seen = [0]; t.playing = true; let end = 0;
  for (let i = 0; i < 100; i++) { const r = t.tick(16); if (r === 'stop') seen.push(t.i); if (r === 'end') end++; }
  assert.deepEqual(seen, [0, 1, 2]); assert.equal(end, 1); assert.ok(t.ended && !t.playing); assert.deepEqual(t.bars, [1, 1, 1]);
});
test('pausing stops the clock, and a voice can hold a stop', () => {
  const t = new Tour([100, 100]); assert.equal(t.tick(500), null); assert.equal(t.at, 0);
  t.playing = true; assert.equal(t.tick(500, true), null); assert.equal(t.i, 0); assert.equal(t.tick(1), 'stop');
});
test('going back and forward stays inside the tour', () => {
  const t = new Tour([100, 100]); t.go(-3); assert.equal(t.i, 0); t.go(9); assert.equal(t.i, 1); t.playing = true; t.tick(100); assert.ok(t.ended); t.go(0); assert.ok(!t.ended);
});
test('the tour is about a minute, has a caption for every stop and shows every project', () => {
  const s = new Tour(stops.map(x => x[1])).total / 1000; assert.ok(s > 55 && s < 70, s);
  for (const l of ['en', 'de']) { assert.equal(text[l].tour.length, stops.length); for (const [i, c] of text[l].tour.entries()) assert.ok(c.split(' ').length / (stops[i][1] / 1000) < 4.2, `too long to read in time: ${c}`); }
  for (const p of projects) assert.ok(stops.some(x => x[0] === p.id), p.id);
});
test('easing starts and ends at rest', () => { assert.equal(ease(0), 0); assert.equal(ease(1), 1); assert.equal(ease(0.5), 0.5); });
