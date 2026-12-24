/* The models: Santa, reindeer, sleigh, bauble, present, bulldozer and the string-light bulbs. */
import { THREE, V, rnd, reseed, noise, ell, cone, chain, blend, skin, phys, M, glow, mesh, tube, rbox, canvasTex, fur, stage, shoot, camera } from './studio.js';
const TAU = Math.PI * 2, group = (...o) => { const g = new THREE.Group(); g.add(...o); return g; };

/* ================= Santa: hips at the origin, facing +z ================= */
const POSES = {
  drive: { arms: [[[-.42, .36, .16], [-.2, .42, .5]], [[.42, .36, .16], [.2, .42, .5]]], legs: [[[-.17, .02, .45], [-.17, -.38, .5]], [[.17, .02, .45], [.17, -.38, .5]]] },
  bauble: { arms: [[[-.5, .5, .1], [-.62, .9, .18]], [[.46, .5, .08], [.46, .86, .06]]], legs: [[[-.2, .04, .43], [-.23, -.3, .56]], [[.2, .04, .43], [.22, -.32, .54]]] },
  fall: { arms: [[[-.46, .74, .1], [-.68, 1.04, .16]], [[.46, .74, .1], [.7, 1.02, .16]]], legs: [[[-.27, -.18, .32], [-.4, -.5, .2]], [[.27, -.16, .34], [.42, -.42, .3]]] },
};
export function santa(poseName) {
  const P = POSES[poseName], g = new THREE.Group();
  const suit = [ell([0, .33, 0], [.35, .43, .32]), ell([0, .24, .09], [.33, .31, .31])], white = [], black = [], green = [];
  P.arms.forEach(([e, w], i) => {
    const s = [i ? .25 : -.25, .58, 0], d = V(...w).sub(V(...e)).normalize(), at = t => V(...w).addScaledVector(d, t).toArray();
    suit.push(cone(s, e, .13, .105), cone(e, w, .105, .09)); white.push(cone(at(.0), at(.035), .1, .1));
    green.push(cone(at(.1), at(.17), .075, .07), cone(at(.09), V(...at(.12)).add(V(i ? -.08 : .08, .03, .03)).toArray(), .04, .032));
  });
  P.legs.forEach(([k, a], i) => {
    const h = [i ? .15 : -.15, 0, .05], d = V(...a).sub(V(...k)).normalize(), at = t => V(...a).addScaledVector(d, t).toArray(), toe = V(...at(.16)).add(V(0, 0, .17).applyAxisAngle(V(1, 0, 0), poseName === 'fall' ? .7 : 0)).toArray();
    suit.push(cone(h, k, .165, .125), cone(k, a, .125, .1)); white.push(cone(at(-.0), at(.03), .112, .112)); black.push(chain([at(.04), at(.16), toe], [.09, .085, .085], .03));
  });
  const fold = (x, y, z) => .012 * (noise(x * 9, y * 14, z * 9) - .5);
  const sb = blend(suit, .09), body = (x, y, z) => sb(x, y, z) + fold(x, y, z);
  g.add(mesh(skin(body, [-.95, -.75, -.6], [.95, 1.3, .9], .02), M.velvet));
  g.add(mesh(skin(blend(black, .02), [-.8, -.95, -.2], [.8, .1, 1], .017), M.leather));
  g.add(mesh(skin(blend(green, .03), [-1.05, .2, -.2], [1.05, 1.4, .9], .015), phys({ color: '#163f28', roughness: .8, sheen: 1, sheenColor: new THREE.Color('#5ba077') })));
  // belt, sitting on the belly
  const ring = [], N = 48; for (let i = 0; i < N; i++) { const a = i / N * TAU; let r = .2; const c = Math.cos(a), s = Math.sin(a); while (sb(c * r, .17, s * r + .03) < 0 && r < .7) r += .003; ring.push([c * (r + .004), .17, s * (r + .004) + .03]); }
  const belt = tube(ring, .032, M.leather, 120, true); belt.scale.y = 1; g.add(belt); const bz = Math.max(...ring.map(p => p[2]));
  const b = new THREE.Shape(); b.moveTo(-.085, -.07); b.lineTo(.085, -.07); b.lineTo(.085, .07); b.lineTo(-.085, .07); b.closePath(); const hole = new THREE.Path(); hole.moveTo(-.05, -.038); hole.lineTo(-.05, .038); hole.lineTo(.05, .038); hole.lineTo(.05, -.038); hole.closePath(); b.holes.push(hole);
  g.add(mesh(new THREE.ExtrudeGeometry(b, { depth: .015, bevelSize: .008, bevelThickness: .008, bevelSegments: 3 }), M.gold, [0, .17, bz + .022]));
  // face
  const face = skin(blend([ell([0, .98, .03], [.215, .23, .205]), ell([-.09, .945, .165], [.07, .06, .06]), ell([.09, .945, .165], [.07, .06, .06]), ell([0, .955, .25], [.045, .043, .05])], .035), [-.3, .7, -.25], [.3, 1.3, .4], .011,
    (x, y, z) => { const c = new THREE.Color('#eeb092'), k = Math.exp(-((Math.abs(x) - .1) ** 2 + (y - .94) ** 2) / .0035) * .75 + (z > .26 ? .55 : 0); return c.lerp(new THREE.Color('#d9543f'), Math.min(.8, k)); });
  const fm = M.skin.clone(); fm.color.set('#fff'); fm.vertexColors = true; g.add(mesh(face, fm));
  for (const s of [-1, 1]) { g.add(mesh(new THREE.SphereGeometry(.027, 24, 16), M.eye, [s * .075, 1.025, .218])); g.add(mesh(new THREE.SphereGeometry(.007, 10, 8), glow('#fff', 1.6), [s * .075 - .008, 1.037, .243])); }
  // hat
  const hat = chain([[0, 1.1, 0], [.02, 1.26, -.03], [.1, 1.42, -.07], [.24, 1.45, -.08], [.33, 1.34, -.05]], [.212, .165, .1, .06, .035], .06);
  g.add(mesh(skin((x, y, z) => Math.max(hat(x, y, z) + fold(x, y, z) * 1.3, 1.06 - y), [-.3, 1.0, -.35], [.5, 1.6, .3], .014), M.velvet));
  // all the white fur: hat band, bobble, cuffs, the coat's front and hem
  const band = (x, y, z) => { const q = Math.hypot(x / 1, (z - .005) / .97) - .212, h = y - 1.105 + .06 * -z; return Math.hypot(q, h * .85) - .043; };
  const front = []; for (let y = .62; y > -.02; y -= .06) { let z = .1; while (sb(0, y, z) < 0 && z < .7) z += .004; front.push([0, y, z]); }
  white.push(band, ell([.35, 1.29, -.04], [.068, .068, .068]), chain(front.filter(p => Math.abs(p[1] - .17) > .06 && p[1] > .17), Array(20).fill(.028), .01), chain(front.filter(p => p[1] < .11), Array(20).fill(.028), .01));
  const W = skin(blend(white, .008), [-.85, -.7, -.45], [.85, 1.5, .85], .014); g.add(mesh(W, M.snow), fur(W, { color: '#fbfaf6', len: .04, freq: 95, layers: 22, comb: [0, -.2, 0], dark: .62 }));
  // beard, moustache, brows, hair
  const beard = blend([ell([0, .8, .165], [.165, .2, .1]), ell([0, .68, .2], [.1, .16, .075]), cone([-.17, .98, .08], [-.12, .82, .15], .045, .08), cone([.17, .98, .08], [.12, .82, .15], .045, .08), ell([0, .96, -.06], [.215, .16, .17])], .05);
  const BG = skin((x, y, z) => Math.max(beard(x, y, z), -ell([0, .985, .25], [.135, .095, .13])(x, y, z)), [-.35, .4, -.35], [.35, 1.2, .4], .013);
  g.add(mesh(BG, M.snow), fur(BG, { color: '#f7f4ee', len: .075, freq: 80, layers: 34, comb: [0, -1.5, .1], dark: .55 }));
  const mo = blend([chain([[0, .895, .275], [-.09, .885, .27], [-.165, .915, .22]], [.034, .036, .012], .02), chain([[0, .895, .275], [.09, .885, .27], [.165, .915, .22]], [.034, .036, .012], .02), cone([-.115, 1.075, .2], [-.05, 1.08, .225], .013, .016), cone([.115, 1.075, .2], [.05, 1.08, .225], .013, .016)], .006);
  const MG = skin(mo, [-.25, .8, .1], [.25, 1.15, .4], .009); g.add(mesh(MG, M.snow), fur(MG, { color: '#ffffff', len: .035, freq: 110, layers: 22, comb: [0, -1, .2], dark: .7 }));
  return g;
}

