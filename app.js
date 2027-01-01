import { createFuzzy } from './fuzzy.js';
import { scenes, sceneOf, pokes, stay } from './scenes.js';
import { education, certificates, languages, skills, facts } from './knowledge.js';
import { educationDe, certificatesDe, languagesDe, skillsDe, factTitlesDe } from './german.js';
import { search, quote, findMissing, missingAnswer, ruleToolCall, parseToolCall, askInGerman, answerMessages, toolMessages, isGrounded, tools, NO_ANSWER, NO_ANSWER_DE } from './agent.js';
import { text } from './text.js';
import { createCursor } from './cursor.js';
import { compare, exampleAd } from './fit.js';

const $ = id => document.getElementById(id), root = document.documentElement, body = document.body;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, small = () => innerWidth <= 940;
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
let visit = 0, last = [0, 0], now = 0, asleep = true, busyUntil = 0, fuzzy = null, mouse = null;

const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
let lang = store('lang') || (navigator.language?.startsWith('de') ? 'de' : 'en');
const t = () => text[lang], german = () => lang === 'de', navOf = s => (german() ? t().scenes[s.id][0] : s.nav), linesOf = s => (german() ? t().scenes[s.id].slice(1) : s.says);

// ---------- Words: resume data, and both languages ----------
const english = new Map([...document.querySelectorAll('[data-i]')].map(e => [e, e.textContent])), englishLabels = new Map([...document.querySelectorAll('[data-label]')].map(e => [e, e.getAttribute('aria-label')]));
const pairs = list => list.map(([a, b]) => { const d = el('div'); d.append(el('dt', a), el('dd', b)); return d; });
function words() {
  const de = german(); root.lang = lang;
  for (const [e, v] of english) e.textContent = (de && text.de[e.dataset.i]) || v;
  for (const [e, v] of englishLabels) e.setAttribute('aria-label', (de && text.de[e.dataset.label]) || v);
  $('lang').textContent = de ? 'EN' : 'DE'; $('lang').lang = de ? 'en' : 'de'; $('lang').setAttribute('aria-label', de ? 'Switch to English' : 'Auf Deutsch umschalten');
  const studies = education.slice(0, 2).map(e => (de ? { ...e, ...educationDe[e.id] } : e));
  $('studies').replaceChildren(...pairs([...studies.map(e => [e.title, `${e.org}. ${e.when}`]), [t().courses, (de ? certificatesDe : certificates).map(c => c[0]).join(', ')], [t().languages, languages.map(([a, b]) => (de ? languagesDe[a] : a) + (b ? ` (${b})` : '')).join(', ')]]));
  $('skills').querySelector('dl').replaceChildren(...pairs(Object.entries(skills).map(([g, s]) => [de ? skillsDe[g] : g, s.join(', ')])));
  $('nav').replaceChildren(...scenes.slice(1).map((s, i) => { const a = el('a', navOf(s)); a.href = `#${s.id}`; if (i + 1 === now && !asleep) a.setAttribute('aria-current', 'true'); return a; }));
  $('tries').replaceChildren(...t().tries.map(q => { const b = el('button', q); b.onclick = () => ask(q); return b; }));
  $('ask').placeholder = t().placeholder; $('next-name').textContent = scenes[now + 1] ? navOf(scenes[now + 1]) : t().again; $('plain').textContent = root.classList.contains('text') ? t().back : t().plain; modelText();
}
for (const s of scenes) { const e = $(s.id); e.classList.toggle('right', s.side === 'right'); [...e.children].forEach((c, i) => c.style.setProperty('--i', i)); }

