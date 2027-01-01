import test from 'node:test';
import assert from 'node:assert/strict';
import { Gestures, pinchGap, fingerOut } from '../gestures.js';

// A simple hand: wrist at the bottom, palm 0.2 high. gap is the pinch gap, x and y where the fingers meet.
function hand(x, y, gap, { size = 1, fist = false } = {}) {
  const at = (dx, dy) => ({ x: x + (dx * size) / (4 / 3), y: y + dy * size, z: 0 }), p = Array.from({ length: 21 }, () => at(0, 0));
  p[0] = at(0, 0.34); p[9] = at(0, 0.14); p[5] = at(-0.05, 0.14); p[17] = at(0.09, 0.17);
  p[4] = at(-gap * 0.1, 0); p[8] = at(gap * 0.1, 0);
  const world = p.map(q => ({ ...q })); if (fist) world[8] = { ...p[5], y: p[5].y + 0.05 * size };
  return { points: p, world, aspect: 4 / 3 };
}
const view = { w: 1000, h: 800 };
// Each step is [milliseconds, hand or null]. Runs at 30 pictures a second between steps.
function play(steps, g = new Gestures()) {
  const all = []; let ms = 0, out;
  for (const [length, make] of steps) for (let t = 0; t < length; t += 33, ms += 33) { out = g.update(make(t / length), ms, view); all.push(...out.events); }
  return { events: all, types: all.map(e => e.type), out };
}
const open = (x, y) => () => hand(x, y, 1), shut = (x, y) => () => hand(x, y, 0.1);
const sum = l => l.filter(e => e.type === 'scroll').reduce((n, e) => n + e.dy, 0);

test('pinch gap does not depend on distance from the webcam', () => {
  for (const size of [0.5, 1, 1.8]) { assert.ok(Math.abs(pinchGap(hand(0.5, 0.4, 0.2, { size }).points) - 0.2) < 0.01); }
  assert.ok(fingerOut(hand(0.5, 0.4, 0.1).world)); assert.ok(!fingerOut(hand(0.5, 0.4, 0.1, { fist: true }).world));
});
test('moving an open hand or making a fist does nothing', () => {
  assert.deepEqual(play([[1500, t => hand(0.3 + t * 0.4, 0.3 + t * 0.2, 1)], [600, () => hand(0.6, 0.5, 0.1, { fist: true })]]).events, []);
});
test('the cursor is mirrored and covers the screen', () => {
  assert.ok(play([[1500, open(0.85, 0.44)]]).out.x < 5); assert.ok(play([[1500, open(0.15, 0.44)]]).out.x > 995);
  const { x, y } = play([[1500, open(0.5, 0.44)]]).out; assert.ok(Math.abs(x - 500) < 5 && Math.abs(y - 400) < 5);
});
test('a quick pinch taps once, where the hand was pointing', () => {
  const { types, events } = play([[600, open(0.5, 0.44)], [200, shut(0.5, 0.45)], [200, open(0.5, 0.44)]]);
  assert.deepEqual(types, ['press', 'tap']); assert.ok(Math.abs(events[1].x - 500) < 6 && Math.abs(events[1].y - 400) < 6);
});
test('a shaky gap between the limits does not tap twice', () => {
  let n = 0; const shaky = () => hand(0.5, 0.44, n++ % 2 ? 0.28 : 0.4);
  assert.deepEqual(play([[300, open(0.5, 0.44)], [500, shaky], [200, open(0.5, 0.44)]]).types, ['press', 'tap']);
});
test('a long still pinch is not a tap', () => assert.deepEqual(play([[300, open(0.5, 0.44)], [1300, shut(0.5, 0.44)], [200, open(0.5, 0.44)]]).types, ['press']));
test('pinch and move up scrolls down, as on a phone, and ends with a flick', () => {
  const up = play([[300, open(0.5, 0.6)], [600, t => hand(0.5, 0.6 - t * 0.3, 0.1)], [100, open(0.5, 0.3)]]);
  assert.ok(sum(up.events) > 350, sum(up.events)); assert.ok(up.events.at(-1).type === 'flick' && up.events.at(-1).speed > 0.3); assert.ok(!up.types.includes('tap'));
  assert.ok(sum(play([[300, open(0.5, 0.3)], [600, t => hand(0.5, 0.3 + t * 0.3, 0.1)], [100, open(0.5, 0.6)]]).events) < -350);
});
test('stopping before letting go does not flick far', () => {
  const end = play([[300, open(0.5, 0.6)], [500, t => hand(0.5, 0.6 - t * 0.3, 0.1)], [500, shut(0.5, 0.3)], [100, open(0.5, 0.3)]]).events.at(-1);
  assert.equal(end.type, 'flick'); assert.ok(Math.abs(end.speed) < 0.05);
});
test('sideways swipes change section and never scroll', () => {
  const left = play([[300, open(0.35, 0.44)], [500, t => hand(0.35 + t * 0.3, 0.44, 0.1)], [100, open(0.65, 0.44)]]);
  assert.deepEqual(left.types, ['press', 'swipe']); assert.equal(left.events[1].step, 1);
  assert.equal(play([[300, open(0.65, 0.44)], [500, t => hand(0.65 - t * 0.3, 0.44, 0.1)], [100, open(0.35, 0.44)]]).events[1].step, -1);
});
test('losing the hand for a moment keeps the pinch; longer cancels it without a tap', () => {
  assert.deepEqual(play([[300, open(0.5, 0.44)], [150, shut(0.5, 0.44)], [150, () => null], [100, shut(0.5, 0.44)], [100, open(0.5, 0.44)]]).types, ['press', 'tap']);
  const gone = play([[300, open(0.5, 0.44)], [150, shut(0.5, 0.44)], [600, () => null]]); assert.deepEqual(gone.types, ['press']); assert.ok(gone.out.lost);
});
