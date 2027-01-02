// How Fuzzy moves, without any drawing, so that it can be tested in Node.
// A story is a list of key poses in time. Springs carry him from one pose to the next, which gives
// every movement weight: it starts late, goes a little too far, and settles.
import { clamp, smooth } from './math.js';

// Follows a goal like a weight on a spring. hz is how fast, damp is how little it wobbles (1 is none).
export class Spring {
  constructor(value = 0, hz = 3, damp = 0.6) { Object.assign(this, { value, hz, damp, speed: 0 }); }
  to(goal, dt) { if (!Number.isFinite(goal)) return this.value; const w = this.hz * Math.PI * 2, n = Math.max(1, Math.ceil(dt * this.hz * 24)), h = dt / n; for (let i = 0; i < n; i++) { this.speed += ((goal - this.value) * w * w - this.speed * 2 * this.damp * w) * h; this.value += this.speed * h; } return this.value; }
  set(value) { this.value = value; this.speed = 0; }
}

// What each feeling does to his face. brow is [height, slope]: a positive slope lifts the inner ends, as worry does.
// up and low are how far the lids close, smile goes from -1 to 1, and open is a mouth that stands open without a word.
const plain = { brow: [0.02, 0.05], odd: 0, up: 0.06, low: 0, pupil: 1, smile: 0.6, open: 0, wide: 1, puff: 0 };
export const faces = Object.fromEntries(Object.entries({
  neutral: {}, happy: { brow: [0.06, 0.08], low: 0.24, smile: 1, pupil: 1.06 }, joy: { brow: [0.13, 0.1], up: -0.02, low: 0.34, smile: 1, open: 0.78, wide: 1.5, pupil: 1.08, puff: 0.03 },
  sad: { brow: [0.02, 0.5], up: 0.26, smile: -0.75, pupil: 1.12 }, surprised: { brow: [0.2, 0.08], up: -0.12, smile: 0, open: 0.5, wide: 0.75, pupil: 0.84, puff: 0.1 },
  scared: { brow: [0.17, 0.55], up: -0.12, smile: -0.6, open: 0.4, wide: 1.1, pupil: 0.72, puff: 0.16 }, proud: { brow: [0.09, -0.08], up: 0.34, low: 0.18, smile: 0.95 },
  confused: { brow: [0.05, 0.12], odd: 0.12, up: 0.1, smile: -0.3, wide: 0.8 }, tired: { brow: [-0.02, 0.4], up: 0.42, low: 0.08, smile: -0.25, open: 0.34 }, strain: { brow: [-0.04, -0.34], up: 0.22, low: 0.34, smile: -0.5, wide: 1.1, pupil: 0.92 },
  focus: { brow: [0, -0.13], up: 0.16, low: 0.1, smile: 0.2, pupil: 0.95 }, sleepy: { brow: [-0.02, 0.2], up: 0.6, low: 0.05, smile: 0.2 }, yawn: { brow: [0.14, 0.3], up: 0.8, low: 0.3, smile: 0, open: 1, wide: 0.85 }, bliss: { brow: [0.08, 0.12], up: 0.62, low: 0.5, smile: 1 },
}).map(([name, f]) => [name, { ...plain, ...f }]));

// How far each finger is bent: thumb, then three fingers from the inside out, then how far they spread.
export const hands = { relax: [0.35, 0.45, 0.55, 0.65, 0.1], open: [-0.1, 0, 0, 0, 0.3], flat: [0.25, 0.04, 0.04, 0.04, 0.02], point: [1, 0, 1.55, 1.55, 0], two: [1.1, 0, 0, 1.55, 0.22], three: [1.1, 0, 0, 0, 0.3], fist: [0.9, 1.5, 1.5, 1.5, 0], thumb: [-0.45, 1.5, 1.5, 1.5, 0], cup: [0.1, 0.5, 0.5, 0.5, 0.16] };

const UP = [0, 1, 0], FRONT = [0, 0, 1], SKY = [0, 1, 0.35], ME = [0, 0, -1];
// Both hands in mirror image, and the same hand for either side. d is -1 for the hand on the left of the picture.
const both = (x, y, z, more) => ({ A: [-x, y, z], B: [x, y, z], ...more });
const two = (h, palm, finger) => ({ hA: h, hB: h, ...(palm && { pA: palm, pB: palm }), ...(finger && { fA: [-finger[0], finger[1], finger[2]], fB: finger }) });
const hip = { A: [-1.24, 0.98, 0.62], hA: 'fist' };

