// The world behind Fuzzy: a nebula, stars, and a neural network whose signals never stop.
// Neurons light up near the visitor's pointer or hand. Changing scene flies through it all.
import * as T from './vendor/three.module.min.js';

const NODES = 110, PULSES = 34, STARS = 1500, DEPTH = 44;
const random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); // the same sky every visit
export const ease = v => (v = Math.min(1, Math.max(0, v)), v * v * v * (v * (v * 6 - 15) + 10));

// Joins each neuron to its nearest neighbors. Returns pairs of indexes, each pair once.
export function connect(points, each = 3) {
  const seen = new Set(), pairs = [];
  points.forEach((p, i) => points.map((q, j) => [(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + ((p[2] - q[2]) * 0.7) ** 2, j]).filter(x => x[1] !== i).sort((a, b) => a[0] - b[0]).slice(0, each).forEach(([, j]) => { const k = i < j ? `${i},${j}` : `${j},${i}`; if (!seen.has(k)) { seen.add(k); pairs.push([Math.min(i, j), Math.max(i, j)]); } }));
  return pairs;
}

export function createSpace(scene, camera, { still = false } = {}) {
  // ---------- Nebula ----------
  const sky = { base: { value: new T.Color('#04141c') }, a: { value: new T.Color('#0f6f7d') }, b: { value: new T.Color('#e0663a') }, time: { value: 0 }, flow: { value: 0 }, lit: { value: 0.1 }, aspect: { value: 1 }, side: { value: 1 } };
  const nebula = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: sky, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 u;uniform vec3 base,a,b;uniform float time,flow,lit,aspect,side;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,w=.5;for(int i=0;i<4;i++){s+=w*n(p);p=p*2.03+vec2(1.7,9.2);w*=.5;}return s;}
void main(){vec2 p=vec2(u.x*aspect,u.y);vec2 q=p*.85+vec2(flow*.11,time*.012);float w=fbm(q+fbm(q*1.3+4.)*1.5);float v=fbm(q*1.7-w*1.3+vec2(8.,-time*.02));
float near=exp(-dot(p-vec2(side*.62*aspect,-.05),p-vec2(side*.62*aspect,-.05))*.95);
float c=smoothstep(.36,.86,w)*(.34+.9*near);float d=smoothstep(.5,.88,v)*(.12+.55*near);
vec3 o=base+a*c*1.2+b*d*.85;o*=1.-.42*dot(u,u)*.5;gl_FragColor=vec4(o*lit,1.);
#include <colorspace_fragment>
gl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)*.008;}` })); nebula.frustumCulled = false; nebula.renderOrder = -20; scene.add(nebula);

  // ---------- Stars, which stretch into lines when flying ----------
  const at = new Float32Array(STARS * 6), kind = new Float32Array(STARS * 2 * 2), one = new Float32Array(STARS * 3), look = new Float32Array(STARS * 2);
  for (let i = 0; i < STARS; i++) { const p = [(random() - 0.5) * 44, (random() - 0.5) * 26, -random() * DEPTH], s = random(); one.set(p, i * 3); at.set([...p, ...p], i * 6); look.set([s, random()], i * 2); kind.set([0, s, 1, s], i * 4); }
  const fly = { travel: { value: 0 }, stretch: { value: 0 }, lit: sky.lit, time: sky.time, px: { value: 1 } };
  const place = 'float z=mod(position.z+travel+44.,44.)-46.;';
  const dots = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(one, 3)).setAttribute('look', new T.BufferAttribute(look, 2)), new T.ShaderMaterial({ uniforms: fly, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec2 look;uniform float travel,time,px,lit;varying float v;varying float w;void main(){${place}vec4 p=modelViewMatrix*vec4(position.xy,z,1.);gl_Position=projectionMatrix*p;float big=look.x*look.x*look.x;gl_PointSize=(1.1+big*5.)*px*clamp(26./-p.z,.55,2.4);v=(.35+.65*look.x)*(.72+.28*sin(time*(1.+look.y*2.5)+look.y*40.))*smoothstep(-46.,-38.,z)*lit;w=look.y;}`,
    fragmentShader: 'varying float v,w;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*4.5)-.011;if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.75,.87,1.),vec3(1.,.88,.74),w),a*v);}' })); dots.frustumCulled = false; dots.renderOrder = -19; scene.add(dots);
  const streaks = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(at, 3)).setAttribute('kind', new T.BufferAttribute(kind, 2)), new T.ShaderMaterial({ uniforms: fly, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec2 kind;uniform float travel,stretch;varying float v;void main(){${place}vec4 p=modelViewMatrix*vec4(position.xy,z-kind.x*stretch,1.);gl_Position=projectionMatrix*p;v=(1.-kind.x)*(.2+.8*kind.y)*min(1.,abs(stretch)*.5);}`, fragmentShader: 'varying float v;void main(){gl_FragColor=vec4(.8,.9,1.,v*.75);}' })); streaks.frustumCulled = false; streaks.renderOrder = -18; scene.add(streaks);

  // ---------- Neural network ----------
  const points = Array.from({ length: NODES }, () => [(random() - 0.5) * 25, (random() - 0.5) * 13.5, -2.5 - random() * 8]), pairs = connect(points), links = points.map(() => []); pairs.forEach(([a, b], i) => { links[a].push(i); links[b].push(i); });
  const live = new Float32Array(NODES * 3), glow = new Float32Array(NODES).fill(0), nodeLook = new Float32Array(NODES), lineAt = new Float32Array(pairs.length * 6), lineGlow = new Float32Array(pairs.length * 2), pulseAt = new Float32Array(PULSES * 3), pulseGlow = new Float32Array(PULSES).fill(1);
  const net = { color: { value: new T.Color('#9ff2ea') }, fade: { value: 0 }, px: fly.px }, group = new T.Group(); scene.add(group);
  const dot = size => new T.ShaderMaterial({ uniforms: net, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute float glow;uniform float px;varying float g;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;g=glow;gl_PointSize=${size}*(.7+glow*1.5)*px*13./-p.z;}`, fragmentShader: 'uniform vec3 color;uniform float fade;varying float g;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float core=smoothstep(.34,.24,d),halo=exp(-d*d*4.)*(1.-d);gl_FragColor=vec4(mix(color,vec3(1.),core*.55),(core*(.5+g*.5)+halo*(.16+g*.7))*fade);}' });
  const buffer = (...list) => { const g = new T.BufferGeometry(); for (const [name, array, n] of list) g.setAttribute(name, new T.BufferAttribute(array, n)); return g; };
  const cells = new T.Points(buffer(['position', live, 3], ['glow', nodeLook, 1]), dot('19.')), signals = new T.Points(buffer(['position', pulseAt, 3], ['glow', pulseGlow, 1]), dot('10.'));
  const wires = new T.LineSegments(buffer(['position', lineAt, 3], ['glow', lineGlow, 1]), new T.ShaderMaterial({ uniforms: net, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute float glow;varying float g;void main(){g=glow;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 color;uniform float fade;varying float g;void main(){gl_FragColor=vec4(color,(.27+g*.73)*fade);}' }));
  for (const o of [wires, cells, signals]) { o.frustumCulled = false; o.renderOrder = -17; group.add(o); }
  const pulses = Array.from({ length: PULSES }, () => ({ edge: Math.floor(random() * pairs.length), from: 0, k: random(), pace: 0.35 + random() * 0.5 }));

  // ---------- Movement ----------
  const from = {}, to = {}; for (const k of ['base', 'a', 'b']) { from[k] = sky[k].value.clone(); to[k] = sky[k].value.clone(); } from.net = net.color.value.clone(); to.net = net.color.value.clone();
  let t = 0, trip = 1, way = 1, travel = 0, drift = 0, lit = 0.1, excite = 0, sideFrom = 1, sideTo = 1; const ray = new T.Raycaster(), hand = new T.Vector2(9, 9), near = new T.Vector3();
  const api = {
    LONG: 1.25, // seconds from one scene to the next
    // Starts a flight to a new scene's colors: [dark, cloud, glow], and the color of the network.
    go(colors, network, side, direction = 1, fast = false) { for (const [i, k] of ['base', 'a', 'b'].entries()) { from[k].copy(sky[k].value); to[k].set(colors[i]); } from.net.copy(net.color.value); to.net.set(network); sideFrom = sky.side.value; sideTo = side; way = direction; trip = fast ? 1 : 0; lit = 1; },
    point(x, y) { hand.set(x, y); }, excite() { excite = 1; }, dim(v) { lit = v; }, size(aspect, ratio) { sky.aspect.value = aspect; fly.px.value = ratio; },
    update(dt) {
      t += still ? 0 : dt; sky.time.value = t; trip = Math.min(1, trip + dt / api.LONG); const e = ease(trip), rush = still ? 0 : Math.sin(Math.PI * ease(trip)) ** 2 * (trip < 1 ? 1 : 0);
      for (const k of ['base', 'a', 'b']) sky[k].value.lerpColors(from[k], to[k], e); net.color.value.lerpColors(from.net, to.net, e); sky.side.value = sideFrom + (sideTo - sideFrom) * e;
      sky.lit.value += (lit - sky.lit.value) * (1 - Math.exp(-dt * 2)); travel += dt * (0.25 + rush * 46 * way) * (still ? 0 : 1); fly.travel.value = ((travel % DEPTH) + DEPTH) % DEPTH; fly.stretch.value = rush * 5.5 * way; drift += dt * rush * 1.6 * way; sky.flow.value = drift;
      // The network rushes past, and the next part of it comes up from behind.
      const half = e < 0.5, k = half ? e * 2 : (1 - e) * 2; group.position.z = still ? 0 : half ? k * k * 9 * way : -k * k * 12 * way; group.rotation.z = Math.sin(t * 0.05) * 0.05 + (half ? k : -k) * 0.1 * way; net.fade.value = Math.max(0, 1 - k * 1.15) * Math.max(0, (sky.lit.value - 0.12) / 0.88);
      excite *= Math.exp(-dt * 0.8); ray.setFromCamera(hand, camera);
      for (let i = 0; i < NODES; i++) {
        const p = points[i], x = p[0] + Math.sin(t * 0.32 + i) * 0.22, y = p[1] + Math.cos(t * 0.27 + i * 1.7) * 0.22, z = p[2]; live[i * 3] = x; live[i * 3 + 1] = y; live[i * 3 + 2] = z;
        const reach = (z + group.position.z - ray.ray.origin.z) / ray.ray.direction.z; near.copy(ray.ray.direction).multiplyScalar(reach).add(ray.ray.origin); const d = (near.x - x) ** 2 + (near.y - y) ** 2, want = Math.min(1, Math.exp(-d / 3.2) * 1.15 + excite * (0.35 + 0.35 * Math.sin(t * 7 + i * 2)));
        glow[i] += (want - glow[i]) * (1 - Math.exp(-dt * (want > glow[i] ? 11 : 2.2))); nodeLook[i] = glow[i];
      }
      pairs.forEach(([a, b], i) => { lineAt.set([live[a * 3], live[a * 3 + 1], live[a * 3 + 2], live[b * 3], live[b * 3 + 1], live[b * 3 + 2]], i * 6); lineGlow[i * 2] = glow[a]; lineGlow[i * 2 + 1] = glow[b]; });
      pulses.forEach((s, i) => {
        s.k += dt * s.pace * (1 + excite * 3) * (still ? 0 : 1);
        if (s.k >= 1) { const end = pairs[s.edge][s.from ? 0 : 1], next = links[end].filter(x => x !== s.edge); glow[end] = Math.min(1, glow[end] + 0.45); s.edge = next.length ? next[Math.floor(Math.random() * next.length)] : s.edge; s.from = pairs[s.edge][0] === end ? 0 : 1; s.k = 0; }
        const [a, b] = s.from ? [pairs[s.edge][1], pairs[s.edge][0]] : pairs[s.edge]; for (let c = 0; c < 3; c++) pulseAt[i * 3 + c] = live[a * 3 + c] + (live[b * 3 + c] - live[a * 3 + c]) * s.k;
      });
      for (const o of [cells, wires, signals]) for (const a of Object.values(o.geometry.attributes)) a.needsUpdate = true;
      return { rush, e, trip };
    },
  };
  return api;
}
