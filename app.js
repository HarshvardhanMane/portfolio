import { profile, projects, jobs, skills, education, certificates, languages, facts } from './knowledge.js';
import { projectsDe, jobsDe, skillsDe, educationDe, certificatesDe, languagesDe, factTitlesDe } from './german.js';
import { search, tools, parseToolCall, ruleToolCall, quote, answerMessages, toolMessages, isGrounded, findMissing, missingAnswer, askInGerman, NO_ANSWER, NO_ANSWER_DE } from './agent.js';
import { compare, exampleAd } from './fit.js';
import { text } from './text.js';
import { Tour, stops, ease } from './tour.js';
import { createCursor, slowDown, throwSpeed } from './cursor.js';

const $ = id => document.getElementById(id), root = document.documentElement;
const slug = s => 'skill-' + s.toLowerCase().replace(/\W+/g, '-');
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
let lang = store('lang') || (navigator.language?.startsWith('de') ? 'de' : 'en'), moving = !reduced && store('motion') !== 'off';
const t = () => text[lang];
const english = new Map([...document.querySelectorAll('[data-i]')].map(e => [e, e.textContent]));
const englishLabels = new Map([...document.querySelectorAll('[data-label]')].map(e => [e, e.getAttribute('aria-label')]));

// ---------- Page content ----------
const pipeline = {
  en: ['Searches short facts by keyword and by meaning.', 'Calls a tool to move around this page. Invalid calls are ignored.', 'Writes an answer using only the facts it found.', 'Checks it. If it strays from the facts, the resume is quoted instead.'],
  de: ['Durchsucht kurze Fakten nach Stichwort und Bedeutung.', 'Ruft ein Werkzeug auf, um die Seite zu bewegen. Ungültige Aufrufe werden ignoriert.', 'Schreibt eine Antwort nur aus den gefundenen Fakten.', 'Prüft sie. Weicht sie von den Fakten ab, wird der Lebenslauf zitiert.'],
};
const local = (item, de) => (lang === 'de' ? { ...item, ...de[item.id] } : item);
function render() {
  root.lang = lang; const de = lang === 'de';
  for (const [e, v] of english) e.textContent = (de && text.de[e.dataset.i]) || v;
  for (const [e, v] of englishLabels) e.setAttribute('aria-label', (de && text.de[e.dataset.label]) || v);
  $('lang').textContent = de ? 'EN' : 'DE'; $('lang').lang = de ? 'en' : 'de'; $('lang').setAttribute('aria-label', de ? 'Switch to English' : 'Auf Deutsch umschalten');
  const list = projects.map(p => local(p, projectsDe));
  $('projects').innerHTML = list.map(p => `<section class="step" id="${p.id}"><div><h2>${p.title}</h2><p class="when">${p.when}</p><p>${p.text}</p>
    ${p.id === 'agent' ? `<ol>${pipeline[lang].map(s => `<li>${s}</li>`).join('')}</ol>` : ''}<p class="tags">${p.tags.join(', ')}</p>${p.link ? `<a href="${p.link}">${p.linkText}</a>` : ''}</div></section>`).join('');
  $('parts').innerHTML = list.map(p => `<a href="#${p.id}" aria-label="${p.part}: ${p.title}"><span>${p.part}</span></a>`).join('');
  $('grab-list').innerHTML = list.map(p => `<button type="button" data-part="${p.id}" aria-pressed="false">${p.part}</button>`).join(''); drawPulled();
  $('job-list').innerHTML = jobs.map(j => local(j, jobsDe)).map(j => `<article id="${j.id}"><div><h3>${j.role}</h3><p>${j.org}</p><p class="when">${j.when}</p></div><ul>${j.points.map(p => `<li>${p}</li>`).join('')}</ul></article>`).join('');
  $('skill-list').innerHTML = Object.entries(skills).map(([g, s]) => `<div id="${slug(g)}"><h3>${de ? skillsDe[g] : g}</h3><p>${s.map(x => `<span class="chip">${x}</span>`).join('')}</p></div>`).join('');
  $('education-list').innerHTML = education.map(e => local(e, educationDe)).map(e => `<article id="${e.id}"><div><h3>${e.title}</h3><p>${e.org}</p><p class="when">${e.when}</p></div><p>${e.text}</p></article>`).join('');
  const rows = l => l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('certificates').querySelector('dl').innerHTML = rows(de ? certificatesDe : certificates);
  $('languages').querySelector('dl').innerHTML = rows(languages.map(([a, b]) => [de ? languagesDe[a] : a, b]));
  $('ideas').innerHTML = t().ideas.map(q => `<button type="button">${q}</button>`).join('');
  $('question').placeholder = t().placeholder;
  if (!$('log').querySelector('.me')) { $('log').replaceChildren(); add('reply', t().welcome); }
  modelText(); themeLabel(); motionText(); handOn(!!stopHands); tourText();
  if ($('result').childElementCount) showFit();
  steps = [...document.querySelectorAll('.step')]; onScroll();
}