// A squat exercise: four squats, then a rest in which he catches his breath.
const SQUAT = 2.6, SET = 4, REST = 4.6, ROUND = SQUAT * SET + REST;
export function exercise(s) {
  const round = Math.floor(s / ROUND), at = s % ROUND, rest = at - SQUAT * SET, k = Math.min(SET, Math.floor((at + 0.35) / SQUAT)), u = (at % SQUAT) / SQUAT;
  return { bend: rest >= 0 || u < 0.18 ? 0 : (1 - Math.cos((u - 0.18) / 0.82 * Math.PI * 2)) / 2, count: round * SET + k, rest, rep: Math.floor(at / SQUAT) };
}

// length: after this many seconds it starts again. keys: [second, pose]. do is something that happens once: a hop, a fright.
// swing moves a hand back and forth: [hand, x, y, z, speed]. busy hands aren't free for gestures while he talks.
export const stories = {
  wave: { length: 10, keys: [
    [0, { B: [1.2, 1.1, 0.9], hB: 'open', squat: 0.16, tilt: 0.05, face: 'surprised' }],
    [0.22, { B: [1.66, 2.3, 0.55], hB: 'open', pB: FRONT, swing: ['B', 0.3, -0.05, 0, 9], tilt: -0.11, x: -0.08, face: 'joy' }],
    [2.7, { ...hip, B: [1.38, 0.72, 0.4], x: 0.1, tilt: 0.05, face: 'happy' }],
    [4.6, { ...both(1.25, 1.2, 1.25), ...two('open', SKY), x: 0, face: 'joy' }],
    [6.1, { ...both(1.35, 0.55, 0), squat: 0.5, face: 'happy' }], [6.32, { ...both(1.5, 2.25, 0.4), ...two('open', FRONT), do: 'hop', face: 'joy' }], [7.1, { face: 'happy', x: -0.06 }],
  ] },
  think: { length: 10, keys: [
    [0, { B: [0.5, 1.14, 1.5], hB: 'point', fB: [-0.35, 0.9, 0.1], pB: ME, swing: ['B', 0, 0.05, 0, 7], ...hip, tilt: 0.12, look: [-0.5, 0.55], face: 'focus' }],
    [2.6, { B: [0.5, 1.14, 1.5], hB: 'point', fB: [-0.35, 0.9, 0.1], pB: ME, swing: ['B', 0, 0.05, 0, 7], ...hip, tilt: -0.08, x: -0.08, look: [0.6, 0.6], face: 'confused' }],
    [5, { B: [0.8, 0.9, 1.2], hB: 'fist', A: [-1.3, 0.7, 0.4], squat: 0.34, nod: 0.12, face: 'focus' }],
    [5.28, { B: [1.2, 2.45, 0.85], hB: 'point', fB: UP, pB: FRONT, A: [-1.4, 0.95, 0.5], do: 'hop', face: 'joy' }], [6.5, { B: [1.2, 2.2, 0.95], hB: 'point', fB: UP, pB: FRONT, ...hip, face: 'proud', tilt: -0.06 }], [8.6, { look: [0, 0.5], x: 0.06, face: 'happy' }],
  ] },
  squat: { busy: true, pose(s) {
    const { bend, rest, rep } = exercise(s);
    if (rest < 0) return { stance: 0.66, ...both(1.0, 1.3 - bend * 0.06, 1.5), ...two('flat', [0, -1, 0]), squat: bend, quick: true, nod: bend * 0.06, face: bend > 0.35 ? ['focus', 'focus', 'strain', 'strain'][rep] : ['happy', 'focus', 'focus', 'tired'][rep] };
    if (rest < 1.7) return { stance: 0.66, ...both(0.66, 0.78, 1.25), ...two('flat', [0, -1, 0]), squat: 0.3, nod: 0.2 + Math.sin(s * 8) * 0.04, face: 'tired', look: [0, -0.5] };
    if (rest < 2.05) return { stance: 0.66, B: [0.1, 2.05, 1.5], hB: 'flat', fB: [-1, 0.2, 0], pB: ME, A: [-0.95, 0.75, 1], tilt: 0.1, face: 'tired' };
    if (rest < 2.7) return { stance: 0.66, B: [1.45, 2.05, 1], hB: 'flat', fB: [-1, 0.3, 0], pB: ME, A: [-0.95, 0.75, 1], tilt: -0.12, face: 'tired' };
    return { stance: 0.66, ...both(1.28, 1.35, 0.85), ...two('fist', [0, 0, -1], [0.2, 1, 0]), squat: 0.12 + Math.abs(Math.sin(s * 7)) * 0.1, face: 'focus' };
  } },
  scan: { busy: true, length: 8.4, keys: [
    [0, { ...both(1.42, 0.52, 0.2), ...two('flat'), face: 'surprised', look: 'ring' }], [1, { ...both(1.42, 0.52, 0.2), ...two('flat'), face: 'neutral', look: 'ring' }],
    [3.5, { ...both(0.62, 0.98, 1.45), ...two('flat', ME, [-0.8, 0.3, 0]), face: 'joy', shiver: 1, squat: 0.18, nod: 0.1 }], [5.4, { ...both(1.42, 0.52, 0.2), ...two('flat'), face: 'surprised', look: [0, 0.1] }], [6.2, { ...both(1.42, 0.52, 0.2), ...two('flat'), face: 'proud', look: [0.7, 0.7] }],
  ] },
  movie: { busy: true, length: 13, keys: [
    ...[0, 1.7, 3.4, 5.1].flatMap((t, i) => [[t, { A: [-0.5, 0.82, 1.45], hA: 'cup', B: [0.3, 1.18, 1.62], hB: 'cup', fB: [-0.4, -1, 0], face: i % 2 ? 'focus' : 'happy' }], [t + 0.6, { A: [-0.5, 0.82, 1.45], hA: 'cup', B: [0.3, 1.5, 1.62], hB: 'fist', fB: [-0.7, 0.5, 0], pB: ME, open: 0.9, face: 'focus' }], [t + 0.95, { A: [-0.5, 0.82, 1.45], hA: 'cup', B: [0.85, 1.0, 1.3], chew: true, face: i % 2 ? 'focus' : 'happy' }]]),
    [6.8, { A: [-0.6, 1.02, 1.5], hA: 'cup', B: [1.5, 2.15, 0.7], hB: 'open', pB: FRONT, do: 'fright', face: 'scared' }], [7.5, { A: [-0.5, 0.9, 1.45], hA: 'cup', B: [0.36, 1.98, 1.72], hB: 'open', fB: [-0.5, 0.85, 0], pB: ME, squat: 0.3, x: 0.14, tilt: 0.1, shiver: 0.35, face: 'scared' }],
    [9.3, { A: [-0.5, 0.85, 1.45], hA: 'cup', B: [0.72, 1.55, 1.6], hB: 'open', fB: [-0.3, 0.9, 0], pB: ME, squat: 0.14, x: 0.06, face: 'confused' }], [10.6, { A: [-0.5, 0.82, 1.45], hA: 'cup', B: [0.9, 0.95, 1.25], look: [-0.25, -0.9], nod: 0.16, face: 'sad' }], [12, { A: [-0.5, 0.82, 1.45], hA: 'cup', B: [0.9, 0.95, 1.25], face: 'happy' }],
  ] },
  salute: { length: 10, keys: [
    [0, { B: [1.25, 0.6, 0.9], squat: 0.12, face: 'focus' }], [0.2, { B: [0.98, 2.2, 1.05], hB: 'flat', fB: [-0.9, 0.42, 0.1], pB: [0, -0.5, 0.8], A: [-1.3, 0.6, 0.25], hA: 'flat', nod: -0.1, face: 'proud' }],
    [3, { ...both(1.32, 0.6, 0.2), ...two('flat'), nod: -0.06, face: 'focus' }], [3.8, { ...both(1.32, 0.6, 0.2), ...two('flat'), turn: -0.35, look: [-0.8, 0], face: 'focus' }], [5.2, { ...both(1.32, 0.6, 0.2), ...two('flat'), turn: 0.35, look: [0.8, 0], face: 'focus' }],
    [6.6, { B: [1.1, 0.8, 1], squat: 0.3, face: 'happy' }], [6.82, { B: [1.02, 1.42, 1.5], hB: 'thumb', fB: [-1, 0, 0.1], pB: ME, ...hip, do: 'hop', face: 'joy' }], [7.9, { B: [1.02, 1.42, 1.5], hB: 'thumb', fB: [-1, 0, 0.1], pB: ME, ...hip, tilt: -0.08, face: 'happy' }],
  ] },
  hungry: { length: 9, keys: [
    [0, { ...both(1, 1.35, 1.5), ...two('open', [0, -0.4, 0.8]), swing: ['AB', 0, 0.1, 0.12, 6], nod: -0.06, face: 'joy' }], [2.5, { B: [0.35, 0.86, 1.5], hB: 'flat', fB: [-1, 0.1, 0], pB: ME, swing: ['B', 0.2, 0.12, 0, 5], A: [-1.3, 0.8, 0.5], tilt: 0.1, face: 'sad' }],
    [5, { B: [0.52, 1.32, 1.62], hB: 'point', fB: [-0.8, 0.5, 0], pB: ME, swing: ['B', 0.06, 0.05, 0, 9], A: [-1.3, 1.15, 0.9], hA: 'open', pA: SKY, open: 0.8, x: 0.06, face: 'happy' }], [6.9, { ...both(1.2, 0.7, 0.6), ...two('fist'), squat: 0.4, face: 'happy' }], [7.1, { ...both(1.15, 1.6, 1.3), ...two('open', [0, -0.3, 0.9]), do: 'hop', face: 'joy' }],
  ] },
  point: { length: 10.5, keys: [
    [0, { side: [1.15, 1.1, 1.1], squat: 0.14, hand: 'point', face: 'happy' }], [0.2, { side: [1.95, 1.72, 0.75], hand: 'point', tilt: 0.06, lean: 0.1, toText: true, face: 'happy' }], [3.6, { side: [1.7, 1.2, 1.1], hand: 'open', palm: SKY, face: 'proud' }],
    [5.4, { other: [0.62, 2.62, 0.95], otherHand: 'cup', side: [1.3, 0.7, 0.45], swing: ['other', 0.05, 0.03, 0, 8], face: 'proud', look: [0, 0.6] }], [7.3, { ...both(1.24, 0.98, 0.62), ...two('fist'), nod: -0.08, face: 'proud' }], [9, { lean: -0.08, face: 'happy' }],
  ] },
  offer: { busy: true, length: 10, keys: [
    [0, { ...both(0.74, 0.55, 1.45), ...two('cup'), squat: 0.16, face: 'happy' }], [0.24, { ...both(0.74, 0.84, 1.9), ...two('cup'), nod: 0.06, face: 'joy' }], [3, { ...both(0.74, 0.74, 1.5), ...two('cup'), look: [0, -0.8], nod: 0.14, face: 'happy' }],
    [4.4, { ...both(0.66, 0.84, 1.45), ...two('cup'), tilt: 0.12, face: 'bliss', swing: ['AB', 0.06, 0, 0, 3] }], [6.3, { ...both(0.74, 0.55, 1.4), ...two('cup'), squat: 0.4, face: 'focus' }], [6.52, { ...both(0.78, 1.02, 1.9), ...two('cup'), do: 'hop', face: 'joy' }], [7.6, { ...both(0.74, 0.82, 1.85), ...two('cup'), x: 0.07, face: 'happy' }],
  ] },
  cheer: { busy: true, length: 1.15, keys: [[0, { ...both(1.35, 0.45, 0), ...two('fist'), squat: 0.55, face: 'joy' }], [0.2, { ...both(1.5, 2.4, 0.35), ...two('open', FRONT), do: 'jump', face: 'joy' }], [0.85, { ...both(1.45, 1.7, 0.6), ...two('open', FRONT), face: 'joy' }]] },
  shrug: { once: true, keys: [[0, { ...both(1.2, 0.75, 0.9), squat: 0.16, face: 'focus' }], [0.2, { ...both(1.62, 1.38, 1), ...two('open', SKY, [0.9, 0.2, 0.3]), tilt: 0.16, face: 'confused' }], [1.5, { ...both(1.62, 1.3, 1), ...two('open', SKY, [0.9, 0.2, 0.3]), tilt: -0.13, face: 'confused' }], [3, { ...hip, face: 'sad', x: 0.06 }], [5.5, { face: 'neutral' }]] },
  sleep: { busy: true, pose: () => ({ ...both(1.1, 0.42, 0.85), squat: 0.92, tilt: 0.1, nod: 0.24, face: 'sleepy' }) },
  idle: { pose: () => ({}) },
  // What he does when nobody does anything.
  yawn: { once: true, free: true, keys: [[0, { ...both(1.3, 0.6, 0.6), ...two('fist'), nod: 0.08, face: 'sleepy' }], [0.5, { ...both(1.25, 2.55, 0.3), ...two('fist', FRONT), nod: -0.2, stretch: 0.12, face: 'yawn' }], [2.5, { ...both(1.4, 0.7, 0.4), face: 'sleepy' }], [3.1, { shiver: 0.8, face: 'surprised' }], [3.6, { face: 'happy' }], [4.4, null]] },
  scratch: { once: true, free: true, keys: [[0, { B: [0.82, 2.42, 0.95], hB: 'cup', fB: [-0.6, -0.5, 0], swing: ['B', 0.1, 0.06, 0, 21], tilt: 0.14, look: [0.5, 0.8], face: 'confused' }], [2.2, { face: 'happy' }], [2.9, null]] },
  stroll: { once: true, free: true, keys: [[0, { x: -0.62, turn: -0.6, walk: true, face: 'happy' }], [1.3, { x: -0.62, turn: -0.3, look: [-0.8, 0.3], face: 'surprised' }], [2.4, { x: 0.58, turn: 0.6, walk: true, face: 'happy' }], [4.6, { x: 0.58, look: [0.8, -0.4], turn: 0.25, face: 'confused' }], [5.7, { x: 0, turn: -0.35, walk: true, face: 'happy' }], [7, null]] },
  star: { once: true, free: true, keys: [[0, { look: [-0.95, 0.95], face: 'surprised' }], [0.4, { A: [-1.55, 2.35, 0.8], hA: 'point', look: [-0.6, 1], face: 'joy' }], [1.2, { A: [-1.1, 2.55, 1], hA: 'point', look: [0.2, 1.05], tilt: -0.05, face: 'joy' }], [1.9, { B: [1.6, 2.2, 0.8], hB: 'point', look: [0.95, 0.8], tilt: 0.06, face: 'joy' }], [3, { ...both(0.62, 1, 1.45), ...two('flat', ME, [-0.7, 0.6, 0]), face: 'bliss' }], [4.6, null]] },
};
export const antics = ['stroll', 'scratch', 'star', 'yawn'];