/* ================= reindeer: hooves near y=0, facing +x ================= */
const deerCache = {};
function deerSkin(ph) {
  if (deerCache[ph]) return deerCache[ph];
  const f = ph / 16 * TAU, S = [ell([.27, 1.0, 0], [.25, .26, .175]), ell([-.04, 1.0, 0], [.34, .215, .17]), ell([-.34, 1.05, 0], [.22, .235, .165]), cone([.4, 1.08, 0], [.63, 1.42, 0], .155, .1), cone([.64, 1.49, 0], [.72, 1.48, 0], .108, .1), cone([.72, 1.47, 0], [.92, 1.375, 0], .085, .058)], hoof = [];
  const step = (p, a, l) => [p[0] + Math.sin(a) * l, p[1] - Math.cos(a) * l, p[2]];
  for (const s of [-1, 1]) {
    const p1 = f + (s > 0 ? .55 : 0), a = .22 + .75 * Math.sin(p1), bend = .25 + .85 * Math.max(0, Math.cos(p1));
    const sh = [.33, .93, s * .1], kn = step(sh, a, .36), an = step(kn, a - bend, .33), hf = step(an, a - bend * .75 + .15, .07);
    S.push(cone(sh, kn, .098, .048), cone(kn, an, .044, .03), cone(an, hf, .034, .036)); hoof.push(cone(hf, step(hf, a - bend * .7 + .4, .05), .037, .044));
    const p2 = f + 2.7 + (s > 0 ? .5 : 0), t = .05 + .62 * Math.sin(p2), fl = .5 * Math.max(0, Math.cos(p2));
    const hp = [-.38, 1.0, s * .095], k2 = step(hp, t + .38, .3), hk = step(k2, t - .62 - fl, .3), a2 = step(hk, t + .05 - fl * .5, .3), h2 = step(a2, t + .25, .06);
    S.push(cone(hp, k2, .14, .078), cone(k2, hk, .072, .036), cone(hk, a2, .036, .03), cone(a2, h2, .034, .036)); hoof.push(cone(h2, step(h2, t + .5, .05), .037, .044));
    S.push(cone([.62, 1.555, s * .085], [.56, 1.6, s * .2], .032, .036), cone([.56, 1.6, s * .2], [.52, 1.61, s * .27], .034, .008));
  }
  S.push(cone([-.53, 1.14, 0], [-.63, 1.1, 0], .05, .035));
  const c0 = new THREE.Color('#74482a'), c1 = new THREE.Color('#c9a47c'), c2 = new THREE.Color('#3a2417'), c3 = new THREE.Color('#e9dcc6');
  const col = (x, y, z, nx, ny) => {
    const c = c0.clone().lerp(c1, Math.max(0, -ny) * .75).lerp(c2, Math.max(0, .62 - y) * 1.3);
    const ruff = Math.exp(-(((x - .5) / .17) ** 2 + ((y - 1.12) / .2) ** 2)); c.lerp(c3, Math.min(.85, ruff));
    if (x > .84) c.lerp(c3, .55); if (x < -.5 && y > 1) c.lerp(c3, .85);
    return c.multiplyScalar(.85 + .3 * noise(x * 8, y * 8, z * 8));
  };
  const body = skin(blend(S, .055), [-.95, -.15, -.36], [1.25, 1.75, .36], .0155, col);
  const hooves = skin(blend(hoof, .005), [-1.3, -.3, -.3], [1.4, 1.2, .3], .02);
  return deerCache[ph] = { body, hooves };
}
let antlers = null;
export function deer(ph, lead) {
  const D = deerSkin(ph), g = new THREE.Group();
  g.add(mesh(D.body, phys({ color: '#fff', vertexColors: true, roughness: .9 })), fur(D.body, { color: '#ffffff', vertexColors: true, len: .034, freq: 120, layers: 18, comb: [-1.2, -.35, 0], dark: .55 }), mesh(D.hooves, M.leather));
  if (!antlers) { const A = []; for (const s of [-1, 1]) A.push(chain([[.6, 1.57, s * .05], [.5, 1.72, s * .14], [.42, 1.92, s * .25], [.48, 2.12, s * .28], [.6, 2.22, s * .24]], [.026, .023, .02, .016, .006], .01), cone([.53, 1.67, s * .11], [.68, 1.78, s * .13], .018, .005), cone([.43, 1.88, s * .23], [.29, 2.0, s * .27], .017, .005), cone([.45, 2.02, s * .27], [.35, 2.17, s * .33], .015, .005), cone([.44, 1.96, s * .26], [.6, 2.03, s * .3], .016, .005)); antlers = skin(blend(A, .022), [.2, 1.5, -.4], [.75, 2.3, .4], .0105); }
  g.add(mesh(antlers, phys({ color: '#b48a5c', roughness: .6, sheen: .6, sheenColor: new THREE.Color('#ffe0b0') })));
  g.add(mesh(new THREE.SphereGeometry(.043, 24, 16), lead ? new THREE.MeshPhysicalMaterial({ color: '#ff1a12', emissive: '#ff1408', emissiveIntensity: 3.4, clearcoat: 1 }) : M.leather, [.972, 1.385, 0]));
  for (const s of [-1, 1]) { g.add(mesh(new THREE.SphereGeometry(.03, 20, 14), M.eye, [.735, 1.515, s * .09])); }
  // harness and bells
  const hoop = (x, y, ry, rz, tilt) => { const p = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; p.push([x + Math.cos(a) * ry * Math.sin(tilt), y + Math.cos(a) * ry * Math.cos(tilt), Math.sin(a) * rz]); } return p; };
  g.add(tube(hoop(.12, 1.0, .262, .205, 0), .02, M.strap, 90, true), tube(hoop(.44, 1.13, .245, .185, .62), .024, M.strap, 90, true));
  for (let i = -3; i <= 3; i++) { const a = Math.PI + i * .42, x = .44 + Math.cos(a) * .255 * Math.sin(.62), y = 1.13 + Math.cos(a) * .255 * Math.cos(.62); g.add(mesh(new THREE.SphereGeometry(.03, 20, 14), M.gold, [x + .015, y - .02, Math.sin(a) * .205])); }
  for (const s of [-1, 1]) g.add(tube([[.4, 1.0, s * .2], [.12, 1.0, s * .21], [-.35, 1.03, s * .195], [-.62, 1.0, s * .2]], .013, M.strap, 40));
  return g;
}