// ---------- Name: letters widen near the pointer, the line keeps its length ----------
const letters = [];
for (const s of $('name').querySelectorAll('span')) { const row = [...s.textContent].map(c => { const i = document.createElement('i'); i.textContent = c; return i; }); s.replaceChildren(...row); letters.push(row); }
let pointer = null, wave = 0, nameTime = 0;
function stretch() {
  const width = innerWidth;
  for (const [r, row] of letters.entries()) {
    const at = pointer ?? (0.5 + 0.5 * Math.sin(wave));
    const pull = row.map((_, i) => { const x = r ? (i + 0.5) / 12 : (i + 0.5) / row.length; return Math.exp(-(((x - at) / 0.16) ** 2)); });
    const mean = pull.reduce((a, b) => a + b, 0) / row.length;
    row.forEach((el, i) => { el.style.fontVariationSettings = `"wdth" ${Math.min(125, Math.max(62, 84 + (pull[i] - mean) * 52)).toFixed(1)}`; });
  }
}
function nameLoop(ms) {
  if (moving && scrollY < innerHeight && !document.hidden) { const d = Math.min(50, ms - nameTime); if (pointer === null) wave += d * 0.0007; stretch(); }
  nameTime = ms; requestAnimationFrame(nameLoop);
}
stretch(); requestAnimationFrame(nameLoop);

// ---------- Device ----------
let device = null, steps = [], openHand = 0.55;
const css = n => getComputedStyle(root).getPropertyValue(n).trim();
const paint = () => device?.colors(css('--ground'), css('--shell'), css('--board'));
function position() {
  const y = scrollY + 1; let p = 0;
  steps.forEach((s, i) => { const top = s.offsetTop, h = s.offsetHeight; if (y >= top) p = i + Math.min(1, (y - top) / h); });
  return Math.min(p, steps.length - 1);
}
function onScroll() {
  const p = position(), end = $('stage').offsetHeight;
  document.querySelector('header').classList.toggle('moved', scrollY > 40);
  document.querySelector('header').classList.toggle('solid', scrollY > end - 64);
  $('parts').classList.toggle('on', p > 0.6 && p < 5.5);
  [...$('parts').children].forEach((a, i) => (Math.round(p) === i + 1 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  if (p < 5.3) { if (carrying) letGo(false); if (pulled) putBack(); device?.hover(null); }
  device?.set({ p, apart: openHand }); if (p < 5.4 && device) device.set({ rx: 0, ry: look });
}
let look = 0;
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  pointer = e.clientY < innerHeight * 0.55 && scrollY < innerHeight * 0.6 ? e.clientX / innerWidth : null;
  look = moving ? e.clientX / innerWidth - 0.5 : 0;
  if (position() < 5.4) device?.set({ ry: look, rx: moving ? (e.clientY / innerHeight - 0.5) * 0.6 : 0 });
});
import('./device.js').then(({ createDevice }) => {
  device = createDevice($('device'), { still: reduced });
  device.move(moving); paint(); onScroll();
  device.onFrame(d => {
    const [id, strength] = d.focus(), tag = $('tag');
    tag.style.opacity = strength > 0.6 ? (strength - 0.6) * 2.5 : 0;
    if (strength <= 0.6) return;
    const info = partInfo(id), name = position() > 5.6 ? `${info.part}: ${info.title}` : info.part; if (tag.textContent !== name) tag.textContent = name;
    const [x, y] = d.top(id); tag.style.transform = `translate(${x}px,${Math.max(y, innerWidth < 860 ? 150 : 108)}px) translate(-50%,-120%)`;
  });
  new IntersectionObserver(([e]) => device.visible(e.isIntersecting)).observe($('stage'));
  root.dataset.device = 'on';
}).catch(e => { console.warn('3D view unavailable:', e); });

