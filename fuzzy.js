// Fuzzy, drawn entirely in code: a furry body in layers, a face with feelings, hands with fingers, and bendy arms and legs.
// What he does when is in motion.js. Here it's turned into movement.
import * as T from './vendor/three.module.min.js';
import { createSpace, ease } from './space.js';
import { clamp, mix, smooth } from './math.js';
import { Spring, Foot, poseAt, exercise, stories, antics, gestures, gesturesFor, flights, faces, hands } from './motion.js';

// LEG is how far his body is from the ground, BONE the length of a thigh or a shin, and CENTER the height that the poses in motion.js are written for.
const SHELLS = 38, LEG = 1.04, BONE = 0.44, CENTER = 1.6, GROUND = 0.07, STANCE = 0.45, TOES = 0.26;

// Places on the head, as directions from its center.
const EYES = [new T.Vector3(-0.33, 0.26, 0.9).normalize(), new T.Vector3(0.33, 0.26, 0.9).normalize()], MOUTH = new T.Vector3(0, -0.24, 0.97).normalize();
const shape = d => { const k = 1 + 0.13 * smooth((0.4 - d.y) / 1.2); return new T.Vector3(d.x * k, d.y * 1.02, d.z * k * 0.97); };

const furVertex = `
attribute float shell; uniform float len,time; uniform vec3 force,stroke; uniform float strokeK; uniform vec3 holes[3]; uniform float holeR[3];
varying vec3 vDir,vN,vV; varying float vH,vLen,vY;
void main(){
  vec3 d=normalize(position); float h=shell;
  float k=1.+.13*smoothstep(0.,1.,(.4-d.y)/1.2); vec3 b=d*vec3(k,1.02,k*.97);
  float l=len*(.82+.3*smoothstep(-.2,1.,d.y))*mix(.42,1.,smoothstep(-.98,-.45,d.y));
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
  constructor(radius, material, end = radius) {
    this.r = radius; this.end = end; this.n = 14; this.m = 10; const count = (this.n + 1) * (this.m + 1), index = [];
    for (let i = 0; i < this.n; i++) for (let j = 0; j < this.m; j++) { const a = i * (this.m + 1) + j, b = a + this.m + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(count * 3), 3)); g.setIndex(index);
    this.mesh = new T.Mesh(g, material); this.mesh.frustumCulled = false;
  }
  set(a, b, c) {
    const p = this.mesh.geometry.attributes.position, q = this.mesh.geometry.attributes.normal, at = new T.Vector3(), dir = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(); let o = 0;
    for (let i = 0; i <= this.n; i++) {
      const t = i / this.n, s = 1 - t, r = mix(this.r, this.end, t);
      at.set(0, 0, 0).addScaledVector(a, s * s).addScaledVector(b, 2 * s * t).addScaledVector(c, t * t);
      dir.set(0, 0, 0).addScaledVector(a, -2 * s).addScaledVector(b, 2 * s - 2 * t).addScaledVector(c, 2 * t).normalize();
      u.set(0, 0, 1).cross(dir); if (u.lengthSq() < 0.01) u.set(1, 0, 0).cross(dir); u.normalize(); v.crossVectors(dir, u);
      for (let j = 0; j <= this.m; j++) { const w = (j / this.m) * Math.PI * 2, x = Math.cos(w), y = Math.sin(w), nx = u.x * x + v.x * y, ny = u.y * x + v.y * y, nz = u.z * x + v.z * y; q.setXYZ(o, nx, ny, nz); p.setXYZ(o++, at.x + nx * r, at.y + ny * r, at.z + nz * r); }
    }
    p.needsUpdate = q.needsUpdate = true;
  }
}

export function createFuzzy(canvas, { still = false } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.setClearColor(0, 0);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, 0.1, 80); camera.position.set(0, 0.55, 13); camera.lookAt(0, 0.1, 0);
  const sky = new T.HemisphereLight('#fff3e8', '#4a3048', 1.5), sun = new T.DirectionalLight('#fff', 2.4), lamp = new T.PointLight('#ffd9a8', 0, 12); sun.position.set(-4, 6, 6); lamp.position.set(-2, 3, 3); scene.add(sky, sun, lamp);
  const std = (color, roughness = 0.6, more) => new T.MeshStandardMaterial({ color, roughness, ...more });
  const mats = { limb: std('#b8371b', 0.85), paw: std('#ff8a5c', 0.9), white: std('#fffdf8', 0.16), black: std('#100c12', 0.12), lid: std('#ef6a3d', 0.9), mouth: std('#3a0d18', 0.7), tongue: std('#ff8096', 0.6), shoe: std('#fbf6ee', 0.55), sole: std('#2b2440', 0.7), trim: std('#dfe6ec', 0.6), stripe: std('#19b5a5', 0.6), leg: std('#d4501f', 0.9), brow: std('#5e1809', 0.95) };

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
    const low = new T.Mesh(new T.SphereGeometry(R * 1.07, 36, 20, 0, 7, 0, Math.PI / 2), lid.material); g.add(low); const brow = new Limb(0.052, mats.brow); head.add(brow.mesh);
    return { g, ball: ballG, pupil, lid, low, shine, brow, side: i ? 1 : -1 };
  });
  const mouth = new T.Group(); mouth.position.copy(shape(MOUTH)).multiplyScalar(0.985); mouth.lookAt(mouth.position.clone().multiplyScalar(2)); head.add(mouth);
  const hole = new T.Mesh(new T.SphereGeometry(0.17, 32, 20), mats.mouth), tongue = new T.Mesh(new T.SphereGeometry(0.1, 24, 16), mats.tongue); hole.scale.z = 0.45; { const grin = hole.geometry.attributes.position.clone(); for (let i = 0; i < grin.count; i++) if (grin.getY(i) > 0) grin.setY(i, grin.getY(i) * 0.12 + 0.012); hole.geometry.morphAttributes.position = [grin]; hole.updateMorphTargets(); } tongue.scale.set(1, 0.5, 0.5); tongue.position.set(0, -0.07, 0.045); mouth.add(hole, tongue);
  const lips = new Limb(0.027, mats.mouth); lips.mesh.position.copy(mouth.position); lips.mesh.quaternion.copy(mouth.quaternion); head.add(lips.mesh);
  // ---------- Limbs ----------
  // A hand: a palm, a thumb on the inside, and three fingers with two joints each. Fingers point along y and bend towards z.
  const bone = new T.CapsuleGeometry(0.058, 0.07, 6, 14), tipBone = new T.CapsuleGeometry(0.054, 0.05, 6, 14); bone.translate(0, 0.05, 0); tipBone.translate(0, 0.04, 0);
  function makeHand(side) {
    const g = new T.Group(), palm = new T.Mesh(new T.SphereGeometry(0.15, 28, 20), mats.paw); palm.scale.set(1.05, 1, 0.72); g.add(palm);
    const fingers = [[-side * 0.125, -0.01, -side * -0.95], [-side * 0.088, 0.09, 0], [0, 0.115, 0], [side * 0.088, 0.09, 0]].map(([x, y, z], i) => { const a = new T.Group(), b = new T.Group(); a.position.set(x, y, i ? 0 : 0.03); a.userData.z = z; b.position.y = 0.11; b.add(new T.Mesh(tipBone, mats.paw)); a.add(new T.Mesh(bone, mats.paw), b); g.add(a); return { a, b, out: i ? (i - 2) * side : 0, bend: 0.4 }; });
    all.add(g); return { g, fingers, spread: 0.1 };
  }
  const arms = [-1, 1].map(side => { const limb = new Limb(0.085, mats.limb); all.add(limb.mesh); return { side, key: side < 0 ? 'A' : 'B', limb, hand: makeHand(side), dir: [new Spring(side * 0.5, 2.7, 0.56), new Spring(-0.8, 2.7, 0.56), new Spring(0.2, 2.7, 0.56)], far: new Spring(1, 3.2, 0.6), elbow: [0, 1, 2].map(() => new Spring(0, 3.4, 0.42)), at: new T.Vector3(side * 1.4, 0.5, 0.3) }; });
  // Sneakers, toes along z: a thick sole, an upper that rises to the heel, a toe cap, laces, a stripe and a padded collar.
  function makeShoe(side) {
    const g = new T.Group(), add = (geometry, material, x, y, z, sx = 1, sy = 1, sz = 1, turn = 0) => { const m = new T.Mesh(geometry, material); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.x = turn; g.add(m); return m; }, long = new T.CapsuleGeometry(0.2, 0.24, 10, 28); long.rotateX(Math.PI / 2);
    add(long, mats.sole, 0, 0.005, 0.07, 1.06, 0.3, 1.04); add(long, mats.trim, 0, 0.045, 0.07, 1.03, 0.22, 1.02); add(long, mats.shoe, 0, 0.1, 0.06, 0.95, 0.62, 0.97); add(new T.SphereGeometry(0.19, 28, 20), mats.shoe, 0, 0.13, -0.05, 0.96, 0.74, 1.02); add(new T.SphereGeometry(0.19, 28, 20), mats.trim, 0, 0.075, 0.2, 1.02, 0.68, 0.96);
    for (let i = 0; i < 3; i++) { const lace = add(new T.CapsuleGeometry(0.017, 0.15, 4, 8), mats.trim, 0, 0.262 - i * 0.03, 0.05 + i * 0.062); lace.rotation.z = Math.PI / 2; }
    for (const s of [-1, 1]) { const stripe = add(new T.CapsuleGeometry(0.02, 0.1, 4, 8), mats.stripe, s * 0.183, 0.125, 0.02); stripe.rotation.set(0.6, 0, s * 0.18); } const collar = add(new T.TorusGeometry(0.125, 0.036, 12, 28), mats.stripe, 0, 0.27, -0.07); collar.rotation.x = Math.PI / 2 - 0.12;
    return g;
  }
  const legs = [-1, 1].map(side => { const limb = new Limb(0.135, mats.leg, 0.098), foot = makeShoe(side); all.add(limb.mesh, foot); return { side, limb, foot, knee: new T.Vector3(), hip: new T.Vector3() }; });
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
  { const g = prop('popcorn'), stripe = document.createElement('canvas'); stripe.width = 256; stripe.height = 8; const s = stripe.getContext('2d'); for (let i = 0; i < 16; i++) { s.fillStyle = i % 2 ? '#fffaf0' : '#e0243a'; s.fillRect(i * 16, 0, 16, 8); } const map = new T.CanvasTexture(stripe); map.colorSpace = T.SRGBColorSpace; const tub = new T.Mesh(new T.CylinderGeometry(0.42, 0.3, 0.72, 40, 1, true), new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.7 })); g.add(tub); const pop = new T.IcosahedronGeometry(0.1, 1), corn = std('#fff0c2', 0.8); g.userData.bits = []; for (let i = 0; i < 34; i++) { const m = new T.Mesh(pop, corn), a = i * 2.4, r = Math.sqrt(i / 34) * 0.36; m.position.set(Math.cos(a) * r, 0.36 + (0.36 - r) * 0.35, Math.sin(a) * r); m.scale.setScalar(0.8 + (i % 5) * 0.1); m.rotation.set(i, i * 2, 0); Object.assign(m.userData, { x: m.position.x, y: m.position.y, z: m.position.z }); g.add(m); g.userData.bits.push(m); } }
  { const g = prop('scanner'), a = new T.Mesh(new T.TorusGeometry(1.72, 0.13, 24, 90), std('#eef4f8', 0.3)), b = new T.Mesh(new T.TorusGeometry(1.6, 0.03, 12, 90), new T.MeshBasicMaterial({ color: '#8fe9ff' })); a.rotation.x = b.rotation.x = Math.PI / 2; g.add(a, b); }
  { const g = prop('paper'), m = new T.Mesh(new T.PlaneGeometry(0.72, 0.94, 8, 10), new T.MeshStandardMaterial({ color: '#fffdf6', side: T.DoubleSide, roughness: 0.9, emissive: '#fff6e6', emissiveIntensity: 0.55 })); g.add(m); const ink = new T.MeshBasicMaterial({ color: '#5b5570', side: T.DoubleSide }); for (let i = 0; i < 7; i++) { const l = new T.Mesh(new T.PlaneGeometry(i ? 0.5 - (i % 3) * 0.08 : 0.34, i ? 0.03 : 0.06), ink); l.position.set(i ? -((i % 3) * 0.04) : -0.08, 0.34 - i * 0.1, 0.006); g.add(l); } }
  { const g = prop('letter'), b = new T.Mesh(new T.BoxGeometry(1.15, 0.78, 0.07), std('#fffaf0', 0.7)), flap = new T.Shape([new T.Vector2(-0.56, 0.37), new T.Vector2(0.56, 0.37), new T.Vector2(0, -0.1)]), f = new T.Mesh(new T.ShapeGeometry(flap), std('#f0dfc6', 0.8)), seal = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.04, 30), std('#e0243a', 0.5)); f.position.z = 0.04; seal.rotation.x = Math.PI / 2; seal.position.set(0, -0.08, 0.06); g.add(b, f, seal); }
  // Facts float around him as beads. The ones he uses for an answer light up and come closer.
  const beads = [], beadG = prop('beads'), threads = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(25 * 6), 3)), new T.LineBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.9 })); threads.frustumCulled = false; beadG.add(threads);
  function setBeads(list, colors) { list.forEach((f, i) => { const m = new T.Mesh(new T.SphereGeometry(0.085, 20, 14), std(colors[f.topic], 0.35, { emissive: colors[f.topic], emissiveIntensity: 0.35 })), y = 1 - (i + 0.5) / list.length * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; m.userData = { id: f.id, home: new T.Vector3(Math.cos(a) * r * 2.35, 1.5 + y * 1.35, Math.sin(a) * r * 1.5), lit: 0 }; m.position.copy(m.userData.home); beadG.add(m); beads.push(m); }); }

  // ---------- State ----------
  const pose = { x: 0, y: -1.9, size: 1, yaw: 0, lit: 1, lids: 0.1, mouth: 0, furLen: 0.4 }, now = { squat: 0, ...pose }; // where he should be, and where he is
  const spring = { squash: new Spring(1, 2.6, 0.34), squat: new Spring(0, 2.6, 0.62), tilt: new Spring(0, 1.9, 0.5), nod: new Spring(0, 2.3, 0.55), turn: new Spring(0, 2, 0.62), lean: new Spring(0, 1.8, 0.6), fur: [0, -0.42, 0].map(v => new Spring(v, 2.1, 0.3)) };
  const mood = { brow: 0, slope: 0, odd: 0, up: 0, low: 0, pupil: 1, smile: 0.6, open: 0, wide: 1, puff: 0 }, root = { x: 0, goal: 0, speed: 0 }, air = { y: 0, v: 0, up: false }, feet = [new Foot(-STANCE, TOES), new Foot(STANCE, TOES)], flip = new T.Quaternion(), flat = new T.Quaternion(), euler = new T.Euler(), basis = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), elbow = new T.Vector3(), shoulder = new T.Vector3(), want = new T.Vector3(), center = new T.Vector3();
  let keyNow = '', antic = null, calm = 0, dozing = 0, feeling = null, gesture = null, plan = [], loud = 0, silence = 1, burst = 9, shiver = 0, vowel = 0;
  let lastSlow = 0, act = 'idle', since = 0, t = 0, last = 0, w = 1, h = 1, gaze = null, blink = 2.5, blinking = 0, talking = 0, voice = null, stroke = null, poke = 0, startled = 0, onFrame, hits = new Set(), wokeAt = 0, visible = true, chew = 0, hop = 0, leap = null, twirl = 0, slow = 0, frames = 0, shells = SHELLS, sharp = 1.75, meal = 9, hand = new T.Vector3();
  const pointer = new T.Vector2(0, 0.1), ray = new T.Raycaster(), ballHit = new T.Sphere(new T.Vector3(), 1.2), tmp = new T.Vector3(), tmp2 = new T.Vector3();
  // While he's hidden his canvas has no size. The last one is kept, so that nothing is ever divided by zero.
  function size() { if (!canvas.clientWidth || !canvas.clientHeight) return; w = canvas.clientWidth; h = canvas.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, sharp)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); space.size(camera.aspect, renderer.getPixelRatio()); }
  new ResizeObserver(size).observe(canvas); size();

  // The pose for this moment: the story of the scene, or an antic when nothing happens, with a gesture on top while he talks.
  function posed() {
    const talks = voice !== null || talking > 0, d = gazeSide(); let now = poseAt(act, still && act !== 'squat' ? 1.2 : since), name = act;
    const quietAct = !now.story.busy && act !== 'fly' && act !== 'shrug';
    if (antic && (talks || !quietAct)) antic = null; if (antic) { antic.t += lastDt; const a = poseAt(antic.name, antic.t); if (a.pose) { now = a; name = antic.name; } else { antic = null; calm = 0; } }
    const p = { ...now.pose }, key = `${name}${act === 'fly' ? '' : now.key}`; if (key !== keyNow) { keyNow = key; if (p.do && !still) happen(p.do); }
    // Poses made for "the side with the words" and "the other side".
    for (const [from, side, hand, palm] of [['side', d, p.hand, p.palm], ['other', -d, p.otherHand, null]]) if (p[from]) { const k = side < 0 ? 'A' : 'B', [x, y, z] = p[from]; p[k] = [side * x, y, z]; p[`h${k}`] = hand; if (palm) p[`p${k}`] = palm; if (p.swing?.[0] === from) p.swing = [k, ...p.swing.slice(1)]; }
    if (p.lean) p.turn = (p.turn ?? 0) + d * p.lean * 1.6; if (p.toText) p.look = [d * 0.75, 0.05];
    if (talks && !still) {
      for (const g of plan) if (!g.done && talkTime >= g.at) { g.done = true; gesture = { name: g.name, left: 1.9 }; }
      // Between two thoughts he changes what his hands do.
      if ((!gesture || gesture.left <= 0) && silence < 0.05) { const list = ['both', 'one', 'beat', 'low', 'rest', 'one']; beat = (beat + 1 + Math.floor(Math.random() * 3)) % list.length; gesture = { name: list[beat], left: 1.1 + Math.random() * 1.1 }; }
      if (gesture) { gesture.left -= lastDt; const g = gestures[gesture.name]?.(d); if (g && !now.story.busy && act !== 'shrug') { if (g.A || g.B) { delete p.swing; for (const k of ['A', 'B']) if (!g[k] && (p[k]?.[1] ?? 0) > 1.2) delete p[k]; } for (const k of ['A', 'B']) if (g[k]) for (const q of ['h', 'f', 'p']) delete p[q + k]; Object.assign(p, g); } }
    } else gesture = null;
    return p;
  }
  let lastDt = 0.016, beat = 0, talkTime = 0, clock = 0, touched = 0, anticAt = 0, flew = 0, nodded = false, touching = null;
  function happen(what) {
    if (what === 'hop' || what === 'fright') jumpUp(what === 'hop' ? 2.6 : 3.6); if (what === 'jump') jumpUp(3.9); if (what === 'fright') { burst = 0; spring.squash.speed += 3; }
  }
  const jumpUp = v => { if (!air.up && !still) { air.up = true; air.v = v; spring.squash.speed += v * 0.9; } };
  const gazeSide = () => (now.x > 0 ? -1 : 1);

  function frame(ms) {
    requestAnimationFrame(frame); const dt = lastDt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms; if (!w || !visible) return; t += dt; since += dt; meal += dt; burst += dt; const s = since;
    const go = rate => 1 - Math.exp(-dt * rate);
    // On computers that can't keep up, the fur gets a little thinner and the picture a little softer.
    if (++frames > 40 && !still) { slow = slow * 0.97 + Math.min(100, ms - lastSlow) * 0.03; if (slow > 27 && shells > 20) { shells -= 9; sharp = Math.max(1, sharp - 0.4); geometry.instanceCount = shells; geometry.attributes.shell.array.forEach((_, i, a) => { a[i] = Math.min(1, i / (shells - 1)); }); geometry.attributes.shell.needsUpdate = true; size(); frames = 0; slow = 0; } } lastSlow = ms;
    space.update(dt);
    talking = Math.max(0, talking - dt); chew = Math.max(0, chew - dt); poke = Math.max(0, poke - dt); startled = Math.max(0, startled - dt);
    const talks = voice !== null || talking > 0; talkTime = talks ? talkTime + dt : 0; const level = voice !== null ? voice.level : talking ? clamp(0.4 + 0.35 * Math.sin(t * 19) + 0.25 * Math.sin(t * 31)) : 0;
    // A loud syllable after a softer moment: he nods with it.
    if (talks && !still && level > 0.45 && loud < 0.28) spring.nod.speed += 0.9 + level * 0.8; loud += (level - loud) * go(9); silence = level > 0.12 ? 0.25 : Math.max(0, silence - dt);
    // Nobody is doing anything: first he keeps himself busy, later he dozes off.
    if (talks || act === 'sleep' || act === 'fly') calm = 0; else calm += dt; const idle = clock - touched; clock += dt;
    if (!still && !antic && calm > 11 && idle > 5 && idle < 70 && now.squat < 0.1 && !air.up) { antic = { name: antics[anticAt++ % antics.length], t: 0 }; }
    const sleepy = !still && idle > 75 && !talks && act !== 'sleep' && act !== 'fly'; dozing += ((sleepy ? 1 : 0) - dozing) * go(sleepy ? 0.5 : 9); if (dozing > 0.6) nodded = true; else if (nodded && dozing < 0.3) { nodded = false; startled = 0.9; jumpUp(2); }
    const p = posed(), before = now.x; for (const key of ['yaw', 'lids', 'furLen', ...(leap ? [] : ['x', 'y', 'size'])]) now[key] += (pose[key] - now[key]) * go(5);

    // From scene to scene: crouch, take off stretched, fly in his own way, land softly and sink in.
    let arc = 0, flight = null, crouch = 0; flip.identity();
    if (leap) { leap.t = Math.min(1, leap.t + dt / space.LONG); const k = leap.t, e = ease(k); for (const key of ['x', 'y', 'size']) now[key] = mix(leap.from[key], pose[key], e); arc = Math.sin(Math.PI * clamp((k - 0.1) / 0.9)) * leap.high; crouch = Math.sin(Math.PI * clamp(k / 0.17)) * 0.62; flight = flights[leap.style](clamp((k - 0.12) / 0.88), leap.dir); flip.setFromEuler(euler.set(flight.x ?? 0, flight.y ?? 0, flight.z ?? 0)); if (k > 0.1 && !leap.off) { leap.off = true; spring.squash.speed += 4.5; } if (k === 1) { leap = null; flight = null; spring.squash.speed -= 5; spring.squat.speed += 7; flip.identity(); feet.forEach((f, i) => f.put(root.x + (i ? STANCE : -STANCE), TOES, 0)); } }
    if (air.up) { air.v -= 15 * dt; air.y += air.v * dt; if (air.y <= 0) { air.up = false; air.y = 0; spring.squash.speed += Math.max(-4.5, air.v * 1.1); spring.squat.speed += 3.2; air.v = 0; } }
    const lift = air.y, quick = act === 'squat' && p.quick; now.squat = Math.max(0, quick ? now.squat + (p.squat - now.squat) * go(16) : spring.squat.to(Math.max(p.squat ?? 0, crouch, dozing * 0.25), dt)); if (quick) spring.squat.set(now.squat); now.lit += (pose.lit - now.lit) * go(2.2);

    // The face: a feeling from the story, unless something stronger happens right now.
    const feel = faces[startled > 0 ? 'surprised' : poke > 0 ? (poke > 0.55 ? 'surprised' : 'joy') : touching ? 'bliss' : feeling && feeling.left > 0 ? feeling.name : dozing > 0.4 ? 'sleepy' : chew > 0 ? 'happy' : flight?.face ?? p.face ?? 'neutral'] ?? faces.neutral; if (feeling) feeling.left -= dt;
    for (const k of ['odd', 'up', 'low', 'pupil', 'smile', 'open', 'wide', 'puff']) mood[k] += (feel[k] - mood[k]) * go(k === 'puff' ? 7 : 13); mood.brow += (feel.brow[0] + (talks ? level * 0.06 : 0) - mood.brow) * go(15); mood.slope += (feel.brow[1] - mood.slope) * go(13);
    const openTo = voice !== null ? level : talking ? level : chew > 0 || p.chew ? 0.3 + 0.3 * Math.sin(t * 17) : p.open ?? feel.open; now.mouth += (openTo - now.mouth) * go(voice !== null ? 30 : 17); vowel += ((voice ? voice.wide : 0) - vowel) * go(20);
    const speed = clamp((now.x - before) / dt, -9, 9); hop = arc;
    spring.squash.to(1 + hop * 0.05 + (p.stretch ?? 0) + (poke > 0.5 ? -0.14 : 0), dt); const squash = clamp(spring.squash.value, 0.72, 1.3); shiver += ((p.shiver ?? 0) - shiver) * go(10);

    // Small steps on his planet. His feet stay where they are until he has moved too far.
    const sway = Math.sin(t * 1.15) * 0.035, goalX = flight ? 0 : (p.x ?? 0) * (pose.size < 0.8 ? 0.6 : 1) + sway; const stepTo = clamp(goalX - root.x, -1.15 * dt, 1.15 * dt); root.x += Math.abs(goalX - root.x) > 0.16 || root.speed > 0.3 ? stepTo : (goalX - root.x) * go(3.5); root.speed += (Math.abs(stepTo / dt) * (p.walk ? 1 : 0) - root.speed) * go(8);
    const wide = spring.turn.to(p.turn ?? 0, dt), walking = clamp(root.speed);
    all.position.set(now.x, now.y, 0); all.scale.setScalar(now.size);
    const legLen = LEG * (1 - Math.min(1.05, now.squat) * 0.5), breathe = Math.sin(t * (act === 'sleep' || dozing > 0.5 ? 1.3 : 2.1)) * 0.014, bob = (feet[0].lift + feet[1].lift) * 0.34, base = legLen + 0.86 + hop + lift + bob;
    body.position.set(root.x + Math.sin(t * 47) * 0.022 * shiver, base + breathe, -now.squat * 0.16); body.quaternion.copy(flip); ground.position.y = 0; ground.visible = now.lit > 0.3; body.scale.set(1 + (1 - squash) * 0.6, squash + breathe, 1 + (1 - squash) * 0.6); center.copy(body.position);

    // He looks at the visitor's pointer, or at whatever the scene asks for.
    ray.setFromCamera(pointer, camera); const aim = gaze ? tmp.copy(gaze) : tmp.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 9.2); all.worldToLocal(aim); aim.sub(tmp2.copy(body.position));
    const awake = act === 'sleep' ? 0 : 1 - dozing * 0.8, look = p.look === 'ring' ? [0, clamp(fur.scanY.value * 0.8, -0.8, 0.8)] : p.look, yaw = (look ? look[0] * 0.95 : Math.atan2(aim.x, Math.max(1.6, aim.z))) * awake, pitch = (look ? look[1] * 0.75 : Math.atan2(aim.y - 0.25, Math.hypot(aim.x, aim.z) + 1)) * awake;
    head.rotation.y = spring.lean.to(clamp(yaw * 0.42, -0.6, 0.6) + now.yaw, dt) + wide; head.rotation.x = spring.nod.to(clamp(-pitch * 0.32, -0.28, 0.25) + (p.nod ?? 0) + now.squat * 0.1 * awake + dozing * 0.3, dt);
    const stepTilt = (feet[1].lift - feet[0].lift) * 0.5; head.rotation.z = spring.tilt.to((p.tilt ?? Math.sin(t * 0.9) * 0.025) - speed * 0.03 - (goalX - root.x) * 0.16 + stepTilt + (touching ? 0.1 : 0), dt) + Math.sin(t * 41) * 0.03 * shiver;
    blink -= dt; if (blink < 0) { blinking = 0.16; blink = Math.random() < 0.18 ? 0.25 : 1.8 + Math.random() * 3.6; } blinking = Math.max(0, blinking - dt);
    const shut = Math.max(act === 'sleep' ? 1 : now.lids - 0.06, dozing > 0.02 ? dozing * 1.02 : 0, blinking > 0 ? Math.sin(blinking / 0.16 * Math.PI) : 0), eyeYaw = look ? yaw * 0.8 : yaw - head.rotation.y;
    for (const e of eyes) {
      e.ball.rotation.y += (clamp(eyeYaw, -0.62, 0.62) - e.side * 0.05 - e.ball.rotation.y) * go(16); e.ball.rotation.x += (clamp(look ? -pitch * 0.9 : -pitch - head.rotation.x, -0.5, 0.5) - e.ball.rotation.x) * go(16);
      const q = mood.pupil; e.pupil.scale.set(q, Math.max(1, Math.sqrt(1 - (0.581 * q) ** 2) / 0.814), q);
      const up = Math.max(mood.up, shut), low = mood.low * (1 - shut); e.lid.rotation.x = mix(-1.32, 1.42, up); e.lid.rotation.z = e.side * (-0.1 + clamp(mood.slope, -0.5, 0.5) * -0.35); e.low.rotation.x = Math.PI + mix(0.78, -0.2, low); e.low.visible = low > 0.03; e.shine.visible = up < 0.55;
      // Eyebrows: small tubes that slide and tilt above the eyes.
      const y = 0.66 + mood.brow + mood.odd * e.side - shut * 0.04, x = e.side * 0.36, rise = mood.slope * 0.17, arch = 0.055 + Math.max(0, mood.brow) * 0.15, on = (dx, dy) => { const px = x + dx, py = y + dy; return new T.Vector3(px, py, Math.sqrt(Math.max(0.05, 2.0 - px * px - py * py)) * 0.99); };
      e.brow.set(on(-e.side * 0.17, rise), on(0, arch * 2), on(e.side * 0.17, -rise));
    }
    // The mouth: round for "o", wide for "ee", a line that curves when it's closed.
    const open = now.mouth, W = mix(mood.wide, 1, talks ? 0.6 : 0) * (1 + vowel * 0.42); mouth.scale.set((0.82 + open * 0.28) * W, (0.16 + open * 0.95) * (1 - vowel * 0.16), 1); hole.morphTargetInfluences[0] += ((mood.smile > 0.8 && !talks && !poke ? 1 : 0) - hole.morphTargetInfluences[0]) * go(14); const grin = hole.morphTargetInfluences[0]; mouth.scale.y *= 1 + grin * 0.75; mouth.scale.x *= 1 + grin * 0.14; fur.holeR.value[2] = 0.2 + 0.09 * grin * open; tongue.visible = open > 0.25; hole.visible = open > 0.12; lips.mesh.visible = !hole.visible && act !== 'sleep' && !(dozing > 0.7);
    if (lips.mesh.visible) { const wd = 0.165 * mood.wide, c = mood.smile; lips.set(tmp.set(-wd, c * 0.055, 0.035), tmp2.set(0, -c * 0.125, 0.075), want.set(wd, c * 0.055, 0.035)); }

    // Fur lags behind movement, and parts under the pointer.
    const drag = [-speed * 0.42 - clamp(goalX - root.x, -1, 1) * 0.5 * walking - spring.tilt.speed * 0.16, -0.42 - clamp(spring.squash.speed, -5, 5) * 0.09 - clamp(air.v, -4, 4) * 0.13, -spring.nod.speed * 0.12]; spring.fur.forEach((f, i) => f.to(drag[i], dt)); fur.force.value.set(...spring.fur.map(f => f.value)).applyQuaternion(flat.copy(flip).invert()).applyAxisAngle(tmp.set(0, 1, 0), -head.rotation.y); fur.time.value = still ? 0 : t; fur.len.value = now.furLen * (1 + mood.puff * 1.6 + (act === 'think' ? 0.03 * Math.sin(t * 3) : 0)); fur.lit.value = now.lit;
    head.getWorldPosition(ballHit.center); ballHit.radius = 1.28 * now.size; const touch = touching = stroke && ray.ray.intersectSphere(ballHit, tmp);
    if (touch) { head.worldToLocal(fur.stroke.value.copy(touch)); fur.strokeK.value += (2.3 - fur.strokeK.value) * go(12); } else fur.strokeK.value *= 1 - go(4);
    sky.intensity = 1.5 * now.lit; sun.intensity = 2.4 * now.lit;

    // Arms. Each hand is pulled towards its place by a spring around the shoulder, so it travels in a curve and swings out.
    for (const a of arms) {
      shoulder.set(a.side * 0.98, -0.12, 0.18).applyEuler(head.rotation); const k = a.key, rest = [a.side * 1.38, 0.72 + Math.sin(t * 1.7 + a.side) * 0.03, 0.35 - a.side * walking * (feet[1].lift - feet[0].lift) * 2.6], air = flight?.[k], [x, y, z] = air ?? p[k] ?? rest, sw = p.swing && !air && !still && p.swing[0].includes(k) ? Math.sin(s * p.swing[4] + (p.swing[0] === 'AB' ? a.side : 0)) : 0;
      want.set(x + (sw && p.swing[1] * sw * (p.swing[0] === 'AB' ? 1 : a.side)), y - CENTER + (sw && p.swing[2] * sw), z + (sw && p.swing[3] * sw)); if (!flight) want.applyAxisAngle(tmp.set(0, 1, 0), wide * 0.8); if (lift && !p[k]) want.y += lift * 0.8;
      want.sub(shoulder); const far = Math.max(0.2, want.length()); want.divideScalar(far); a.dir.forEach((d, i) => { d.hz = quick ? 4.5 : sw ? 4.2 : 2.7; d.to(want.getComponent(i), dt); }); want.set(...a.dir.map(d => d.value)).normalize().multiplyScalar(a.far.to(far, dt)).add(shoulder);
      const inside = want.length(); if (inside < 1.34 && inside > 0.01) want.multiplyScalar(1.34 / inside); // never through his own fur
      shoulder.applyQuaternion(flip).add(center); a.at.copy(want).applyQuaternion(flip).add(center);
      // The elbow hangs a little and swings after the hand.
      const slack = Math.max(0.12, 0.62 - a.at.distanceTo(shoulder) * 0.2); tmp.set(a.side * slack, -slack, 0.05).applyQuaternion(flip); elbow.lerpVectors(shoulder, a.at, 0.5).add(tmp); a.elbow.forEach((e, i) => e.to(elbow.getComponent(i) - center.getComponent(i), dt)); elbow.set(...a.elbow.map(e => e.value)).add(center); a.limb.set(shoulder, elbow, a.at);
      // The hand continues the arm, unless the pose says where its fingers and palm face.
      const g = a.hand, f = p[`f${k}`], n = p[`p${k}`]; Y.copy(a.at).sub(elbow).normalize(); if (f && !flight) { Y.set(...f).normalize(); } if (sw && Math.abs(p.swing[1]) > 0.15 && !f) Y.x += sw * 0.35 * a.side; n && !flight ? Z.set(...n) : Y.y > 0.25 ? Z.set(0, 0, 1) : Z.set(-a.side * 0.8, 0, 0.45); X.crossVectors(Y, Z); if (X.lengthSq() < 0.02) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X).normalize(); flat.setFromRotationMatrix(basis.makeBasis(X, Y, Z));
      g.g.quaternion.slerp(flat, go(15)); g.g.position.copy(a.at).addScaledVector(Y, 0.07);
      const bends = hands[flight?.hands ?? p[`h${k}`]] ?? hands.relax; g.spread += (bends[4] - g.spread) * go(14); g.fingers.forEach((q, i) => { q.bend += (bends[i] + (sw && i ? Math.sin(s * 9 + i) * 0.08 : 0) - q.bend) * go(16); if (i) { q.a.rotation.set(q.bend, 0, -q.out * g.spread); q.b.rotation.x = q.bend * 0.95; } else { q.a.rotation.set(Math.max(0, q.bend) * 0.5, 0, q.a.userData.z * (1 - Math.max(0, q.bend) * 0.5)); q.b.rotation.set(Math.max(0, q.bend) * 0.5, 0, -q.a.userData.z * q.bend * 0.5); } });
    }
    const up = hop > 0.03 || lift > 0.02;
    legs.forEach((l, i) => {
      const f = feet[i], other = feet[1 - i], c = Math.cos(wide * 0.9), n = Math.sin(wide * 0.9), hx = l.side * (p.stance ?? STANCE); if (up) f.put(root.x + hx * c, TOES - hx * n, wide * 0.9); else f.update(root.x + hx * c, TOES - hx * n, wide * 0.9, dt, other, clamp(goalX - root.x, -0.12, 0.12));
      l.hip.set(l.side * 0.38, -0.8, 0.1).applyQuaternion(flip).add(center);
      if (flight && hop > 0.03) { const k = Math.min(1, hop * 1.5), u = flight.tuck, kick = Math.sin(t * 9 + (i ? 3.1 : 0)) * 0.16; tmp.set(l.side * (0.45 + (flight.spread ?? 0)), -1.78 + u * 0.5, 0.14 + u * 0.55 + kick - (flight.trail ?? 0) * 0.4).applyQuaternion(flip).add(center); tmp2.set(f.x, GROUND + hop * 0.96, f.z); l.foot.position.lerpVectors(tmp2, tmp, k); euler.set(0.55 * k, l.side * 0.22, 0); l.foot.quaternion.setFromEuler(euler).premultiply(flip); }
      else { const dangle = Math.min(1, lift * 2.2); l.foot.position.set(f.x + l.side * dangle * 0.03, GROUND + f.lift + lift * 0.9, f.z - dangle * 0.1); l.foot.rotation.set(dangle * 0.55 + (f.moving ? Math.sin((f.t - 0.3) * 4) * -0.35 : 0), l.side * (0.24 + now.squat * 0.25) + f.turn, 0); }
      // Two bones of the same length meet at the knee. The shorter the way from hip to ankle, the further it bends, forwards and out.
      const ankle = tmp.set(0, 0.21, -0.07).applyQuaternion(l.foot.quaternion).add(l.foot.position), way = ankle.distanceTo(l.hip), bend = Math.sqrt(Math.max(0.002, BONE * BONE - way * way / 4)); tmp2.set(l.side * (0.35 + now.squat * 0.75), 0.12, 0.85).normalize().applyQuaternion(flip).multiplyScalar(bend); l.knee.lerpVectors(l.hip, ankle, 0.5).add(tmp2);
      l.limb.set(l.hip, want.copy(l.knee).multiplyScalar(2).addScaledVector(l.hip, -0.5).addScaledVector(ankle, -0.5), ankle); // a curve that passes through the knee
    });
    shadow.position.x = root.x; shadow.scale.setScalar(Math.max(0.2, 0.8 - (hop + lift) * 0.4)); shadow.material.opacity = Math.max(0, 0.8 - (hop + lift)) * mix(0.3, 1, now.lit); const gone = Math.min(1, hop * 1.5); ground.scale.setScalar(Math.max(0.001, 1 - gone)); // he leaves one planet and lands on the next

    // Props grow in and out.
    for (const g of Object.values(props)) { g.userData.on += ((g.userData.want ? 1 : 0) - g.userData.on) * go(7); g.visible = g.userData.on > 0.01; g.scale.setScalar(g === beadG ? 1 : Math.max(0.001, g.userData.on)); }
    const scanning = props.scanner.userData.on; if (props.scanner.visible) { const v = Math.sin(s * 1.15) * 0.86; props.scanner.position.set(root.x, body.position.y + v, 0); fur.scanY.value = v; } fur.scan.value = scanning; inside.visible = scanning > 0.02;
    fur.flicker.value = act === 'movie' && !still ? 0.94 + 0.05 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 17) : 1;
    if (props.popcorn.visible) { props.popcorn.position.set(arms[0].at.x + 0.42, arms[0].at.y + 0.05, 1.68); props.popcorn.rotation.x = 0.16; props.popcorn.userData.bits.forEach((m, i) => { const j = (t * 0.7 + i * 0.37) % 3; m.position.y = m.userData.y + (j < 0.5 && i % 4 === 0 ? Math.sin(j * 2 * Math.PI) * 0.5 : 0); if (i % 2 === 0) { const b = Math.min(burst, 2.2), a = i * 2.4; if (burst < 2.2) { m.position.set(m.userData.x + Math.cos(a) * b * 1.1, m.userData.y + (3.4 + (i % 5) * 0.5) * b - 4.6 * b * b, m.userData.z + Math.sin(a) * b * 0.8 + b * 0.4); m.rotation.x = b * 7; } else { m.position.x = m.userData.x; m.position.z = m.userData.z; } m.visible = burst > 4 || m.position.y > -2.2; } }); }
    if (props.letter.visible) { props.letter.position.set((arms[0].at.x + arms[1].at.x) / 2, (arms[0].at.y + arms[1].at.y) / 2 + 0.1, (arms[0].at.z + arms[1].at.z) / 2 + 0.05); props.letter.rotation.set(-0.08, 0, Math.sin(t * 1.7) * 0.03); }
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
    // Flies to a new place, in a different way each time.
    leap(o) { Object.assign(pose, o); if (still) { Object.assign(now, o); return; } const far = Math.abs(pose.x - now.x); antic = null; const names = Object.keys(flights); leap = { t: 0, from: { x: now.x, y: now.y, size: now.size }, high: 0.85 + Math.min(0.75, far * 0.14), style: o.style ?? names[flew++ % names.length], dir: Math.sign(pose.x - now.x) || 1 }; },
    world(colors, network, side, direction, planet, fast) { space.go(colors, network, side, direction, fast); rock.color.set(planet); dark.color.set(planet).multiplyScalar(0.55); }, excite: () => space.excite(), dim: v => space.dim(v), aim: (x, y) => space.point(x / w * 2 - 1, 1 - y / h * 2), jump(o) { Object.assign(pose, o); Object.assign(now, o); if ('squat' in o) spring.squat.set(o.squat); },
    act(name) { act = name; since = 0; calm = 0; antic = null; touched = clock; if (name === 'think') space.excite(); }, get doing() { return act; }, get rep() { return act === 'squat' ? exercise(since).count : 0; }, get bend() { return now.squat; },
    use(...names) { for (const [n, g] of Object.entries(props)) g.userData.want = names.includes(n); },
    look(v) { gaze = v ? new T.Vector3(...v) : null; }, talk(sec) { talking = sec; }, mouth(sound) { voice = sound; },
    // Tells him what he's about to say, so that his hands can join in at the right words.
    speak(text, seconds) { talkTime = 0; gesture = null; plan = gesturesFor(text).map(g => ({ name: g.name, at: Math.max(0, g.at * seconds * 0.94 - 0.3) })); },
    feel(name, seconds = 2.5) { feeling = { name, left: seconds }; }, antic(name) { antic = { name, t: 0 }; }, wait(seconds) { touched -= seconds; },
    point(x, y, on) { touched = clock; space.point(x / w * 2 - 1, 1 - y / h * 2); pointer.set(x / w * 2 - 1, 1 - y / h * 2); stroke = on; },
    over(x, y) { pointer.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(pointer, camera); ballHit.radius = 1.28 * now.size; return ray.ray.intersectsSphere(ballHit); },
    poke() { touched = clock; antic = null; poke = 0.9; spring.squash.speed -= 6; spring.tilt.speed += (Math.random() < 0.5 ? -1 : 1) * 1.6; setTimeout(() => jumpUp(2.2), 90); }, feed(from) { paperFrom.set(...from); props.paper.userData.want = true; props.paper.userData.on = 1; meal = 0; chew = 3.4; },
    colors(rim, lampX = -0.6) { fur.rim.value.set(rim); fur.lampX.value = lampX; }, beads: setBeads, hit(ids) { hits = new Set(ids); },
    show(v) { visible = v; if (v) { frames = 0; slow = 0; touched = clock; } }, onFrame(f) { onFrame = f; },
    // The corners of his face, wherever he turns.
    face: () => { const c = [[-0.78, 0.66], [0.78, 0.66], [-0.78, -0.5], [0.78, -0.5]].map(([x, y]) => project(head.localToWorld(tmp.set(x, y, 0.95)))), X = c.map(p => p[0]), Y = c.map(p => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; },
    // Places on screen, for labels: his middle, face box, and the joints of one leg.
    at(dx = 0, dy = 0, dz = 0) { return project(all.localToWorld(tmp.copy(body.position).add(tmp2.set(dx, dy, dz)))); },
    joints() { const l = legs[1], s = new T.Vector3(0.62, 0.1, 0.9).add(body.position); return [s, l.hip, l.knee, l.foot.position].map(v => project(all.localToWorld(v.clone()))); },
  };
  requestAnimationFrame(frame); return api;
}
