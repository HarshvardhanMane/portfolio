// Hand tracking for the page and the 3D camera. Loaded only after the visitor turns it on; video never leaves the page.
import { FilesetResolver, HandLandmarker } from './vendor/vision_bundle.mjs';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) || 0);
// 0 for a fist, 1 for an open hand: how far the fingertips are from the wrist, compared with the palm.
export function openness(points) {
  const palm = dist(points[0], points[9]);
  const reach = [8, 12, 16, 20].reduce((n, i) => n + dist(points[0], points[i]), 0) / 4;
  return Math.min(1, Math.max(0, (reach / palm - 1.0) / 0.75));
}

export async function startHands(video, onHand) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 360, facingMode: 'user' }, audio: false });
  let tracker, live = true;
  const stop = () => { live = false; stream.getTracks().forEach(t => t.stop()); video.srcObject = null; tracker?.close(); tracker = null; };
  try {
    video.srcObject = stream; await video.play();
    const files = await FilesetResolver.forVisionTasks(new URL('./vendor/wasm', import.meta.url).href);
    const options = delegate => ({ baseOptions: { modelAssetPath: new URL('./vendor/hand_landmarker.task', import.meta.url).href, delegate }, runningMode: 'VIDEO', numHands: 1 });
    tracker = await HandLandmarker.createFromOptions(files, options('GPU')).catch(() => HandLandmarker.createFromOptions(files, options('CPU')));
  } catch (e) { stop(); throw e; }
  let time = -1, next = 0;
  (function look() {
    if (!live) return;
    const start = performance.now();
    if (video.currentTime !== time && video.readyState >= 2 && start >= next) {
      time = video.currentTime;
      const found = tracker.detectForVideo(video, performance.now()), hand = found.landmarks[0];
      onHand(hand ? { open: openness(hand), x: 0.5 - hand[9].x, y: hand[9].y - 0.5, points: hand, world: found.worldLandmarks[0], aspect: video.videoWidth / video.videoHeight } : null);
      // Leave slow devices at least as much time for drawing as for tracking.
      const spent = performance.now() - start; next = performance.now() + Math.max(30, spent);
    }
    requestAnimationFrame(look);
  })();
  return stop;
}