const setApart = v => { openHand = v; $('apart').value = Math.round(v * 100); device?.set({ apart: v }); };
$('apart').oninput = e => setApart(e.target.value / 100);
// ---------- Parts: grab one, pull it out, and its project opens ----------
let pulled = null, grab = null, carrying = null, spin = null;
const FAR = 1.1, THROW = 0.9; // a part stays out when it's pulled this far, or thrown this fast (pixels a ms)
const partInfo = id => local(projects.find(p => p.id === id), projectsDe);
const inPlay = () => position() > 5.6 && $('stage').getBoundingClientRect().bottom > innerHeight * 0.6 && panel.hidden && $('viewer').hidden;
const onCanvas = (x, y) => { const r = $('device').getBoundingClientRect(); return [x - r.left, y - r.top]; };
const partUnder = (x, y) => (device && inPlay() && !document.elementFromPoint(x, y)?.closest('#play>*,header,#dock,#hand-panel,#tour,dialog') ? device.partAt(...onCanvas(x, y)) : null);
function drawPulled() {
  for (const b of $('grab-list').children) b.setAttribute('aria-pressed', b.dataset.part === pulled);
  $('pulled').hidden = !pulled; $('play').classList.toggle('has-part', !!pulled); if (!pulled) return;
  const p = partInfo(pulled);
  $('pulled').innerHTML = `<p class="part-name">${p.part}</p><h2>${p.title}</h2><p class="when">${p.when}</p><p>${p.text}</p>${p.id === 'agent' ? `<ol>${pipeline[lang].map(s => `<li>${s}</li>`).join('')}</ol>` : ''}<p class="tags">${p.tags.join(', ')}</p><p class="actions">${p.link ? `<a class="main" href="${p.link}">${p.linkText}</a>` : ''}<button id="put-back">${t().putBack}</button></p>`;
  $('put-back').onclick = putBack;
}
function pullOut(id) { if (openHand < 0.5) setApart(0.55); pulled = id; device?.hover(null); device?.show(id); drawPulled(); }
function putBack() { const id = pulled; pulled = null; device?.show(null); drawPulled(); if (id && document.activeElement === document.body) $('grab-list').querySelector(`[data-part="${id}"]`)?.focus({ preventScroll: true }); }
function takePart(id, x, y) { carrying = { id, far: 0 }; if (pulled) { pulled = null; drawPulled(); } device.grab(id, ...onCanvas(x, y)); $('play').classList.add('drag'); }
function carry(x, y) { if (carrying) carrying.far = device.drag(...onCanvas(x, y)); }
function letGo(keep, speed = 0) { if (!carrying) return; const { id, far } = carrying; carrying = null; device.drop(); $('play').classList.remove('drag'); if (keep && (far > FAR || speed > THROW)) pullOut(id); else { device.show(null); device.hover(null); } }
$('grab-list').onclick = e => { const id = e.target.dataset.part; if (id) (id === pulled ? putBack() : pullOut(id)); };