// ---------- Fuzzy ----------
try { fuzzy = createFuzzy($('stage'), { still }); } catch (e) { console.warn('3D isn’t available:', e); asleep = false; body.classList.remove('asleep'); root.classList.add('text'); }
const spot = s => (small() ? { x: 0, y: 0.35, size: 0.62 } : { x: (s.side === 'left' ? 1 : -1) * Math.min(3.15, innerWidth / innerHeight * 1.62) - (root.classList.contains('hands') && s.side === 'left' ? 1.05 : root.classList.contains('hands') ? 0.3 : 0), y: -2.05, size: root.classList.contains('hands') ? 1.08 : 1.24 });
fuzzy?.beads(facts, { vision: '#ffb03d', data: '#4fd8ff', language: '#ff6fb0', iot: '#9dff7a', person: '#c9b6ff' });

// ---------- Talking ----------
let typing = 0, quiet = 0;
function say(lines, { sources = [], wide = false, stays = false } = {}) {
  clearTimeout(typing); clearTimeout(quiet); const box = $('bubble'), p = box.firstElementChild; $('sources').replaceChildren(); box.classList.toggle('wide', wide); let line = 0;
  const next = () => {
    const text = lines[line++]; let i = 0; p.textContent = ''; box.classList.add('on'); fuzzy?.talk(Math.min(6, text.length * 0.03));
    const type = () => {
      i = still ? text.length : i + 2; p.textContent = text.slice(0, i); if (i < text.length) { typing = setTimeout(type, 34); return; }
      if (line < lines.length) typing = setTimeout(next, 1500 + text.length * 32);
      else if (sources.length) $('sources').append(...sources.map(([name, go]) => { const b = el('button', name); b.onclick = go; return b; })); else if (!stays) quiet = setTimeout(() => box.classList.remove('on'), 5200);
    }; type();
  }; next();
}