/* ================= the sleigh ================= */
function lp(r = .5) {
  const map = canvasTex(1024, 1024, (x, w) => { x.fillStyle = '#0a0a0b'; x.fillRect(0, 0, w, w); for (let q = 200; q < 505; q += 2.4) { x.beginPath(); x.arc(w / 2, w / 2, q, 0, 7); x.strokeStyle = `rgba(255,255,255,${.03 + rnd() * .07})`; x.stroke(); } x.beginPath(); x.arc(w / 2, w / 2, 172, 0, 7); x.fillStyle = '#a3202c'; x.fill(); x.fillStyle = '#f3e3c2'; x.font = '600 44px Georgia'; x.textAlign = 'center'; x.fillText('PASTFORWARD', w / 2, w / 2 - 60); x.beginPath(); x.arc(w / 2, w / 2, 14, 0, 7); x.fillStyle = '#000'; x.fill(); });
  const g = new THREE.CylinderGeometry(r, r, .018, 96), side = phys({ color: '#0a0a0b', roughness: .25 }), top = phys({ map, roughness: .24, clearcoat: .6, clearcoatRoughness: .2 });
  return mesh(g, [side, top, top]);
}
const paper = (bg, fg) => phys({ roughness: .42, clearcoat: .5, clearcoatRoughness: .25, map: canvasTex(256, 256, (x, w) => { x.fillStyle = bg; x.fillRect(0, 0, w, w); x.fillStyle = fg; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 64 + (j % 2 ? 32 : 0) + 16, j * 64 + 32, 9, 0, 7); x.fill(); } }) });
/* the coachwork: a side panel that swells outward from its rim, so the lacquer catches the room */
function panel(sh) {
  const o = sh.getSpacedPoints(220), pos = [], idx = [], id = new Map(), st = .02, inside = (x, y) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if ((o[i].y > y) !== (o[j].y > y) && x < (o[j].x - o[i].x) * (y - o[i].y) / (o[j].y - o[i].y) + o[i].x) c = !c; return c; };
  const pt = (i, j) => { const k = i * 1000 + j; if (id.has(k)) return id.get(k); let x = i * st - 1.2, y = j * st, d = 9, q = null; for (const p of o) { const e = Math.hypot(p.x - x, p.y - y); if (e < d) { d = e; q = p; } } const inn = inside(x, y); if (!inn) { x = q.x; y = q.y; d = 0; } id.set(k, pos.length / 3); pos.push(x, y, .012 + .1 * Math.sqrt(1 - (1 - Math.min(1, d / .26)) ** 2)); return pos.length / 3 - 1; };
  for (let i = 0; i < 125; i++) for (let j = 0; j < 62; j++) { const x = i * st - 1.2, y = j * st; if (![[0, 0], [st, 0], [0, st], [st, st]].some(([a, b]) => inside(x + a, y + b))) continue; const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1); idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function sleigh(withSanta) {
  const g = new THREE.Group(), sh = new THREE.Shape();
  sh.moveTo(-.78, .1); sh.bezierCurveTo(-.3, .02, .3, .02, .58, .1); sh.bezierCurveTo(.9, .2, 1.12, .42, 1.1, .74); sh.bezierCurveTo(1.09, .9, .9, .92, .88, .78);
  sh.bezierCurveTo(.86, .6, .62, .52, .36, .5); sh.bezierCurveTo(.1, .48, -.2, .5, -.4, .62); sh.bezierCurveTo(-.66, .8, -.8, 1.04, -1.02, 1.12); sh.bezierCurveTo(-1.14, 1.12, -1.14, 1.0, -1.08, .9); sh.bezierCurveTo(-.96, .6, -.98, .3, -.78, .1);
  for (const s of [-1, 1]) {
    const p = mesh(panel(sh), M.lacquer, [0, 0, s * .37]); p.scale.z = s; if (s < 0) p.material = Object.assign(M.lacquer.clone(), { side: THREE.DoubleSide }); g.add(p);
    const pts = sh.getSpacedPoints(160).map(q => [q.x, q.y, s * .4]); pts.pop(); g.add(tube(pts, .021, M.gold, 260, true));
    g.add(tube([[-.62, .3, s * .487], [-.35, .2, s * .487], [0, .32, s * .487], [.3, .2, s * .487], [.6, .33, s * .487], [.74, .5, s * .487], [.66, .58, s * .487], [.58, .5, s * .487]], .013, M.gold, 120));
    g.add(tube([[-1.2, -.22, s * .33], [-.6, -.26, s * .33], [.5, -.26, s * .33], [1.0, -.2, s * .33], [1.34, .05, s * .33], [1.36, .34, s * .33], [1.18, .42, s * .33], [1.1, .3, s * .33]], .03, M.gold, 160));
    for (const x of [-.6, .0, .5]) g.add(tube([[x, .08, s * .36], [x + .05, -.08, s * .36], [x, -.25, s * .33]], .02, M.gold, 24));
  }
  const curve = [[1.0, .74], [.98, .5], [.8, .26], [.55, .13], [0, .07], [-.74, .13], [-.9, .4], [-1.0, .75], [-1.08, 1.04]], c = new THREE.CatmullRomCurve3(curve.map(p => V(p[0], p[1], 0))).getPoints(80);
  const o = new THREE.Shape(); o.moveTo(c[0].x, c[0].y); c.forEach(p => o.lineTo(p.x, p.y)); [...c].reverse().forEach((p, i, a) => { const q = a[Math.min(i + 1, a.length - 1)], r = a[Math.max(i - 1, 0)], d = V(q.x - r.x, q.y - r.y, 0).normalize(); o.lineTo(p.x + d.y * .035, p.y - d.x * .035); });
  g.add(mesh(new THREE.ExtrudeGeometry(o, { depth: .72, bevelEnabled: false }), M.lacquer, [0, 0, -.36]));
  g.add(rbox(.5, .16, .66, .06, phys({ color: '#5e1420', roughness: .8, sheen: 1, sheenColor: new THREE.Color('#ff7a7a') }), [-.18, .36, 0]));
  // the sack, a record peeking out of it, and parcels
  const sack = blend([ell([-.66, .74, 0], [.29, .36, .31]), ell([-.66, 1.02, 0], [.17, .14, .18])], .12);
  g.add(mesh(skin((x, y, z) => sack(x, y, z) + .022 * (noise(x * 11, y * 7, z * 11) - .5) + .01 * Math.sin(Math.atan2(z, x + .66) * 9) * Math.max(0, y - .8), [-1.05, .3, -.45], [-.3, 1.3, .45], .017), phys({ color: '#7d5a36', roughness: .95, sheen: .5, sheenColor: new THREE.Color('#d9b27a') })));
  g.add(tube(Array.from({ length: 24 }, (_, i) => [-.66 + Math.cos(i / 24 * TAU) * .175, .985, Math.sin(i / 24 * TAU) * .185]), .02, M.gold, 80, true));
  const r = lp(.27); r.position.set(-.69, 1.22, .05); r.rotation.set(Math.PI / 2 - .12, 0, .25); r.rotateY(Math.PI / 2); g.add(r);
  const p1 = rbox(.2, .2, .2, .012, paper('#1c5a3a', '#f0cf85'), [-.52, 1.16, -.1], [.2, .5, .25]), p2 = rbox(.17, .17, .17, .012, paper('#f2e6cf', '#a3202c'), [-.83, 1.15, -.04], [.1, -.3, -.25]); g.add(p1, p2);
  if (withSanta) { const s = santa('drive'); s.scale.setScalar(.72); s.position.set(-.12, .5, 0); s.rotation.y = Math.PI / 2 - .5; g.add(s); }
  return g;
}
/* the whole flight: two pairs of reindeer ahead of the sleigh */
const ROW = [[1.95, 0], [3.3, 1]];
export function flight(fr, withSanta) {
  const g = new THREE.Group(), sl = sleigh(withSanta), a = fr / 16 * TAU; sl.position.y = .22 + .025 * Math.sin(a); sl.rotation.z = .02 * Math.sin(a + 1); g.add(sl);
  const heads = [];
  for (const [x, r] of ROW) for (const s of [-1, 1]) {
    const ph = (fr + r * 6 + (s > 0 ? 3 : 0)) % 16, d = deer(ph, r === 1 && s > 0), by = .05 * Math.sin(a + r * 2 + s), px = x + (s > 0 ? .1 : -.12);
    d.scale.setScalar(.86); d.position.set(px, .02 + by, s * .36); d.rotation.z = .06 * Math.sin(a + r * 2 + s + 1.2); g.add(d);
    heads.push([px, by, s, r]);
  }
  for (const [x, y, s] of heads) g.add(tube([[x + .66, 1.25 + y, s * .36 + s * .1], [x + .1, 1.2 + y, s * .5], [1.3, 1.0, s * .3], [.27, .83, s * .145]], .011, M.strap, 60));
  g.add(tube([[1.1, .36, 0], [2.0, .78, 0], [3.4, .84, 0]], .024, M.gold, 60));
  g.rotation.z = .17;
  return g;
}

