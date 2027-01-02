// Fuzzy, drawn entirely in code: a furry body in layers, eyes with lids, a mouth, and bendy arms and legs.
import * as T from './vendor/three.module.min.js';
import { createSpace, ease } from './space.js';

const SHELLS = 38, LEG = 0.74;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
export const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));

// Places on the head, as directions from its center.
const EYES = [new T.Vector3(-0.33, 0.26, 0.9).normalize(), new T.Vector3(0.33, 0.26, 0.9).normalize()], MOUTH = new T.Vector3(0, -0.24, 0.97).normalize();
const shape = d => { const k = 1 + 0.13 * smooth((0.4 - d.y) / 1.2); return new T.Vector3(d.x * k, d.y * 1.02, d.z * k * 0.97); };

const furVertex = `
attribute float shell; uniform float len,time; uniform vec3 force,stroke; uniform float strokeK; uniform vec3 holes[3]; uniform float holeR[3];
varying vec3 vDir,vN,vV; varying float vH,vLen,vY;
void main(){
  vec3 d=normalize(position); float h=shell;
  float k=1.+.13*smoothstep(0.,1.,(.4-d.y)/1.2); vec3 b=d*vec3(k,1.02,k*.97);
  float l=len*(.82+.3*smoothstep(-.2,1.,d.y));
  for(int i=0;i<3;i++) l*=.1+.9*smoothstep(holeR[i]*.82,holeR[i]*1.5,distance(d,holes[i]));
  vec3 n=normalize(d/vec3(1.13,1.04,1.1));
  vec3 f=force+vec3(sin(time*1.3+b.y*3.)*.10,0.,cos(time*1.1+b.x*3.)*.08);
  vec3 away=b-stroke; f+=normalize(away+1e-4)*strokeK*exp(-dot(away,away)*5.5);
  vec3 p=b+n*h*l+(f-n*dot(f,n)*.7)*h*h*l*1.25;
  vDir=d; vH=h; vLen=l; vY=b.y; vN=normalize(normalMatrix*n); vec4 mv=modelViewMatrix*vec4(p,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv;
}`;
const furFragment = `
precision highp float; uniform vec3 root,tip,tint,rim; uniform float lit,lampX,scan,scanY,flicker; varying vec3 vDir,vN,vV; varying float vH,vLen,vY;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec3 a=abs(vDir); vec2 uv; float face;
  if(a.x>=a.y&&a.x>=a.z){uv=vDir.yz/a.x;face=vDir.x>0.?1.:2.;}else if(a.y>=a.z){uv=vDir.xz/a.y;face=vDir.y>0.?3.:4.;}else{uv=vDir.xy/a.z;face=vDir.z>0.?5.:6.;}
  uv=atan(uv)*1.2732*36.; vec2 id=floor(uv)+face*97.; vec2 c=fract(uv)-.5; float r=hash(id);
  vec2 off=(vec2(hash(id+3.1),hash(id+7.7))-.5)*.46; float d=length(c-off), cut=mix(.5,1.,r);
  if(vH>.03&&(vH>cut||d>.56*(1.-.86*vH/cut))) discard;
  if(scan>.01&&abs(vY-scanY)<.24*scan) discard;
  vec3 col=mix(root,tip,pow(vH,.5))*(.86+.3*hash(id+1.7)); col=mix(col,tint,.35*step(.86,hash(id+9.))*vH);
  vec3 L=normalize(vec3(lampX,.75,.7)); float l=.5+.5*dot(vN,L); l=l*l;
  float ao=mix(.5,1.08,vH), edge=pow(1.-max(dot(vN,vV),0.),2.6);
  vec3 o=col*ao*(.42+1.12*l)+rim*edge*(.25+.75*vH)*.55;
  if(scan>.01) o+=vec3(.35,.85,1.)*.9*scan*smoothstep(.34,.24,abs(vY-scanY));
  gl_FragColor=vec4(o*lit*flicker,1.);
  #include <colorspace_fragment>
}`;