// ---------- Scenes: one step at a time, never a long page ----------
function show(i, { talk = true } = {}) {
  i = Math.max(0, Math.min(scenes.length - 1, i)); const s = scenes[i], old = $(scenes[now].id), moved = i !== now || !old.classList.contains('on'), way = i >= now ? 1 : -1; now = i; const mine = ++visit;
  // The old words leave first, then the new ones arrive as Fuzzy lands.
  for (const o of scenes) body.classList.toggle(`at-${o.id}`, o === s && !moved); body.style.setProperty('--way', way);
  if (moved) {
    const wait = fuzzy && !still && old.classList.contains('on') ? 620 : 0; old.classList.remove('on'); if (wait) { old.classList.add('leaving'); setTimeout(() => old.classList.remove('leaving'), 480); }
    setTimeout(() => { if (mine !== visit) return; const e = $(s.id); e.classList.remove('leaving'); e.scrollTop = 0; e.classList.add('on'); }, wait); setTimeout(() => { if (mine === visit) body.classList.add(`at-${s.id}`); }, wait * 2);
  }
  [...$('nav').children].forEach((a, k) => (k + 1 === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  $('next-name').textContent = scenes[i + 1] ? navOf(scenes[i + 1]) : t().again; $('back').style.visibility = i ? '' : 'hidden';
  if (location.hash.slice(1) !== s.id) history.replaceState(null, '', `#${s.id}`);
  for (const ms of [60, 700, 1500]) setTimeout(() => mouse?.refresh(), ms); // the buttons under the mouse have changed
  if (!fuzzy) return;
  fuzzy.go({ lit: 1, lids: 0.06 }); if (moved) fuzzy.leap(spot(s)); else fuzzy.go(spot(s)); fuzzy.hit([]); fuzzy.use(); fuzzy.look(null); fuzzy.act('fly'); fuzzy.colors(s.rim, s.side === 'left' ? -0.7 : 0.7);
  fuzzy.world(s.sky, s.net, small() ? 0 : s.side === 'left' ? 1 : -1, way, s.planet, still);
  setTimeout(() => { if (mine !== visit) return; fuzzy.act(s.act); fuzzy.use(...(s.use ?? [])); fuzzy.look(s.act === 'movie' ? [-4, 1.4, 7] : null); }, moved && !still ? 950 : 0);
  root.style.setProperty('--room', s.room);
  if (talk) { clearTimeout(quiet); clearTimeout(typing); $('bubble').classList.remove('on'); typing = setTimeout(() => say(linesOf(s)), 1500); }
}
const go = id => { endTour(); show(scenes.findIndex(s => s.id === id)); };
function step(by) { endTour(); if (performance.now() < busyUntil) return; busyUntil = performance.now() + 1150; show(by > 0 && now === scenes.length - 1 ? 0 : now + by); }

function wake() {
  if (!asleep) return; asleep = false; body.classList.remove('asleep'); fuzzy.poke(); fuzzy.act('cheer'); fuzzy.go({ lids: 0, lit: 1 });
  setTimeout(() => (location.hash === '#tour' ? startTour() : show(Math.max(0, scenes.findIndex(s => s.id === location.hash.slice(1))))), still ? 0 : 900);
}
if (fuzzy) { fuzzy.jump({ x: 0, y: small() ? -0.9 : -1.3, size: small() ? 0.85 : 1.15, lit: 0.16, lids: 1, squat: 0.92 }); fuzzy.act('sleep'); fuzzy.colors('#ffd9a8', -0.9); fuzzy.dim(0.16); }

// ---------- Tour: Fuzzy goes through the scenes by himself, until the visitor does something ----------
let tourTimer = 0, touring = false;
function startTour() {
  clearTimeout(tourTimer); touring = true; $('tour-stop').hidden = false; let i = 0;
  const visit = () => {
    const s = scenes[i]; show(i); if (s.id === 'agent') tourTimer = setTimeout(() => ask(t().tries[0], true), 3600); if (s.id === 'match') tourTimer = setTimeout(() => { $('example').click(); $('feed').requestSubmit(); }, 2600);
    const wait = s.id === 'agent' || s.id === 'match' ? setTimeout(next, stay[s.id]) : (tourTimer = setTimeout(next, stay[s.id])); tourNext = wait;
  }, next = () => { if (!touring) return; if (++i < scenes.length) visit(); else endTour(); };
  visit();
}
let tourNext = 0;
function endTour() { if (!touring) return; touring = false; clearTimeout(tourTimer); clearTimeout(tourNext); $('tour-stop').hidden = true; }
$('tour-start').onclick = startTour; $('tour-stop').onclick = endTour;

// ---------- AI models, loaded only when the visitor asks ----------
let worker, vectors, ready = false, writes = false, loading = false, failed = false, nextId = 0;
const waiting = new Map(), failAll = m => { for (const w of waiting.values()) w.no(Error(m)); waiting.clear(); };
const run = (job, data = {}) => new Promise((ok, no) => { const id = ++nextId; waiting.set(id, { ok, no }); worker.postMessage({ ...data, job, id }); });
function modelText() { if (loading) return; $('model').hidden = german(); $('load').hidden = ready; if (failed) $('load').textContent = text.en.retry; $('status').textContent = ready ? (writes ? text.en.smart : text.en.searchOnly) : failed ? text.en.loadFailed : text.en.quoting; }
$('load').onclick = async () => {
  loading = true; $('load').disabled = true; $('status').textContent = text.en.starting;
  try {
    worker = new Worker('worker.js', { type: 'module' }); worker.onerror = e => { e.preventDefault(); failAll('worker failed'); };
    worker.onmessage = ({ data: m }) => { if (m.type === 'progress') { $('status').textContent = text.en.loading(Math.round(m.bytes / 1e6)); return; } const w = waiting.get(m.id); if (!w) return; waiting.delete(m.id); m.type === 'done' ? w.ok(m.result) : w.no(Error(m.message)); };
    ({ writes } = await run('load')); vectors = await run('embed', { texts: facts.map(f => `${f.title}. ${f.text}`) }); ready = true; fuzzy?.act('cheer'); setTimeout(() => fuzzy?.act(scenes[now].act), 2000);
  } catch (e) { console.warn(e); worker?.terminate(); waiting.clear(); failed = true; }
  loading = false; $('load').disabled = false; modelText();
};

// ---------- Asking ----------
let asking = 0;
async function ask(question, byTour = false) {
  question = question.trim(); if (!question) return; if (asleep) wake(); if (!byTour) endTour(); const mine = ++asking, de = german();
  // He answers beside his facts, so you can see where the answer comes from.
  const here = scenes[now].id === 'agent', arrive = new Promise(ok => setTimeout(ok, here ? 250 : 1350)); if (!here) show(1, { talk: false });
  let query = question, call, missing, hits, answer, note = '';
  if (de) ({ english: query, call, missing } = askInGerman(question)); else { call = ruleToolCall(question); missing = findMissing(question); }
  try {
    if (ready) {
      await arrive; fuzzy?.act('think'); say([t().searching], { stays: true }); const [qv] = await run('embed', { texts: [query] }); hits = search(query, vectors, qv);
      if (writes && !de && !missing && hits.length) { call ??= parseToolCall(await run('generate', { messages: toolMessages(question), tools, max: 40 })); if (mine === asking) { fuzzy?.hit(hits.map(h => h.fact.id)); say([text.en.writing], { stays: true }); } const own = await run('generate', { messages: answerMessages(question, hits), max: 140 }); if (isGrounded(own, hits)) answer = own.trim(); else note = text.en.failedCheck; }
    } else hits = search(query);
  } catch (e) { console.warn(e); hits = search(query); }
  await arrive; if (mine !== asking || scenes[now].id !== 'agent') return;
  if (missing) hits = hits.filter(h => h.key > 0).slice(0, 1);
  answer = missing ? missingAnswer(missing, hits, lang) : !hits.length ? (de ? NO_ANSWER_DE : NO_ANSWER) : answer ?? quote(hits, lang);
  const links = new Map(); const want = call?.name === 'open_project' ? sceneOf[call.value] : call?.name === 'show_contact' ? 'contact' : null; if (want && want !== 'agent') links.set(want, navOf(scenes.find(s => s.id === want)));
  for (const h of hits) { const id = sceneOf[h.fact.at] ?? 'about'; if (id !== 'agent' && !links.has(id)) links.set(id, de ? factTitlesDe[h.fact.id] : h.fact.title); }
  fuzzy?.act(hits.length && !missing ? 'point' : 'think'); fuzzy?.hit(missing ? [] : hits.map(h => h.fact.id));
  say([note ? `${answer} ${note}` : answer], { wide: true, stays: true, sources: [...links].slice(0, 3).map(([id, name]) => [name, () => go(id)]) });
}
$('prompt').onsubmit = e => { e.preventDefault(); ask($('ask').value); $('ask').value = ''; };

// ---------- Feeding him a job ad ----------
$('example').onclick = () => { $('ad').value = exampleAd[lang]; if (!touring) $('ad').focus(); };
$('feed').onsubmit = e => {
  e.preventDefault(); if (e.isTrusted && e.submitter) endTour(); const ad = $('ad').value.trim(); if (!ad) { say([t().empty]); return; }
  const { found, missing, total } = compare(ad), r = $('ad').getBoundingClientRect(); $('result').replaceChildren();
  fuzzy?.feed([small() ? 0 : -5.2, 1.4, 0]); fuzzy?.talk(0); say([t().eating]);
  setTimeout(() => {
    if (!total) { say([t().bland]); return; }
    const list = (items, cls) => { const u = el('ul', '', cls); u.append(...items.map(f => el('li', f.name + (f.level ? ` (${f.level})` : '')))); return u; }, p = el('p'); const [n, rest] = t().count(found.length, total); p.append(el('b', n), rest);
    $('result').append(p, list(found, 'yes')); if (missing.length) $('result').append(el('p', t().gaps), list(missing, 'no'));
    $('result').scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
    fuzzy?.act(found.length / total >= 0.5 ? 'cheer' : 'hungry'); say([(found.length / total >= 0.7 ? t().great : t().fine)(found.length, total)]); setTimeout(() => { if (scenes[now].id === 'match') fuzzy?.act('hungry'); }, 2600);
  }, still ? 100 : 3000);
};

// ---------- Following him with words and lines ----------
fuzzy?.onFrame(f => {
  const s = scenes[now], [x, y] = f.at(0, 1.35), b = $('bubble'), flip = !small() && s.side === 'left';
  const w = b.offsetWidth, h = b.offsetHeight, words = small() ? null : $(s.id).getBoundingClientRect(), lo = words && flip ? words.right - 30 : 16, hi = (words && !flip ? words.left - 14 : innerWidth - 16) - w, bx = Math.max(16, Math.min(hi, Math.max(Math.min(lo, hi), flip ? x - w * 0.9 : x - w * 0.1))), by = Math.max(small() ? 62 : 74, y - h - 20);
  b.style.transform = `translate(${bx}px,${by}px)`; b.classList.toggle('flip', flip);
  if (s.id === 'coach') {
    const j = f.joints(), dots = $('bones').querySelectorAll('circle'); $('bones').firstElementChild.setAttribute('points', j.map(p => p.join()).join(' ')); j.forEach((p, i) => { dots[i].setAttribute('cx', p[0]); dots[i].setAttribute('cy', p[1]); });
    if ($('reps').textContent !== String(f.rep)) $('reps').textContent = f.rep; const d = f.bend > 0.85 ? t().deep : f.bend > 0.15 ? t().going : t().tall; if ($('depth').textContent !== d) $('depth').textContent = d;
  }
  if (s.id === 'work') { const [l, top, r, low] = f.face(), q = $('found').style; q.width = `${r - l}px`; q.height = `${low - top}px`; q.transform = `translate(${l}px,${top}px)`; }
});

// ---------- Mouse, touch, wheel and keys ----------
const over = e => fuzzy?.over(e.clientX, e.clientY);
addEventListener('pointermove', e => { if (!fuzzy || !e.isTrusted) return; const on = e.target === $('stage') || e.target.closest?.('#wake') ? over(e) : false; fuzzy.point(e.clientX, e.clientY, on); last = [e.clientX, e.clientY]; $('stage').style.cursor = on ? 'pointer' : ''; }, { passive: true });
let start = null, poked = 0;
$('stage').onpointerdown = e => { start = [e.clientX, e.clientY]; };
addEventListener('pointerup', e => { if (!start) return; const dx = e.clientX - start[0], dy = e.clientY - start[1]; start = null; if (Math.hypot(dx, dy) < 9) { if (over(e)) { fuzzy.poke(); const list = german() ? t().pokes : pokes; say([list[poked++ % list.length]]); } } else if (e.pointerType === 'touch' && Math.abs(dy) > 45) step(dy < 0 ? 1 : -1); else if (e.pointerType === 'touch' && Math.abs(dx) > 45) step(dx < 0 ? 1 : -1); });
let wheel = 0, wheelAt = 0;
addEventListener('wheel', e => {
  if (root.classList.contains('text') || $('hand-ask').open || !$('viewer').hidden) return; if (asleep) { wake(); return; }
  const box = e.target.closest?.('section,textarea'); if (box && box.scrollHeight > box.clientHeight + 4 && (e.deltaY > 0 ? box.scrollTop + box.clientHeight < box.scrollHeight - 3 : box.scrollTop > 2)) return; // let long text scroll first
  if (e.timeStamp - wheelAt > 220) wheel = 0; wheelAt = e.timeStamp; wheel += e.deltaY; if (Math.abs(wheel) > 45) { step(Math.sign(wheel)); wheel = 0; }
}, { passive: true });
addEventListener('keydown', e => {
  if (root.classList.contains('text') || $('hand-ask').open || !$('viewer').hidden || e.metaKey || e.ctrlKey || e.altKey) return; if (asleep) { if (e.key !== 'Tab' && e.key !== 'Shift') { e.preventDefault(); wake(); } return; }
  if (e.target.matches('input,textarea')) { if (e.key === 'Escape') e.target.blur(); return; }
  if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); step(1); } else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); } else if (e.key === '/') { e.preventDefault(); $('ask').focus(); }
});
$('wake').onclick = wake; $('next').onclick = () => step(1); $('back').onclick = () => step(-1);
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => go(b.dataset.go);
document.addEventListener('click', e => { const a = e.target.closest('#nav a,#home'); if (a) { e.preventDefault(); go(a.hash.slice(1)); } });
addEventListener('hashchange', () => { const i = scenes.findIndex(s => s.id === location.hash.slice(1)); if (i >= 0 && i !== now && !asleep) show(i); });
addEventListener('resize', () => { if (!asleep && fuzzy) fuzzy.go(spot(scenes[now])); });
const plain = on => { root.classList.toggle('text', on); body.classList.toggle('asleep', asleep && !on); $('plain').textContent = on ? t().back : t().plain; fuzzy?.show(!on); cursorOn(); scrollTo(0, 0); };
$('plain').onclick = () => { endTour(); handsOff(); plain(!root.classList.contains('text')); };
$('pdf').onclick = () => print(); $('lang').onclick = () => { endTour(); lang = german() ? 'en' : 'de'; store('lang', lang); clearTimeout(typing); $('bubble').classList.remove('on'); words(); };
let printing = false; addEventListener('beforeprint', () => { if (!root.classList.contains('text')) { printing = true; plain(true); } }); addEventListener('afterprint', () => { if (printing) { printing = false; plain(false); } });

