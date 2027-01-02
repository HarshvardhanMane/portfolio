import test from 'node:test';
import assert from 'node:assert/strict';
import { Spring, Foot, faces, hands, stories, poseAt, exercise, gestures, gesturesFor, flights, antics } from '../motion.js';
import { scenes } from '../scenes.js';
import { linesIn } from '../lines.js';

test('springs go a little too far, then settle, at any frame rate', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 20]) { const s = new Spring(0, 3, 0.5); let top = 0; for (let t = 0; t < 2.5; t += dt) top = Math.max(top, s.to(1, dt)); assert.ok(top > 1.05 && top < 1.35, top); assert.ok(Math.abs(s.value - 1) < 0.01); }
  const hard = new Spring(0, 5, 0.3); for (let i = 0; i < 200; i++) hard.to(i % 2 ? 9 : -9, 0.05); assert.ok(Math.abs(hard.value) < 40);
});
test('a broken number never gets stuck in a spring', () => { const s = new Spring(1); s.to(NaN, 0.02); s.to(Infinity, 0.02); s.to(1, 0.02); assert.equal(s.value, 1); });
test('every scene has a story made of known faces and hands', () => {
  for (const s of scenes) assert.ok(stories[s.act], s.act); for (const a of antics) assert.ok(stories[a].free, a);
  const check = (p, name) => { if (!p) return; if (p.face) assert.ok(faces[p.face], `${name}: ${p.face}`); for (const k of ['hA', 'hB', 'hand', 'otherHand', 'hands']) if (p[k]) assert.ok(hands[p[k]], `${name}: ${p[k]}`); for (const v of Object.values(p).flat()) if (typeof v === 'number') assert.ok(Number.isFinite(v), name); };
  for (const [name, s] of Object.entries(stories)) { for (let t = 0; t < 40; t += 0.1) check(poseAt(name, t).pose, name); if (s.keys) { assert.equal(s.keys[0][0], 0, name); for (let i = 1; i < s.keys.length; i++) assert.ok(s.keys[i][0] > s.keys[i - 1][0], name); if (!s.once) assert.ok(s.length > s.keys.at(-1)[0], name); } }
  for (const d of [-1, 1]) { for (const [n, g] of Object.entries(gestures)) check(g(d), n); for (const [n, f] of Object.entries(flights)) for (let k = 0; k <= 1; k += 0.05) check(f(k, d), n); }
});
test('flights start and end upright', () => { for (const [n, f] of Object.entries(flights)) for (const k of [0, 1]) for (const d of [-1, 1]) for (const a of ['x', 'y', 'z']) assert.ok(Math.abs(Math.sin((f(k, d)[a] ?? 0) / 2)) < 0.02, `${n} ${a} ${k}`); });
test('squats are counted once each, also across the rest', () => { let last = 0; for (let t = 0; t < 60; t += 0.02) { const e = exercise(t); assert.ok(e.count === last || e.count === last + 1, t); last = e.count; assert.ok(e.bend >= 0 && e.bend <= 1); } assert.ok(last >= 15); });
test('feet stay planted until he moves, and take turns', () => {
  const a = new Foot(-0.5, 0), b = new Foot(0.5, 0); let steps = 0, was = false; for (let i = 0; i < 20; i++) { a.update(-0.45, 0, 0, 0.02, b); b.update(0.55, 0, 0, 0.02, a); } assert.equal(a.x, -0.5);
  for (let i = 0; i < 200; i++) { const x = Math.min(1, i * 0.02); a.update(x - 0.5, 0, 0, 0.02, b); b.update(x + 0.5, 0, 0, 0.02, a); assert.ok(!(a.moving && b.moving)); if (a.moving && !was) steps++; was = a.moving; } assert.ok(steps >= 2); assert.ok(Math.abs(a.x - 0.5) < 0.2 && Math.abs(b.x - 1.5) < 0.2);
});
test('gestures fit the words', () => {
  const names = q => gesturesFor(q).map(g => g.name); assert.deepEqual(names('I couldn’t find that in the resume.'), ['shrug']); assert.ok(names('Harshvardhan has done two internships.').includes('two')); assert.ok(names('Der LinkedIn-Knopf ist gleich hier.').includes('here')); assert.deepEqual(names('Harshvardhan programs in Python.'), []);
  for (const lang of ['en', 'de']) { const all = linesIn(lang).flatMap(l => gesturesFor(l)); assert.ok(all.length > 12, lang); for (const g of all) assert.ok(gestures[g.name], g.name); }
});
