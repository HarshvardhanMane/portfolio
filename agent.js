// The agent's logic, free of page and model code so that it can be tested in Node.
import { facts, projects, skills } from './knowledge.js';
import { factsDe, toEnglish } from './german.js';
import { absentTerms } from './fit.js';

const STOP = new Set(('a an and any are as at be been by can could did do does for from give has have he her him his how i in is it its me my of on or she show so ' +
  'some tell than that the their them there they this to us was what when where which who why will with would you your about harshvardhan harshvardhans mane ' +
  'know knows done used use uses using please candidate person good get much many include').split(' '));

export const words = text => (text.toLowerCase().replace(/[’']s\b/g, '').replace(/c\/?c?\+\+/g, 'cpp').match(/[a-z0-9]+/g) || [])
  .filter(w => !STOP.has(w))
  .map(w => (w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(?<!s)s$/, '') : w));

const docs = facts.map(f => ({ body: words(f.text), extra: new Set(words(`${f.title} ${f.also} ${f.topic}`)) }));
const avg = docs.reduce((n, d) => n + d.body.length, 0) / docs.length;
const df = {};
for (const d of docs) for (const w of new Set([...d.body, ...d.extra])) df[w] = (df[w] || 0) + 1;

// BM25 over the fact's text, plus a bonus for its title and alternative words.
export function keywordScores(question) {
  const q = [...new Set(words(question))];
  return docs.map(d => q.reduce((sum, w) => {
    if (!df[w]) return sum;
    const idf = Math.log(1 + (docs.length - df[w] + 0.5) / (df[w] + 0.5));
    const tf = d.body.filter(x => x === w).length;
    return sum + idf * ((tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * d.body.length / avg)) + (d.extra.has(w) ? 0.8 : 0));
  }, 0));
}

const cosine = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0);

// Returns the best facts, or [] when nothing is close enough to answer from.
// With embeddings, both rankings are blended; without them, keywords decide alone.
export function search(question, vectors, queryVector, limit = 4) {
  const key = keywordScores(question);
  const top = Math.max(...key);
  const ranked = facts.map((fact, i) => {
    const sim = vectors ? cosine(vectors[i], queryVector) : 0;
    return { fact, key: key[i], sim, score: vectors ? sim + 0.35 * (top ? key[i] / top : 0) : key[i] };
  }).sort((a, b) => b.score - a.score);
  const best = ranked[0];
  if (vectors ? best.sim < 0.38 && best.key < 2.5 : best.key < 1) return [];
  return ranked.filter(r => r.score >= best.score * (vectors ? 0.6 : 0.45) && (r.key > 0 || r.sim > 0.3)).slice(0, limit);
}

const string = (description, values) => ({ type: 'object', properties: { value: { type: 'string', description, enum: values } }, required: ['value'] });
export const tools = [
  { name: 'open_project', description: 'Scroll to one project when the user asks to see or open it.', parameters: string('Project id', projects.map(p => p.id)) },
  { name: 'show_skills', description: 'Highlight one group of skills when the user asks to see skills.', parameters: string('Skill group', Object.keys(skills)) },
  { name: 'set_theme', description: 'Switch the page to dark or light colors when the user asks for it.', parameters: string('Theme', ['dark', 'light']) },
  { name: 'take_apart', description: 'Take the 3D device apart when the user asks to see inside it.', parameters: { type: 'object', properties: {} } },
  { name: 'show_contact', description: 'Scroll to the contact section when the user wants to get in touch.', parameters: { type: 'object', properties: {} } },
];

// Reads a call such as [open_project(value="mri")]. Anything that isn't a known
// tool with an allowed value is dropped, so the model can't trigger other actions.
export function parseToolCall(output) {
  const m = output.match(/(\w+)\(([^)]*)\)/);
  const tool = m && tools.find(t => t.name === m[1]);
  if (!tool) return null;
  const allowed = tool.parameters.properties.value?.enum;
  if (!allowed) return { name: tool.name };
  const value = m[2].match(/["']([^"']+)["']/)?.[1];
  return allowed.includes(value) ? { name: tool.name, value } : null;
}

