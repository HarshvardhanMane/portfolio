import test from 'node:test';
import assert from 'node:assert/strict';
import { Commands, Hold, pose } from '../gestures.js';

// A simple 3D hand. Each finger's length is its reach past the knuckle: 1.7 is straight, 0.85 is folded.
const SHAPES = { open: [1.7, 1.8, 1.8, 1.7], one: [1.7, 0.95, 0.8, 0.9], two: [1.7, 1.9, 0.9, 0.95], three: [1.7, 1.9, 1.8, 1.1], fist: [0.85, 0.85, 0.75, 0.85], bunch: [1.22, 1.28, 1.27, 1.3] };
function hand(shape, x = 0.5, y = 0.52, size = 1) {
  const w = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 })), put = (i, px, py) => { w[i] = { x: px * size, y: -py * size, z: 0 }; };
  const wide = shape === 'bunch' || shape === 'fist' ? 0.1 : 0.6;
  [[5, -0.3], [9, 0], [13, 0.25], [17, 0.45]].forEach(([k, kx], i) => {
    const l = Math.hypot(kx, 1), ux = kx / l, uy = 1 / l, far = SHAPES[shape][i] * l; put(k, kx, 1);
    const a = Math.atan2(ux, uy) * (wide === 0.6 ? 1 : 0.25); put([8, 12, 16, 20][i], Math.sin(a) * far, Math.cos(a) * far);
  });
  put(4, shape === 'open' ? -1.1 : -0.12, shape === 'open' ? 1 : 1.05);
  const points = w.map(() => ({ x, y, z: 0 }));
  return { points, world: w };
}
const view = { w: 1000, h: 800 };
// Each step is [milliseconds, shape or null, x, y], at 30 pictures a second.
function play(...steps) {
  const c = new Commands(), log = []; let ms = 0;
  for (const [length, shape, x, y] of steps) for (let t = 0; t < length; t += 33, ms += 33) log.push({ ms, ...c.update(shape && hand(shape, x, y), ms, view) });
  return { log, last: log.at(-1), opened: log.filter(o => o.open).map(o => o.open) };
}

test('shapes are named at any distance from the webcam', () => {
  for (const size of [0.4, 1, 3]) for (const s of ['open', 'one', 'two', 'fist', 'bunch']) assert.equal(pose(hand(s, 0.5, 0.5, size).world), s);
  assert.equal(pose(hand('three').world), 'none');
});
test('one finger scrolls on, two fingers scroll back', () => {
  assert.ok(play([600, 'one']).last.speed > 0); assert.ok(play([600, 'two']).last.speed < 0);
  assert.ok(play([600, 'one'], [400, 'two']).last.speed < 0);
});
test('scrolling starts slowly and stays gentle', () => {
  const { log } = play([4000, 'one']), speeds = log.map(o => o.speed).filter(Boolean);
  assert.ok(speeds[0] < view.h * 0.16); assert.ok(Math.max(...speeds) <= view.h * 0.4 + 1);
  for (let i = 1; i < speeds.length; i++) assert.ok(speeds[i] >= speeds[i - 1]);
});
test('a fist stops scrolling in the same picture', () => {
  const { log } = play([1000, 'one'], [200, 'fist']), first = log.find(o => o.ms >= 1000 && o.pose === 'fist');
  assert.equal(first.speed, 0); assert.ok(first.ms <= 1000 + 66);
});
test('an open hand or no hand stops scrolling too', () => {
  assert.equal(play([1000, 'one'], [300, 'open']).last.speed, 0); assert.equal(play([1000, 'one'], [600, null]).last.speed, 0);
});
test('a brief unclear picture or a short loss of the hand does not interrupt scrolling', () => {
  for (const bad of ['three', null]) assert.ok(play([1000, 'one'], [120, bad], [60, 'one']).log.slice(-8).every(o => o.speed > 0));
});
test('passing through one finger while opening the hand does not scroll', () => {
  assert.ok(play([500, 'fist'], [80, 'one'], [80, 'two'], [500, 'open']).log.every(o => !o.speed));
});
test('fingertips together, then spread, opens once where the hand pointed', () => {
  const { opened } = play([900, 'open', 0.5, 0.52], [400, 'bunch', 0.5, 0.52], [500, 'open', 0.5, 0.52]);
  assert.equal(opened.length, 1); assert.ok(Math.abs(opened[0].x - 500) < 8 && Math.abs(opened[0].y - 400) < 8);
  assert.equal(play([600, 'open'], [300, 'bunch'], [120, 'three'], [400, 'open']).opened.length, 1);
});
test('nothing opens by accident', () => {
  for (const steps of [[[2000, 'open']], [[500, 'open'], [400, 'fist'], [500, 'open']], [[500, 'bunch'], [500, 'open']],
    [[800, 'one'], [300, 'fist'], [300, 'bunch'], [500, 'open']], [[800, 'two'], [300, 'bunch'], [500, 'open']], [[500, 'open'], [300, 'bunch'], [600, 'fist'], [500, 'open']], [[500, 'open'], [300, 'bunch'], [700, null], [500, 'open']]])
    assert.equal(play(...steps).opened.length, 0, JSON.stringify(steps));
});
test('the cursor is mirrored and covers the screen', () => {
  assert.ok(play([2500, 'open', 0.9, 0.5]).last.x < 5); assert.ok(play([2500, 'open', 0.1, 0.5]).last.x > 995);
});

// Holding still to open. Each step is [milliseconds, target, x, y].
function rest(...steps) {
  const h = new Hold(); let ms = 0, fired = [], most = 0;
  for (const [length, target, x, y = 100] of steps) for (let t = 0; t < length; t += 33, ms += 33) { const r = h.update(target, x, y, ms); most = Math.max(most, r.progress); if (r.fire) fired.push([target, ms]); }
  return { fired, most };
}
test('holding still opens once, and not again while the hand rests', () => {
  const { fired } = rest([100, null, 0], [5000, 'a', 200]); assert.equal(fired.length, 1); assert.equal(fired[0][0], 'a'); assert.ok(fired[0][1] > 1600 && fired[0][1] < 1900);
});
test('moving away, moving on the target or passing over it does not open', () => {
  assert.equal(rest([100, null, 0], [1200, 'a', 200], [300, null, 400], [1200, 'a', 200]).fired.length, 0);
  assert.equal(rest([100, null, 0], ...Array.from({ length: 8 }, (_, i) => [500, 'a', 200 + (i % 2) * 80])).fired.length, 0);
  assert.equal(rest([100, null, 0], [300, 'a', 200], [300, 'b', 300], [300, 'c', 400]).most, 0);
});
test('something that appears under a resting hand does not open', () => {
  assert.equal(rest([5000, 'a', 200]).fired.length, 0);
  assert.deepEqual(rest([100, null, 0], [2000, 'a', 200], [3000, 'b', 210]).fired.map(f => f[0]), ['a']);
});
test('a slightly shaky hand still opens', () => assert.equal(rest([100, null, 0], ...Array.from({ length: 70 }, (_, i) => [33, 'a', 200 + (i % 3) * 8])).fired.length, 1));