// ---------- Living cursor ----------
mouse = createCursor({ dot: $('cursor-dot'), ring: $('cursor-ring'), label: $('cursor-label').firstElementChild, hint: target => (fuzzy && (target === $('stage') && !asleep || target.closest('#wake')) && fuzzy.over(...last) ? { text: asleep ? (german() ? t().knockShort : t().knock) : t().stroke, size: 74 } : null) });
const fine = matchMedia('(hover:hover) and (pointer:fine)'); function cursorOn() { mouse.enable(fine.matches && !still && !root.classList.contains('text')); } fine.onchange = cursorOn;

// ---------- The fitness coach opens inside the page ----------
let opener; const behind = () => document.querySelectorAll('header,main,#prompt,#steps,#bubble');
function openViewer(url) { endTour(); opener = document.activeElement; $('viewer-link').href = url; $('viewer-frame').src = url; $('viewer').hidden = false; for (const e of behind()) e.inert = true; $('viewer-close').focus({ preventScroll: true }); }
function closeViewer() { $('viewer').hidden = true; $('viewer-frame').src = 'about:blank'; for (const e of behind()) e.inert = false; opener?.focus({ preventScroll: true }); }
$('viewer-close').onclick = closeViewer; addEventListener('keydown', e => { if (e.key !== 'Escape' || $('hand-ask').open) return; if (!$('viewer').hidden) closeViewer(); else if (touring) endTour(); else if (stopHands) handsOff(); });
document.querySelector('#coach .fill').addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.currentTarget.origin !== location.origin) return; e.preventDefault(); openViewer(e.currentTarget.href); });
// Exercising would look like hand commands, so the two never watch at the same time.
$('viewer-frame').onload = () => { try { const d = $('viewer-frame').contentDocument; d.addEventListener('click', e => { if (stopHands && e.target.closest('#camera,#answer')) { handsOff(); say([t().handPaused]); } }, true); d.addEventListener('keydown', e => { if (e.key === 'Escape') closeViewer(); }); } catch { /* not our page */ } };