/* ================= Santa on his bauble ================= */
const LIGHTS = ['#ffb52e', '#36e07c', '#3f9dff', '#fff0c8', '#ff5a78'];
export function bauble(red, on) {
  const g = new THREE.Group(), R = .78, cy = -.8;
  const flakes = canvasTex(2048, 1024, (x, w, h) => {
    x.fillStyle = red ? '#a90f1c' : '#1f6f96'; x.fillRect(0, 0, w, h);
    if (red) return;
    x.strokeStyle = x.fillStyle = '#f3fbff'; x.lineCap = 'round';
    for (let k = 0; k < 6; k++) { x.save(); x.translate((k + .5) * w / 6, h * .54); x.lineWidth = 9; for (let a = 0; a < 6; a++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -118); for (const y of [52, 84]) { x.moveTo(0, -y); x.lineTo(28, -y - 26); x.moveTo(0, -y); x.lineTo(-28, -y - 26); } x.stroke(); } x.restore(); }
    for (const y of [.3, .78]) { x.fillStyle = '#e8c06a'; x.fillRect(0, h * y - 5, w, 10); for (let i = 0; i < 60; i++) { x.beginPath(); x.arc((i + .5) * w / 60, h * y + (y < .5 ? -24 : 24), 7, 0, 7); x.fillStyle = '#f3fbff'; x.fill(); } }
  });
  const ball = mesh(new THREE.SphereGeometry(R, 128, 96), phys({ map: flakes, metalness: .55, roughness: .2, clearcoat: 1, clearcoatRoughness: .03, iridescence: .35, iridescenceIOR: 1.4 }), [0, cy, 0]); ball.rotation.y = -.5; g.add(ball);
  g.add(mesh(new THREE.CylinderGeometry(.13, .145, .12, 48), M.gold, [0, cy + R + .03, 0]), mesh(new THREE.TorusGeometry(.06, .014, 12, 40), M.gold, [0, cy + R + .13, 0]));
  g.add(mesh(new THREE.CylinderGeometry(.011, .011, 4.2, 10), phys({ color: '#d9b26a', roughness: .5, metalness: .4 }), [0, cy + R + 2.28, 0]));
  if (red) [[.34, .1], [-.12, .13], [-.5, .08]].forEach(([y, sag], row) => {
    const r = Math.sqrt(R * R - y * y), pts = Array.from({ length: 96 }, (_, i) => { const a = i / 96 * TAU, yy = y - sag * (.5 - .5 * Math.cos(a * 6)), q = Math.sqrt(R * R - yy * yy) + .012; return [Math.sin(a) * q, cy + yy, Math.cos(a) * q]; });
    g.add(tube(pts, .009, phys({ color: '#123420', roughness: .5 }), 300, true));
    for (let i = 0; i < 12; i++) { const p = pts[i * 8 + 4 * (row % 2)], c = LIGHTS[(i + row * 2) % 5], lit = (i + row + on) % 2; g.add(mesh(new THREE.SphereGeometry(.036, 20, 14), new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: lit ? 5 : .35, clearcoat: 1 }), [p[0] * 1.03, p[1] - .02, p[2] * 1.03])); }
  });
  const s = santa('bauble'); s.scale.setScalar(.92); s.position.set(-.42, -.06, .16); s.rotation.set(-.05, -.12, .1); g.add(s);
  return g;
}

