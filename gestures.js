// Turns hand points into touchscreen gestures: move, press, scroll, flick, swipe and tap.
// No camera or page code here, so every rule can be tested.

const flat = (a, b, aspect) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
const deep = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// Gap between thumb and fingertip, compared with the palm. Measured on 138 photos of real
// hands: 21 of 23 pinches were under 0.3, and every open hand was over 0.45.
export function pinchGap(p, aspect = 4 / 3) {
  return flat(p[4], p[8], aspect) / Math.max(flat(p[0], p[9], aspect), 1.2 * flat(p[5], p[17], aspect), 1e-6);
}
// In a fist the thumb can touch the finger too, but the fingertip is folded back to the palm.
export const fingerOut = world => deep(world[8], world[0]) / (deep(world[5], world[0]) || 1e-6) > 1.15;

const CLOSE = 0.3, OPEN = 0.45;
const AREA = { left: 0.18, right: 0.82, top: 0.16, bottom: 0.72 }; // the part of the picture that covers the screen
const SLOP = 26, TAP = 900, LOOKBACK = 110, LOST = 300, SPEED = 1.9;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Gestures {
  constructor() { this.clear(); }
  clear() { this.x = this.y = this.seen = null; this.press = null; this.trail = []; }

  // hand: { points, world, aspect } or null. ms: time. view: { w, h } of the window.
  // Returns { x, y, down, events } in window pixels, or { lost: true, events }.
  update(hand, ms, view) {
    const events = [];
    if (!hand) {
      if (this.seen === null || ms - this.seen > LOST) { if (this.press?.axis === 'y') events.push({ type: 'flick', speed: 0 }); this.clear(); return { lost: true, events }; }
      return { x: this.x, y: this.y, down: !!this.press, events };
    }
    const { points: p, world, aspect } = hand;
    // The spot between thumb and finger, mirrored like a mirror image.
    const tx = clamp((1 - (p[4].x + p[8].x) / 2 - AREA.left) / (AREA.right - AREA.left), 0, 1) * view.w;
    const ty = clamp(((p[4].y + p[8].y) / 2 - AREA.top) / (AREA.bottom - AREA.top), 0, 1) * view.h;
    if (this.x === null) { this.x = tx; this.y = ty; }
    else {
      // Steady when slow, quick when fast.
      const dt = Math.max(1, ms - this.seen), far = Math.hypot(tx - this.x, ty - this.y);
      const mix = 1 - Math.exp(-dt / (18 + 110 / (1 + far / 22)));
      this.x += (tx - this.x) * mix; this.y += (ty - this.y) * mix;
    }
    this.seen = ms;
    this.trail.push({ x: this.x, y: this.y, ms }); while (this.trail.length > 1 && ms - this.trail[1].ms > 260) this.trail.shift();

    const gap = pinchGap(p, aspect);
    if (!this.press) {
      if (gap < CLOSE && fingerOut(world)) {
        // Closing the fingers moves the spot a little, so aim where it was just before.
        const aim = this.trail.findLast(t => ms - t.ms >= LOOKBACK) ?? this.trail[0];
        this.press = { ms, x: this.x, y: this.y, lastX: this.x, lastY: this.y, aimX: aim.x, aimY: aim.y, axis: null };
        events.push({ type: 'press', x: aim.x, y: aim.y });
      }
    } else {
      const q = this.press, dx = this.x - q.x, dy = this.y - q.y;
      if (!q.axis && Math.hypot(dx, dy) > SLOP) { q.axis = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'x' : 'y'; q.lastY = this.y; }
      if (q.axis === 'y' && this.y !== q.lastY) events.push({ type: 'scroll', dy: (q.lastY - this.y) * SPEED });
      q.lastX = this.x; q.lastY = this.y;
      if (gap > OPEN) {
        if (!q.axis) { if (ms - q.ms < TAP) events.push({ type: 'tap', x: q.aimX, y: q.aimY }); }
        else if (q.axis === 'x') { if (Math.abs(dx) > view.w * 0.14) events.push({ type: 'swipe', step: dx < 0 ? 1 : -1 }); }
        else {
          const a = this.trail.find(t => ms - t.ms <= 140) ?? this.trail.at(-1), span = ms - a.ms;
          events.push({ type: 'flick', speed: span > 20 ? ((a.y - this.y) / span) * SPEED : 0 });
        }
        this.press = null;
      }
    }
    return { x: this.x, y: this.y, down: !!this.press, events };
  }
}
