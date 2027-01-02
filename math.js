export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
export const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
