import { profile, topics, projects, jobs, skills, education, certificates, languages, facts } from './knowledge.js';
import { search, tools, parseToolCall, ruleToolCall, quote, answerMessages, toolMessages, isGrounded, findMissing, missingAnswer, NO_ANSWER } from './agent.js';

const $ = id => document.getElementById(id);
const slug = s => 'skill-' + s.toLowerCase().replace(/\W+/g, '-');

// ---------- Page content ----------
const steps = [
  ['Search', 'Your question is matched against short facts from the resume, by keyword and by meaning.'],
  ['Act', 'A small language model can call one of three tools to move around the page. Invalid calls are ignored.'],
  ['Write', 'The model answers using only the facts that were found.'],
  ['Check', 'An answer that strays from those facts is replaced by the resume’s own words.'],
];
$('project-list').innerHTML = projects.map(p => `<article id="${p.id}"><h3>${p.title}</h3><p class="when">${p.when}</p><p>${p.text}</p><p class="tags">${p.tags.join(', ')}</p>
  ${p.link ? `<a href="${p.link}">${p.linkText}</a>` : ''}${p.id === 'agent' ? `<ol>${steps.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>` : ''}</article>`).join('');
$('job-list').innerHTML = jobs.map(j => `<article id="${j.id}"><h3>${j.role}</h3><p>${j.org}</p><p class="when">${j.when}</p><ul>${j.points.map(p => `<li>${p}</li>`).join('')}</ul></article>`).join('');
$('skill-list').innerHTML = Object.entries(skills).map(([g, s]) => `<div id="${slug(g)}"><h3>${g}</h3><p>${s.join(', ')}</p></div>`).join('');
$('education-list').innerHTML = education.map(e => `<article id="${e.id}"><h3>${e.title}</h3><p>${e.org}</p><p class="when">${e.when}</p><p>${e.text}</p></article>`).join('');
const rows = list => list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
$('certificates').querySelector('dl').innerHTML = rows(certificates);
$('languages').querySelector('dl').innerHTML = rows(languages);
$('linkedin').href = profile.linkedin; $('huggingface').href = profile.huggingface;

// ---------- Map: one circle per topic, one dot per fact ----------
const place = {};
$('map').innerHTML = Object.entries(topics).map(([key, t]) => {
  const mine = facts.filter(f => f.topic === key);
  const dots = mine.map((f, i) => {
    const a = (i / mine.length) * Math.PI * 2 - Math.PI / 2 + 0.3;
    place[f.id] = [t.x + Math.cos(a) * t.r * 0.7, t.y + Math.sin(a) * t.r * 0.7];
    return `<circle class="dot" id="dot-${f.id}" cx="${place[f.id][0]}" cy="${place[f.id][1]}" r="9"><title>${f.title}</title></circle>`;
  }).join('');
  const [first, ...rest] = t.label.split(' ');
  return `<g class="topic" data-ask="${t.ask}" role="button" tabindex="0" aria-label="Ask about ${t.label}">
    <circle cx="${t.x}" cy="${t.y + 13}" r="${t.r}" fill="#132c9b"/><circle class="disc" cx="${t.x}" cy="${t.y}" r="${t.r}" fill="#3f60ea"/>
    <text x="${t.x}" y="${t.y - 2}">${first}<tspan x="${t.x}" dy="24">${rest.join(' ')}</tspan></text>${dots}</g>`;
}).join('') + '<g id="lit" pointer-events="none"></g>';

function light(hits) {
  document.querySelectorAll('.dot.on').forEach(d => d.classList.remove('on'));
  if (!hits.length) { $('lit').innerHTML = ''; return; }
  const points = hits.map(h => place[h.fact.id]);
  hits.forEach(h => $(`dot-${h.fact.id}`).classList.add('on'));
  // The label sits on the top rim of the best fact's circle, clear of topic names.
  const t = topics[hits[0].fact.topic], y = Math.max(t.y - t.r, 20);
  $('lit').innerHTML = `<polyline class="thread" points="${t.x},${y} ${points.map(p => p.join()).join(' ')}"/><g class="tag"><rect y="${y - 17}" height="34" rx="8"/><text text-anchor="middle" x="${t.x}" y="${y + 6}"></text></g>`;
  const text = $('lit').querySelector('text'), rect = $('lit').querySelector('rect');
  text.textContent = hits[0].fact.title;
  const w = text.getComputedTextLength() + 26;
  rect.setAttribute('width', w); rect.setAttribute('x', t.x - w / 2);
}

// ---------- Models, loaded only when the visitor asks ----------
let worker, vectors, ready = false, writes = false, nextId = 0;
const waiting = new Map();
function failAll(message) { for (const w of waiting.values()) w.no(Error(message)); waiting.clear(); }
function run(job, data = {}) {
  return new Promise((ok, no) => { const id = ++nextId; waiting.set(id, { ok, no }); worker.postMessage({ ...data, job, id }); });
}
function startWorker() {
  worker = new Worker('worker.js', { type: 'module' });
  worker.onerror = e => { e.preventDefault(); failAll('worker failed'); };
  worker.onmessage = ({ data: m }) => {
    if (m.type === 'progress') { $('status').textContent = `Downloading the AI model: ${Math.round(m.bytes / 1e6)} MB`; return; }
    const w = waiting.get(m.id);
    if (!w) return;
    waiting.delete(m.id);
    m.type === 'done' ? w.ok(m.result) : w.no(Error(m.message));
  };
}
$('load').onclick = async () => {
  $('load').disabled = true; $('status').textContent = 'Starting the download';
  try {
    startWorker();
    ({ writes } = await run('load'));
    vectors = await run('embed', { texts: facts.map(f => `${f.title}. ${f.text}`) });
    ready = true; $('load').hidden = true;
    $('status').textContent = writes
      ? 'The AI model is running on your device. It can make mistakes, so each answer lists its sources.'
      : 'This browser can’t run the writing model, so AI search finds the best facts and quotes them. For written answers, try a recent version of Chrome or Edge on a computer.';
  } catch (e) {
    console.error(e); worker?.terminate(); waiting.clear();
    $('load').disabled = false; $('load').textContent = 'Try again';
    $('status').textContent = 'The AI model couldn’t load on this device or connection. You can still ask questions and get answers quoted from the resume.';
  }
};

// ---------- Conversation ----------
const act = {
  open_project: v => [v, `Opened “${projects.find(p => p.id === v).title}”.`],
  show_skills: v => [slug(v), `Highlighted ${v} skills.`],
  show_contact: () => ['contact', 'Opened contact details.'],
};
function reveal(id) {
  const el = $(id);
  el.scrollIntoView({ block: 'center' });
  el.classList.remove('found'); void el.offsetWidth; el.classList.add('found');
}
function add(cls, text) {
  const el = document.createElement('div'); el.className = cls;
  const p = document.createElement('p'); p.textContent = text; el.append(p);
  $('log').append(el); $('log').scrollTop = $('log').scrollHeight;
  return { el, p };
}
function cite(el, hits, note) {
  const s = document.createElement('small');
  if (hits.length) {
    s.append('From: ');
    hits.forEach((h, i) => {
      const a = document.createElement('a'); a.href = `#${h.fact.at}`; a.textContent = h.fact.title;
      a.onclick = e => { e.preventDefault(); reveal(h.fact.at); };
      s.append(i ? ', ' : '', a);
    });
    s.append('. ');
  }
  if (note) s.append(note);
  el.append(s); $('log').scrollTop = el.previousSibling.offsetTop - $('log').offsetTop;
}

let busy = false;
async function ask(question, { quiet } = {}) {
  question = question.trim();
  if (!question || busy) return;
  busy = true; $('ask').querySelector('button').disabled = true;
  add('me', question);
  const { el, p } = add('reply', ready ? 'Searching the resume' : '');
  let hits = [], note = '', call = ruleToolCall(question);
  const missing = findMissing(question);
  try {
    const useModel = ready;
    if (useModel) {
      const [qv] = await run('embed', { texts: [question] });
      hits = search(question, vectors, qv);
      if (writes) call ??= parseToolCall(await run('generate', { messages: toolMessages(question), tools, max: 40 }));
    } else hits = search(question);
    if (missing) hits = hits.filter(h => h.key > 0).slice(0, 1);
    light(hits);
    if (missing) p.textContent = missingAnswer(missing, hits);
    else if (!hits.length) p.textContent = NO_ANSWER;
    else if (!useModel || !writes) p.textContent = quote(hits);
    else {
      p.textContent = 'Writing and checking an answer';
      const answer = await run('generate', { messages: answerMessages(question, hits), max: 140 });
      if (isGrounded(answer, hits)) p.textContent = answer.trim();
      else { p.textContent = quote(hits); note = 'Quoted, because the model’s own wording didn’t pass the source check.'; }
    }
  } catch (e) {
    console.error(e);
    hits = search(question); light(hits);
    p.textContent = missing ? missingAnswer(missing, hits) : hits.length ? quote(hits) : NO_ANSWER; note = 'The AI model had a problem, so this is quoted from the resume.';
  }
  if (call && !quiet) { const [id, text] = act[call.name](call.value); note = `${note} ${text}`.trim(); reveal(id); }
  cite(el, hits, note);
  busy = false; $('ask').querySelector('button').disabled = false;
}

$('ask').onsubmit = e => { e.preventDefault(); if (busy) return; const q = $('question').value; $('question').value = ''; ask(q); };
$('ideas').innerHTML = ['Which internships has Harshvardhan done?', 'Show me the MRI project', 'Which IoT protocols?'].map(q => `<button type="button">${q}</button>`).join('');
$('ideas').onclick = e => { if (e.target.matches('button')) ask(e.target.textContent); };
for (const t of document.querySelectorAll('.topic')) {
  t.onclick = () => ask(t.dataset.ask);
  t.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ask(t.dataset.ask); } };
}
ask(topics.vision.ask, { quiet: true });
