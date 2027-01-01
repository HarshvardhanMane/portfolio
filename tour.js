// Timing for the guided tour. It knows nothing about the page, so it can be tested.
export class Tour {
  // lengths: how long each stop lasts, in ms.
  constructor(lengths) { this.lengths = lengths; this.go(0); this.playing = false; }
  get total() { return this.lengths.reduce((a, b) => a + b, 0); }
  go(i) { this.i = Math.max(0, Math.min(this.lengths.length - 1, i)); this.at = 0; this.ended = false; }
  // Moves time on. wait keeps the last moment of a stop, for a voice that is still talking.
  // Returns 'stop' when the next stop begins, 'end' after the last one, or null.
  tick(ms, wait = false) {
    if (!this.playing) return null;
    this.at = Math.min(this.lengths[this.i], this.at + ms);
    if (this.at < this.lengths[this.i] || wait) return null;
    if (this.i === this.lengths.length - 1) { this.playing = false; this.ended = true; return 'end'; }
    this.go(this.i + 1); return 'stop';
  }
  // How full each part of the progress bar is, from 0 to 1.
  get bars() { return this.lengths.map((n, k) => (k < this.i || this.ended ? 1 : k > this.i ? 0 : this.at / n)); }
}
export const ease = t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

// Where the tour stops, and for how long. The captions are in text.js, in the same order.
export const stops = [['top', 6000], ['coach', 8000], ['mri', 8000], ['agent', 7000], ['movies', 4500], ['leave', 4500], ['job-list', 7500], ['fit', 7500], ['education', 5000], ['contact', 6000]];
