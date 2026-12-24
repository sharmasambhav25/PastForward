/* The Christmas render studio: offline, physically based frames for the site's Christmas toys.
   Every frame is the average of many renders with a jittered area light, a roaming sky light
   (soft shadows + ambient occlusion) and a jittered lens (anti-aliasing + depth of field),
   then bloom and a colour grade, saved with a transparent background. See render.py. */
import * as THREE from '/vendor/three.module.min.js';
export { THREE };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.NoToneMapping;
renderer.setClearColor(0, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

/* ---------- repeatable randomness and noise ---------- */
let seed = 7;
export const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
export const reseed = s => { seed = s; };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t);
  const u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return L(L(L(c(0,0,0), c(1,0,0), u), L(c(0,1,0), c(1,1,0), u), v), L(L(c(0,0,1), c(1,0,1), u), L(c(0,1,1), c(1,1,1), u), v), w);
}

/* ---------- signed distance shapes, and a mesher that skins them (naive surface nets) ---------- */
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const ell = (c, r) => (x, y, z) => {
  const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2], k0 = Math.hypot(px, py, pz);
  const k1 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
  return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
};
export const cone = (a, b, ra, rb) => {                       // a limb: a capsule that tapers
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz || 1e-9;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / l2));
    return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
  };
};
export const chain = (pts, rs, k = .02) => blend(pts.slice(1).map((p, i) => cone(pts[i], p, rs[i], rs[i + 1])), k);
export const blend = (fs, k = .05) => (x, y, z) => { let d = fs[0](x, y, z); for (let i = 1; i < fs.length; i++) d = smin(d, fs[i](x, y, z), k); return d; };

