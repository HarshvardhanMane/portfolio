import test from 'node:test';
import assert from 'node:assert/strict';
import { connect, ease } from '../space.js';
import { scenes } from '../scenes.js';

test('neurons join their nearest neighbors, each pair once', () => {
  const line = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [9, 0, 0]], pairs = connect(line, 1); assert.deepEqual(pairs, [[0, 1], [1, 2], [2, 3]]);
  const many = Array.from({ length: 60 }, (_, i) => [Math.sin(i * 9) * 9, Math.cos(i * 5) * 5, Math.sin(i * 3) * 3]), all = connect(many); assert.equal(new Set(all.map(String)).size, all.length); for (let i = 0; i < 60; i++) assert.ok(all.some(p => p.includes(i)), i);
});
test('flights start and land at rest, without jumps', () => { assert.equal(ease(0), 0); assert.equal(ease(1), 1); assert.ok(ease(0.02) < 0.001 && ease(0.98) > 0.999); for (let v = 0; v < 1; v += 0.01) assert.ok(ease(v + 0.01) >= ease(v)); });
test('white text stays readable: every sky starts from a very dark color', () => {
  const light = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (const s of scenes) { assert.ok(1.05 / (light(s.sky[0]) + 0.05) > 15, s.id); assert.ok(1.05 / (light(s.sky[1]) * 0.5 + 0.05) > 4.5, s.id); }
});