let trail = []; // the last moments of a drag, to know how fast something was thrown
function spinOn(ms) {
  if (!spin || !device || position() < 5.4) { spin = null; return; }
  const dt = Math.min(50, ms - spin.ms); spin.ms = ms; spin.x = slowDown(spin.x, dt); spin.y = slowDown(spin.y, dt);
  device.set({ ry: device.state.ry + spin.x * dt, rx: Math.max(-3, Math.min(3, device.state.rx + spin.y * dt)) });
  if (spin.x || spin.y) requestAnimationFrame(spinOn); else spin = null;
}
$('play').onpointerdown = e => {
  if (e.target !== $('play') || e.button) return;
  spin = null; trail = []; const id = partUnder(e.clientX, e.clientY); grab = [e.clientX, e.clientY, device?.state.rx || 0, device?.state.ry || 0, id]; $('play').classList.add('drag');
  try { $('play').setPointerCapture(e.pointerId); } catch { /* a hand has no pointer to capture */ }
  if (id) takePart(id, e.clientX, e.clientY);
};
// On a touchscreen, starting on a part moves the part. Starting anywhere else still scrolls.
$('play').addEventListener('touchstart', e => { const f = e.touches[0]; if (e.target === $('play') && partUnder(f.clientX, f.clientY)) e.preventDefault(); }, { passive: false });
addEventListener('pointermove', e => {
  if (grab) { for (const p of e.getCoalescedEvents?.() ?? []) trail.push([p.clientX, p.clientY, p.timeStamp]); trail.push([e.clientX, e.clientY, e.timeStamp]); trail = trail.slice(-40); }
  if (grab?.[4]) return carry(e.clientX, e.clientY);
  if (grab) return device?.set({ ry: grab[3] + (e.clientX - grab[0]) / 130, rx: Math.max(-3, Math.min(3, grab[2] + (e.clientY - grab[1]) / 130)) });
  if (e.isTrusted && e.pointerType !== 'touch' && device) { const id = e.target === $('play') ? partUnder(e.clientX, e.clientY) : null; device.hover(id); $('play').classList.toggle('on-part', !!id); }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => {
  if (!grab) return; const [x, y, , , id] = grab; grab = null; $('play').classList.remove('drag');
  const [vx, vy] = n === 'pointerup' ? throwSpeed(trail, e.timeStamp) : [0, 0];
  if (!id) { if (moving && Math.hypot(vx, vy) > 0.15) { spin = { x: vx / 130, y: vy / 130, ms: performance.now() }; requestAnimationFrame(spinOn); } return; }
  const click = n === 'pointerup' && Math.hypot(e.clientX - x, e.clientY - y) < 7; // a click pulls it out too
  letGo(n === 'pointerup', Math.hypot(vx, vy)); if (click) pullOut(id);
});

// ---------- Hand control: the whole page can be used without touching anything ----------
let stopHands = null, handRun = 0, resumeHands = false, agreed = false;
const handMessage = m => { if ($('hand-status').textContent !== m) $('hand-status').textContent = m; };
const handOn = on => { $('hand-nav').setAttribute('aria-pressed', on); $('hand').textContent = on ? t().handOff : t().handOn; root.classList.toggle('hands', on); };
const showPose = pose => { for (const li of $('hand-guide').children) li.classList.toggle('now', li.dataset.pose === pose); };
function handsOff() { handRun++; stopHands?.(); stopHands = null; $('hand-panel').hidden = true; handOn(false); }
// Where the hand isn't near a control, the project on screen offers its own link.
const projectLink = () => (position() > 0.6 && $('stage').getBoundingClientRect().bottom > innerHeight * 0.6 ? steps[Math.round(position())]?.querySelector('a[href]') : null) ?? null;
async function handsOn() {
  const run = ++handRun; let touch, stop;
  $('hand-panel').hidden = false; $('hand-blocked').hidden = true; $('hand-on').hidden = true; $('hand-guide').hidden = false; showPose(''); handOn(true); handMessage(t().handLoading);
  stopHands = () => { touch?.stop(); stop?.(); };
  try {
    const [{ startHands }, { createTouchless }] = await Promise.all([import('./hands.js'), import('./touchless.js')]);
    if (run !== handRun) return;
    touch = createTouchless({
      cursor: $('hand-cursor'), label: $('hand-label'), fallback: () => (panel.hidden && $('viewer').hidden ? projectLink() : null), onNothing: () => toast(t().handNothing),
      part: { at: partUnder, name: id => `${partInfo(id).part}: ${partInfo(id).title}`, hover: id => device?.hover(id), grab: takePart, drag: carry, drop: letGo, open: pullOut },
      canClose: () => !$('viewer').hidden || !panel.hidden || !!pulled, onClose: () => (!$('viewer').hidden ? closeViewer() : !panel.hidden ? closeAgent() : putBack()), onView: openViewer,
      onNewTab: (url, name, opened) => { $('hand-blocked').hidden = opened; $('hand-link').href = url; $('hand-link').textContent = name; },
      onPoint: (x, y) => dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse' })), // the name and camera follow, as with a mouse
    });
    stop = await startHands($('video'), hand => {
      if (run !== handRun) return;
      $('hand-on').hidden = false;
      const out = touch.update(hand); if (run !== handRun) return; // the hand may just have turned this off
      showPose(hand ? out.pose : ''); if (out.speed) pauseTour();
      if (!hand) return handMessage(t().handSearch);
      // At the 3D camera, an open hand spreads the parts and a fist beside them closes it again.
      if (inPlay() && !carrying && !pulled) {
        if (out.pose === 'open' && hand.open > openHand) setApart(openHand + (hand.open - openHand) * 0.2); else if (out.pose === 'fist') setApart(openHand * 0.88);
      }
      handMessage(carrying ? t().grabbed : inPlay() && !pulled && out.pose === 'open' ? t().handGrab : out.pose === 'none' ? t().handUnclear : '');
    });
    if (run !== handRun) stop();
  } catch (e) {
    console.warn(e); touch?.stop(); if (run !== handRun) return;
    stopHands = null; agreed = false; handOn(false); $('hand-on').hidden = $('hand-guide').hidden = true;
    handMessage(e.name === 'NotAllowedError' ? t().handDenied : e.name === 'NotFoundError' ? t().handNone : t().handFail);
  }
}
// Explains the camera and asks, before the browser does. Once per visit is enough.
function toggleHands() {
  if (stopHands || !$('hand-panel').hidden) return handsOff();
  if (agreed) return handsOn();
  $('hand-ask').showModal();
}
$('ask-yes').onclick = () => { agreed = true; $('hand-ask').close(); handsOn(); };
$('ask-no').onclick = () => $('hand-ask').close();
for (const b of [$('hand'), $('hand-nav'), document.querySelector('.hand-start')]) b.onclick = toggleHands;
$('hand-off').onclick = handsOff;
// Never watch from the background. Coming back, for example from a tab opened by hand, turns it on again.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && stopHands) { handsOff(); resumeHands = true; } else if (!document.hidden && resumeHands) { resumeHands = false; handsOn(); }
});

