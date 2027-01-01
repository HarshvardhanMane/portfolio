// The living cursor: an exact dot, and a ring that trails it, wraps buttons and says what it can do.
// For a mouse or trackpad only. Text fields, dialogs and embedded apps keep the normal cursor.

// Moves a value towards a goal like a soft spring. Small steps keep it the same at any frame rate.
export class Spring {
  constructor(value, { stiff = 420, damp = 34 } = {}) { this.value = this.goal = value; this.speed = 0; this.stiff = stiff; this.damp = damp; }
  step(ms) {
    for (let left = Math.min(ms, 64) / 1000; left > 0; left -= 0.004) {
      const dt = Math.min(0.004, left); this.speed += ((this.goal - this.value) * this.stiff - this.speed * this.damp) * dt; this.value += this.speed * dt;
    }
    if (Math.abs(this.goal - this.value) < 0.05 && Math.abs(this.speed) < 0.5) { this.value = this.goal; this.speed = 0; }
    return this.value;
  }
  jump(v) { this.value = this.goal = v; this.speed = 0; }
  get resting() { return this.value === this.goal && !this.speed; }
}
// How far a button leans towards the cursor: a fifth of the way, never more than 7 px.
export const lean = (from, to) => Math.max(-7, Math.min(7, (to - from) * 0.2));
// A thrown thing keeps moving and slows down. Speed is per ms.
export const slowDown = (speed, ms) => { const s = speed * Math.exp(-ms / 600); return Math.abs(s) < 0.00002 ? 0 : s; };

// Speed at the end of a drag, in pixels a ms. points are [x, y, time]. Waiting before letting go is not a throw.
export function throwSpeed(points, now) {
  const end = points.at(-1); if (!end || now - end[2] > 110) return [0, 0];
  const earlier = points.filter(p => end[2] - p[2] > 12), start = earlier.find(p => end[2] - p[2] < 110) ?? earlier.at(-1);
  if (!start || end[2] - start[2] > 260) return [0, 0];
  return [(end[0] - start[0]) / (end[2] - start[2]), (end[1] - start[1]) / (end[2] - start[2])];
}

const USABLE = 'a[href],button,summary,label', NORMAL = 'input,textarea,select,dialog,iframe', RING = 38;

// hint(target) returns { text, size } for places that aren't controls, such as the 3D camera, or null.
export function createCursor({ dot, ring, label, hint }) {
  const s = { x: new Spring(0), y: new Spring(0), w: new Spring(RING), h: new Spring(RING), r: new Spring(RING / 2) };
  let x = 0, y = 0, on = false, shown = false, held = null, box = null, running = false, last = 0, pressed = false;
  const root = document.documentElement;

  function release() { if (held) { held.style.translate = ''; held = box = null; } }
  function hide() { if (!shown) return; shown = false; release(); root.classList.remove('living'); }
  function aim(target) {
    const control = target.closest(USABLE), rect = control?.getBoundingClientRect();
    if (control && !control.disabled && rect.width < 460 && rect.height < 150) {
      if (control !== held) { release(); held = control; box = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, w: rect.width, h: rect.height, r: parseFloat(getComputedStyle(control).borderTopLeftRadius) || 6 }; }
      const dx = lean(box.x, x), dy = lean(box.y, y); if (!control.closest('p:not(.actions):not(.links),li,small')) held.style.translate = `${dx}px ${dy}px`; // links in text stay put
      const pad = pressed ? 2 : 6;
      s.x.goal = box.x + dx; s.y.goal = box.y + dy; s.w.goal = box.w + pad * 2; s.h.goal = box.h + pad * 2; s.r.goal = Math.min(box.r, box.h / 2) + pad; say('');
      ring.classList.add('wraps');
    } else {
      release(); ring.classList.remove('wraps'); const tip = hint(target), size = (tip?.size ?? RING) * (pressed ? 0.72 : 1);
      s.x.goal = x; s.y.goal = y; s.w.goal = s.h.goal = size; s.r.goal = size / 2; say(tip?.text ?? '');
    }
  }
  const say = text => { if (label.textContent !== text) label.textContent = text; };
  function draw(ms) {
    if (!shown) { running = false; return; }
    const dt = ms - last; last = ms;
    for (const k in s) s[k].step(dt);
    // Stretches along its path while it travels.
    const fast = ring.classList.contains('wraps') ? 0 : Math.min(0.35, Math.hypot(s.x.speed, s.y.speed) / 5200), turn = fast ? Math.atan2(s.y.speed, s.x.speed) : 0;
    ring.style.width = `${s.w.value}px`; ring.style.height = `${s.h.value}px`; ring.style.borderRadius = `${s.r.value}px`;
    ring.style.transform = `translate(${s.x.value - s.w.value / 2}px,${s.y.value - s.h.value / 2}px) rotate(${turn}rad) scale(${1 + fast},${1 - fast}) rotate(${-turn}rad)`;
    if (Object.values(s).every(v => v.resting)) { running = false; return; }
    requestAnimationFrame(draw);
  }
  function wake() { if (!running && shown) { running = true; last = performance.now(); requestAnimationFrame(draw); } }
  function move(e) {
    if (!on || e.pointerType !== 'mouse') return;
    if (!e.isTrusted) return hide(); // moved by hand, which has its own cursor
    x = e.clientX; y = e.clientY; const target = document.elementFromPoint(x, y);
    if (!target || target.closest(NORMAL)) return hide();
    if (!shown) { shown = true; root.classList.add('living'); s.x.jump(x); s.y.jump(y); }
    dot.style.transform = label.parentElement.style.transform = `translate(${x}px,${y}px)`; label.classList.toggle('left', x > innerWidth - 130);
    aim(target); wake();
  }
  // Things move under a still mouse when the page scrolls or a panel opens, so look again.
  let again = 0;
  const refresh = () => { if (shown && !again) again = requestAnimationFrame(() => { again = 0; if (!shown) return; release(); const t = document.elementFromPoint(x, y); if (!t || t.closest(NORMAL)) return hide(); aim(t); wake(); }); };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('scroll', refresh, { passive: true, capture: true });
  addEventListener('pointerdown', e => { if (!shown || e.pointerType !== 'mouse') return; pressed = true; ring.classList.remove('beat'); move(e); });
  addEventListener('pointerup', e => { if (!pressed) return; pressed = false; if (shown) { void ring.offsetWidth; ring.classList.add('beat'); move(e); setTimeout(refresh, 60); } });
  root.addEventListener('pointerleave', hide); addEventListener('blur', hide);
  return { enable(v) { on = v; if (!v) hide(); }, refresh };
}
