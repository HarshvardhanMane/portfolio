// Uses the page by hand: draws the cursor and carries out what gestures.js recognises.
import { Commands, Hold } from './gestures.js';

const USABLE = 'a[href],button,input,textarea,label,summary', CLOSE = 1100;

// The element at a point, looking inside an app that is open in the page.
function elementAt(x, y) {
  const e = document.elementFromPoint(x, y);
  if (e?.tagName !== 'IFRAME') return e;
  try { const r = e.getBoundingClientRect(); return e.contentDocument.elementFromPoint(x - r.left, y - r.top) ?? e; } catch { return e; }
}
const direct = (x, y) => { const e = elementAt(x, y)?.closest(USABLE); return e && !e.disabled ? e : null; };
// What's under the cursor, or a control close to it, since a hand is less exact than a mouse.
function targetAt(x, y) {
  const at = (px, py) => { const e = elementAt(px, py)?.closest(USABLE); return e && !e.disabled ? e : null; };
  const hit = at(x, y); if (hit) return hit;
  for (const r of [16, 32, 48]) for (let a = 0; a < 8; a++) { const e = at(x + r * Math.cos(a * Math.PI / 4), y + r * Math.sin(a * Math.PI / 4)); if (e) return e; }
  return null;
}
// The nearest box under the cursor that can scroll, or the page it's in.
function scrollerAt(x, y) {
  const start = elementAt(x, y), doc = start?.ownerDocument ?? document;
  for (let e = start; e && e !== doc.body && e !== doc.documentElement; e = e.parentElement)
    if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e;
  return doc.scrollingElement;
}
const nameOf = e => (e.getAttribute('aria-label') || e.closest('label')?.textContent || e.textContent || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 44);

// fallback() gives the section's own link when the hand isn't near a control.
// onView(url, name) shows one of this site's own apps in the page. onNewTab(url, name, opened) says whether the browser allowed a tab.
// part is the 3D camera: { at, name, hover, grab, drag, drop, open }. Closing the hand on a part grabs it, opening lets go.
// canClose() is true while something is open that a held fist should close.
export function createTouchless({ cursor, label, fallback, part, canClose, onClose, onPoint, onView, onNewTab, onNothing }) {
  const commands = new Commands(), hold = new Hold(); let x = null, y = null, goal = null, over = null, scroller = null, wanted = 0, speed = 0, rest = 0, last = 0, fist = null, was = 'none', holding = false, live = true;
  const mark = e => {
    if (e === over) return;
    if (typeof over === 'string') { part.hover(null); over = null; }
    if (typeof e === 'string') { if (over) mark(null); over = e; part.hover(e); label.textContent = part.name(e); return; }
    if (over) { over.classList.remove('by-hand'); if (over.ownerDocument !== document) over.style.outline = ''; }
    over = e; label.textContent = e ? nameOf(e) : '';
    if (over) { over.classList.add('by-hand'); if (over.ownerDocument !== document) over.style.outline = '4px solid #e5251b'; }
  };
  const ring = v => cursor.style.setProperty('--hold', `${Math.round(v * 100)}%`);

  function open(e, px) {
    cursor.classList.remove('opened'); void cursor.offsetWidth; cursor.classList.add('opened'); hold.reset(); ring(0);
    if (!e) return onNothing();
    if (typeof e === 'string') return part.open(e);
    if (e.type === 'range') { const r = e.getBoundingClientRect(); e.value = +e.min + ((px - r.left) / r.width) * (e.max - e.min); return e.dispatchEvent(new Event('input', { bubbles: true })); }
    if (e.matches('input:not([type=checkbox]):not([type=file]),textarea')) return e.focus({ preventScroll: true });
    const here = e.ownerDocument.location;
    if (e.matches('a') && e.origin === here.origin && e.pathname !== here.pathname) return onView(e.href, nameOf(e));
    if (e.matches('a') && e.origin !== here.origin) {
      const tab = window.open(e.href, '_blank'); if (tab) tab.opener = null; // null: the browser blocked it
      return onNewTab(e.href, nameOf(e), !!tab);
    }
    e.click();
  }
  // Runs every frame, so movement stays smooth between webcam pictures.
  (function frame(ms) {
    if (!live) return;
    requestAnimationFrame(frame);
    const dt = Math.min(50, ms - last || 16); last = ms;
    if (goal) {
      const mix = 1 - Math.exp(-dt / 40); x = x === null ? goal.x : x + (goal.x - x) * mix; y = y === null ? goal.y : y + (goal.y - y) * mix;
      cursor.style.transform = `translate(${x}px,${y}px)`;
    }
    speed = wanted ? speed + (wanted - speed) * (1 - Math.exp(-dt / 120)) : 0; // stops at once
    rest += speed * dt / 1000; const whole = Math.trunc(rest);
    if (whole) { rest -= whole; scroller?.scrollBy({ top: whole, behavior: 'instant' }); }
  })(0);

  return {
    update(hand) {
      const ms = performance.now(), out = commands.update(hand, ms, { w: innerWidth, h: innerHeight });
      if (out.speed && !wanted) scroller = scrollerAt(out.x, out.y);
      wanted = out.speed; cursor.hidden = !!out.lost; cursor.dataset.pose = out.pose;
      const before = was; if (out.pose !== 'none') was = out.pose;
      if (out.lost) { if (holding) { holding = false; part.drop(false); } was = 'none'; goal = null; x = y = fist = null; mark(null); hold.reset(); ring(0); return out; }
      goal = { x: out.x, y: out.y }; cursor.classList.toggle('left', out.x > innerWidth * 0.7); cursor.classList.toggle('low', out.y > innerHeight * 0.8);
      if (holding) { // carrying a part: nothing else happens until the hand opens
        cursor.dataset.pose = 'hold'; ring(0);
        if (out.pose === 'open') { holding = false; part.drop(true); hold.reset(); } else part.drag(out.x, out.y);
        return out;
      }
      if (before === 'open' && (out.pose === 'fist' || out.pose === 'bunch')) {
        const id = !direct(out.aim.x, out.aim.y) && part.at(out.aim.x, out.aim.y);
        if (id) { mark(null); label.textContent = part.name(id); part.grab(id, out.x, out.y); holding = true; hold.reset(); cursor.dataset.pose = 'hold'; return out; }
      }
      if (out.open) { open(targetAt(out.open.x, out.open.y) ?? fallback(), out.open.x); return out; }
      if (out.pose === 'open') {
        fist = null; const hit = direct(out.x, out.y) ?? part.at(out.x, out.y) ?? targetAt(out.x, out.y); mark(hit ?? fallback()); onPoint(out.x, out.y);
        const held = hold.update(hit, out.x, out.y, ms); ring(held.progress); if (held.fire) open(hit, out.x);
      } else if (out.pose === 'fist') {
        mark(null); hold.reset(); fist ??= ms; const progress = canClose() ? (ms - fist) / CLOSE : 0;
        ring(Math.min(1, progress)); if (progress >= 1) { onClose(); fist = null; ring(0); }
      } else { fist = null; ring(0); if (out.pose !== 'bunch') { mark(null); if (out.pose !== 'none') hold.reset(); } }
      return out;
    },
    stop() { if (holding) part.drop(false); live = false; mark(null); ring(0); cursor.hidden = true; },
  };
}