/* ================= the present, opening ================= */
const satin = phys({ color: '#e8ad3c', metalness: .35, roughness: .3, sheen: 1, sheenColor: new THREE.Color('#fff0b8'), side: THREE.DoubleSide, clearcoat: .3 });
function ribbon(path, w, up = V(0, 0, 1)) {                 // a flat satin strip along a curve
  const c = new THREE.CatmullRomCurve3(path.map(p => V(...p))), n = 70, P = [], I = [];
  for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), k = w / 2 * (.72 + .28 * Math.sin(i / n * Math.PI)); for (let j = 0; j <= 6; j++) { const v = j / 6 * 2 - 1; P.push(p.x + up.x * v * k, p.y + up.y * v * k - .015 * v * v, p.z + up.z * v * k); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; I.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, satin);
}
export function gift(t) {                                    // t 0..1
  const g = new THREE.Group(), red = paper('#8a0a16', '#e0ab45'), e = x => Math.max(0, Math.min(1, x)), ease = x => 1 - (1 - x) ** 3;
  const squash = t < .12 ? 1 - .07 * Math.sin(t / .12 * Math.PI) : 1, up = ease(e((t - .12) / .5));
  const box = new THREE.Group(); g.add(box); box.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
  for (const [w, d, x, z] of [[1.2, .05, 0, .575], [1.2, .05, 0, -.575], [.05, 1.2, .575, 0], [.05, 1.2, -.575, 0]]) box.add(rbox(w, .95, d, .012, red, [x, .475, z]));
  box.add(rbox(1.18, .04, 1.18, .01, red, [0, .03, 0]));
  box.add(rbox(.2, .955, .012, .004, satin, [0, .477, .607]), rbox(.012, .955, .2, .004, satin, [.607, .477, 0]), rbox(.012, .955, .2, .004, satin, [-.607, .477, 0]));
  const lid = new THREE.Group(); box.add(lid);
  lid.add(rbox(1.3, .24, 1.3, .03, red, [0, 1.02, 0]), rbox(.2, .25, 1.312, .02, satin, [0, 1.022, 0]), rbox(1.312, .25, .2, .02, satin, [0, 1.022, 0]));
  for (const [a, s] of [[.5, 1], [2.64, 1], [-.6, .82], [3.74, .82]]) { const l = ribbon([[0, 0, 0], [.2, .22, 0], [.46, .34, 0], [.58, .17, 0], [.4, .03, 0], [.16, .015, 0], [0, 0, 0]].map(p => p.map(v => v * s)), .2); const h = group(l); h.rotation.y = a; h.position.set(0, 1.15, 0); lid.add(h); }
  for (const a of [.95, -1.1, 2.3]) { const h = group(ribbon([[0, .02, 0], [.25, .05, 0], [.5, .02, 0], [.66, -.02, 0]], .16)); h.rotation.y = a - .5; h.position.set(0, 1.145, 0); lid.add(h); }
  lid.add(mesh(new THREE.SphereGeometry(.095, 32, 20), satin, [0, 1.2, 0]));
  lid.position.set(.5 * up, 1.0 * Math.sin(up * Math.PI * .6), -.75 * up); lid.rotation.set(-.55 * up, -.35 * up, -.6 * up);
  if (up > 0) {
    box.add(mesh(new THREE.BoxGeometry(1.06, .02, 1.06), glow('#ffb347', 6 * Math.min(1, up * 3)), [0, .5, 0]));
    const l = new THREE.PointLight('#ffb65a', 9 * Math.min(1, up * 3), 6); l.position.set(0, .95, 0); g.add(l);
    const r = lp(.47); r.rotation.set(Math.PI / 2 - .1, 0, 0); r.rotateY(Math.PI / 2 + (up - 1) * 4); r.position.set(.06, .55 + .92 * ease(e((t - .22) / .55)), 0); g.add(r);
    reseed(91); const k = e((t - .14) / .86);
    for (let i = 0; i < 46; i++) { const a = rnd() * TAU, v = .5 + rnd() * 1.1, y = .95 + (1.5 + rnd() * 1.5) * k - 2.1 * k * k, c = ['#ffc94d', '#ff5a4e', '#56d68f', '#fff2cf'][i % 4], q = (1 - k) ** .5; const m = mesh(new THREE.OctahedronGeometry(.03 * q + .001), glow(c, 3.2 * q), [Math.cos(a) * v * k, y, Math.sin(a) * v * k * .6]); m.castShadow = false; g.add(m); }
  }
  return g;
}