// A bendy limb: a tube through a start, a bend and an end, redrawn as they move.
class Limb {
  constructor(radius, material) {
    this.r = radius; this.n = 14; this.m = 10; const count = (this.n + 1) * (this.m + 1), index = [];
    for (let i = 0; i < this.n; i++) for (let j = 0; j < this.m; j++) { const a = i * (this.m + 1) + j, b = a + this.m + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(count * 3), 3)); g.setIndex(index);
    this.mesh = new T.Mesh(g, material); this.mesh.frustumCulled = false;
  }
  set(a, b, c) {
    const p = this.mesh.geometry.attributes.position, q = this.mesh.geometry.attributes.normal, at = new T.Vector3(), dir = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(); let o = 0;
    for (let i = 0; i <= this.n; i++) {
      const t = i / this.n, s = 1 - t;
      at.set(0, 0, 0).addScaledVector(a, s * s).addScaledVector(b, 2 * s * t).addScaledVector(c, t * t);
      dir.set(0, 0, 0).addScaledVector(a, -2 * s).addScaledVector(b, 2 * s - 2 * t).addScaledVector(c, 2 * t).normalize();
      u.set(0, 0, 1).cross(dir); if (u.lengthSq() < 0.01) u.set(1, 0, 0).cross(dir); u.normalize(); v.crossVectors(dir, u);
      for (let j = 0; j <= this.m; j++) { const w = (j / this.m) * Math.PI * 2, x = Math.cos(w), y = Math.sin(w), nx = u.x * x + v.x * y, ny = u.y * x + v.y * y, nz = u.z * x + v.z * y; q.setXYZ(o, nx, ny, nz); p.setXYZ(o++, at.x + nx * this.r, at.y + ny * this.r, at.z + nz * this.r); }
    }
    p.needsUpdate = q.needsUpdate = true;
  }
}