// ---------- Hand control ----------
let stopHands = null, handRun = 0, resumeHands = false, agreed = false;
const handMessage = m => { if ($('hand-status').textContent !== m) $('hand-status').textContent = m; }, handOn = on => { $('hand-nav').setAttribute('aria-pressed', on); root.classList.toggle('hands', on); if (!asleep && fuzzy) fuzzy.go(spot(scenes[now])); };
const showPose = pose => { for (const li of $('hand-guide').children) li.classList.toggle('now', li.dataset.pose === pose); };
// While a hand is in use there's no cursor at all. Touching the mouse brings it back.
let mouseAt = 0; const handSeen = on => { const hide = on && performance.now() - mouseAt > 900; if (root.classList.contains('by-hand-only') !== hide) { root.classList.toggle('by-hand-only', hide); mouse.enable(!hide && fine.matches && !still); } };
addEventListener('pointermove', e => { if (e.isTrusted && e.pointerType === 'mouse' && (e.movementX || e.movementY)) { mouseAt = performance.now(); if (root.classList.contains('by-hand-only')) handSeen(false); } }, { passive: true });
function handsOff() { handSeen(false); handRun++; stopHands?.(); stopHands = null; $('hand-panel').hidden = true; handOn(false); }
async function handsOn() {
  const mine = ++handRun; let touch, stop; if (asleep) wake();
  $('hand-panel').hidden = false; $('hand-blocked').hidden = $('hand-on').hidden = true; $('hand-guide').hidden = false; showPose(''); handOn(true); handMessage(t().handLoading);
  stopHands = () => { touch?.stop(); stop?.(); };
  try {
    const [{ startHands }, { createTouchless }] = await Promise.all([import('./hands.js'), import('./touchless.js')]); if (mine !== handRun) return;
    touch = createTouchless({
      frame: $('hand-frame'), dot: $('hand-dot'), inApp: () => !$('viewer').hidden, fallback: () => null, onNothing: () => say([t().handNothing]), onStep: step, scrolls: () => !$('viewer').hidden,
      canClose: () => !$('viewer').hidden, onClose: closeViewer, onView: openViewer, onNewTab: (url, name, opened) => { $('hand-blocked').hidden = opened; $('hand-link').href = url; $('hand-link').textContent = name; },
      onPoint: (x, y, pose) => { if (pose === 'open') fuzzy?.point(x, y, document.elementFromPoint(x, y) === $('stage')); else fuzzy?.aim(x, y); }, // strokes his fur, and lights up the neurons around the hand
    });
    stop = await startHands($('video'), hand => {
      if (mine !== handRun) return; $('hand-on').hidden = false; const out = touch.update(hand); if (mine !== handRun) return;
      handSeen(!!hand); showPose(hand ? out.pose : ''); handMessage(!hand ? t().handSearch : out.pose === 'none' ? t().handUnclear : '');
    });
    if (mine !== handRun) stop();
  } catch (e) {
    console.warn(e); touch?.stop(); if (mine !== handRun) return; stopHands = null; agreed = false; handOn(false); $('hand-on').hidden = $('hand-guide').hidden = true;
    handMessage(e.name === 'NotAllowedError' ? t().handDenied : e.name === 'NotFoundError' ? t().handNone : t().handFail);
  }
}
// Explains the camera and asks, before the browser does. Once per visit is enough.
const toggleHands = () => { endTour(); if (stopHands || !$('hand-panel').hidden) handsOff(); else if (agreed) handsOn(); else $('hand-ask').showModal(); };
$('hand-nav').onclick = document.querySelector('.hand-start').onclick = toggleHands; $('ask-yes').onclick = () => { agreed = true; $('hand-ask').close(); handsOn(); }; $('ask-no').onclick = () => $('hand-ask').close(); $('hand-off').onclick = handsOff;
// Never watch from the background. Coming back turns it on again.
document.addEventListener('visibilitychange', () => { if (document.hidden) { endTour(); if (stopHands) { handsOff(); resumeHands = true; } } else if (resumeHands) { resumeHands = false; handsOn(); } });

words(); cursorOn(); if (!fuzzy) show(0);