export function skin(sdf, lo, hi, cell, color) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), [nx, ny, nz] = n;
  const val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[id(i, j, k)] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const vi = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const g = []; let m = 0;
    for (let c = 0; c < 8; c++) { const v = val[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; g.push(v); if (v < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, q = 0;
    for (const [a, b] of E) if ((g[a] < 0) !== (g[b] < 0)) {
      const t = g[a] / (g[a] - g[b]);
      x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; q++;
    }
    vi[id(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + x / q) * cell, lo[1] + (j + y / q) * cell, lo[2] + (k + z / q) * cell);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[id(i, j, k)] < 0;
    if (s !== val[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], !s);
    if (s !== val[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], !s);
    if (s !== val[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], !s);
  }
  const N = [], C = [], e = cell * .6, col = new THREE.Color();
  for (let p = 0; p < pos.length; p += 3) {
    const x = pos[p], y = pos[p + 1], z = pos[p + 2];
    let a = sdf(x + e, y, z) - sdf(x - e, y, z), b = sdf(x, y + e, z) - sdf(x, y - e, z), c = sdf(x, y, z + e) - sdf(x, y, z - e);
    const l = Math.hypot(a, b, c) || 1; N.push(a / l, b / l, c / l);
    if (color) { col.set(color(x, y, z, a / l, b / l, c / l)); C.push(col.r, col.g, col.b); }
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  if (color) G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  G.setIndex(idx);
  return G;
}

/* ---------- materials ---------- */
export const phys = o => new THREE.MeshPhysicalMaterial({ roughness: .5, ...o });
export const M = {
  velvet: phys({ color: '#8f0a14', roughness: .82, sheen: 1, sheenColor: new THREE.Color('#ff5a55'), sheenRoughness: .42 }),
  gold: phys({ color: '#f2b84b', metalness: 1, roughness: .2 }),
  steel: phys({ color: '#b9bec6', metalness: 1, roughness: .32 }),
  leather: phys({ color: '#14100f', roughness: .38, clearcoat: .5, clearcoatRoughness: .35 }),
  strap: phys({ color: '#6f0c14', roughness: .5, clearcoat: .3 }),
  skin: phys({ color: '#e9a587', roughness: .5, sheen: .5, sheenColor: new THREE.Color('#ff8866'), clearcoat: .12, clearcoatRoughness: .5 }),
  lacquer: phys({ color: '#7d0610', roughness: .34, clearcoat: 1, clearcoatRoughness: .05 }),
  eye: phys({ color: '#120b08', roughness: .05, clearcoat: 1 }),
  snow: phys({ color: '#f4f7ff', roughness: .85, sheen: .6, sheenColor: new THREE.Color('#cfe0ff') }),
};
export const glow = (c, i) => new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: i });
export const mesh = (g, m, p, r) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; if (p) o.position.set(...p); if (r) o.rotation.set(...r); return o; };
export const tube = (pts, r, m, seg = 80, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), seg, r, 12, closed), m);
export function rbox(w, h, d, r, m, p, rot) {                // bevelled box
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.moveTo(-a, -b - r); s.lineTo(a, -b - r); s.absarc(a, -b, r, -Math.PI / 2, 0); s.lineTo(a + r, b); s.absarc(a, b, r, 0, Math.PI / 2);
  s.lineTo(-a, b + r); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.lineTo(-a - r, -b); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
  const q = Math.min(r, d / 2 - .001) * .8;
  const g = new THREE.ExtrudeGeometry(s, { depth: d - q * 2, bevelEnabled: true, bevelSize: 0, bevelThickness: q, bevelSegments: 1, curveSegments: 8 });
  const g2 = new THREE.ExtrudeGeometry(shrink(w, h, r, q), { depth: d - q * 2, bevelEnabled: true, bevelSize: q, bevelThickness: q, bevelSegments: 5, curveSegments: 8 });
  g.dispose(); g2.translate(0, 0, -(d - q * 2) / 2);
  return mesh(g2, m, p, rot);
}
function shrink(w, h, r, q) {
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r, t = Math.max(.0005, r - q);
  s.absarc(a, -b, t, -Math.PI / 2, 0); s.absarc(a, b, t, 0, Math.PI / 2); s.absarc(-a, b, t, Math.PI / 2, Math.PI); s.absarc(-a, -b, t, Math.PI, Math.PI * 1.5); s.closePath();
  return s;
}
export function canvasTex(w, h, draw, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* fur: many thin shells of the same skin, each keeping only the hairs long enough to reach it */
export function fur(geo, { color = '#ffffff', len = .05, freq = 90, layers = 28, comb = [0, -.5, 0], rough = .9, dark = .5, vertexColors = false } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, vertexColors, side: THREE.DoubleSide, sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), .3) });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoot; varying float vSh;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSh=(float(gl_InstanceID)+.5)/${layers.toFixed(1)}; vRoot=position;
        transformed+=normalize(normal+vec3(${comb.map(v => v.toFixed(3)).join(',')})*vSh)*vSh*${len.toFixed(4)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRoot; varying float vSh;
      float fh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float fn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q=vRoot*${freq.toFixed(1)}; q+=2.2*(vec3(fn(vRoot*16.),fn(vRoot*16.+7.),fn(vRoot*16.+13.))-.5)*vSh;
        vec3 c=floor(q); float reach=.35+.65*fh(c); float clump=.65+.5*fn(vRoot*22.);
        if(vSh>.04 && (vSh>reach*clump || length(fract(q)-.5)>.78*(1.-.62*vSh))) discard;
        diffuseColor.rgb*=mix(${dark.toFixed(2)},1.12,pow(vSh,.7))*(.86+.28*fh(c+3.));`);
  };
  m.customProgramCacheKey = () => ['fur', len, layers, freq, dark, comb].join();
  const o = new THREE.InstancedMesh(geo, m, layers), I = new THREE.Matrix4();
  for (let i = 0; i < layers; i++) o.setMatrixAt(i, I);
  o.receiveShadow = true; o.castShadow = false; o.frustumCulled = false;
  return o;
}

/* ---------- the room everything reflects ---------- */
const env = (() => {
  const pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene();
  const add = (g, c, k, p) => { const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); o.position.set(...p); o.lookAt(0, 0, 0); s.add(o); };
  add(new THREE.SphereGeometry(30, 32, 16), '#1c2238', .55, [0, 0, 0]);
  for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) add(new THREE.PlaneGeometry(2.7, 2.7), '#fff3df', 9, [-8 + x * 1.5, 8 + y * 1.5, 8]);   // a four-pane window
  add(new THREE.PlaneGeometry(3, 9), '#9dbcff', 3.2, [11, 3, -3]);
  add(new THREE.PlaneGeometry(9, 2), '#ffb469', 1.6, [2, -7, 9]);
  ['#ffb03a', '#ff4636', '#45e08a', '#4aa8ff', '#ffe2a0', '#ff4636', '#ffb03a'].forEach((c, i) => add(new THREE.SphereGeometry(.32, 12, 8), c, 16, [-7 + i * 2.4, 2.6 + Math.sin(i * 1.7), 11]));
  const t = pm.fromScene(s, .012).texture; pm.dispose(); return t;
})();

export function stage({ envI = .85, key = 3.1, sky = 1.5, rim = 2.2, span = 3 } = {}) {
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = envI;
  const L = (c, i, shadow) => { const l = new THREE.DirectionalLight(c, i); l.castShadow = !!shadow; if (shadow) { l.shadow.mapSize.set(1536, 1536); const k = l.shadow.camera; k.left = k.bottom = -span; k.right = k.top = span; k.near = .1; k.far = span * 8; l.shadow.bias = -.0006; l.shadow.normalBias = .012; } scene.add(l, l.target); return l; };
  const lights = { key: L('#ffe6c4', key, true), sky: L('#c4d4ff', sky, true), rim: L('#7fa6ff', rim, false), span };
  lights.rim.position.set(5, 2.5, -5);
  scene.userData.lights = lights;
  return scene;
}

/* ---------- accumulate, bloom, grade, save ---------- */
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.Camera();
const pass = (fs, u, extra = {}) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + fs, ...extra });
const addM = pass('uniform sampler2D t;uniform float k;void main(){vec4 c=texture2D(t,v);gl_FragColor=min(c,vec4(40.))*k;}', { t: { value: null }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true });
const blurM = pass('uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-24;i<=24;i++){float x=float(i)/10.;float g=exp(-x*x);vec3 c=texture2D(t,v+d*float(i)).rgb;c=max(c-th,0.);s+=c*g;w+=g;}gl_FragColor=vec4(s/w,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } });
const endM = pass(`uniform sampler2D t,b1,b2;uniform float bloom,expo;
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
  void main(){vec4 a=texture2D(t,v);vec3 c=a.a>1e-4?a.rgb/a.a:vec3(0.);vec3 g=(texture2D(b1,v).rgb*.6+texture2D(b2,v).rgb*.55)*bloom;
    c=aces((c+g*.5)*expo);float l=dot(c,vec3(.21,.71,.08));
    c=mix(vec3(l),c,1.12);c=mix(c*vec3(.95,.99,1.08),c*vec3(1.05,1.,.94),smoothstep(.05,.7,l));c=clamp(mix(c,c*c*(3.-2.*c),.22),0.,1.);
    vec3 h=aces(g*expo);float ga=clamp(max(h.r,max(h.g,h.b)),0.,1.);
    float A=a.a+(1.-a.a)*ga;vec3 P=c*a.a+(1.-a.a)*h;gl_FragColor=vec4(enc(A>1e-4?P/A:vec3(0.)),A);}`,
  { t: { value: null }, b1: { value: null }, b2: { value: null }, bloom: { value: 1 }, expo: { value: 1 } });
const RT = (w, h, type = THREE.FloatType) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: type !== THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const run = (m, rt, clear = true) => { quad.material = m; renderer.setRenderTarget(rt); renderer.autoClear = clear; renderer.render(qs, qc); renderer.autoClear = true; };
let bufs = null;
const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export async function shoot(scene, cam, w, h, name, { samples = 40, bloom = .8, expo = 1, lens = 0, focus = 8, soft = 1.1, th = 1.6 } = {}) {
  if (!bufs || bufs.w !== w || bufs.h !== h) { renderer.getContext().getExtension('OES_texture_float_linear'); bufs = { w, h, one: RT(w, h, THREE.HalfFloatType), sum: RT(w, h), a: RT(w >> 1, h >> 1, THREE.HalfFloatType), b1: RT(w >> 1, h >> 1, THREE.HalfFloatType), b2: RT(w >> 1, h >> 1, THREE.HalfFloatType), out: RT(w, h, THREE.UnsignedByteType) }; }
  const B = bufs, L = scene.userData.lights, D = L.span * 3, home = cam.position.clone(), q = cam.quaternion.clone();
  cam.aspect = w / h; cam.updateMatrixWorld();
  const R = V(1, 0, 0).applyQuaternion(q), U = V(0, 1, 0).applyQuaternion(q), F = V(0, 0, -1).applyQuaternion(q), aim = home.clone().addScaledVector(F, focus);
  renderer.setRenderTarget(B.sum); renderer.clear();
  for (let i = 0; i < samples; i++) {
    const a = halton(i + 1, 2), b = halton(i + 1, 3), c = halton(i + 1, 5), d = halton(i + 1, 7);
    L.key.position.set(-5, 6.5, 5.5).add(V(a - .5, b - .5, c - .5).multiplyScalar(soft * 4)).setLength(D);
    const r = Math.sqrt(a), ph = c * 6.283; L.sky.position.set(r * Math.cos(ph), Math.sqrt(1 - a) * .9 + .05, r * Math.sin(ph) * .8 + .25).setLength(D);
    cam.setViewOffset(w, h, b - .5, d - .5, w, h);
    if (lens) { const lr = Math.sqrt(c) * lens, lp = d * 6.283; cam.position.copy(home).addScaledVector(R, lr * Math.cos(lp)).addScaledVector(U, lr * Math.sin(lp)); cam.up.copy(U); cam.lookAt(aim); }
    renderer.setRenderTarget(B.one); renderer.clear(); renderer.render(scene, cam);
    addM.uniforms.t.value = B.one.texture; addM.uniforms.k.value = 1 / samples; run(addM, B.sum, false);
    if (i % 8 === 7) await new Promise(r => { const ch = new MessageChannel(); ch.port1.onmessage = r; ch.port2.postMessage(0); });
  }
  cam.position.copy(home); cam.quaternion.copy(q); cam.clearViewOffset();
  const blur = (px, out) => { blurM.uniforms.t.value = B.sum.texture; blurM.uniforms.th.value = th; blurM.uniforms.d.value.set(px / w, 0); run(blurM, B.a); blurM.uniforms.t.value = B.a.texture; blurM.uniforms.th.value = 0; blurM.uniforms.d.value.set(0, px / h); run(blurM, out); };
  blur(w / 900, B.b1); blur(w / 260, B.b2);
  Object.assign(endM.uniforms.t, { value: B.sum.texture }); endM.uniforms.b1.value = B.b1.texture; endM.uniforms.b2.value = B.b2.texture; endM.uniforms.bloom.value = bloom; endM.uniforms.expo.value = expo;
  run(endM, B.out);
  const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(B.out, 0, 0, w, h, px); renderer.setRenderTarget(null);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h);
  for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  x.putImageData(im, 0, 0);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  await fetch('/save/' + name + '.png', { method: 'POST', body: blob });
}
export const camera = (pos, at, fov = 20) => { const c = new THREE.PerspectiveCamera(fov, 1, .1, 100); c.position.set(...pos); c.lookAt(...at); return c; };