// Returns the key pose for this moment, and its number, so that the page can tell when a new one begins. null: the story is over.
export function poseAt(name, s) {
  const story = stories[name] ?? stories.idle; if (story.pose) return { pose: story.pose(s), key: 0, story };
  const at = story.once ? s : s % story.length, round = story.once ? 0 : Math.floor(s / story.length); let k = 0; while (k + 1 < story.keys.length && story.keys[k + 1][0] <= at) k++;
  return { pose: story.keys[k][1], key: round * story.keys.length + k, story };
}

// Gestures while he talks. d is the side on which the words are.
export const gestures = {
  both: () => ({ ...both(1.28, 1.2, 1.3), ...two('open', SKY) }), low: () => ({ ...both(1.34, 0.95, 1.1), ...two('open', SKY) }), one: d => hand(-d, [1.3, 1.45, 1.25], 'open', SKY), beat: d => hand(-d, [1.05, 1.3, 1.5], 'flat', [0, 0, 1]),
  me: d => hand(-d, [0.45, 0.84, 1.5], 'flat', ME, [-1, 0.2, 0]), here: d => ({ ...hand(d, [1.95, 1.6, 0.85], 'point'), look: [d * 0.8, 0], face: 'happy' }), finger: d => hand(-d, [1.15, 2.1, 1.1], 'point', FRONT, UP), two: d => ({ ...hand(-d, [1.1, 1.95, 1.2], 'two', FRONT, UP), face: 'proud' }),
  thumb: d => ({ ...hand(-d, [1.02, 1.5, 1.5], 'thumb', ME, [-1, 0, 0.1]), face: 'joy' }), shrug: () => ({ ...both(1.62, 1.35, 1), ...two('open', SKY, [0.9, 0.2, 0.3]), tilt: 0.14, face: 'confused' }), stop: d => hand(-d, [1.0, 1.7, 1.55], 'open', FRONT, UP), eyes: d => ({ ...hand(-d, [0.72, 1.95, 1.55], 'two', ME, [-0.6, 0.6, 0]), face: 'focus' }),
};
function hand(d, [x, y, z], shape, palm, finger) { const k = d < 0 ? 'A' : 'B'; return { [k]: [d * x, y, z], [`h${k}`]: shape, ...(palm && { [`p${k}`]: palm }), ...(finger && { [`f${k}`]: [d * finger[0], finger[1], finger[2]] }) }; }
const meanings = [
  ['shrug', /couldn’t find|doesn’t cover|nicht gefunden|steht nicht/i], ['thumb', /delicious|great match|accuracy|köstlich|sehr gut|genauigkeit/i], ['two', /\btwo\b|\bzwei\b/i], ['stop', /\bstop me|interrupt|unterbrich/i], ['here', /right here|this is the|these (are|models)|closest|gleich hier|direkt hier|das ist der|diese modelle|am ehesten/i],
  ['eyes', /\bwatch\b|webcam|look at|schau zu|scann?s?\b/i], ['me', /i’m fuzzy|\bmine\b|i’m a\b|ich bin|gehört aber mir/i], ['finger', /only say|\bprove\b|not for|research|belegen|nicht für|forschung/i], ['both', /welcome|ask me|show you|help|willkommen|frag mich|zeige ich|herumführen/i],
];
// Finds the words worth a gesture, and when in the sentence they come (0 to 1).
export function gesturesFor(text) {
  const found = []; for (const [name, r] of meanings) { const m = text.match(r); if (m) found.push({ name, at: m.index / text.length }); }
  return found.sort((a, b) => a.at - b.at).filter((g, i, all) => !i || g.at - all[i - 1].at > 0.12);
}

