import test from 'node:test';
import assert from 'node:assert/strict';
import { search, parseToolCall, ruleToolCall, isGrounded, findMissing } from '../agent.js';
import { facts, projects, topics, jobs, education } from '../knowledge.js';
import { askInGerman } from '../agent.js';
import { factsDe, factTitlesDe, projectsDe, jobsDe, educationDe } from '../german.js';
import { compare, exampleAd } from '../fit.js';

// Question -> facts of which at least one must be ranked in the first two.
const cases = [
  ['Which internships has Harshvardhan done?', ['softron-models', 'threestar-face']],
  ['What work experience does Harshvardhan have?', ['softron-models', 'threestar-face']],
  ['What computer vision work has Harshvardhan done?', ['threestar-face', 'threestar-pipeline', 'mri', 'coach']],
  ['How accurate was the brain tumor model?', ['mri']],
  ['Tell me about the fitness app', ['coach']],
  ['Which IoT protocols?', ['iot-protocols']],
  ['What does Harshvardhan study in IoT?', ['iot-courses', 'master']],
  ['Does Harshvardhan speak German?', ['spoken']],
  ['Which languages does Harshvardhan speak?', ['spoken']],
  ['Which programming languages?', ['programming']],
  ['Does he know C++?', ['programming']],
  ['Has he used SQL databases?', ['databases', 'programming']],
  ['Tell me about the movie recommender', ['movies']],
  ['What degree does Harshvardhan have?', ['btech', 'master']],
  ['What does Harshvardhan know about generative AI?', ['genai', 'cert-genai']],
  ['How does this agent work?', ['agent']],
  ['How can I contact Harshvardhan?', ['contact']],
  ['What machine learning experience does Harshvardhan have?', ['softron-models', 'softron-auto', 'softron-data']],
  ['Any web development projects?', ['leave']],
  ['Experience with Grafana or Tableau?', ['dashboards']],
];
for (const [q, want] of cases) test(`search: ${q}`, () => {
  const got = search(q).slice(0, 2).map(h => h.fact.id);
  assert.ok(got.some(id => want.includes(id)), `got ${got}`);
});

for (const q of ['What is the capital of France?', 'What is his salary expectation?', 'Is he married?', 'asdf qwer', ''])
  test(`no answer: ${q || '(empty)'}`, () => assert.equal(search(q).length, 0));

test('tool calls: only known tools and values pass', () => {
  assert.deepEqual(parseToolCall('[open_project(value="mri")]'), { name: 'open_project', value: 'mri' });
  assert.deepEqual(parseToolCall('[show_contact()]'), { name: 'show_contact' });
  assert.equal(parseToolCall('[open_project(value="secret")]'), null);
  assert.equal(parseToolCall('[delete_all()]'), null);
  assert.equal(parseToolCall('none'), null);
});
test('rules: commands act, questions do not', () => {
  assert.deepEqual(ruleToolCall('Show me the MRI project'), { name: 'open_project', value: 'mri' });
  assert.deepEqual(ruleToolCall('Open the fitness coach'), { name: 'open_project', value: 'coach' });
  assert.deepEqual(ruleToolCall('How can I hire Harshvardhan?'), { name: 'show_contact' });
  assert.deepEqual(ruleToolCall('Switch to dark mode'), { name: 'set_theme', value: 'dark' });
  assert.deepEqual(ruleToolCall('Take the camera apart'), { name: 'take_apart' });
  assert.equal(ruleToolCall('How accurate was the MRI model?'), null);
});
test('grounding rejects inventions, verdicts and guessed pronouns', () => {
  const hits = search('How accurate was the MRI model?');
  assert.ok(isGrounded('Harshvardhan’s models reached over 93% accuracy.', hits));
  for (const bad of ['The models reached 99% accuracy.', 'The models reached 3% accuracy.', 'Harshvardhan built them at Google.',
    'Yes, the models reached 93% accuracy.', 'He built deep learning models.', 'Harshvardhan is knowledgeable across various exciting domains.', ''])
    assert.ok(!isGrounded(bad, hits), bad);
});
// The model answered yes to the first two before this check existed.
for (const [q, term] of [['Has Harshvardhan worked at Google?', 'Google'], ['Does Harshvardhan have experience with Kubernetes?', 'Kubernetes'],
  ['Does Harshvardhan speak French?', 'French'], ['has harshvardhan worked with kubernetes?', 'kubernetes'], ['Does he know Java?', 'Java']])
  test(`missing: ${q}`, () => assert.equal(findMissing(q), term));
for (const q of [...cases.map(c => c[0]), 'Has Harshvardhan worked with cameras?', 'What AI and ML skills are there?'])
  test(`not missing: ${q}`, () => assert.equal(findMissing(q), null));
test('data: ids are unique, topics exist, no private details', () => {
  assert.equal(new Set(facts.map(f => f.id)).size, facts.length);
  for (const f of facts) assert.ok(topics[f.topic], f.id);
  assert.ok(!/\S@\S+\.\w|\+?\d[\d ]{8,}|\b\d{5}\b/.test(JSON.stringify({ facts, projects }))); // emails, phone numbers, postcodes
});

for (const [q, want] of [['Welche Praktika hat Harshvardhan gemacht?', ['softron-models', 'threestar-face']], ['Wie genau war das MRT-Modell?', ['mri']], ['Welche Sprachen spricht Harshvardhan?', ['spoken']],
  ['Welche Programmiersprachen?', ['programming']], ['Was hast du studiert?', ['master', 'btech']], ['Welche IoT-Protokolle?', ['iot-protocols']], ['Erzähl mir vom Fitnesscoach', ['coach']], ['Welche Datenbanken?', ['databases']]])
  test(`German: ${q}`, () => { const got = search(askInGerman(q).english).slice(0, 2).map(h => h.fact.id); assert.ok(got.some(id => want.includes(id)), `got ${got}`); });
test('German: commands and missing terms', () => {
  assert.deepEqual(askInGerman('Zeig mir das MRT-Projekt').call, { name: 'open_project', value: 'mri' });
  assert.deepEqual(askInGerman('Nimm die Kamera auseinander').call, { name: 'take_apart' });
  assert.deepEqual(askInGerman('Wechsel in den dunklen Modus').call, { name: 'set_theme', value: 'dark' });
  assert.equal(askInGerman('Kannst du Kubernetes?').missing, 'Kubernetes');
  assert.equal(search(askInGerman('Wie ist das Wetter in Paris?').english).length, 0);
});
test('German: every entry is translated', () => {
  for (const f of facts) assert.ok(factsDe[f.id] && factTitlesDe[f.id], f.id);
  for (const [list, de] of [[projects, projectsDe], [jobs, jobsDe], [education, educationDe]]) for (const x of list) assert.ok(de[x.id]?.title ?? de[x.id]?.role, x.id);
});
test('job ad: finds skills and names the gaps', () => {
  for (const ad of Object.values(exampleAd)) {
    const { found, missing } = compare(ad), names = found.map(f => f.name);
    for (const n of ['Python', 'OpenCV', 'MQTT', 'Grafana', 'Git', 'English', 'German', 'Computer vision']) assert.ok(names.includes(n), n);
    assert.deepEqual(missing.map(m => m.name).sort(), ['Docker', 'PyTorch']);
  }
  assert.equal(compare('We sell shoes and need a friendly driver.').total, 0);
  const names = t => compare(t).found.map(f => f.name);
  assert.ok(!names('Join our R&D team').includes('R')); assert.ok(names('Python, R and SQL').includes('R'));
  assert.deepEqual(compare('JavaScript').missing, []); assert.ok(!names('Sales for the German market').includes('German'));
});