// ---------- Viewer: shows an app from this site inside the page, so no pop-up is needed ----------
let viewerOpener;
const behind = () => document.querySelectorAll('header,main,footer,#dock,#agent-panel');
function openViewer(url, name) {
  viewerOpener = document.activeElement; $('viewer-title').textContent = $('viewer-frame').title = projects.find(p => p.link === url)?.title ?? name; $('viewer-link').href = url;
  $('viewer-frame').src = url; $('viewer').hidden = false; root.classList.add('viewing'); for (const e of behind()) e.inert = true;
  $('viewer-close').focus({ preventScroll: true });
}
function closeViewer() {
  $('viewer').hidden = true; $('viewer-frame').src = 'about:blank'; root.classList.remove('viewing'); for (const e of behind()) e.inert = false; // leaving the app also turns its camera off
  viewerOpener?.focus({ preventScroll: true });
}
$('viewer-close').onclick = closeViewer;
// Exercising would look like hand commands, so the two never watch at the same time.
$('viewer-frame').onload = () => {
  try {
    const d = $('viewer-frame').contentDocument;
    d.addEventListener('click', e => { if (stopHands && e.target.closest('#camera,#answer')) { handsOff(); toast(t().handPaused); } }, true);
    d.addEventListener('keydown', e => { if (e.key === 'Escape') closeViewer(); });
  } catch { /* not our page */ }
};

