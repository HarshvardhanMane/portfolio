// Uses the page by hand: draws the cursor and carries out what gestures.js recognises.
import { Gestures } from './gestures.js';

const USABLE = 'a[href],button,input,textarea,label,summary';
const still = matchMedia('(prefers-reduced-motion:reduce)');

// What's under the cursor, or a control close to it, since a hand is less exact than a mouse.
export function targetAt(x, y, ignore) {
  const at = (px, py) => { const e = document.elementFromPoint(px, py)?.closest(USABLE); return e && !e.disabled && !ignore?.contains(e) ? e : null; };
  const hit = at(x, y); if (hit) return hit;
  for (const r of [14, 28, 42]) for (let a = 0; a < 8; a++) { const e = at(x + r * Math.cos(a * Math.PI / 4), y + r * Math.sin(a * Math.PI / 4)); if (e) return e; }
  return null;
}
// The nearest box under the cursor that can scroll, or the page.
function scrollerAt(x, y) {
  for (let e = document.elementFromPoint(x, y); e && e !== document.body && e !== document.documentElement; e = e.parentElement)
    if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e;
  return document.scrollingElement;
}

export function createTouchless({ cursor, onUse, onSwipe, onPoint }) {
  const gestures = new Gestures(); let scroller = null, owed = 0, glide = 0, x = null, y = null, goal = null, over = null, last = 0, live = true;
  const mark = e => { if (e === over) return; over?.classList.remove('by-hand'); over = e; over?.classList.add('by-hand'); };
  const scroll = d => scroller?.scrollBy({ top: d, behavior: 'instant' });

  function tap(px, py) {
    const e = targetAt(px, py); cursor.classList.remove('tap'); void cursor.offsetWidth; cursor.classList.add('tap');
    if (!e) return;
    if (e.type === 'range') {
      const r = e.getBoundingClientRect(); e.value = +e.min + ((px - r.left) / r.width) * (e.max - e.min); e.dispatchEvent(new Event('input', { bubbles: true }));
    } else { if (e.matches('input,textarea')) e.focus({ preventScroll: true }); else e.click(); }
    onUse('tap');
  }
  // Runs every frame, so movement stays smooth between webcam pictures.
  (function frame(ms) {
    if (!live) return;
    requestAnimationFrame(frame);
    const dt = Math.min(50, ms - last || 16); last = ms;
    if (goal) {
      const mix = 1 - Math.exp(-dt / 28); x = x === null ? goal.x : x + (goal.x - x) * mix; y = y === null ? goal.y : y + (goal.y - y) * mix;
      cursor.style.transform = `translate(${x}px,${y}px)`;
    }
    if (Math.abs(owed) > 0.5) { const d = owed * (1 - Math.exp(-dt / 30)); owed -= d; scroll(d); }
    if (Math.abs(glide) > 0.03) { scroll(glide * dt); glide *= Math.exp(-dt / 420); } else glide = 0;
  })(0);

  return {
    update(hand) {
      const out = gestures.update(hand, performance.now(), { w: innerWidth, h: innerHeight });
      for (const e of out.events) {
        if (e.type === 'press') { glide = owed = 0; scroller = scrollerAt(e.x, e.y); }
        else if (e.type === 'scroll') { owed += e.dy; onUse('scroll'); }
        else if (e.type === 'flick') glide = still.matches ? 0 : Math.max(-4, Math.min(4, e.speed));
        else if (e.type === 'swipe') { onSwipe(e.step); onUse('swipe'); }
        else if (e.type === 'tap') tap(e.x, e.y);
      }
      cursor.hidden = !!out.lost; cursor.classList.toggle('down', !!out.down);
      if (out.lost) { goal = null; x = y = null; mark(null); return out; }
      goal = { x: out.x, y: out.y };
      if (!out.down) { mark(targetAt(out.x, out.y)); onPoint(out.x, out.y); }
      return out;
    },
    stop() { live = false; mark(null); cursor.hidden = true; },
  };
}
