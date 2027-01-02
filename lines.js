// Every fixed line that Fuzzy can say aloud. tools/record.py turns them into the files in voice/.
import { scenes, pokes } from './scenes.js';
import { text } from './text.js';
import { facts } from './knowledge.js';
import { factsDe } from './german.js';
import { NO_ANSWER, NO_ANSWER_DE } from './agent.js';

const keys = ['empty', 'eating', 'bland', 'handNothing', 'handPaused', 'tourQuick', 'tourDemo', 'tourExample', 'tourEnd', 'help', 'okay', 'matchGreat', 'matchFine', 'notFound', 'closest'];
export function linesIn(lang) {
  const de = lang === 'de', t = text[lang];
  return [...new Set([...scenes.flatMap(s => (de ? [...t.scenes[s.id].slice(1), ...t.guides[s.id]] : [...s.says, ...s.guide])), ...(de ? t.pokes : pokes), ...keys.map(k => t[k]), ...facts.map(f => (de ? factsDe[f.id] : f.text)), de ? NO_ANSWER_DE : NO_ANSWER])];
}
