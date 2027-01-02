import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { commandOf, quickTour } from '../guide.js';
import { linesIn } from '../lines.js';
import { scenes } from '../scenes.js';
import { text } from '../text.js';
const is = (q, want) => { const c = commandOf(q); assert.equal(c ? c.id ?? c.name : null, want, q); };

test('asking to be guided starts a tour', () => {
  for (const q of ['Guide me', 'can you guide me?', 'Please guide me through your portfolio', 'guide me through this page', 'Show me around', 'Give me a tour', 'take the tour', 'Hey Fuzzy, show me everything!', 'Where should I start?', 'walk me through the projects', 'Führ mich', 'Führ mich herum', 'Zeig mir alles', 'Kannst du mich herumführen?', 'Wo soll ich anfangen?']) is(q, 'tour');
  for (const q of ['Quick tour', 'Give me the short tour', 'I only have a minute', 'I have no time', 'Kurze Tour', 'Ich habe nur eine Minute', 'guide me, I’m in a hurry']) is(q, 'quick');
});
test('asking for one thing goes to its scene', () => {
  for (const [q, id] of [['Take me to the movie project', 'movies'], ['Guide me to the fitness coach', 'coach'], ['Show me the brain tumor project', 'mri'], ['Where can I find the contact details?', 'contact'], ['explain the MRI models', 'mri'], ['show me the internships', 'work'], ['Zeig mir die Praktika', 'work'], ['Wo finde ich den Kontakt?', 'contact'], ['Bring mich zum Fitnesscoach', 'coach'], ['Geh zurück zum Anfang', 'hello']]) is(q, id);
});
test('short commands', () => { for (const [q, name] of [['stop', 'stop'], ['Stop talking!', 'stop'], ['next', 'next'], ['weiter', 'next'], ['zurück', 'back'], ['continue', 'continue'], ['mute', 'mute'], ['help', 'help'], ['I’m a recruiter', 'help'], ['What can you do?', 'help'], ['Was ist das?', 'here'], ['explain this', 'here'], ['say that again', 'repeat']]) is(q, name); });
test('questions stay questions', () => {
  for (const q of [...text.en.tries, ...text.de.tries, 'Which internships has Harshvardhan done?', 'Tell me about the fitness app', 'What does Harshvardhan study in IoT?', 'How do I contact Harshvardhan?', 'Guide me to your Python skills', 'Does Harshvardhan work well in a short project?', 'What can you do with TensorFlow?', 'Has Harshvardhan built an MRI model?', 'Welche Projekte gibt es?', 'Wie schnell lernt Harshvardhan?']) is(q, null);
});
test('the quick tour visits real scenes', () => { for (const id of quickTour) assert.ok(scenes.some(s => s.id === id), id); });
// A line without a recording is read by the visitor's device, so a changed text is no reason to stop publishing.
test('recordings exist', t => {
  for (const lang of ['en', 'de']) {
    const list = JSON.parse(fs.readFileSync(new URL(`../voice/${lang}.json`, import.meta.url)));
    for (const [file] of Object.values(list)) assert.ok(fs.statSync(new URL(`../${file}`, import.meta.url)).size > 2000, file);
    for (const line of linesIn(lang)) if (!list[line]) t.diagnostic(`No recording yet, run tools/record.py: ${line}`);
  }
});
test('the recordings are published', () => assert.match(fs.readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8'), /cp -r .*\bvoice\b.* site/));
