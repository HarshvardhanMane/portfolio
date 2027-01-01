// Uses the page by hand: draws the cursor and carries out what gestures.js recognises.
import { Commands } from './gestures.js';

const USABLE = 'a[href],button,input,textarea,label,summary';

// What's under the cursor, or a control close to it, since a hand is less exact than a mouse.
function targetAt(x, y) {
  const at = (px, py) => { const e = document.elementFromPoint(px, py)?.closest(USABLE); return e && !e.disabled ? e : null; };
  const hit = at(x, y); if (hit) return hit;
  for (const r of [16, 32, 48]) for (let a = 0; a < 8; a++) { const e = at(x + r * Math.cos(a * Math.PI / 4), y + r * Math.sin(a * Math.PI / 4)); if (e) return e; }
  return null;
}
// The nearest box under the cursor that can scroll, or the page.
function scrollerAt(x, y) {
  for (let e = document.elementFromPoint(x, y); e && e !== document.body && e !== document.documentElement; e = e.parentElement)
    if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e;
  return document.scrollingElement;
}

// fallback() gives the section's own link when the hand isn't near a control.
// onNewTab(url, name, opened) reports whether the browser allowed a new tab.
export function createTouchless({ cursor, fallback, onUse, onPoint, onNewTab, onNothing }) {
  const commands = new Commands(); let x = null, y = null, goal = null, over = null, scroller = null, wanted = 0, speed = 0, rest = 0, last = 0, live = true;
  const mark = e => { if (e === over) return; over?.classList.remove('by-hand'); over = e; over?.classList.add('by-hand'); };
  const pick = (px, py) => targetAt(px, py) ?? fallback();

  function open(px, py) {
    const e = pick(px, py); cursor.classList.remove('opened'); void cursor.offsetWidth; cursor.classList.add('opened');
    if (!e) return onNothing();
    onUse('open');
    if (e.type === 'range') { const r = e.getBoundingClientRect(); e.value = +e.min + ((px - r.left) / r.width) * (e.max - e.min); return e.dispatchEvent(new Event('input', { bubbles: true })); }
    if (e.matches('input,textarea')) return e.focus({ preventScroll: true });
    if (e.matches('a') && e.origin !== location.origin || e.matches('a') && e.pathname !== location.pathname) {
      const tab = window.open(e.href, '_blank'); if (tab) tab.opener = null; // null: the browser blocked it
      return onNewTab(e.href, e.textContent.trim(), !!tab);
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
      const out = commands.update(hand, performance.now(), { w: innerWidth, h: innerHeight });
      if (out.speed && !wanted) { scroller = scrollerAt(out.x, out.y); onUse(out.speed > 0 ? 'one' : 'two'); }
      wanted = out.speed; cursor.hidden = !!out.lost; cursor.dataset.pose = out.pose;
      if (out.lost) { goal = null; x = y = null; mark(null); return out; }
      goal = { x: out.x, y: out.y };
      if (out.open) open(out.open.x, out.open.y);
      if (out.pose === 'open') { mark(pick(out.x, out.y)); onPoint(out.x, out.y); } else if (out.pose !== 'bunch') mark(null);
      return out;
    },
    stop() { live = false; mark(null); cursor.hidden = true; },
  };
}
