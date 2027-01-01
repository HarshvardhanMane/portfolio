// The 3D camera whose parts stand for the projects. Draws only while visible and only when something moves.
import * as T from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));

export function createDevice(canvas, { still = false } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, 0.1, 100);
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  const sun = new T.DirectionalLight(0xffffff, 2.6); sun.position.set(-4, 7, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, far: 25 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const mat = (color, roughness = 0.5, metalness = 0, more) => new T.MeshPhysicalMaterial({ color, roughness, metalness, ...more });
  const shell = mat(0xf6f6f1, 0.42, 0, { clearcoat: 0.35, clearcoatRoughness: 0.4 }), dark = mat(0x15181d, 0.45, 0.2), metal = mat(0xc9ced6, 0.28, 0.95), gold = mat(0xe3a92b, 0.3, 0.9),
    board = mat(0x1f3fd6, 0.55, 0.05), red = mat(0xe5251b, 0.35, 0, { clearcoat: 0.6 }), chip = mat(0x22262d, 0.5, 0.1), glass = mat(0x0a1330, 0.03, 0.1, { clearcoat: 1, iridescence: 1, iridescenceIOR: 1.7, envMapIntensity: 1.6 });

  shell.name = 'shell'; board.name = 'board';
  const mesh = (g, m, x = 0, y = 0, z = 0, into) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; into.add(o); return o; };
  const box = (w, h, d, m, x, y, z, into, r = 0.03) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, d / 2.1)), m, x, y, z, into);
  const tube = (r1, r2, d, m, x, y, z, into) => { const o = mesh(new T.CylinderGeometry(r1, r2, d, 56), m, x, y, z, into); o.rotation.x = Math.PI / 2; return o; };
  const ring = (r, t, m, x, y, z, into) => mesh(new T.TorusGeometry(r, t, 16, 64), m, x, y, z, into);
  const rounded = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const plate = (shape, depth, m, z, into, bevel = 0.05) => mesh(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 24 }), m, 0, 0, z, into);

  const rig = new T.Group(), parts = {}; scene.add(rig);
  // rest: place in the closed camera. out: place along the axis when apart.
  const part = (name, rest, out) => { const g = new T.Group(); g.userData = { rest, out, lift: 0, hover: 0, pull: 0 }; rig.add(g); return (parts[name] = g); };

  { // lens
    const g = part('coach', 0.62, 3.9);
    tube(0.86, 0.92, 0.34, dark, 0, 0, 0, g); ring(0.87, 0.05, metal, 0, 0, 0.17, g); tube(0.7, 0.7, 0.36, chip, 0, 0, 0.02, g);
    for (const [r, z] of [[0.62, 0.2], [0.5, 0.19]]) ring(r, 0.022, metal, 0, 0, z, g);
    const dome = mesh(new T.SphereGeometry(0.62, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 0, 0.14, g); dome.rotation.x = Math.PI / 2; dome.scale.y = 0.38;
    tube(0.74, 0.74, 0.3, metal, 0, 0, -0.3, g);
    for (let i = 0; i < 3; i++) ring(0.75, 0.014, dark, 0, 0, -0.22 - i * 0.08, g);
  }
  { // front shell
    const g = part('front', 0.2, 2.55), s = rounded(2.72, 2.72, 0.5), hole = new T.Path(); hole.absarc(0, 0, 0.82, 0, Math.PI * 2, true); s.holes.push(hole);
    plate(s, 0.26, shell, -0.05, g, 0.06); ring(0.86, 0.035, dark, 0, 0, 0.28, g);
    tube(0.15, 0.15, 0.1, red, 1.0, 1.0, 0.3, g);
    for (let i = 0; i < 9; i++) tube(0.032, 0.032, 0.04, dark, -1.12 + (i % 3) * 0.12, -0.88 - Math.floor(i / 3) * 0.12, 0.262, g);
  }
  const pcb = (name, rest, out) => {
    const g = part(name, rest, out); plate(rounded(2.36, 2.36, 0.34), 0.05, board, -0.03, g, 0.008);
    for (const x of [-0.98, 0.98]) for (const y of [-0.98, 0.98]) ring(0.07, 0.022, gold, x, y, 0.03, g);
    return g;
  };
  { // sensor
    const g = pcb('mri', 0.02, 1.25); box(1.22, 1.22, 0.1, chip, 0, 0, 0.08, g); box(1.06, 1.06, 0.03, metal, 0, 0, 0.13, g);
    box(0.92, 0.7, 0.03, glass, 0, 0, 0.15, g, 0.005);
    for (let i = 0; i < 8; i++) { box(0.07, 0.13, 0.05, gold, -0.5 + i * 0.143, 0.78, 0.05, g, 0.01); box(0.07, 0.13, 0.05, gold, -0.5 + i * 0.143, -0.78, 0.05, g, 0.01); }
  }
  { // processor
    const g = pcb('agent', -0.22, 0); box(1.1, 1.1, 0.1, chip, 0, 0.06, 0.08, g); box(0.82, 0.82, 0.05, metal, 0, 0.06, 0.14, g);
    tube(0.13, 0.13, 0.06, red, 0, 0.06, 0.16, g);
    for (let i = 0; i < 10; i++) for (const [x, y, w, h] of [[-0.62, -0.42 + i * 0.106, 0.12, 0.04], [0.62, -0.42 + i * 0.106, 0.12, 0.04], [-0.48 + i * 0.106, 0.68, 0.04, 0.12], [-0.48 + i * 0.106, -0.56, 0.04, 0.12]]) box(w, h, 0.03, gold, x, y, 0.045, g, 0.01);
    for (let i = 0; i < 5; i++) box(0.2, 0.1, 0.09, i % 2 ? gold : dark, -0.6 + i * 0.3, -0.9, 0.07, g, 0.01);
  }
  { // memory
    const g = pcb('movies', -0.42, -1.25);
    for (const x of [-0.42, 0.42]) for (const y of [-0.42, 0.42]) { box(0.66, 0.6, 0.11, chip, x, y, 0.09, g); tube(0.03, 0.03, 0.02, metal, x - 0.24, y + 0.2, 0.145, g); }
    for (let i = 0; i < 14; i++) box(0.08, 0.2, 0.03, gold, -0.78 + i * 0.12, -1.02, 0.045, g, 0.01);
  }
  { // radio
    const g = pcb('leave', -0.62, -2.5); box(0.8, 0.62, 0.15, metal, -0.42, 0.5, 0.1, g); 
    for (let i = 0; i < 4; i++) ring(0.18 + i * 0.09, 0.018, gold, 0.5, -0.45, 0.05, g);
    box(0.5, 0.3, 0.12, chip, -0.5, -0.5, 0.08, g); box(0.12, 0.9, 0.06, red, 0.86, 0.55, 0.06, g);
  }
  { // back shell
    const g = part('back', -0.98, -3.8); plate(rounded(2.72, 2.72, 0.5), 0.34, shell, -0.1, g, 0.06);
    for (let i = 0; i < 6; i++) box(1.7, 0.07, 0.1, dark, 0, -0.6 + i * 0.24, -0.18, g);
  }
  const order = ['coach', 'mri', 'agent', 'movies', 'leave'];
  // Parts that aren't in focus fade towards the page color.
  for (const g of Object.values(parts)) g.traverse(o => { if (o.isMesh) o.material = (g.userData.mats ??= new Map()).get(o.material) ?? (g.userData.mats.set(o.material, o.material.clone()), g.userData.mats.get(o.material)); });
  const base = new Map(); for (const g of Object.values(parts)) for (const m of g.userData.mats.values()) base.set(m, m.color.clone());

  // Pulling a part out: `held` follows the pointer, `shown` floats in front with its project beside it.
  let hovered = null, held = null, shown = null;
  const ray = new T.Raycaster(), spot = new T.Vector2(), plane = new T.Plane(), home = new T.Vector3(), goal = new T.Vector3(), slip = new T.Vector3(), back = new T.Quaternion(), flat = new T.Quaternion(), tilt = new T.Quaternion().setFromEuler(new T.Euler(0.14, -0.42, 0));
  const aim = (x, y) => { spot.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(spot, camera); return ray; };
  const SHOW = new T.Vector3(0, 0.1, 4.2);

  const target = { p: 0, apart: 0, rx: 0, ry: 0, manual: false }, now = { p: 0, apart: 0, rx: 0, ry: 0 };
  let ground = new T.Color('#ffcf14'), w = 0, h = 0, wide = true, visible = true, moving = !still, dirty = true, t = 0, last = 0, onFrame;

  function size() {
    w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return;
    wide = w >= 860; renderer.setPixelRatio(Math.min(devicePixelRatio, w < 860 ? 2 : 1.75)); renderer.setSize(w, h, false);
    camera.aspect = w / h; dirty = true;
  }
  function pose() {
    const hero = 1 - smooth(now.p / 0.8), play = smooth(now.p - 5);
    const apart = target.manual ? now.apart : smooth((now.p - 0.1) / 0.8) * (1 - play) + play * now.apart;
    let focus = shown ? parts[shown].userData.pull : 0;
    order.forEach((k, i) => { const f = smooth(1 - Math.abs(now.p - 1 - i) * 1.5) * (1 - play); parts[k].userData.lift = f; focus = Math.max(focus, f); });
    let fz = 0; order.forEach((k, i) => { fz += parts[k].userData.out * clamp(1 - Math.abs(clamp(now.p, 1, 5) - 1 - i)); });
    for (const g of Object.values(parts)) {
      const u = g.userData;
      g.position.x = 0; g.position.z = T.MathUtils.lerp(u.rest, u.out * (wide ? 0.66 : 0.6), apart); g.position.y = u.lift * 0.5 * apart; g.scale.setScalar(1 + u.lift * 0.1);
      const fade = (1 - Math.max(u.lift, u.pull)) * focus * 0.8; for (const m of u.mats.values()) m.color.copy(base.get(m)).lerp(ground, fade);
    }
    const bob = moving ? Math.sin(t * 0.9) : 0;
    rig.rotation.set(0.3 + now.rx * 0.35 + apart * 0.06 + bob * 0.02, -0.5 - apart * 0.42 + now.ry * 0.5, 0.04 * hero + bob * 0.008, 'XYZ');
    // Keep the part in focus near the middle of the free space.
    const follow = apart * (1 - play) * (wide ? 0.12 : 0.1);
    const v = new T.Vector3(0, 0, fz * follow).applyEuler(rig.rotation); rig.position.set(-v.x, -v.y + bob * 0.05, -v.z);
    const dist = T.MathUtils.lerp(wide ? 11.2 : 17, wide ? 13.6 : 22, apart) * (wide ? Math.max(1, 1.5 / camera.aspect) : Math.max(1, 0.52 / camera.aspect));
    camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0);
    pullParts();
    const heroX = wide ? 0.21 : w > 560 ? 0.22 : 0.02, x = T.MathUtils.lerp(wide ? 0.198 : 0.01, heroX, hero), y = wide ? hero * 0.11 : T.MathUtils.lerp(-0.2, -0.09, hero);
    camera.setViewOffset(w, h, -x * w, -y * h, w, h);
  }
  // Moves pulled parts from their place in the camera to where they're held or shown, and turns them to face the visitor.
  function pullParts() {
    rig.updateMatrixWorld(); back.copy(rig.quaternion).invert();
    for (const [name, g] of Object.entries(parts)) {
      const u = g.userData; g.quaternion.identity();
      g.scale.multiplyScalar(1 + u.hover * 0.07); for (const m of u.mats.values()) { m.emissive.copy(base.get(m)); m.emissiveIntensity = u.hover * 0.28 * (1 - u.pull); }
      if (u.pull < 0.001) continue;
      home.copy(g.position);
      if (name === shown && u.spot.distanceTo(SHOW) > 0.005) { u.spot.lerp(SHOW, still ? 1 : 0.13); dirty = true; } // otherwise it eases home from where it was let go
      goal.copy(u.spot); rig.worldToLocal(goal); g.position.lerpVectors(home, goal, u.pull);
      const face = u.pull * (name === shown ? 1 : Math.min(1, home.distanceTo(goal) / 2.4));
      flat.copy(back).multiply(tilt); g.quaternion.slerp(flat, face);
      if (name === shown && moving) g.rotateZ(Math.sin(t * 0.8) * 0.03);
    }
  }
  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms;
    if (!visible || !w) return;
    const k = still ? 1 : 1 - Math.exp(-dt * 7); let delta = 0;
    for (const key of ['p', 'apart', 'rx', 'ry']) { const d = target[key] - now[key]; now[key] += d * k; delta += Math.abs(d); }
    for (const [name, g] of Object.entries(parts)) {
      const u = g.userData;
      for (const [key, to, rate] of [['hover', name === hovered || name === held ? 1 : 0, 12], ['pull', name === held || name === shown ? 1 : 0, name === held ? 22 : 6]]) { const d = to - u[key]; u[key] = Math.abs(d) < 0.001 ? to : u[key] + d * (still ? 1 : 1 - Math.exp(-dt * rate)); delta += Math.abs(d); }
    }
    if (moving) t += dt;
    if (!moving && !dirty && delta < 0.0005) return;
    dirty = false; pose(); renderer.render(scene, camera); onFrame?.(api);
  }
  const point = new T.Vector3();
  const api = {
    set: o => { Object.assign(target, o); }, get state() { return target; },
    move: on => { moving = on; dirty = true; }, visible: on => { visible = on; dirty = true; },
    colors(bg, body, pcb) { ground = new T.Color(bg); for (const [m, c] of base) if (m.name) c.set(m.name === 'shell' ? body : pcb); dirty = true; },
    // Screen position of a part's top edge, for its label.
    top(name) { parts[name].getWorldPosition(point); point.add(new T.Vector3(0, 1.32, 0).applyEuler(rig.rotation)); point.project(camera); return [(point.x + 1) / 2 * w, (1 - point.y) / 2 * h]; },
    // x and y are pixels inside the canvas. The covers aren't projects, so they let the pointer through to the part behind.
    partAt(x, y) { for (const hit of aim(x, y).intersectObject(rig, true)) { let o = hit.object; while (o.parent !== rig) o = o.parent; const name = order.find(k => parts[k] === o); if (name) return name; } return null; },
    hover(name) { if (hovered !== name) { hovered = name; dirty = true; } },
    grab(name, x, y) {
      const g = parts[name], u = g.userData; if (shown && shown !== name) shown = null;
      g.getWorldPosition(point); u.spot = point.clone(); u.start = point.clone(); plane.set(new T.Vector3(0, 0, 1), -point.z);
      aim(x, y).ray.intersectPlane(plane, goal) ? slip.subVectors(point, goal) : slip.set(0, 0, 0); u.pull = 1; held = name; if (shown === name) shown = null; dirty = true;
    },
    // Returns how far the part is from where it was grabbed. 1 is about the width of the lens hole.
    drag(x, y) {
      if (!held) return 0; const u = parts[held].userData; if (!aim(x, y).ray.intersectPlane(plane, goal)) return 0;
      u.spot.addVectors(goal, slip); dirty = true; const far = u.spot.distanceTo(u.start);
      u.spot.lerp(camera.position, Math.min(0.3, far * 0.22)); return far; // towards the visitor, so it clears the front cover but stays under the pointer
    },
    drop() { held = null; dirty = true; },
    show(name) { shown = name; if (name) { const g = parts[name]; if (g.userData.pull < 0.05) g.userData.spot = SHOW.clone(); } dirty = true; },
    focus: () => (shown ? [shown, 0] : hovered && !held ? [hovered, parts[hovered].userData.hover] : null) ?? order.map(k => [k, parts[k].userData.lift]).sort((a, b) => b[1] - a[1])[0],
    onFrame: f => { onFrame = f; },
  };
  new ResizeObserver(size).observe(canvas); size(); requestAnimationFrame(frame);
  return api;
}