/* ================= the bulldozer, facing -x ================= */
export function dozer(fr) {
  const g = new THREE.Group(), Y = phys({ color: '#f5a800', roughness: .34, clearcoat: .9, clearcoatRoughness: .12 }), K = phys({ color: '#17171a', roughness: .55 }), rubber = phys({ color: '#232326', roughness: .75 });
  const L = .62, R = .24, per = 4 * L / 1 + TAU * R, n = 30, off = fr / 8 / n;
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      let d = ((i / n - off + 1) % 1) * (2 * 2 * L + TAU * R), x, y, a;
      if (d < 2 * L) { x = -L + d; y = R; a = 0; } else if (d < 2 * L + Math.PI * R) { const q = (d - 2 * L) / R; x = L + Math.sin(q) * R; y = Math.cos(q) * R; a = -q; } else if (d < 4 * L + Math.PI * R) { x = L - (d - 2 * L - Math.PI * R); y = -R; a = Math.PI; } else { const q = (d - 4 * L - Math.PI * R) / R; x = -L - Math.sin(q) * R; y = -Math.cos(q) * R; a = Math.PI - q; }
      const k = rbox(.105, .05, .3, .012, rubber, [x, y + .29, s * .5], [0, 0, a]), c = rbox(.03, .05, .3, .008, rubber, [0, .035, 0]); k.add(c); g.add(k);
    }
    for (const x of [-L, -.31, 0, .31, L]) { const big = Math.abs(x) === L, w = mesh(new THREE.CylinderGeometry(big ? .2 : .13, big ? .2 : .13, .26, 40), Y, [x, big ? .29 : .2, s * .5], [Math.PI / 2, 0, 0]); g.add(w, mesh(new THREE.CylinderGeometry(big ? .08 : .05, big ? .08 : .05, .3, 24), M.steel, [x, big ? .29 : .2, s * .5], [Math.PI / 2, 0, 0])); }
    g.add(rbox(1.16, .13, .1, .03, K, [0, .33, s * .5]));
    g.add(rbox(1.05, .1, .09, .03, Y, [-.72, .33, s * .7], [0, 0, .04]));                                                           // push arms
    g.add(mesh(new THREE.CylinderGeometry(.045, .045, .36, 20), K, [-.72, .72, s * .3], [0, 0, 1.12]), mesh(new THREE.CylinderGeometry(.024, .024, .4, 16), M.steel, [-.94, .6, s * .3], [0, 0, 1.12]));
    g.add(mesh(new THREE.CylinderGeometry(.055, .05, .06, 24), Y, [-.72, 1.03, s * .2], [0, 0, Math.PI / 2]), mesh(new THREE.SphereGeometry(.045, 20, 14), glow('#fff0c0', 7), [-.745, 1.03, s * .2]));
  }
  g.add(rbox(1.35, .34, .66, .06, Y, [0, .56, 0]), rbox(.78, .42, .56, .07, Y, [-.33, .86, 0]));
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.add(rbox(.045, .22, .02, .008, K, [-.55 + i * .09, .88, s * .28]));
  for (let i = 0; i < 5; i++) g.add(rbox(.02, .03, .4, .008, K, [-.725, .72 + i * .045, 0]));
  const glass = new THREE.MeshPhysicalMaterial({ color: '#9fc6d8', roughness: .03, metalness: 0, transparent: true, opacity: .3, clearcoat: 1, depthWrite: false });
  for (const [x, z] of [[.03, .27], [.03, -.27], [.6, .27], [.6, -.27]]) g.add(rbox(.055, .72, .055, .015, K, [x, 1.08, z]));
  for (const [w, d, x, z] of [[.52, .012, .315, .275], [.52, .012, .315, -.275], [.012, .5, .02, 0], [.012, .5, .615, 0]]) { const p = mesh(new THREE.BoxGeometry(w, .56, d), glass, [x, 1.14, z]); p.castShadow = false; g.add(p); }
  g.add(rbox(.2, .3, .34, .05, phys({ color: '#5a1a1a', roughness: .7 }), [.46, .98, 0]), tube([[.14, .8, 0], [.12, .95, 0], [.17, 1.05, 0]], .016, K, 12), mesh(new THREE.TorusGeometry(.075, .014, 10, 28), K, [.18, 1.06, 0], [0, Math.PI / 2, .4]));
  g.add(rbox(.76, .07, .7, .03, Y, [.31, 1.47, 0]), mesh(new THREE.CylinderGeometry(.05, .055, .09, 24), new THREE.MeshPhysicalMaterial({ color: '#ff8a00', emissive: '#ff7a00', emissiveIntensity: fr % 8 < 4 ? 6 : .8, clearcoat: 1 }), [.18, 1.62, .12]));
  g.add(mesh(new THREE.CylinderGeometry(.035, .035, .42, 20), M.steel, [-.45, 1.24, -.14]), mesh(new THREE.CylinderGeometry(.043, .04, .1, 20), K, [-.45, 1.4, -.14]));
  // the blade: a curved steel plate, with snow riding on it and on the roof
  const b = new THREE.Shape(); for (let i = 0; i <= 20; i++) { const a = -1.0 + i / 20 * 1.75, x = -1.62 + Math.cos(a) * .5, y = .5 + Math.sin(a) * .52; i ? b.lineTo(x, y) : b.moveTo(x, y); } for (let i = 20; i >= 0; i--) { const a = -1.0 + i / 20 * 1.75; b.lineTo(-1.62 + Math.cos(a) * .555, .5 + Math.sin(a) * .57); }
  g.add(mesh(new THREE.ExtrudeGeometry(b, { depth: 1.5, bevelSize: .01, bevelThickness: .01, bevelSegments: 2, curveSegments: 20 }), Y, [0, 0, -.75]), rbox(.06, .1, 1.52, .015, M.steel, [-1.35, .06, 0], [0, 0, .5]));
  const heap = blend([ell([-1.32, .12, 0], [.22, .2, .7]), ell([-1.34, .2, .25], [.17, .2, .35]), ell([-1.3, .22, -.3], [.16, .2, .3])], .1), cap = blend([ell([.31, 1.5, 0], [.36, .065, .33]), ell([.4, 1.53, .1], [.2, .06, .18]), ell([-.3, 1.07, .05], [.22, .035, .2])], .05);
  const lump = f => (x, y, z) => f(x, y, z) + .035 * (noise(x * 13, y * 13, z * 13) - .5) + .012 * (noise(x * 40, y * 40, z * 40) - .5);
  g.add(mesh(skin(lump(heap), [-1.65, -.02, -.8], [-1.0, .55, .8], .018), M.snow), mesh(skin(lump(cap), [-.65, 1.0, -.45], [.8, 1.7, .45], .016), M.snow));
  return g;
}