// How he flies from scene to scene. k runs from 0 to 1. Returns turns around x, y and z, and where his limbs go.
const turn = Math.PI * 2, arch = k => Math.sin(Math.PI * clamp(k));
export const flights = {
  twirl: (k, d) => ({ y: d * turn * smooth(k), ...both(1.35 + arch(k) * 0.15, 1.5 + arch(k) * 0.7, 0.3), tuck: 0.35, face: 'joy' }),
  flip: (k, d) => ({ x: turn * smooth((k - 0.12) / 0.76), z: d * -0.25 * arch(k), ...both(0.8, 0.95, 1.35), tuck: 0.85, hands: 'fist', face: k < 0.6 ? 'strain' : 'joy' }),
  cartwheel: (k, d) => ({ z: -d * turn * smooth((k - 0.08) / 0.84), ...both(1.6, 2.35, 0.3), tuck: 0.05, spread: 0.3, hands: 'open', face: 'joy' }),
  hero: (k, d) => ({ z: -d * 1.0 * arch(k), x: 0.25 * arch(k), [d > 0 ? 'B' : 'A']: [d * 0.75, 2.85, 0.5], [d > 0 ? 'A' : 'B']: [-d * 1.25, 0.95, 0.6], tuck: 0, trail: 0.5, hands: 'fist', face: 'proud' }),
  float: (k, d) => ({ z: d * 0.5 * Math.sin(k * 5) * arch(k), x: -0.3 * arch(k), A: [-1.6, 1.5 + Math.sin(k * 9) * 0.4, 0.6], B: [1.6, 1.5 - Math.sin(k * 9) * 0.4, 0.6], tuck: 0.25, spread: 0.2, hands: 'open', face: 'surprised' }),
};

// Places a foot and keeps it there until the body has moved too far away. Then it takes a step.
export class Foot {
  constructor(x, z) { Object.assign(this, { x, z, turn: 0, lift: 0, t: 1, from: [x, z, 0], goal: [x, z, 0] }); }
  get moving() { return this.t < 1; }
  put(x, z, turn) { Object.assign(this, { x, z, turn, lift: 0, t: 1 }); }
  // other: the other foot, because one always stays on the ground.
  update(x, z, turn, dt, other, lead = 0) {
    if (this.t >= 1 && !other.moving && (Math.hypot(x - this.x, z - this.z) > 0.15 || Math.abs(turn - this.turn) > 0.3)) { this.t = 0; this.from = [this.x, this.z, this.turn]; }
    if (this.t < 1) { this.t = Math.min(1, this.t + dt / 0.23); this.goal = [x + lead, z, turn]; const k = smooth(this.t); [this.x, this.z, this.turn] = this.from.map((v, i) => v + (this.goal[i] - v) * k); this.lift = Math.sin(Math.PI * this.t) * 0.17; } else this.lift = 0;
  }
}
