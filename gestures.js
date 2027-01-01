// Turns hand points into commands for the page:
// one finger = forward, two fingers = back, fist = stop, whole hand = point, holding still, or fingertips together then spread = open.
// No camera or page code here, so every rule can be tested.

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const TIPS = [4, 8, 12, 16, 20];

// Names the hand's shape from its 21 points in 3D. Each finger is measured against its own knuckle,
// so the size of the hand and its distance from the webcam don't matter.
export function pose(w) {
  const reach = [[8, 5], [12, 9], [16, 13], [20, 17]].map(([tip, knuckle]) => gap(w[tip], w[0]) / (gap(w[knuckle], w[0]) || 1e-6));
  const [index, middle, ring, little] = reach, mean = (index + middle + ring + little) / 4;
  if (Math.min(...reach) > 1.38) return 'open';
  if (index > 1.35 && middle > 1.4 && Math.max(ring, little) < 1.4) return 'two';
  if (index > 1.35 && index - Math.max(middle, ring) > 0.3) return 'one';
  if (mean < 1.1) return 'fist';
  const mid = ['x', 'y', 'z'].map(k => TIPS.reduce((n, t) => n + w[t][k], 0) / 5), center = { x: mid[0], y: mid[1], z: mid[2] };
  const spread = TIPS.reduce((n, t) => n + gap(w[t], center), 0) / 5 / (gap(w[0], w[9]) || 1e-6);
  return spread < 0.37 && mean < 1.5 ? 'bunch' : 'none';
}

const AREA = { left: 0.14, right: 0.86, top: 0.22, bottom: 0.82 }; // the part of the picture that covers the screen
const SETTLE = 130;  // ms a shape must last before it counts, so passing shapes are ignored
const LOST = 350;    // ms without a hand before everything stops
const ZOOM = 1100;   // ms allowed between fingertips together and the spread hand
const SLOW = 0.14, FAST = 0.4, RAMP = 1800; // scrolling, in screens a second: starts slow, then speeds up a little
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Commands {
  constructor() { this.clear(); }
  clear() { this.x = this.y = this.seen = null; this.now = 'none'; this.next = 'none'; this.since = 0; this.went = 0; this.go = 0; this.bunch = null; this.pointed = false; this.trail = []; }

  // hand: { points, world } or null. ms: time. view: { w, h } of the window.
  // Returns { x, y, pose, speed, open }: speed is pixels a second, and open is where something should open.
  update(hand, ms, view) {
    if (!hand) {
      if (this.seen === null || ms - this.seen > LOST) { this.clear(); return { lost: true, pose: 'none', speed: 0 }; }
      return { x: this.x, y: this.y, pose: this.now, speed: this.speed(ms, view) };
    }
    const palm = hand.points[9]; // steadier than the fingertips
    const tx = clamp((1 - palm.x - AREA.left) / (AREA.right - AREA.left), 0, 1) * view.w, ty = clamp((palm.y - AREA.top) / (AREA.bottom - AREA.top), 0, 1) * view.h;
    if (this.x === null) { this.x = tx; this.y = ty; }
    else { // steady when slow, quicker when fast
      const mix = 1 - Math.exp(-Math.max(1, ms - this.seen) / (45 + 170 / (1 + Math.hypot(tx - this.x, ty - this.y) / 40)));
      this.x += (tx - this.x) * mix; this.y += (ty - this.y) * mix;
    }
    this.seen = ms;
    this.trail.push({ x: this.x, y: this.y, ms }); while (this.trail.length > 1 && ms - this.trail[1].ms > 200) this.trail.shift();

    const shape = pose(hand.world);
    if (shape !== this.next) { this.next = shape; this.since = ms; }
    // A fist stops at once. An unclear shape only counts after longer, so scrolling doesn't stutter.
    const wait = shape === 'fist' && this.go ? 0 : shape === 'none' ? SETTLE * 2 : SETTLE;
    let open;
    if (shape !== this.now && ms - this.since >= wait) {
      // Only after pointing: a fist can look like fingertips together, and must never open anything.
      if (shape === 'bunch' && this.pointed) this.bunch = { x: this.trail[0].x, y: this.trail[0].y, ms };
      else if (shape === 'open' && this.bunch && ms - this.bunch.ms < ZOOM) { open = { x: this.bunch.x, y: this.bunch.y }; }
      if (!['bunch', 'none'].includes(shape)) { this.bunch = null; this.pointed = shape === 'open'; }
      const go = shape === 'one' ? 1 : shape === 'two' ? -1 : 0;
      if (go !== this.go) { this.go = go; this.went = ms; }
      this.now = shape;
    }
    if (this.now === 'bunch' && this.bunch) this.bunch.ms = ms;
    return { x: this.x, y: this.y, pose: this.now, speed: this.speed(ms, view), open, aim: this.trail[0] };
  }
  speed(ms, view) { return this.go * view.h * (SLOW + (FAST - SLOW) * clamp((ms - this.went) / RAMP, 0, 1)); }
}

// Opens something by holding the hand still on it. After opening or scrolling, the hand must
// move first, so whatever lands under a resting hand doesn't open by itself.
const WAIT = 350, HOLD = 1300, STILL = 36, MOVE = 60;
export class Hold {
  constructor() { this.reset(); }
  reset() { this.from = null; this.armed = false; this.target = null; }
  // target: what the hand points at, or null. Returns { progress: 0 to 1, fire }.
  update(target, x, y, ms) {
    this.from ??= { x, y };
    if (!this.armed && Math.hypot(x - this.from.x, y - this.from.y) > MOVE) this.armed = true;
    if (!target || !this.armed) { this.target = null; return { progress: 0, fire: false }; }
    if (target !== this.target || Math.hypot(x - this.at.x, y - this.at.y) > STILL) { this.target = target; this.at = { x, y, ms }; }
    const progress = Math.min(1, Math.max(0, (ms - this.at.ms - WAIT) / HOLD));
    if (progress < 1) return { progress, fire: false };
    this.reset(); this.from = { x, y };
    return { progress: 0, fire: true };
  }
}