/* ================= a string-light bulb ================= */
export const BULBS = ['#ffb52e', '#f5281c', '#19b45c', '#2286ee', '#ffe6b0'];
export function bulb(c, lit) {
  const g = new THREE.Group(), pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(new THREE.Vector2(.001 + .4 * Math.pow(Math.sin(Math.PI * Math.pow(t, .62)), .85) * (1 - .12 * t) + (t < .1 ? .17 * (1 - t / .1) : 0), -.05 - t * 1.5)); }
  const col = new THREE.Color(c), m = new THREE.MeshPhysicalMaterial({ color: col.clone().multiplyScalar(lit ? .8 : .55), roughness: .16, clearcoat: 1, clearcoatRoughness: .03, emissive: col, emissiveIntensity: lit ? 1 : .04, side: THREE.DoubleSide });
  if (lit) m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat nv=abs(dot(normalize(vNormal),normalize(vViewPosition)));totalEmissiveRadiance=emissive*(.4+1.15*pow(nv,2.))+vec3(1.,.8,.5)*1.5*pow(nv,14.);'); };
  g.add(mesh(new THREE.LatheGeometry(pts, 64), m));
  const sock = phys({ color: '#1d3a26', roughness: .45, clearcoat: .4 }); g.add(mesh(new THREE.CylinderGeometry(.2, .235, .36, 40), sock, [0, .12, 0]));
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.TorusGeometry(.222, .018, 10, 40), sock, [0, .0 + i * .075, 0], [Math.PI / 2, 0, 0]));
  return g;
}