// Clear commands don't need a model. This also covers visitors who never load one.
export function ruleToolCall(question) {
  const q = question.toLowerCase();
  const theme = q.match(/\b(dark|light)\b.*\b(mode|theme|colou?rs?)\b/);
  if (theme) return { name: 'set_theme', value: theme[1] };
  if (/\b(take|pull) (it|(the|this) (device|camera)) apart\b|\b(disassemble|explode)\b/.test(q)) return { name: 'take_apart' };
  if (/\b(contact|e-?mail|hire|reach|get in touch|linkedin)\b/.test(q)) return { name: 'show_contact' };
  if (!/\b(show|open|see|go to|view|take me)\b/.test(q)) return null;
  const project = [['coach', /coach|fitness|exercise|workout/], ['mri', /mri|tumou?r|alzheimer|brain/], ['movies', /movie|recommend/], ['leave', /leave/], ['agent', /agent|chatbot|assistant/]].find(([, r]) => r.test(q));
  if (project) return { name: 'open_project', value: project[0] };
  const group = [['IoT and networking', /iot|network|protocol/], ['Data', /data/], ['Programming', /programming|coding/], ['AI and machine learning', /\bai\b|machine learning|\bml\b/], ['Tools', /tools/]].find(([, r]) => r.test(q));
  return group && /skill|tools/.test(q) ? { name: 'show_skills', value: group[0] } : null;
}

export const NO_ANSWER_DE = 'Das steht nicht im Lebenslauf. Frag gern nach Projekten, Praktika, Skills oder Studium, oder schreib Harshvardhan auf LinkedIn.';
export const NO_ANSWER = 'The resume doesn’t cover that. Try asking about projects, internships, skills or studies, or message Harshvardhan on LinkedIn.';

export const quote = (hits, lang) => hits.slice(0, 2).map(h => (lang === 'de' && factsDe[h.fact.id]) || h.fact.text).join(' ');

export const answerMessages = (question, hits) => [
  { role: 'system', content: 'You answer recruiters’ questions about Harshvardhan Mane. Use only the facts given. Answer in one to three short sentences. Refer to Harshvardhan by name, never as "he" or "she". If the facts do not answer the question, say so.' },
  { role: 'user', content: `Facts:\n${hits.map(h => `- ${h.fact.text}`).join('\n')}\n\nQuestion: ${question}` },
];
export const toolMessages = question => [
  { role: 'system', content: 'Call a tool only if the user asks to see, open or go to something on the page, or to make contact. Otherwise reply: none.' },
  { role: 'user', content: question },
];

const vocabulary = new Set([...Object.keys(df), ...words(`${JSON.stringify(projects)} ${JSON.stringify(skills)}`)]);

// Finds something the visitor asks about that the resume never mentions, such as an
// employer or a tool. Small models tend to say yes to these, so they never see them.
export function findMissing(question) {
  const unknown = w => words(w).length > 0 && words(w).every(x => !vocabulary.has(x));
  const names = question.match(/(?<=\S\s+)[A-Z][\w+#.-]*/g) || [];
  const name = names.map(n => n.replace(/[.-]+$/, '')).find(unknown);
  if (name) return name;
  const about = question.match(/\b(?:experienced? (?:with|in|at)|work(?:ed|s|ing)? (?:with|at|for|in|on)|knows?|used?|speaks?|familiar with|skill(?:s|ed)? (?:in|with))\s+([^?.!,]+)/i);
  return about && unknown(about[1]) ? about[1].trim() : null;
}
export const missingAnswer = (term, hits, lang) => {
  const near = hits.find(h => h.key > 0);
  if (lang === 'de') return `„${term}“ steht nicht im Lebenslauf.${near ? ` Am ehesten passt: ${quote([near], 'de')}` : ''}`;
  return `I couldn’t find “${term}” in the resume.${near ? ` The closest match: ${near.fact.text}` : ''}`;
};

// Decides whether the model's answer may be shown. It must take its numbers, names and
// most of its words from the sources, and must not give its own yes/no verdict.
export function isGrounded(answer, hits) {
  const text = answer.replace(/’/g, "'").trim();
  if (!text || /^(yes|no)\b/i.test(text) || /\b(he|she|his|her|him)\b/i.test(text)) return false;
  const source = hits.map(h => `${h.fact.text} ${h.fact.title}`).join(' ').replace(/’/g, "'").toLowerCase();
  const numbers = text.match(/\d+(?:\.\d+)?/g) || [];
  if (!numbers.every(n => new RegExp(`(?<![\\d.])${n.replace('.', '\\.')}(?!\\d)`).test(source))) return false;
  const known = new Set([...words(source), ...hits.flatMap(h => words(h.fact.also))]);
  const names = text.match(/(?<=\S\s+)[A-Z][\w+-]*/g) || [];
  if (!names.every(n => words(n).every(w => known.has(w)))) return false;
  const used = words(text);
  return used.filter(w => known.has(w)).length >= used.length * 0.7;
}

// German questions are turned into English keywords, then searched the same way.
// German capitalizes every noun, so only a fixed list of terms can be reported as missing.
export function askInGerman(question) {
  const english = toEnglish(question);
  return { english, call: ruleToolCall(english), missing: absentTerms(question)[0] ?? null };
}