// ---------- Guided tour: the page shows itself ----------
const tour = new Tour(stops.map(s => s[1]));
let tourFrame = 0, tourLast = 0, slide = null, speaking = false, exampleShown = false;
$('tour-bars').innerHTML = stops.map(() => '<i></i>').join('');
function tourText() {
  if ($('tour').hidden) return;
  $('tour-text').textContent = tour.ended ? t().tourDone : t().tour[tour.i];
  $('tour-play').setAttribute('aria-label', tour.playing ? t().tourPause : t().tourPlay);
  $('tour-play').querySelector('path').setAttribute('d', tour.playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z');
  $('tour-end').hidden = !tour.ended; $('tour-tools').classList.toggle('over', tour.ended);
}
// Spoken only if the visitor asks, with a voice on the device where there is one.
function say() {
  if (!self.speechSynthesis) return; speechSynthesis.cancel(); speaking = false;
  if ($('tour-voice').getAttribute('aria-pressed') !== 'true' || !tour.playing) return;
  const u = new SpeechSynthesisUtterance(t().tour[tour.i]), fits = speechSynthesis.getVoices().filter(v => v.lang.startsWith(lang));
  u.lang = lang === 'de' ? 'de-DE' : 'en-US'; u.voice = fits.find(v => v.localService) ?? fits[0] ?? null;
  speaking = true; u.onend = u.onerror = () => { speaking = false; }; speechSynthesis.speak(u);
}
function visit() {
  const [id] = stops[tour.i], el = $(id), step = el.classList.contains('step');
  if (id === 'fit' && !$('ad').value) { $('example').click(); exampleShown = true; }
  const to = Math.min(el.getBoundingClientRect().top + scrollY - (step ? 0 : el.classList.contains('band') ? 60 : 84), root.scrollHeight - innerHeight);
  // Land a little inside a project, so its part of the camera is fully in focus.
  slide = { from: scrollY, to: to + (step && id !== 'top' ? 2 : 0), at: 0, ms: reduced ? 1 : Math.min(2200, 900 + Math.abs(to - scrollY) * 0.55) };
  tourText(); say();
}
function tourLoop(ms) {
  if ($('tour').hidden) return;
  tourFrame = requestAnimationFrame(tourLoop); const dt = Math.min(100, ms - tourLast); tourLast = ms;
  if (slide && tour.playing) { slide.at = Math.min(slide.ms, slide.at + dt); scrollTo({ top: slide.from + (slide.to - slide.from) * ease(slide.at / slide.ms), behavior: 'instant' }); if (slide.at === slide.ms) slide = null; }
  const what = tour.tick(dt, speaking);
  if (what === 'stop') visit(); else if (what === 'end') { tourText(); $('tour-message').focus({ preventScroll: true }); }
  tour.bars.forEach((v, i) => { $('tour-bars').children[i].style.setProperty('--v', v); });
}
function startTour() {
  if (!panel.hidden) closeAgent(); if (!$('viewer').hidden) closeViewer();
  $('tour').hidden = false; root.classList.add('touring'); tour.go(0); tour.playing = true; visit();
  cancelAnimationFrame(tourFrame); tourLast = performance.now(); tourFrame = requestAnimationFrame(tourLoop); $('tour-play').focus({ preventScroll: true });
}
function pauseTour() { if (!tour.playing || $('tour').hidden) return; tour.playing = false; self.speechSynthesis?.cancel(); speaking = false; tourText(); }
function playTour() { if (tour.ended) tour.go(0); tour.playing = true; visit(); }
function endTour() {
  const top = scrollY, near = [...steps, ...document.querySelectorAll('.band')].findLast(e => e.getBoundingClientRect().top < innerHeight * 0.4), offset = near?.getBoundingClientRect().top;
  tour.playing = false; self.speechSynthesis?.cancel(); speaking = false; slide = null; $('tour').hidden = true; root.classList.remove('touring');
  if (exampleShown) { exampleShown = false; if ($('ad').value === exampleAd[lang]) { $('ad').value = ''; $('result').replaceChildren(); $('skill-list').classList.remove('checked'); } }
  if (near) scrollTo({ top: top + near.getBoundingClientRect().top - offset, behavior: 'instant' }); // stay where the visitor was
}
function jump(by) { tour.go(tour.i + by); if (!tour.playing) tour.playing = true; visit(); }
$('tour-start').onclick = $('tour-again').onclick = startTour;
$('tour-play').onclick = () => (tour.playing ? pauseTour() : playTour());
$('tour-back').onclick = () => jump(-1); $('tour-next').onclick = () => jump(1); $('tour-stop').onclick = endTour;
$('tour-voice').hidden = !self.speechSynthesis;
$('tour-voice').onclick = () => { $('tour-voice').setAttribute('aria-pressed', $('tour-voice').getAttribute('aria-pressed') !== 'true'); say(); };
$('self-start').onclick = () => $('coach').scrollIntoView();
// The visitor always wins: scrolling, touching or using the keyboard to move pauses the tour.
for (const n of ['wheel', 'touchmove']) addEventListener(n, pauseTour, { passive: true });
addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) pauseTour(); });
document.addEventListener('click', e => { if (e.target.closest('#nav a,#parts a,.ask-open')) endTour(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseTour(); });

// ---------- Theme, language, motion ----------
const isDark = () => root.dataset.theme === 'dark';
if (!root.dataset.theme) root.dataset.theme = matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light';
function themeLabel() { $('theme').setAttribute('aria-label', isDark() ? t().toLight : t().toDark); }
function setTheme(value) {
  const apply = () => { root.dataset.theme = value; store('theme', value); themeLabel(); paint(); };
  if (!document.startViewTransition || !moving || isDark() === (value === 'dark')) return apply();
  const r = $('theme').getBoundingClientRect(), x = r.x + 22, y = r.y + 22, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 650, easing: 'cubic-bezier(.4,0,.1,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
}
$('theme').onclick = () => setTheme(isDark() ? 'light' : 'dark');
$('lang').onclick = () => { lang = lang === 'de' ? 'en' : 'de'; store('lang', lang); render(); };
function motionText() { $('motion').textContent = moving ? t().pause : t().resume2; }
$('motion').onclick = () => { moving = !moving; store('motion', moving ? 'on' : 'off'); device?.move(moving); motionText(); cursorOn(); };
$('menu').onclick = () => { const on = $('nav').classList.toggle('on'); $('menu').setAttribute('aria-expanded', on); };
$('nav').onclick = () => { $('nav').classList.remove('on'); $('menu').setAttribute('aria-expanded', false); };

// ---------- Living cursor ----------
const mouse = createCursor({
  dot: $('cursor-dot'), ring: $('cursor-ring'), label: $('cursor-label').firstElementChild,
  hint: target => (target !== $('play') || !device ? null : carrying ? { size: 30 } : grab ? { size: 52 } : pulled || !inPlay() ? null : $('play').classList.contains('on-part') ? { text: t().pull, size: 64 } : { text: t().turn, size: 52 }),
});
const fine = matchMedia('(hover:hover) and (pointer:fine)');
const cursorOn = () => mouse.enable(fine.matches && moving);
fine.onchange = cursorOn; cursorOn();

// ---------- Contact ----------
for (const k of ['linkedin', 'huggingface', 'github']) $(k).href = profile[k];
$('linkedin-paper').href = $('tour-message').href = profile.linkedin;
let toastTimer; const toast = m => { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 2600); };
$('copy').onclick = () => navigator.clipboard.writeText(profile.linkedin).then(() => toast(t().copied), () => toast(profile.linkedin));
const tick = () => { $('clock').textContent = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin', hour12: false }).format(new Date()); }; tick(); setInterval(tick, 5000);
document.querySelector('.print').onclick = () => print();

// ---------- Job ad ----------
function showFit() {
  const { found, missing, total } = compare($('ad').value), out = $('result');
  out.replaceChildren(); $('skill-list').classList.toggle('checked', total > 0);
  const el = (tag, content, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(content); return e; };
  if (!total) { out.append(el('p', t().none)); return; }
  out.append(el('h3', t().count(found.length, total)));
  const list = el('ul', ''); out.append(list);
  for (const f of found) { const a = el('a', f.name + (f.level ? t().level(f.level) : '')); a.href = `#${f.at}`; a.onclick = e => { e.preventDefault(); reveal(f.at); }; list.append(el('li', a)); }
  if (missing.length) { out.append(el('h3', t().missing)); const no = el('ul', ''); missing.forEach(m => no.append(el('li', m.name, 'chip no'))); out.append(no); }
  out.append(el('p', t().limit));
  const plain = s => s.toLowerCase().replace(/[^a-z+]/g, ''), names = found.map(f => plain(f.name));
  for (const c of $('skill-list').querySelectorAll('.chip')) c.classList.toggle('yes', names.some(n => plain(c.textContent) === n || (n.length > 2 && plain(c.textContent).startsWith(n))));
}
$('fit-form').onsubmit = e => { e.preventDefault(); showFit(); };
$('example').onclick = () => { $('ad').value = exampleAd[lang]; showFit(); };

// ---------- AI models, loaded only when the visitor asks ----------
let worker, vectors, ready = false, writes = false, loading = false, failed = false, nextId = 0;
const waiting = new Map();
const failAll = m => { for (const w of waiting.values()) w.no(Error(m)); waiting.clear(); };
const run = (job, data = {}) => new Promise((ok, no) => { const id = ++nextId; waiting.set(id, { ok, no }); worker.postMessage({ ...data, job, id }); });
const inEnglish = key => t()[key] ?? text.en[key];
function modelText() {
  if (loading) return;
  const de = lang === 'de'; $('load').hidden = ready || de; $('load').textContent = failed ? inEnglish('retry') : (de ? text.de.load : english.get($('load')));
  $('status').textContent = de ? text.de.quoting : ready ? (writes ? text.en.writing : text.en.searchOnly) : failed ? text.en.loadFailed : text.en.quoting;
}
function startWorker() {
  worker = new Worker('worker.js', { type: 'module' });
  worker.onerror = e => { e.preventDefault(); failAll('worker failed'); };
  worker.onmessage = ({ data: m }) => {
    if (m.type === 'progress') { $('status').textContent = text.en.loading(Math.round(m.bytes / 1e6)); return; }
    const w = waiting.get(m.id); if (!w) return;
    waiting.delete(m.id); m.type === 'done' ? w.ok(m.result) : w.no(Error(m.message));
  };
}
$('load').onclick = async () => {
  loading = true; $('load').disabled = true; $('status').textContent = text.en.starting;
  try { startWorker(); ({ writes } = await run('load')); vectors = await run('embed', { texts: facts.map(f => `${f.title}. ${f.text}`) }); ready = true; }
  catch (e) { console.warn(e); worker?.terminate(); waiting.clear(); failed = true; }
  loading = false; $('load').disabled = false; modelText();
};

// ---------- Conversation ----------
const panel = $('agent-panel'); let opener;
function openAgent() { if (panel.hidden) opener = document.activeElement; panel.hidden = false; $('dock').classList.add('away'); $('question').focus({ preventScroll: true }); }
function closeAgent() { panel.hidden = true; $('dock').classList.remove('away'); opener?.focus({ preventScroll: true }); }
for (const b of document.querySelectorAll('.ask-open')) b.onclick = openAgent;
$('agent-close').onclick = closeAgent;
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); panel.hidden ? openAgent() : closeAgent(); }
  else if (e.key === 'Escape' && $('hand-ask').open) return;
  else if (e.key === 'Escape' && !$('viewer').hidden) closeViewer();
  else if (e.key === 'Escape' && !panel.hidden) closeAgent();
  else if (e.key === 'Escape' && pulled) putBack();
  else if (e.key === 'Escape' && !$('tour').hidden) endTour();
  else if (e.key === 'Escape' && stopHands) handsOff();
});
function reveal(id) {
  const el = $(id); if (!el) return;
  if (el.classList.contains('step')) el.scrollIntoView(); else { el.scrollIntoView({ block: 'center' }); el.classList.remove('found'); void el.offsetWidth; el.classList.add('found'); }
  if (innerWidth < 860 && !panel.hidden) closeAgent();
}
const act = {
  open_project: v => { reveal(v); return local(projects.find(p => p.id === v), projectsDe).title; },
  show_skills: v => { reveal(slug(v)); return lang === 'de' ? skillsDe[v] : v; },
  show_contact: () => reveal('contact'),
  set_theme: v => { setTheme(v); return v; },
  take_apart: () => { closeAgent(); setApart(1); reveal('play'); toast(t().did.take_apart()); }, // the panel would cover the camera
};
function add(cls, content) {
  const el = document.createElement('div'), p = document.createElement('p'); el.className = cls; p.textContent = content; el.append(p);
  $('log').append(el); $('log').scrollTop = $('log').scrollHeight; return { el, p };
}
function cite(el, hits, note) {
  const s = document.createElement('small');
  if (hits.length) {
    s.append(t().from);
    hits.forEach((h, i) => { const a = document.createElement('a'); a.href = `#${h.fact.at}`; a.textContent = lang === 'de' ? factTitlesDe[h.fact.id] : h.fact.title; a.onclick = e => { e.preventDefault(); reveal(h.fact.at); }; s.append(i ? ', ' : '', a); });
    s.append('. ');
  }
  if (note) s.append(note);
  el.append(s); $('log').scrollTop = el.previousSibling.offsetTop - 8;
}
let busy = false;
async function ask(question) {
  question = question.trim(); if (!question || busy) return;
  busy = true; $('ask').querySelector('button').disabled = true; add('me', question);
  const de = lang === 'de', none = de ? NO_ANSWER_DE : NO_ANSWER, { el, p } = add('reply', t().searching);
  let query = question, hits = [], note = '', call, missing;
  if (de) ({ english: query, call, missing } = askInGerman(question)); else { call = ruleToolCall(question); missing = findMissing(question); }
  const command = call && ['set_theme', 'take_apart'].includes(call.name);
  try {
    const useModel = ready && !command;
    if (command) hits = [];
    else if (useModel) {
      const [qv] = await run('embed', { texts: [query] }); hits = search(query, vectors, qv);
      if (writes && !de) call ??= parseToolCall(await run('generate', { messages: toolMessages(question), tools, max: 40 }));
    } else hits = search(query);
    if (missing) hits = hits.filter(h => h.key > 0).slice(0, 1);
    if (command) p.textContent = '';
    else if (missing) p.textContent = missingAnswer(missing, hits, lang);
    else if (!hits.length) p.textContent = none;
    else if (!useModel || !writes || de) p.textContent = quote(hits, lang);
    else {
      p.textContent = t().drafting;
      const answer = await run('generate', { messages: answerMessages(question, hits), max: 140 });
      if (isGrounded(answer, hits)) p.textContent = answer.trim(); else { p.textContent = quote(hits); note = t().failedCheck; }
    }
  } catch (e) {
    console.warn(e); hits = search(query);
    p.textContent = missing ? missingAnswer(missing, hits, lang) : hits.length ? quote(hits, lang) : none; note = text.en.modelProblem;
  }
  if (call) { const did = t().did[call.name](act[call.name](call.value)); if (command) p.textContent = did; else note = `${note} ${did}`.trim(); }
  if (hits.length || note) cite(el, hits, note);
  busy = false; $('ask').querySelector('button').disabled = false;
}
$('ask').onsubmit = e => { e.preventDefault(); if (busy) return; const q = $('question').value; $('question').value = ''; ask(q); };
$('ideas').onclick = e => { if (e.target.matches('button')) ask(e.target.textContent); };

render();
if (location.hash === '#tour') startTour(); // a link that plays the tour, for emails and applications
else if (location.hash.length > 1) $(location.hash.slice(1))?.scrollIntoView();
