import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { scenes, sceneOf, stay, pokes } from '../scenes.js';
import { facts, projects } from '../knowledge.js';
import { text } from '../text.js';
const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('every scene has a place in the page, a German version and a time in the tour', () => {
  for (const s of scenes) { assert.ok(page.includes(`<section id="${s.id}"`), s.id); const de = text.de.scenes[s.id]; assert.equal(de.length - 1, s.says.length, s.id); assert.ok(stay[s.id] > 4000); }
  const total = Object.values(stay).reduce((a, b) => a + b, 0); assert.ok(total > 55e3 && total < 90e3, total); assert.equal(text.de.pokes.length, pokes.length);
});
test('every fact and project leads to a scene', () => {
  for (const f of facts) assert.ok(scenes.some(s => s.id === sceneOf[f.at]), f.at); for (const p of projects) assert.ok(sceneOf[p.id], p.id);
});
test('all text in the page is translated', () => {
  for (const [, k] of page.matchAll(/data-(?:i|label)="([^"]+)"/g)) assert.ok(text.de[k], k);
  for (const k of Object.keys(text.en)) if (!['writing', 'failedCheck', 'quoting', 'starting', 'loading', 'retry', 'smart', 'searchOnly', 'loadFailed', 'knock'].includes(k)) assert.ok(text.de[k], k);
});
test('Fuzzy counts his facts correctly', () => assert.ok(scenes.find(s => s.id === 'agent').says[0].includes(String(facts.length))));
test('no private details in the page', () => assert.ok(!/gmail|\+49|\b\d{5}\b/i.test(page.replace(/maxlength="\d+"/g, '') + JSON.stringify(text))));