/* ================= shots ================= */
const free = s => s.traverse(o => { if (o.geometry && !Object.values(deerCache).some(d => d.body === o.geometry || d.hooves === o.geometry) && o.geometry !== antlers) o.geometry.dispose(); });
export const SHOTS = {
  async flight(q, frames = [...Array(16).keys()], santaIn = true) {
    const cam = camera([5.2, 3.6, 17.5], [1.33, 1.12, 0], 11.8);
    for (const f of frames) { const s = stage({ span: 3.6 }), o = flight(f, santaIn); o.position.x = -.2; s.userData.lights.key.target.position.set(1.8, 1, 0); s.userData.lights.sky.target.position.set(1.8, 1, 0); s.add(o); await shoot(s, cam, q.w || 1000, q.h || 560, `${santaIn ? 'flight' : 'empty'}-${String(f).padStart(2, '0')}`, { samples: q.n || 40, bloom: .8, lens: .035, focus: 17 }); free(s); }
  },
  async fall(q, frames = [...Array(12).keys()]) {
    const cam = camera([0, .5, 9], [0, 0, 0], 17);
    for (const f of frames) { const s = stage({ span: 1.6 }), o = santa('fall'), a = f / 12 * TAU; o.position.y = -.42; const p = group(o); p.rotation.set(.35 * Math.sin(a), .55 + .5 * Math.sin(a), 0); s.add(p); await shoot(s, cam, 360, 360, `fall-${String(f).padStart(2, '0')}`, { samples: q.n || 40 }); free(s); }
  },
  async bauble(q, red, frames = [...Array(20).keys()]) {
    const cam = camera([0, .3, 12], [0, .12, 0], 17.4);
    for (const f of frames) { const s = stage({ span: 2.2 }), o = bauble(red, Math.floor(f / 5) % 2); o.rotation.y = -.4 + .8 * f / 19;   // one swing, played there and back
      s.add(o); await shoot(s, cam, 460, 560, `${red ? 'red' : 'blue'}-${String(f).padStart(2, '0')}`, { samples: q.n || 40, bloom: red ? 1 : .5 }); free(s); }
  },
  async gift(q, frames = [...Array(20).keys()]) {
    const cam = camera([-3.0, 4.2, 9.0], [.14, 1.2, 0], 22);
    for (const f of frames) { const s = stage({ span: 2.4 }), o = gift(f / 19); s.add(o); await shoot(s, cam, 340, 340, `gift-${String(f).padStart(2, '0')}`, { samples: q.n || 40, bloom: .9 }); free(s); }
  },
  async dozer(q, frames = [...Array(8).keys()]) {
    const cam = camera([-3.4, 2.7, 9.5], [-.36, .76, 0], 16);
    for (const f of frames) { const s = stage({ span: 2 }); s.add(dozer(f)); await shoot(s, cam, 420, 300, `dozer-${String(f).padStart(2, '0')}`, { samples: q.n || 40, bloom: .8 }); free(s); }
  },
  async bulbs(q) {
    const cam = camera([0, -.62, 9], [0, -.62, 0], 14.6);
    for (let i = 0; i < 5; i++) for (const lit of [0, 1]) { const s = stage({ span: 1.4 }); s.add(bulb(BULBS[i], lit)); await shoot(s, cam, 60, 120, `bulb-${i}${lit}`, { samples: 64, bloom: .25 }); }
  },
};
window.SHOTS = SHOTS; window.READY = true;