export function createFuzzy(canvas, { still = false } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.setClearColor(0, 0);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, 0.1, 80); camera.position.set(0, 0.55, 13); camera.lookAt(0, 0.1, 0);
  const sky = new T.HemisphereLight('#fff3e8', '#4a3048', 1.5), sun = new T.DirectionalLight('#fff', 2.4), lamp = new T.PointLight('#ffd9a8', 0, 12); sun.position.set(-4, 6, 6); lamp.position.set(-2, 3, 3); scene.add(sky, sun, lamp);
  const std = (color, roughness = 0.6, more) => new T.MeshStandardMaterial({ color, roughness, ...more });
  const mats = { limb: std('#b8371b', 0.85), paw: std('#ff8a5c', 0.9), white: std('#fffdf8', 0.16), black: std('#100c12', 0.12), lid: std('#ef6a3d', 0.9), mouth: std('#3a0d18', 0.7), tongue: std('#ff8096', 0.6), shoe: std('#fbf6ee', 0.55), sole: std('#2b2440', 0.7) };

  const space = createSpace(scene, camera, { still });
  const all = new T.Group(), body = new T.Group(), head = new T.Group(); scene.add(all); all.add(body); body.add(head);
  // ---------- Fur ----------
  const ball = new T.SphereGeometry(1, 64, 48), geometry = new T.InstancedBufferGeometry(); geometry.index = ball.index; geometry.setAttribute('position', ball.attributes.position);
  geometry.setAttribute('shell', new T.InstancedBufferAttribute(new Float32Array(SHELLS).map((_, i) => i / (SHELLS - 1)), 1)); geometry.instanceCount = SHELLS;
  const fur = { len: { value: 0.4 }, time: { value: 0 }, force: { value: new T.Vector3(0, -0.4, 0) }, stroke: { value: new T.Vector3(9, 9, 9) }, strokeK: { value: 0 }, holes: { value: [...EYES, MOUTH] }, holeR: { value: [0.34, 0.34, 0.2] },
    root: { value: new T.Color('#a8260c') }, tip: { value: new T.Color('#ff7a3c') }, tint: { value: new T.Color('#ffd58a') }, rim: { value: new T.Color('#ffd0e0') }, lit: { value: 1 }, lampX: { value: -0.6 }, scan: { value: 0 }, scanY: { value: 0 }, flicker: { value: 1 } };
  const coat = new T.Mesh(geometry, new T.ShaderMaterial({ uniforms: fur, vertexShader: furVertex, fragmentShader: furFragment })); coat.frustumCulled = false; head.add(coat);
  // ---------- What the scanner finds inside ----------
  const inside = new T.Group(); inside.visible = false; head.add(inside);
  { const g = new T.IcosahedronGeometry(0.72, 24), p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const fold = Math.sin(v.x * 11 + Math.sin(v.y * 9) * 1.6) * Math.sin(v.z * 10 + Math.cos(v.y * 8) * 1.5), split = Math.exp(-((v.x / 0.05) ** 2)) * 0.12; v.multiplyScalar(1 + fold * 0.055 - split); p.setXYZ(i, v.x, v.y * 0.92, v.z); } g.computeVertexNormals(); inside.add(new T.Mesh(g, std('#9fe4ff', 0.45, { emissive: '#1f7fb5', emissiveIntensity: 0.9 }))); }
  // ---------- Face ----------
  const eyes = EYES.map((d, i) => {
    const g = new T.Group(); g.position.copy(shape(d)).multiplyScalar(0.93); head.add(g);
    const ballG = new T.Group(), R = 0.275; g.add(ballG); ballG.add(new T.Mesh(new T.SphereGeometry(R, 40, 28), mats.white));
    const pupil = new T.Mesh(new T.SphereGeometry(R * 1.012, 40, 20, 0, 7, 0, 0.62), mats.black); pupil.rotation.x = Math.PI / 2; ballG.add(pupil);
    const shine = new T.Mesh(new T.SphereGeometry(0.045, 16, 12), new T.MeshBasicMaterial({ color: '#fff' })); shine.position.set(0.075, 0.1, R * 0.98); g.add(shine);
    const lid = new T.Mesh(new T.SphereGeometry(R * 1.08, 36, 20, 0, 7, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: '#ef6a3d', roughness: 0.9, side: T.DoubleSide })); g.add(lid);
    return { g, ball: ballG, lid, shine, side: i ? 1 : -1 };
  });
  const mouth = new T.Group(); mouth.position.copy(shape(MOUTH)).multiplyScalar(0.985); mouth.lookAt(mouth.position.clone().multiplyScalar(2)); head.add(mouth);
  const hole = new T.Mesh(new T.SphereGeometry(0.17, 32, 20), mats.mouth), tongue = new T.Mesh(new T.SphereGeometry(0.1, 24, 16), mats.tongue); hole.scale.z = 0.45; tongue.scale.set(1, 0.5, 0.5); tongue.position.set(0, -0.07, 0.045); mouth.add(hole, tongue);
  const smile = new T.Mesh(new T.TorusGeometry(0.17, 0.026, 12, 32, Math.PI * 0.78), mats.mouth); smile.position.copy(mouth.position); smile.quaternion.copy(mouth.quaternion); smile.rotateZ(Math.PI * 1.11); smile.translateY(-0.13); smile.translateZ(0.05); head.add(smile);
  // ---------- Limbs ----------
  const arms = [-1, 1].map(side => { const limb = new Limb(0.085, mats.limb), paw = new T.Mesh(new T.SphereGeometry(0.17, 28, 20), mats.paw); all.add(limb.mesh, paw); return { side, limb, paw, at: new T.Vector3(side * 1.4, 0.5, 0.3), want: new T.Vector3(side * 1.4, 0.5, 0.3) }; });
  const legs = [-1, 1].map(side => { const limb = new Limb(0.1, mats.limb), foot = new T.Group(), up = new T.Mesh(new T.SphereGeometry(0.21, 32, 20, 0, 7, 0, Math.PI / 2), mats.shoe), sole = new T.Mesh(new T.CylinderGeometry(0.215, 0.215, 0.06, 32), mats.sole); up.scale.set(0.95, 0.95, 1.45); sole.scale.z = 1.45; sole.position.y = -0.01; foot.add(up, sole); all.add(limb.mesh, foot); return { side, limb, foot, knee: new T.Vector3(), hip: new T.Vector3() }; });
  // ---------- Shadow on the floor ----------
  const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'), gr = k.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#000000b8'); gr.addColorStop(0.5, '#00000050'); gr.addColorStop(1, '#0000'); k.fillStyle = gr; k.fillRect(0, 0, 128, 128);
  const shadow = new T.Mesh(new T.PlaneGeometry(3.6, 1.9), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, 0.006, 0.25); all.add(shadow);

  // ---------- The small planet he stands on ----------
  const ground = new T.Group(), rock = std('#5a6a8c', 0.95), dark = std('#3d4a68', 1); all.add(ground);
  { const g = new T.SphereGeometry(1.75, 56, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.035 * Math.sin(x * 5 + z * 3) * Math.cos(z * 4.3 - x * 2); p.setXYZ(i, x * n, y > 0 ? y * 0.12 : y * 0.34 * n, z * n * 0.8); } g.computeVertexNormals(); const m = new T.Mesh(g, rock); m.position.y = -0.21; ground.add(m); for (const [x, z, r] of [[-1.05, 0.45, 0.2], [1.1, 0.35, 0.15], [0.05, 0.98, 0.13], [-0.5, 1.02, 0.08]]) { const c = new T.Mesh(new T.TorusGeometry(r, r * 0.22, 10, 28), dark); c.rotation.x = -Math.PI / 2 + 0.12; c.position.set(x, -0.03 - (x * x + z * z) * 0.022, z); c.scale.z = 0.5; ground.add(c); } }
  // ---------- Things he uses ----------
  const props = {}; const prop = (name, parent = all) => { const g = new T.Group(); g.visible = false; g.userData.on = 0; parent.add(g); return (props[name] = g); };
  { const g = prop('glasses', head), rimG = new T.TorusGeometry(0.33, 0.045, 14, 4), frame = std('#fdfaf2', 0.5); EYES.forEach((d, i) => { const q = shape(d).multiplyScalar(1.13), f = new T.Mesh(rimG, frame); f.position.copy(q); f.rotation.z = Math.PI / 4; f.scale.set(1.12, 1, 1); const l = new T.Mesh(new T.PlaneGeometry(0.5, 0.5), new T.MeshPhysicalMaterial({ color: i ? '#1aa7ff' : '#ff2a45', transparent: true, opacity: 0.62, roughness: 0.1 })); l.position.copy(q); g.add(f, l); }); const bar = new T.Mesh(new T.CapsuleGeometry(0.035, 0.14, 4, 10), frame); bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.32, 1.13); g.add(bar); }
  { const g = prop('cap', head), cloth = std('#1d1830', 0.8), top = new T.Mesh(new T.BoxGeometry(1.5, 0.07, 1.5), cloth), base = new T.Mesh(new T.CylinderGeometry(0.56, 0.62, 0.34, 40), cloth), cord = new Limb(0.02, std('#ffd34d', 0.5)), tassel = new T.Mesh(new T.ConeGeometry(0.07, 0.24, 14), std('#ffd34d', 0.6)); top.position.y = 0.2; top.rotation.y = 0.5; cord.set(new T.Vector3(0, 0.25, 0), new T.Vector3(0.7, 0.3, 0.55), new T.Vector3(0.78, -0.1, 0.55)); tassel.position.set(0.78, -0.18, 0.55); g.add(top, base, cord.mesh, tassel); g.position.set(0.05, 1.28, 0); g.rotation.z = -0.1; }
  { const g = prop('popcorn'), stripe = document.createElement('canvas'); stripe.width = 256; stripe.height = 8; const s = stripe.getContext('2d'); for (let i = 0; i < 16; i++) { s.fillStyle = i % 2 ? '#fffaf0' : '#e0243a'; s.fillRect(i * 16, 0, 16, 8); } const map = new T.CanvasTexture(stripe); map.colorSpace = T.SRGBColorSpace; const tub = new T.Mesh(new T.CylinderGeometry(0.42, 0.3, 0.72, 40, 1, true), new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.7 })); g.add(tub); const pop = new T.IcosahedronGeometry(0.1, 1), corn = std('#fff0c2', 0.8); g.userData.bits = []; for (let i = 0; i < 34; i++) { const m = new T.Mesh(pop, corn), a = i * 2.4, r = Math.sqrt(i / 34) * 0.36; m.position.set(Math.cos(a) * r, 0.36 + (0.36 - r) * 0.35, Math.sin(a) * r); m.scale.setScalar(0.8 + (i % 5) * 0.1); m.rotation.set(i, i * 2, 0); m.userData.y = m.position.y; g.add(m); g.userData.bits.push(m); } }
  { const g = prop('scanner'), a = new T.Mesh(new T.TorusGeometry(1.72, 0.13, 24, 90), std('#eef4f8', 0.3)), b = new T.Mesh(new T.TorusGeometry(1.6, 0.03, 12, 90), new T.MeshBasicMaterial({ color: '#8fe9ff' })); a.rotation.x = b.rotation.x = Math.PI / 2; g.add(a, b); }
  { const g = prop('paper'), m = new T.Mesh(new T.PlaneGeometry(0.72, 0.94, 8, 10), new T.MeshStandardMaterial({ color: '#fffdf6', side: T.DoubleSide, roughness: 0.9, emissive: '#fff6e6', emissiveIntensity: 0.55 })); g.add(m); const ink = new T.MeshBasicMaterial({ color: '#5b5570', side: T.DoubleSide }); for (let i = 0; i < 7; i++) { const l = new T.Mesh(new T.PlaneGeometry(i ? 0.5 - (i % 3) * 0.08 : 0.34, i ? 0.03 : 0.06), ink); l.position.set(i ? -((i % 3) * 0.04) : -0.08, 0.34 - i * 0.1, 0.006); g.add(l); } }
  { const g = prop('letter'), b = new T.Mesh(new T.BoxGeometry(1.15, 0.78, 0.07), std('#fffaf0', 0.7)), flap = new T.Shape([new T.Vector2(-0.56, 0.37), new T.Vector2(0.56, 0.37), new T.Vector2(0, -0.1)]), f = new T.Mesh(new T.ShapeGeometry(flap), std('#f0dfc6', 0.8)), seal = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.04, 30), std('#e0243a', 0.5)); f.position.z = 0.04; seal.rotation.x = Math.PI / 2; seal.position.set(0, -0.08, 0.06); g.add(b, f, seal); }
  // Facts float around him as beads. The ones he uses for an answer light up and come closer.
  const beads = [], beadG = prop('beads'), threads = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(25 * 6), 3)), new T.LineBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.9 })); threads.frustumCulled = false; beadG.add(threads);
  function setBeads(list, colors) { list.forEach((f, i) => { const m = new T.Mesh(new T.SphereGeometry(0.085, 20, 14), std(colors[f.topic], 0.35, { emissive: colors[f.topic], emissiveIntensity: 0.35 })), y = 1 - (i + 0.5) / list.length * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; m.userData = { id: f.id, home: new T.Vector3(Math.cos(a) * r * 2.35, 1.5 + y * 1.35, Math.sin(a) * r * 1.5), lit: 0 }; m.position.copy(m.userData.home); beadG.add(m); beads.push(m); }); }

  // ---------- State ----------
  const pose = { x: 0, y: -1.9, size: 1, yaw: 0, squat: 0, lit: 1, lids: 0.1, mouth: 0, furLen: 0.4 }, now = { ...pose }; // where he should be, and where he is
  const vx = { x: 0, squash: 1, vs: 0, lag: new T.Vector3(), force: new T.Vector3(0, -0.4, 0) };
  let lastSlow = 0, act = 'idle', since = 0, t = 0, last = 0, w = 1, h = 1, gaze = null, blink = 2.5, blinking = 0, talking = 0, voice = null, stroke = null, poke = 0, onFrame, hits = new Set(), wokeAt = 0, visible = true, chew = 0, hop = 0, leap = null, twirl = 0, slow = 0, frames = 0, shells = SHELLS, sharp = 1.75, meal = 9, hand = new T.Vector3();
  const pointer = new T.Vector2(0, 0.1), ray = new T.Raycaster(), ballHit = new T.Sphere(new T.Vector3(), 1.2), tmp = new T.Vector3(), tmp2 = new T.Vector3();
  function size() { w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(devicePixelRatio, sharp)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); space.size(camera.aspect, renderer.getPixelRatio()); }
  new ResizeObserver(size).observe(canvas); size();

  const reps = s => { const u = (s % 2.6) / 2.6; return u < 0.18 ? 0 : (1 - Math.cos((u - 0.18) / 0.82 * Math.PI * 2)) / 2; };
  function moves(s) {
    const A = arms[0].want, B = arms[1].want, sway = Math.sin(t * 1.7) * 0.04; A.set(-1.38, 0.72 + sway, 0.35); B.set(1.38, 0.72 - sway, 0.35); pose.squat = 0; let tilt = Math.sin(t * 0.9) * 0.025, lift = 0;
    if (act === 'sleep') { A.set(-1.1, 0.42, 0.85); B.set(1.1, 0.42, 0.85); pose.squat = 0.92; tilt = 0.1; }
    if (act === 'fly' && leap) { A.set(-1.45, 1.95, 0.2); B.set(1.45, 1.95, 0.2); }
    if (act === 'wave') { B.set(1.62 + Math.sin(t * 9) * 0.2, 2.25, 0.35); tilt = -0.06; }
    if (act === 'point') { const d = gazeSide(); (d < 0 ? A : B).set(d * 1.95, 1.75 + sway, 0.55); tilt = d * -0.05; }
    if (act === 'think') { B.set(0.55, 1.05, 1.32); A.set(-1.25, 0.95, 0.75); tilt = 0.09; }
    if (act === 'squat') { const q = reps(s); pose.squat = q; A.set(-0.62, 1.55 - q * 0.12, 1.55); B.set(0.62, 1.55 - q * 0.12, 1.55); }
    if (act === 'scan') { A.set(-1.5, 0.45, 0.15); B.set(1.5, 0.45, 0.15); }
    if (act === 'movie') { A.set(-0.5, 0.82, 1.42); const u = (s % 2.4) / 2.4; u < 0.5 ? B.set(0.35, 1.0 + u * 0.3, 1.5) : B.set(mix(0.35, 0.12, smooth((u - 0.5) * 4)), mix(1.15, 1.42, smooth((u - 0.5) * 4)), 1.45); pose.mouth = u > 0.72 && u < 0.98 ? 0.6 + 0.4 * Math.sin(t * 22) : 0; }
    if (act === 'salute') { B.set(1.02, 2.28, 0.72); A.set(-1.3, 0.6, 0.3); }
    if (act === 'hungry') { A.set(-1.5, 1.55 + Math.sin(t * 6) * 0.08, 0.9); B.set(1.5, 1.55 + Math.sin(t * 6 + 1) * 0.08, 0.9); pose.mouth = chew > 0 ? 0.5 + 0.5 * Math.sin(t * 17) : 0.35 + 0.12 * Math.sin(t * 3); }
    if (act === 'offer') { A.set(-0.72, 0.95 + sway, 1.62); B.set(0.72, 0.95 + sway, 1.62); }
    if (act === 'cheer') { A.set(-1.55, 2.3 + Math.sin(t * 11) * 0.12, 0.3); B.set(1.55, 2.3 + Math.cos(t * 11) * 0.12, 0.3); lift = Math.abs(Math.sin(t * 5.5)) * 0.28; }
    return { tilt, lift };
  }
  const gazeSide = () => (now.x > 0 ? -1 : 1);

  function frame(ms) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms; if (!w || !visible) return; t += dt; since += dt; meal += dt; const s = since;
    const go = rate => 1 - Math.exp(-dt * rate);
    const { tilt, lift } = moves(s);
    // On computers that can't keep up, the fur gets a little thinner and the picture a little softer.
    if (++frames > 40 && !still) { slow = slow * 0.97 + (ms - lastSlow) * 0.03; if (slow > 27 && shells > 20) { shells -= 9; sharp = Math.max(1, sharp - 0.4); geometry.instanceCount = shells; geometry.attributes.shell.array.forEach((_, i, a) => { a[i] = Math.min(1, i / (shells - 1)); }); geometry.attributes.shell.needsUpdate = true; size(); frames = 0; slow = 0; } } lastSlow = ms;
    space.update(dt);
    const before = now.x; for (const key of ['yaw', 'lids', 'furLen', ...(leap ? [] : ['x', 'y', 'size'])]) now[key] += (pose[key] - now[key]) * go(5);
    // One long leap from scene to scene: slow start, high middle, soft landing.
    let arc = 0; if (leap) { leap.t = Math.min(1, leap.t + dt / space.LONG); const e = ease(leap.t); for (const key of ['x', 'y', 'size']) now[key] = mix(leap.from[key], pose[key], e); arc = Math.sin(Math.PI * e) * leap.high; twirl = leap.spin * e; if (leap.t === 1) { leap = null; twirl = 0; vx.vs -= 2.4; } }
    now.squat += (pose.squat - now.squat) * go(14); now.lit += (pose.lit - now.lit) * go(2.2); talking = Math.max(0, talking - dt); chew = Math.max(0, chew - dt);
    const openTo = voice !== null ? voice : talking ? 0.35 + 0.35 * Math.sin(t * 19) + 0.25 * Math.sin(t * 31) : act === 'movie' || act === 'hungry' ? pose.mouth : poke > 0 ? 0.9 : 0; now.mouth += (openTo - now.mouth) * go(22); poke = Math.max(0, poke - dt);
    const speed = clamp((now.x - before) / dt, -9, 9); hop = arc;
    // Squash and stretch on a spring.
    const goal = 1 + hop * 0.07 + (poke > 0.25 ? -0.16 : 0); vx.vs += ((goal - vx.squash) * 260 - vx.vs * 13) * dt; vx.squash += vx.vs * dt;

    all.position.set(now.x, now.y, 0); all.scale.setScalar(now.size);
    const legLen = LEG * (1 - now.squat * 0.66), breathe = Math.sin(t * (act === 'sleep' ? 1.3 : 2.1)) * 0.012, base = legLen + 0.86 + hop + lift;
    body.position.set(0, base + breathe, -now.squat * 0.24); body.rotation.y = twirl; ground.position.y = 0; ground.visible = now.lit > 0.3; body.scale.set(1 + (1 - vx.squash) * 0.6, vx.squash + breathe, 1 + (1 - vx.squash) * 0.6);

    // He looks at the visitor's pointer, or at whatever the scene asks for.
    ray.setFromCamera(pointer, camera); const aim = gaze ? tmp.copy(gaze) : tmp.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 9.2); all.worldToLocal(aim); aim.sub(tmp2.copy(body.position));
    const awake = act === 'sleep' ? 0 : 1, yaw = Math.atan2(aim.x, Math.max(1.6, aim.z)) * awake, pitch = Math.atan2(aim.y - 0.25, Math.hypot(aim.x, aim.z) + 1) * awake;
    head.rotation.y += (clamp(yaw * 0.42, -0.6, 0.6) + now.yaw - head.rotation.y) * go(6); head.rotation.x += (clamp(-pitch * 0.32, -0.28, 0.25) + (awake ? now.squat * 0.1 : 0.24) - head.rotation.x) * go(6); head.rotation.z += (tilt - speed * 0.045 - head.rotation.z) * go(8);
    blink -= dt; if (blink < 0) { blinking = 0.16; blink = 1.8 + Math.random() * 3.6; } blinking = Math.max(0, blinking - dt);
    const shut = Math.max(now.lids, blinking > 0 ? Math.sin(blinking / 0.16 * Math.PI) : 0);
    for (const e of eyes) { e.ball.rotation.y += (clamp(yaw - head.rotation.y, -0.62, 0.62) - e.side * 0.05 - e.ball.rotation.y) * go(16); e.ball.rotation.x += (clamp(-pitch - head.rotation.x, -0.5, 0.5) - e.ball.rotation.x) * go(16); e.lid.rotation.x = mix(-1.32, 1.42, shut); e.lid.rotation.z = e.side * -0.1; e.shine.visible = shut < 0.55; }
    mouth.scale.set(0.9 + now.mouth * 0.25, 0.18 + now.mouth * 0.95, 1); tongue.visible = now.mouth > 0.25; hole.visible = now.mouth > 0.12; smile.visible = !hole.visible && act !== 'sleep';

    // Fur lags behind movement, and parts under the pointer.
    vx.lag.set(-speed * 0.5, -0.42 - vx.vs * 0.12 - (lift ? Math.cos(t * 11) * 0.3 : 0), 0); vx.force.lerp(vx.lag, go(9)); fur.force.value.copy(vx.force).applyAxisAngle(tmp.set(0, 1, 0), -head.rotation.y); fur.time.value = still ? 0 : t; fur.len.value = now.furLen; fur.lit.value = now.lit;
    head.getWorldPosition(ballHit.center); ballHit.radius = 1.28 * now.size; const touch = stroke && ray.ray.intersectSphere(ballHit, tmp);
    if (touch) { head.worldToLocal(fur.stroke.value.copy(touch)); fur.strokeK.value += (2.3 - fur.strokeK.value) * go(12); } else fur.strokeK.value *= 1 - go(4);
    sky.intensity = 1.5 * now.lit; sun.intensity = 2.4 * now.lit;

    // Arms start at his sides and bend with a little slack.
    for (const a of arms) { const shoulder = tmp.set(a.side * 0.98, -0.12, 0.18).applyEuler(head.rotation).add(body.position), want = a.want.clone(); want.y += base - (LEG + 0.86); a.at.lerp(want, go(act === 'squat' ? 18 : 9)); const bend = tmp2.lerpVectors(shoulder, a.at, 0.5); bend.x += a.side * 0.34; bend.y -= 0.34; a.limb.set(shoulder.clone(), bend.clone(), a.at); a.paw.position.copy(a.at); }
    for (const l of legs) { l.hip.set(l.side * 0.4, -0.8, 0.05).add(body.position); const kick = Math.min(1, hop * 1.4), step = Math.sin(t * 9 + (l.side > 0 ? 3.1 : 0)) * kick * 0.13; l.foot.position.set(l.side * 0.47, 0.05 + hop * 0.96 + lift * 0.9 + kick * 0.14, 0.16 + step - kick * 0.1); l.foot.rotation.set(kick * 0.5, l.side * 0.22, 0); const ankle = tmp.copy(l.foot.position); ankle.y += 0.14; ankle.z -= 0.08; l.knee.lerpVectors(l.hip, ankle, 0.5); l.knee.z += 0.1 + now.squat * 1.15; l.knee.x += l.side * (0.05 + now.squat * 0.3); l.limb.set(l.hip, l.knee, ankle); }
    shadow.scale.setScalar(Math.max(0.2, 0.8 - (hop + lift) * 0.4)); shadow.material.opacity = Math.max(0, 0.8 - (hop + lift)) * mix(0.3, 1, now.lit); const gone = Math.min(1, hop * 1.5); ground.scale.setScalar(Math.max(0.001, 1 - gone)); // he leaves one planet and lands on the next

    // Props grow in and out.
    for (const g of Object.values(props)) { g.userData.on += ((g.userData.want ? 1 : 0) - g.userData.on) * go(7); g.visible = g.userData.on > 0.01; g.scale.setScalar(g === beadG ? 1 : Math.max(0.001, g.userData.on)); }
    const scanning = props.scanner.userData.on; if (props.scanner.visible) { const v = Math.sin(s * 1.15) * 0.86; props.scanner.position.set(0, body.position.y + v, 0); fur.scanY.value = v; } fur.scan.value = scanning; inside.visible = scanning > 0.02;
    fur.flicker.value = act === 'movie' && !still ? 0.94 + 0.05 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 17) : 1;
    if (props.popcorn.visible) { props.popcorn.position.set(-0.05, arms[0].at.y + 0.05, 1.62); props.popcorn.rotation.x = 0.16; props.popcorn.userData.bits.forEach((m, i) => { const j = (t * 0.7 + i * 0.37) % 3; m.position.y = m.userData.y + (j < 0.5 && i % 4 === 0 ? Math.sin(j * 2 * Math.PI) * 0.5 : 0); }); }
    if (props.letter.visible) { props.letter.position.set(0, arms[0].at.y + 0.12, 1.7); props.letter.rotation.set(-0.08, 0, Math.sin(t * 1.7) * 0.03); }
    if (props.paper.visible) { const q = smooth(meal / 1.3), m = tmp.copy(mouth.position).applyEuler(head.rotation).add(body.position); props.paper.position.set(mix(paperFrom.x, m.x, q), mix(paperFrom.y, m.y, q) + Math.sin(q * Math.PI) * 0.7, mix(1.4, m.z + 0.1, q)); props.paper.rotation.set(q * 0.7, q * 2.6, q * 1.3); props.paper.scale.setScalar(Math.max(0.001, 1.25 * (1 - smooth((q - 0.72) / 0.28)))); if (q >= 1) props.paper.userData.want = false; }
    if (beadG.visible) {
      const on = beadG.userData.on, line = threads.geometry.attributes.position; let n = 0;
      beads.forEach((m, i) => { const lit = hits.has(m.userData.id) ? 1 : 0; m.userData.lit += (lit - m.userData.lit) * go(5); const a = t * 0.16, hx = m.userData.home; tmp.set(hx.x * Math.cos(a) - hx.z * Math.sin(a) * 1.5, hx.y + Math.sin(t + i) * 0.06, hx.x * Math.sin(a) * 0.65 + hx.z * Math.cos(a)); if (m.userData.lit > 0.01) { const order = [...hits].indexOf(m.userData.id), side = order % 2 ? 1 : -1; tmp2.set(side * (1.45 + (order >> 1) * 0.25), 2.25 - (order >> 1) * 0.5, 1.1); tmp.lerp(tmp2, smooth(m.userData.lit)); } m.position.copy(tmp); m.scale.setScalar(on * (1 + m.userData.lit * 1.25)); m.material.emissiveIntensity = 0.3 + m.userData.lit * 0.75;
        if (m.userData.lit > 0.2) { line.setXYZ(n++, m.position.x, m.position.y, m.position.z); line.setXYZ(n++, body.position.x, body.position.y + 0.3, 0.9); } }); threads.geometry.setDrawRange(0, n); line.needsUpdate = true;
    }
    renderer.render(scene, camera); onFrame?.(api);
  }
  const paperFrom = new T.Vector3(-3, 1, 0);
  const project = v => { v.project(camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  const api = {
    // Moves him: x and y are places in the scene, in units where he is about 2 wide.
    go(o) { Object.assign(pose, o); },
    // Leaps to a new place. Crossing to the other side adds a full turn.
    leap(o) { Object.assign(pose, o); if (still) { Object.assign(now, o); return; } const far = Math.abs(pose.x - now.x); leap = { t: 0, from: { x: now.x, y: now.y, size: now.size }, high: 0.75 + Math.min(0.75, far * 0.14), spin: far > 1.5 ? Math.sign(pose.x - now.x) * Math.PI * 2 : 0 }; },
    world(colors, network, side, direction, planet, fast) { space.go(colors, network, side, direction, fast); rock.color.set(planet); dark.color.set(planet).multiplyScalar(0.55); }, excite: () => space.excite(), dim: v => space.dim(v), aim: (x, y) => space.point(x / w * 2 - 1, 1 - y / h * 2), jump(o) { Object.assign(pose, o); Object.assign(now, o); },
    act(name) { act = name; since = 0; if (name === 'think') space.excite(); }, get doing() { return act; }, get rep() { return act === 'squat' ? Math.floor((since + 0.35) / 2.6) : 0; }, get bend() { return now.squat; },
    use(...names) { for (const [n, g] of Object.entries(props)) g.userData.want = names.includes(n); },
    look(v) { gaze = v ? new T.Vector3(...v) : null; }, talk(sec) { talking = sec; }, mouth(level) { voice = level; },
    point(x, y, on) { space.point(x / w * 2 - 1, 1 - y / h * 2); pointer.set(x / w * 2 - 1, 1 - y / h * 2); stroke = on; },
    over(x, y) { pointer.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(pointer, camera); ballHit.radius = 1.28 * now.size; return ray.ray.intersectsSphere(ballHit); },
    poke() { poke = 0.45; vx.vs -= 5; }, feed(from) { paperFrom.set(...from); props.paper.userData.want = true; props.paper.userData.on = 1; meal = 0; chew = 3.4; },
    colors(rim, lampX = -0.6) { fur.rim.value.set(rim); fur.lampX.value = lampX; }, beads: setBeads, hit(ids) { hits = new Set(ids); },
    show(v) { visible = v; }, onFrame(f) { onFrame = f; },
    // The corners of his face, wherever he turns.
    face: () => { const c = [[-0.78, 0.66], [0.78, 0.66], [-0.78, -0.5], [0.78, -0.5]].map(([x, y]) => project(head.localToWorld(tmp.set(x, y, 0.95)))), X = c.map(p => p[0]), Y = c.map(p => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; },
    // Places on screen, for labels: his middle, face box, and the joints of one leg.
    at(dx = 0, dy = 0, dz = 0) { return project(all.localToWorld(tmp.copy(body.position).add(tmp2.set(dx, dy, dz)))); },
    joints() { const l = legs[1], s = new T.Vector3(0.62, 0.1, 0.9).add(body.position); return [s, l.hip, l.knee.clone().lerp(l.hip.clone().add(l.foot.position).multiplyScalar(0.5), 0.5), l.foot.position].map(v => project(all.localToWorld(v.clone()))); },
  };
  requestAnimationFrame(frame); return api;
}
