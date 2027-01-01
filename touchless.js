// Uses the page by hand. There's no cursor: what the hand points at gets a frame that fills up. Carries out what gestures.js recognises.
import { Commands, Hold } from './gestures.js';

const USABLE = 'a[href],button,input,textarea,label,summary', CLOSE = 1100;

// The element at a point, looking inside an app that is open in the page.
function elementAt(x, y) {
  const e = document.elementFromPoint(x, y);
  if (e?.tagName !== 'IFRAME') return e;
  try { const r = e.getBoundingClientRect(); return e.contentDocument.elementFromPoint(x - r.left, y - r.top) ?? e; } catch { return e; }
}
// What's under the cursor, or a control close to it, since a hand is less exact than a mouse.
function targetAt(x, y) {
  const at = (px, py) => { const e = elementAt(px, py)?.closest(USABLE); return e && !e.disabled ? e : null; };
  const hit = at(x, y); if (hit) return hit;
  for (const r of [18, 38, 60, 84]) for (let a = 0; a < 8; a++) { const e = at(x + r * Math.cos(a * Math.PI / 4), y + r * Math.sin(a * Math.PI / 4)); if (e) return e; }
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
// onStep(1 or -1) goes to the next or previous scene, again and again while the fingers stay up. scrolls(x, y) is true where they should scroll instead.
// canClose() is true while something is open that a held fist should close.
export function createTouchless({ frame, dot, inApp, fallback, onStep, scrolls, canClose, onClose, onPoint, onView, onNewTab, onNothing }) {
  const commands = new Commands(), hold = new Hold(); let x = null, y = null, goal = null, over = null, scroller = null, wanted = 0, speed = 0, rest = 0, last = 0, fist = null, stepped = 0, live = true;
  const mark = e => { over = e; };
  const ring = v => frame.style.setProperty('--hold', `${Math.round(v * 100)}%`);
  // Keeps the frame on its target, also when that's inside an app.
  function outline() {
    frame.hidden = !over?.isConnected; if (frame.hidden) return; const r = over.getBoundingClientRect(); let dx = 0, dy = 0;
    if (over.ownerDocument !== document) { const f = over.ownerDocument.defaultView.frameElement?.getBoundingClientRect(); dx = f?.left ?? 0; dy = f?.top ?? 0; }
    frame.style.transform = `translate(${r.left + dx - 7}px,${r.top + dy - 7}px)`; frame.style.width = `${r.width + 14}px`; frame.style.height = `${r.height + 14}px`; frame.style.borderRadius = `${Math.min(parseFloat(getComputedStyle(over).borderTopLeftRadius) || 8, r.height / 2) + 7}px`;
  }

  function open(e, px) {
    frame.classList.remove('opened'); void frame.offsetWidth; frame.classList.add('opened'); hold.reset(); ring(0);
    if (!e) return onNothing();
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
      dot.style.transform = `translate(${x}px,${y}px)`;
    }
    outline();
    speed = wanted ? speed + (wanted - speed) * (1 - Math.exp(-dt / 120)) : 0; // stops at once
    rest += speed * dt / 1000; const whole = Math.trunc(rest);
    if (whole) { rest -= whole; scroller?.scrollBy({ top: whole, behavior: 'instant' }); }
  })(0);

  return {
    update(hand) {
      const ms = performance.now(), out = commands.update(hand, ms, { w: innerWidth, h: innerHeight });
      if (out.speed && !wanted) scroller = scrollerAt(out.x, out.y);
      if (out.speed && !scrolls(out.x, out.y)) { if (ms - stepped > 1700) { stepped = ms; onStep(Math.sign(out.speed)); } out.speed = 0; } else if (!out.speed) stepped = Math.min(stepped, ms - 1100);
      wanted = out.speed; dot.hidden = !!out.lost || !inApp();
      if (out.lost) { goal = null; x = y = fist = null; mark(null); hold.reset(); ring(0); return out; }
      goal = { x: out.x, y: out.y }; onPoint(out.x, out.y, out.pose);
      if (out.open) { open(targetAt(out.open.x, out.open.y) ?? fallback(), out.open.x); return out; }
      if (out.pose === 'open') {
        fist = null; const hit = targetAt(out.x, out.y); mark(hit ?? fallback());
        const held = hold.update(hit, out.x, out.y, ms); ring(held.progress); if (held.fire) open(hit, out.x);
      } else if (out.pose === 'fist') {
        mark(null); hold.reset(); fist ??= ms; const progress = canClose() ? (ms - fist) / CLOSE : 0;
        ring(Math.min(1, progress)); if (progress >= 1) { onClose(); fist = null; ring(0); }
      } else { fist = null; ring(0); if (out.pose !== 'bunch') { mark(null); if (out.pose !== 'none') hold.reset(); } }
      return out;
    },
    stop() { live = false; mark(null); ring(0); frame.hidden = dot.hidden = true; },
  };
}
