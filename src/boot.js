/* ============================================================
   PastForward — boot
   ============================================================ */
/* ---------- Christmas: string lights and snowfall ----------
   Lights follow the classic pure-CSS Christmas lights (glass bulbs on a wire, flashing in turn);
   brushing a bulb sets it swinging and tapping one switches it off and on.
   Snow is tsParticles' snow preset, loaded after the page is idle. */
const XMAS_COLORS = ['#ffcf6b', '#ff5a4e', '#56d68f', '#5cb8ff', '#fff2cf'];
function hangLights(el) {
  const w = el.clientWidth;
  if (!w || el.dataset.w == w) return;
  el.dataset.w = w;
  $$('.xbulb', el).forEach(b => b.parentNode.removeChild(b));
  const swag = w < 600 ? 74 : 112, sag = w < 600 ? 12 : 17, top = 2;
  const n = Math.max(2, Math.round(w / swag)), sw = w / n;
  let d = `M0 ${top}`;
  for (let i = 0; i < n; i++) d += ` Q${(i + .5) * sw} ${top + sag * 2} ${(i + 1) * sw} ${top}`;
  const svg = $('svg', el);
  svg.setAttribute('viewBox', `0 0 ${w} ${top + sag * 2}`);
  $('path', svg).setAttribute('d', d);
  const santa = $('.xsanta', el);
  if (santa) santa.style.left = `${Math.round(n * .84) * sw}px`;
  const per = w < 600 ? 2 : 3;
  let k = 0;
  for (let i = 0; i < n; i++) for (let j = 1; j <= per; j++) {
    const t = j / (per + 1);                       // position along this swag
    const x = (i + t) * sw;
    const y = top + 2 * (1 - t) * t * sag * 2;     // quadratic Bezier, control point at depth 2*sag
    const slope = (2 * (1 - 2 * t) * sag * 2) / sw;
    const b = document.createElement('i');
    b.className = 'xbulb';
    b.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--c:${XMAS_COLORS[k % XMAS_COLORS.length]};--r:${(Math.atan(slope) * 57.3).toFixed(1)}deg;--d:${((k * 5) % 7) * .37}s`;
    b.innerHTML = '<b></b>';
    el.appendChild(b); k++;
  }
}
function initLights() {
  const all = $$('.xlights');
  const hang = () => all.forEach(hangLights);
  hang(); addEventListener('resize', () => requestAnimationFrame(hang));
  const fade = () => document.documentElement.classList.toggle('xl-low', scrollY > 140);
  fade(); addEventListener('scroll', fade, { passive: true });
  document.addEventListener('pointerover', e => {
    const b = e.target.closest && e.target.closest('.xbulb');
    if (!b || b.classList.contains('is-swing')) return;
    b.classList.add('is-swing');
    b.addEventListener('animationend', ev => { if (ev.animationName === 'xswing') b.classList.toggle('is-swing', false); }, { once: true });
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.xbulb');
    if (!b) return;
    b.classList.toggle('is-off');
    try { Sound.tick(); } catch {}
  });
}
let xSnow = null;
function initSnow() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve(null);
  if (xSnow) return xSnow;
  xSnow = new Promise(res => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@tsparticles/preset-snow@4.5.4/tsparticles.preset.snow.bundle.min.js';
    s.async = true;
    s.onerror = () => res(null);
    s.onload = async () => {
      try {
        await loadSnowPreset(tsParticles);
        const phone = innerWidth < 700;
        const c = await tsParticles.load({ id: 'xsnow', options: {
          preset: 'snow', fullScreen: { enable: false }, background: { color: 'transparent' },
          detectRetina: true, fpsLimit: 60,
          particles: {
            number: { value: phone ? 36 : 70 },
            paint: { fill: { enable: true, color: { value: ['#ffffff', '#fff8ea', '#f4f1ff'] } } },
            opacity: { value: { min: .2, max: .75 } },
            size: { value: { min: .8, max: phone ? 2.6 : 3.4 } },
            move: { speed: { min: .5, max: 1.6 } },
          },
          interactivity: { detectsOn: 'window', events: { onHover: { enable: !phone, mode: 'repulse' } }, modes: { repulse: { distance: 90, speed: .6, duration: .5 } } },
        } });
        res(c);
      } catch { res(null); }
    };
    document.head.appendChild(s);
  });
  return xSnow;
}
/* ---------- Christmas toys ----------
   Animations are free LottieFiles animations (Lottie Simple License), played with LottieFiles' dotlottie-web:
   Santa's sleigh and reindeer crossing the top of the screen, Santa swinging on a bauble from the lights,
   and a present that bursts open into a record pick. The snowdrift in the corner fills with real
   falling flakes; a cursor (or a tap) through it blows the snow away. */
const XLOTTIE = {
  sleigh: 'https://assets-v2.lottiefiles.com/a/4c1de192-1167-11ee-8aab-87b96e16ee82/aIB3OZXv7p.lottie',
  gift:   'https://assets-v2.lottiefiles.com/a/6034265a-1176-11ee-bc6b-573e40a2c785/pYEaeoUuiE.lottie',
  dozer:  'https://assets-v2.lottiefiles.com/a/4717a4ea-0269-11f0-a7b0-6f47c674c7d8/pKhno7Gswe.lottie',
  santa:  'https://assets-v2.lottiefiles.com/a/3074fcce-1175-11ee-911c-cb732b2ddd5e/w11IZXdm4f.lottie',
};
const XT = { on: false, sleighNo: null, faller: null, ballRed: '', ballBlue: '', sleigh: null, santa: null, gift: null, timer: 0, flying: null, drift: null };
const xOff = () => document.documentElement.classList.contains('christmas-paused');

function loadDotLottie() {
  return import('https://cdn.jsdelivr.net/npm/@lottiefiles/dotlottie-web@0.82.1/+esm').then(m => m.DotLottie).catch(() => null);
}
function initXmasToys() {
  if (XT.on || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  XT.on = true;
  initDrift();
  loadDotLottie().then(DotLottie => {
    if (!DotLottie) return;
    XT.DL = DotLottie;
    const make = (sel, src, o = {}) => {
      const c = $(sel);
      return c ? new DotLottie({ canvas: c, src, autoplay: false, loop: true, renderConfig: { autoResize: true }, ...o }) : null;
    };
    XT.sleigh = make('.xsleigh__full', XLOTTIE.sleigh);
    XT.santa = make('.xsanta canvas', XLOTTIE.santa);
    XT.gift = make('.xgift canvas', XLOTTIE.gift, { loop: false });
    XT.dozer = make('.xdozer canvas', XLOTTIE.dozer, { speed: .8 });
    if (XT.santa) XT.santa.addEventListener('load', () => { $('.xsanta').classList.add('is-on'); xToysSync(); initBauble(); });
    if (XT.gift) XT.gift.addEventListener('load', () => { XT.gift.setFrame(0); $('.xgift').classList.add('is-on'); });
    initGift();
    xVariants(DotLottie);
    XT.timer = setTimeout(flySleigh, 2500);
  });
}
/* The animations' own layers, edited in the browser: the sleigh without its Santa, Santa on his own
   (so he can tumble out of it), and the bauble repainted red with a string of blinking lights. */
const XJSON = {
  sleigh: 'https://assets-v2.lottiefiles.com/a/4c1de192-1167-11ee-8aab-87b96e16ee82/hkW7wf8ywq.json',
  santa: 'https://assets-v2.lottiefiles.com/a/3074fcce-1175-11ee-911c-cb732b2ddd5e/sTSPHXk1qL.json',
};
function xVariants(DotLottie) {
  const clone = o => JSON.parse(JSON.stringify(o));
  fetch(XJSON.sleigh).then(r => r.json()).then(sl => {
    const without = clone(sl);
    without.layers = without.layers.filter(l => l.nm !== 'santa');
    const only = clone(sl), keep = new Set();
    for (let l = only.layers.find(x => x.nm === 'santa'); l; l = only.layers.find(x => x.ind === l.parent)) keep.add(l.ind);
    only.layers = only.layers.filter(l => keep.has(l.ind)).map(l => {
      if (l.nm === 'santa' || l.ty === 3) return l;
      const n = { ...l, ty: 3 }; delete n.shapes; return n;                     // his parents keep only their motion
    });
    const c1 = $('.xsleigh__no'), c2 = $('.xfaller canvas');
    if (c1) XT.sleighNo = new DotLottie({ canvas: c1, data: JSON.stringify(without), autoplay: false, loop: true, renderConfig: { autoResize: true } });
    if (c2) XT.faller = new DotLottie({ canvas: c2, data: JSON.stringify(only), autoplay: false, loop: true, renderConfig: { autoResize: true } });
  }).catch(() => {});
  fetch(XJSON.santa).then(r => r.json()).then(sa => {
    XT.ballBlue = JSON.stringify(sa);
    const red = clone(sa), ball = red.layers.find(l => l.nm === 'Layer 5 Outlines');
    if (!ball) return;
    ball.shapes.forEach((g, i) => {
      const fl = (g.it || []).find(x => x.ty === 'fl');
      if (fl) fl.c.k = i === ball.shapes.length - 1 ? [.69, .07, .13, 1] : [.8, .13, .18, 1];
    });
    const C = 82, R = 82, cols = [[1, .83, .35], [.55, .95, .6], [.5, .78, 1], [1, .97, .88], [1, .55, .6]];
    const ease = { i: { x: [.5], y: [1] }, o: { x: [.5], y: [0] } };
    const blink = (off, hi, lo) => {
      const k = [];
      for (let t = 0; t <= 160; t += 20) k.push({ t, s: [((t / 20 + off) % 2) ? lo : hi], ...(t < 160 ? ease : {}) });
      k[k.length - 1].s = k[0].s;
      return { a: 1, k };
    };
    const dot = (x, y, d, c, o) => ({ ty: 'gr', nm: 'light', it: [
      { ty: 'el', d: 1, s: { a: 0, k: [d, d] }, p: { a: 0, k: [x, y] } },
      { ty: 'fl', c: { a: 0, k: [...c, 1] }, o, r: 1 },
      { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }] });
    const lights = [];
    let n = 0;
    [[-34, 9], [16, 12], [56, 8]].forEach(([dy, sag]) => {
      const hw = Math.sqrt(R * R - dy * dy) - 12;
      const wire = [];
      for (let k = 0; k <= 6; k++) {
        const u = -1 + k / 3, x = C + u * hw, y = C + dy + sag * (1 - u * u);
        wire.push([x, y]);
        if (k % 1 === 0) {
          const c = cols[n % cols.length], off = n % 2;
          lights.push(dot(x, y, 22, c, blink(off, 45, 6)));                    // the glow
          lights.push(dot(x, y, 10, c, blink(off, 100, 45)));                  // the bulb
          n++;
        }
      }
      lights.push({ ty: 'gr', nm: 'wire', it: [
        { ty: 'sh', ks: { a: 0, k: { c: false, v: wire, i: wire.map(() => [0, 0]), o: wire.map(() => [0, 0]) } } },
        { ty: 'st', c: { a: 0, k: [.28, .1, .08, 1] }, o: { a: 0, k: 70 }, w: { a: 0, k: 2 }, lc: 2, lj: 2 },
        { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }] });
    });
    const shine = dot(C - 30, C - 36, 30, [1, 1, 1], { a: 0, k: 30 });          // a highlight on the glass
    ball.shapes = [shine, ...lights.reverse(), ...ball.shapes];
    XT.ballRed = JSON.stringify(red);
  }).catch(() => {});
}
/* the sleigh flies across the top of the screen, rising a little, every thirteen seconds */
function flySleigh() {
  clearTimeout(XT.timer);
  const el = $('.xsleigh');
  const phone = innerWidth < 700, dur = phone ? 7500 : 11000;
  XT.timer = setTimeout(flySleigh, dur + 13000);
  if (!el || !XT.sleigh || xOff() || document.hidden || XT.flying) return;
  const w = el.offsetWidth;
  el.classList.add('is-on');
  el.classList.remove('is-empty');
  XT.sleigh.setFrame(0); XT.sleigh.play();
  if (XT.sleighNo) { XT.sleighNo.setFrame(0); XT.sleighNo.play(); }
  XT.flying = el.animate([
    { transform: `translate3d(${-w}px, 40px, 0)` },
    { transform: `translate3d(${innerWidth * .5 - w / 2}px, 4px, 0)`, offset: .5 },
    { transform: `translate3d(${innerWidth + 20}px, -26px, 0)` },
  ], { duration: dur, easing: 'linear' });
  XT.flying.onfinish = XT.flying.oncancel = () => {
    el.classList.remove('is-on'); XT.sleigh.pause(); if (XT.sleighNo) XT.sleighNo.pause(); XT.flying = null;
  };
}
/* tap the sleigh and Santa tumbles out of it; the reindeer fly on without him */
function initSleighTap() {
  const el = $('.xsleigh'), f = $('.xfaller');
  if (!el || !f) return;
  el.addEventListener('click', () => {
    if (!XT.flying || el.classList.contains('is-empty') || !XT.sleighNo || !XT.faller) return;
    const r = el.getBoundingClientRect(), fr = XT.sleigh.currentFrame;
    XT.sleighNo.setFrame(fr);
    el.classList.add('is-empty');
    f.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    f.classList.add('is-on');
    XT.faller.setFrame(fr); XT.faller.play();
    xFallSound('whistle');
    const ox = .27, oy = .55;                                                  // where Santa sits in the artwork
    f.style.transformOrigin = `${ox * 100}% ${oy * 100}%`;
    const sx = r.left + r.width * ox, sy = r.top + r.height * oy;
    const drop = innerHeight - 26 - sy, dx = Math.min(120, innerWidth * .1);
    const fall = f.animate([
      { transform: 'translate(0,0) rotate(0deg) scale(1)' },
      { transform: `translate(${dx * .2}px,-30px) rotate(-20deg) scale(1.25)`, offset: .14, easing: 'cubic-bezier(.5,0,1,.5)' },
      { transform: `translate(${dx}px,${drop}px) rotate(330deg) scale(1.9)`, offset: .85, easing: 'ease-out' },
      { transform: `translate(${dx}px,${drop - 20}px) rotate(340deg) scale(1.9)`, offset: .92, easing: 'ease-in' },
      { transform: `translate(${dx}px,${drop}px) rotate(360deg) scale(1.9)` },
    ], { duration: 1700, fill: 'forwards' });
    setTimeout(() => { xFallSound('thud'); xPuff(sx + dx, innerHeight - 12, 30); }, 1440);
    fall.onfinish = () => {
      XT.faller.pause();
      const out = f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 1400, fill: 'forwards' });
      out.onfinish = () => { f.classList.remove('is-on'); fall.cancel(); out.cancel(); };
    };
  });
}
/* the Santa on the bauble: he leans with the phone, and a tap turns his bauble red, strung with lights */
function initBauble() {
  const s = $('.xsanta'), cv = $('.xsanta canvas');
  if (!s || s.dataset.bauble) return;
  s.dataset.bauble = '1';
  let red = false, busy = false;
  s.addEventListener('click', e => {
    e.stopPropagation();
    xMotionPerm();
    if (busy || !XT.santa || !XT.ballRed) return;
    busy = true;
    red = !red;
    const fr = XT.santa.currentFrame;
    const done = () => { try { XT.santa.setFrame(fr); if (!xOff()) XT.santa.play(); } catch {} busy = false; };
    XT.santa.addEventListener('load', done, { once: true });
    XT.santa.load({ data: red ? XT.ballRed : XT.ballBlue, loop: true, autoplay: false });
    try { Sound.tick(); } catch {}
    const b = s.getBoundingClientRect();
    xPuff(b.left + b.width / 2, b.top + b.height * 1.15, 16, red ? ['#ffd58a', '#ff5a4e', '#56d68f', '#5cb8ff', '#fff'] : ['#bfe6f5', '#fff']);
  });
  let lean = 0;
  const swayTick = () => {
    lean += (-XTILT.g * 32 - lean) * .12;
    if (cv && Math.abs(lean) > .05) cv.style.rotate = `${lean.toFixed(2)}deg`;
    requestAnimationFrame(swayTick);
  };
  requestAnimationFrame(swayTick);
}
/* pause and play with the ribbon's button */
function xToysSync() {
  if (!XT.on) return;
  const off = xOff();
  if (XT.santa) off ? XT.santa.pause() : XT.santa.play();
  if (off && XT.flying) XT.flying.cancel();
  if (!off && !XT.flying) { clearTimeout(XT.timer); XT.timer = setTimeout(flySleigh, 1500); }
}

/* ---- the present: tap it, it bursts open, and out comes a record pick ---- */
function initGift() {
  const btn = $('.xgift'), card = $('.xpick');
  if (!btn || !card) return;
  let last = '';
  const pick = () => {
    const pool = withVinyl.filter(p => p.featured && p.slug !== last);
    const p = (pool.length ? pool : withVinyl)[Math.floor(Math.random() * (pool.length || withVinyl.length))];
    last = p.slug;
    const v = p.variants.find(x => x.format === 'vinyl');
    $('.xpick__rec', card).innerHTML = recordHTML(p, { size: 96 });
    $('.xpick__album', card).innerHTML = albumOf(p);
    $('.xpick__artist', card).textContent = p.artist;
    $('.xpick__price', card).innerHTML = priceHTML('vinyl', v.price);
    $('.xpick__see', card).href = `/product/${p.slug}?format=vinyl`;
    const add = $('.xpick__add', card);
    add.dataset.add = `${p.slug}|vinyl`;
    add.setAttribute('aria-label', `Add ${albumText(p)} to cart, ${money(v.price)}`);
  };
  const open = () => {
    try { Sound.tick(); } catch {}
    pick();
    if (XT.gift && !xOff()) {
      XT.gift.setFrame(0); XT.gift.play();
      setTimeout(() => card.hidden = false, 650);
    } else card.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
  };
  const close = () => {
    card.hidden = true; btn.setAttribute('aria-expanded', 'false');
    if (XT.gift) { XT.gift.stop(); XT.gift.setFrame(0); }
  };
  btn.addEventListener('click', () => { xMotionPerm(); card.hidden ? open() : close(); });
  $('.xpick__x', card).addEventListener('click', close);
  $('.xpick__again', card).addEventListener('click', () => { pick(); if (XT.gift && !xOff()) { XT.gift.setFrame(0); XT.gift.play(); } });
  $('.xpick__add', card).addEventListener('click', () => setTimeout(close, 300));
  $('.xpick__see', card).addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !card.hidden) close(); });
}

/* ---- the snowdrift: flakes fall into the corner and pile up; a cursor ploughs through it.
   On a phone the drift spans the bottom edge: tip the phone and the snow slides downhill,
   shake it and the snow is thrown up, the lights swing and Santa wobbles. ---- */
const XTILT = { g: 0, asked: false, on: false };
/* iOS only shares motion after a tap asks for it, so every Christmas tap calls this */
function xMotionPerm() {
  if (XTILT.asked) return;
  XTILT.asked = true;
  const ask = (E) => E && typeof E.requestPermission === 'function' ? E.requestPermission().catch(() => 'denied') : Promise.resolve('granted');
  try { ask(window.DeviceOrientationEvent); ask(window.DeviceMotionEvent); } catch {}
}
function initDrift() {
  const cv = $('.xdrift');
  if (!cv) return;
  const ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
  let W = 0, H = 0, MAX = 0, h = new Float32Array(0), budget = 0;
  const FLOOR = 15;                                                            // a layer settles along the whole bottom edge
  const cap = x => MAX * Math.pow(Math.max(0, 1 - x / Math.min(W, 280)), 1.35) + 3;  // the resting shape: deepest in the corner
  function size() {
    const w = Math.round(cv.clientWidth), hh = Math.round(cv.clientHeight);
    if (!w || (w === W && hh === H)) return;
    const old = h, oldW = W;
    W = w; H = hh; MAX = Math.round(H * .5);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    h = new Float32Array(W);
    budget = 0; for (let x = 0; x < W; x++) budget += Math.max(cap(x), FLOOR);
    for (let x = 0; x < W; x++) h[x] = oldW ? old[Math.min(oldW - 1, Math.round(x * oldW / W))] : cap(x) * .5;
  }
  size();
  addEventListener('resize', () => requestAnimationFrame(size));
  const flakes = [], puffs = [];
  let raf = 0, lastT = 0;
  const total = () => { let s = 0; for (let i = 0; i < W; i++) s += h[i]; return s; };
  const spawn = () => {
    const x = Math.random() * W;
    flakes.push({ x, y: -4, v: 18 + Math.random() * 22, r: .9 + Math.random() * 1.5, ph: Math.random() * 6 });
  };
  function land(x) {
    if (total() > budget) return;                                              // full: the drift stops growing
    const c = Math.round(x);
    for (let i = -6; i <= 6; i++) {
      const j = c + i; if (j < 0 || j >= W) continue;
      h[j] = Math.min(XTILT.on ? MAX : Math.max(cap(j), FLOOR, h[j]), h[j] + 1.6 * Math.exp(-(i * i) / 12));
    }
  }
  function settle() {                                                          // snow slides off steep steps
    for (let i = 0; i < W - 1; i++) {
      const d = h[i] - h[i + 1];
      if (Math.abs(d) > 1.6) { const m = d * .25; h[i] -= m; h[i + 1] += m; }
    }
  }
  function flow(dt) {                                                          // tipped: snow runs downhill and banks against the edge
    const g = XTILT.g;
    if (Math.abs(g) < .06) return;
    const k = Math.min(.45, Math.abs(g) * dt * 9);
    if (g > 0) for (let i = W - 2; i >= 0; i--) { const room = MAX * 1.15 - h[i + 1]; if (room <= 0) continue; const m = Math.min(room, (h[i] - .5) * k); if (m > 0) { h[i] -= m; h[i + 1] += m; } }
    else for (let i = 1; i < W; i++) { const room = MAX * 1.15 - h[i - 1]; if (room <= 0) continue; const m = Math.min(room, (h[i] - .5) * k); if (m > 0) { h[i] -= m; h[i - 1] += m; } }
  }
  function plough(px, py, strength = 1) {                                      // a cursor or tap blows snow away
    for (let i = -18; i <= 18; i++) {
      const j = Math.round(px) + i; if (j < 0 || j >= W) continue;
      if (H - py > h[j] + 14) continue;
      const take = Math.min(h[j] - 2, 3.2 * strength * Math.exp(-(i * i) / 90));
      if (take <= 0) continue;
      h[j] -= take;
      if (Math.random() < .5) puffs.push({ x: j, y: H - h[j], vx: (i >= 0 ? 1 : -1) * (20 + Math.random() * 60), vy: -(40 + Math.random() * 70), life: 1, r: .8 + Math.random() * 1.8 });
    }
  }
  function toss() {                                                            // a shake throws the top of the drift into the air
    for (let j = 0; j < W; j += 3) {
      if (h[j] < 6) continue;
      const take = Math.min(h[j] * .25, 8);
      h[j] -= take;
      for (let q = 0; q < 2; q++) puffs.push({ x: j, y: H - h[j], vx: (Math.random() - .5) * 120, vy: -(90 + Math.random() * 160), life: 1.4, r: .8 + Math.random() * 2.2, back: take / 2 });
    }
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x < W; x += 2) ctx.lineTo(x, H - h[x]);
    ctx.lineTo(W - 1, H - h[W - 1]); ctx.lineTo(W, H); ctx.closePath();
    const top = H - MAX - 4;
    const g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#eef2fa'); g.addColorStop(1, '#c9d3e6');
    ctx.save(); ctx.shadowColor = 'rgba(180,200,255,.35)'; ctx.shadowBlur = 14; ctx.fillStyle = g; ctx.fill(); ctx.restore();
    ctx.beginPath();                                                           // a lit crust along the top
    for (let x = 0; x < W; x += 2) x ? ctx.lineTo(x, H - h[x] + .6) : ctx.moveTo(x, H - h[x] + .6);
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (const f of flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }
    for (const p of puffs) { ctx.globalAlpha = Math.max(0, Math.min(1, p.life)); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function tick(t) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(.05, (t - (lastT || t)) / 1000); lastT = t;
    if (xOff() || document.hidden || !W) return;
    const want = Math.min(90, 30 + W / 14);
    if (flakes.length < want && Math.random() < .85) spawn();
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.y += f.v * dt; f.x += (Math.sin(t / 700 + f.ph) * 8 + XTILT.g * 40) * dt;
      const c = Math.max(0, Math.min(W - 1, Math.round(f.x)));
      if (f.y >= H - h[c]) { land(f.x); flakes.splice(i, 1); }
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.vy += 160 * dt; p.x += (p.vx + XTILT.g * 60) * dt; p.y += p.vy * dt; p.life -= dt * 1.2;
      const c = Math.max(0, Math.min(W - 1, Math.round(p.x)));
      if (p.back && p.vy > 0 && p.y >= H - h[c]) { h[c] = Math.min(MAX * 1.15, h[c] + p.back); puffs.splice(i, 1); continue; }
      if (p.life <= 0 || p.y > H) puffs.splice(i, 1);
    }
    flow(dt); dozer(dt); settle(); draw();
  }
  /* the bulldozer: drives in from the right, its blade scraping the floor clean and shoving the snow
     ahead of it into the corner under the present, then reverses out and comes round again */
  const D = { x: 0, mode: 'wait', t: 1, w: 0, el: $('.xdozer'), anim: null };
  function dozerSpot() {
    if (!D.el) return;
    D.w = D.el.offsetWidth;
    D.el.style.transform = `translate3d(${(D.x - D.w * .03).toFixed(1)}px,0,0)`;
  }
  function dozerAnim(play, reverse) {
    const a = XT.dozer; if (!a) return;
    try { if (reverse !== undefined && D.rev !== reverse) { a.setMode(reverse ? 'reverse' : 'forward'); D.rev = reverse; } play ? a.play() : a.pause(); } catch {}
  }
  function dozer(dt) {
    if (!D.el || !XT.dozer) return;
    const corner = ($('.xgift') ? $('.xgift').getBoundingClientRect().right - cv.getBoundingClientRect().left : 120) + 6;
    const phone = W < 600, push = phone ? 60 : 95, back = phone ? 120 : 190;
    if (D.mode === 'wait') {
      D.t -= dt;
      if (D.t <= 0) { D.mode = 'push'; D.x = W + 10; D.el.classList.add('is-on'); dozerAnim(true, false); }
    } else if (D.mode === 'push') {
      D.x -= push * dt;
      const x0 = Math.max(0, Math.round(D.x));
      let load = 0;
      for (let j = x0; j < Math.min(W, x0 + 10); j++) { const take = Math.max(0, h[j] - 1.2) * Math.min(1, dt * 14); h[j] -= take; load += take; }
      if (load > 0) { const N = 22, tot = N * (N + 1) / 2; for (let k = 1; k <= N; k++) { const j = x0 - k; if (j < 0) break; h[j] = Math.min(MAX * .8, h[j] + load * (N + 1 - k) / tot); } }
      for (let j = Math.max(0, x0 - 30); j < x0 - 1; j++) { const d = h[j] - h[j + 1]; if (Math.abs(d) > 1) { const m = d * .3; h[j] -= m; h[j + 1] += m; } }   // the mound rolls into a heap
      if (Math.random() < load * .08) puffs.push({ x: x0 - 2, y: H - h[Math.max(0, x0 - 2)], vx: -(20 + Math.random() * 50), vy: -(30 + Math.random() * 60), life: .8, r: .8 + Math.random() * 1.6 });
      if (D.x <= corner) { D.mode = 'stop'; D.t = 1.1; dozerAnim(false); }
    } else if (D.mode === 'stop') {
      D.t -= dt;
      for (let j = 0; j < Math.min(W, corner); j++) h[j] = Math.min(h[j], cap(j) * 1.3 + 8);   // packed down into the corner
      if (D.t <= 0) { D.mode = 'back'; dozerAnim(true, true); }
    } else if (D.mode === 'back') {
      D.x += back * dt;
      if (D.x > W + 20) { D.mode = 'wait'; D.t = 2 + Math.random() * 2; D.el.classList.remove('is-on'); dozerAnim(false); }
    }
    dozerSpot();
  }
  if (D.el) D.el.addEventListener('click', () => {                           // a tap gets a toot and a hop
    xFallSound('toot');
    D.el.animate([{ translate: '0 0' }, { translate: '0 -14px' }, { translate: '0 0' }, { translate: '0 -5px' }, { translate: '0 0' }], { duration: 600, easing: 'ease-out' });
  });
  const local = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r]; };
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const [x, y, r] = local(e);
    if (x >= 0 && x <= r.width && y >= 0 && y <= r.height) plough(x, y, 1);
  }, { passive: true });
  document.addEventListener('pointerdown', e => {
    xMotionPerm();
    const [x, y, r] = local(e);
    if (x >= 0 && x <= r.width && y >= r.height - 90 && y <= r.height) plough(x, y, 3);
  }, { passive: true });
  /* tilt: gamma is left/right lean in portrait; in landscape the axis turns with the screen */
  addEventListener('deviceorientation', e => {
    if (e.gamma == null) return;
    XTILT.on = true;
    const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    let lean = ang === 90 ? e.beta : ang === -90 || ang === 270 ? -e.beta : ang === 180 ? -e.gamma : e.gamma;
    lean = Math.max(-40, Math.min(40, lean || 0)) / 40;
    XTILT.g += (lean - XTILT.g) * .25;
  });
  let lastShake = 0;
  addEventListener('devicemotion', e => {
    const a = e.acceleration || {};
    const m = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
    const now = performance.now();
    if (m > 17 && now - lastShake > 1200 && !xOff()) { lastShake = now; xShake(); toss(); }
  });
  XT.drift = { stop: () => cancelAnimationFrame(raf), toss };
  draw(); raf = requestAnimationFrame(tick);
}
/* a shake swings every bulb on the header string and gives Santa a wobble */
function xShake() {
  $$('.xlights--hdr .xbulb').forEach((b, i) => {
    if (b.classList.contains('is-swing')) return;
    setTimeout(() => { b.classList.add('is-swing'); b.addEventListener('animationend', () => b.classList.remove('is-swing'), { once: true }); }, i * 18);
  });
  const s = $('.xsanta canvas');
  if (s) s.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(0)' }], { duration: 1100, easing: 'ease-out' });
}

/* ---------- Christmas music ----------
   "Jingle Bells (Calm)" by Kevin MacLeod (incompetech.com), CC BY 3.0, streamed from Wikimedia Commons.
   It starts as the site opens. Browsers hold back sound until a visitor first taps, clicks or presses
   a key, so where autoplay is refused the song begins on that first touch. A small note says it's
   playing with a button to turn it off, and the ribbon's music button stops or replays it anywhere.
   Once turned off, or once the song has played through, it stays quiet for the rest of the visit. */
const XMUSIC_SRC = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4f/Jingle_Bells_(Calm)_(Kevin_MacLeod)_(ISRC_USUAN1100188).oga/Jingle_Bells_(Calm)_(Kevin_MacLeod)_(ISRC_USUAN1100188).oga.mp3';
const XM = { a: null, ctx: null, on: false, fade: 0, noted: false };
const XM_VOL = .5;

function xAudioCtx() {
  if (!XM.ctx) { try { XM.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { XM.ctx = null; } }
  if (XM.ctx && XM.ctx.state === 'suspended') XM.ctx.resume().catch(() => {});
  return XM.ctx;
}
function xMusicUI() {
  const b = $('.christmas-music');
  if (b) {
    b.classList.toggle('is-on', XM.on);
    b.setAttribute('aria-pressed', String(XM.on));
    b.title = XM.on ? 'Turn the Christmas music off' : 'Play Christmas music';
    b.setAttribute('aria-label', b.title);
    const l = $('.christmas-music__l', b); if (l) l.textContent = XM.on ? 'Mute' : 'Music';
  }
  const n = $('.xmnote');
  if (n && !XM.on) n.classList.remove('is-on');
}
function xMusicEl() {
  if (XM.a) return XM.a;
  XM.a = new Audio();
  XM.a.preload = 'auto';
  XM.a.src = XMUSIC_SRC;
  XM.a.addEventListener('ended', () => { XM.on = false; xMusicUI(); try { sessionStorage.setItem('pf_xmusic', 'done'); } catch {} });
  return XM.a;
}
function xFadeTo(v, ms, then) {
  clearInterval(XM.fade);
  const a = XM.a, from = a.volume, t0 = performance.now();
  XM.fade = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    a.volume = from + (v - from) * k;
    if (k >= 1) { clearInterval(XM.fade); then && then(); }
  }, 40);
}
/* resolves true if the song is now playing */
function xMusicPlay() {
  const a = xMusicEl();
  if (a.ended) a.currentTime = 0;
  a.volume = 0;
  const p = a.play();
  return Promise.resolve(p).then(() => {
    XM.on = true; xMusicUI(); xFadeTo(XM_VOL, 1800);
    try { sessionStorage.setItem('pf_xmusic', 'on'); } catch {}
    xMusicNote();
    return true;
  }, () => false);
}
function xMusicStop() {
  XM.on = false; xMusicUI();
  try { sessionStorage.setItem('pf_xmusic', 'off'); } catch {}
  if (XM.a) xFadeTo(0, 500, () => XM.a.pause());
}
/* the first time it starts, a small note says so, with the off button right there */
function xMusicNote() {
  if (XM.noted) return;
  XM.noted = true;
  const n = document.createElement('div');
  n.className = 'xmnote';
  n.setAttribute('role', 'status');
  n.innerHTML = '<span class="xmnote__bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="xmnote__t">Playing Jingle Bells</span><button class="xmnote__off" type="button">Turn off</button>';
  document.body.appendChild(n);
  $('.xmnote__off', n).addEventListener('click', () => { xMusicStop(); n.classList.remove('is-on'); });
  requestAnimationFrame(() => requestAnimationFrame(() => n.classList.add('is-on')));
  setTimeout(() => n.classList.remove('is-on'), 9000);
}
function initXmasMusic() {
  const b = $('.christmas-music');
  if (!b) return;
  b.hidden = false;
  b.addEventListener('click', () => { xMotionPerm(); XM.on ? xMusicStop() : xMusicPlay(); });
  xMusicUI();
  let state = '';
  try { state = sessionStorage.getItem('pf_xmusic') || ''; } catch {}
  if (state === 'off' || state === 'done') return;
  // try straight away; if the browser refuses, start on the visitor's first tap, click or key
  const evs = ['pointerdown', 'touchend', 'click', 'keydown'];
  const off = () => evs.forEach(t => removeEventListener(t, first, true));
  const first = e => {
    if (e.target && e.target.closest && e.target.closest('.christmas-music,.xmnote')) { off(); return; }   // that button handles itself
    if (XM.on) { off(); return; }
    xMusicPlay().then(ok => { if (ok) off(); });
  };
  xMusicPlay().then(ok => { if (!ok && !XM.on) evs.forEach(t => addEventListener(t, first, true)); });
}
/* leaving the site, switching apps or locking the phone pauses the song; coming back picks it up */
function initMusicAway() {
  const away = () => { if (XM.on && XM.a && !XM.a.paused) { clearInterval(XM.fade); XM.a.pause(); XM.away = true; } };
  const back = () => {
    if (!XM.away || !XM.on || document.hidden) return;
    XM.away = false;
    XM.a.volume = 0;
    XM.a.play().then(() => xFadeTo(XM_VOL, 900), () => {                      // some phones want a tap first
      const t = () => { removeEventListener('pointerdown', t, true); if (XM.on) XM.a.play().then(() => xFadeTo(XM_VOL, 900), () => {}); };
      addEventListener('pointerdown', t, true);
    });
  };
  document.addEventListener('visibilitychange', () => document.hidden ? away() : back());
  addEventListener('pagehide', away);
  addEventListener('blur', () => { if (document.hidden) away(); });
  addEventListener('pageshow', back);
  addEventListener('focus', back);
}

/* ---- tap Santa and he falls off the string, lands head first in the snow, and is lowered back ---- */
function xFallSound(kind) {
  if (kind !== 'toot' && !XM.on && !(typeof Sound !== 'undefined' && Sound.enabled)) return;
  const ctx = xAudioCtx(); if (!ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.connect(g); g.connect(ctx.destination);
  if (kind === 'toot') {
    o.type = 'square'; o.frequency.setValueAtTime(440, t); o.frequency.setValueAtTime(0, t + .12); o.frequency.setValueAtTime(440, t + .18);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + .01); g.gain.setValueAtTime(.05, t + .3); g.gain.exponentialRampToValueAtTime(.0001, t + .34);
    o.start(t); o.stop(t + .36);
  } else if (kind === 'whistle') {
    o.type = 'sine'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(320, t + 1);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.06, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + 1);
    o.start(t); o.stop(t + 1.05);
  } else {
    o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + .25);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .3);
    o.start(t); o.stop(t + .32);
  }
}
function xPuff(x, y, n = 18, colors = ['#fff', '#f4f1ff', '#e9eef8']) {
  const box = document.createElement('div');
  box.className = 'xpuff';
  box.style.cssText = `left:${x}px;top:${y}px`;
  document.body.appendChild(box);
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'), a = Math.PI + Math.random() * Math.PI, v = 30 + Math.random() * 70, s = 3 + Math.random() * 6;
    d.style.cssText = `width:${s}px;height:${s}px;background:${colors[i % colors.length]}`;
    box.appendChild(d);
    d.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * v}px), calc(-50% + ${Math.sin(a) * v * .8}px))`, opacity: 0 }],
      { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
  }
  setTimeout(() => box.parentNode && box.parentNode.removeChild(box), 1300);
}
/* ---- gold sparkles when something goes in the cart ---- */
function initXmasSparkle() {
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-add]');
    if (!b || xOff() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = b.getBoundingClientRect();
    xPuff(r.left + r.width / 2, r.top + r.height / 2, 22, ['#ffd58a', '#fff2cf', '#ff5a4e', '#56d68f', '#ffffff']);
  }, true);
}

function initChristmasMotion() {
  const toggle = $('.christmas-motion');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false, ready = false;
  try { paused = localStorage.getItem('pf_christmas_paused') === '1'; } catch {}
  function update() {
    const off = paused || preference.matches;
    document.documentElement.classList.toggle('christmas-paused', off);
    toggle.hidden = preference.matches;
    toggle.title = paused ? 'Play Christmas animations' : 'Pause Christmas animations';
    toggle.setAttribute('aria-label', toggle.title);
    if (!ready) return;
    xToysSync();
    if (off) { if (xSnow) xSnow.then(c => c && c.pause()); }
    else initSnow().then(c => c && c.play());
  }
  toggle.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('pf_christmas_paused', paused ? '1' : '0'); } catch {}
    update();
  });
  preference.addEventListener('change', update);
  initLights();
  initXmasMusic();
  initMusicAway();
  initXmasSparkle();
  initSleighTap();
  update();
  const start = () => setTimeout(() => { ready = true; update(); initXmasToys(); }, 400);
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
}
function initChrome() {
  initChristmasMotion();
  $('#cartbtn').addEventListener('click', () => { Sound.tick(); openDrawer(); });
  $('#menubtn').addEventListener('click', () => { Sound.tick(); backdropInert(true); lastFocus = document.activeElement; $('#menu').classList.add('is-open'); document.body.style.overflow = 'hidden'; });
  $('#searchbtn').addEventListener('click', () => { Sound.tick(); openSearch(); });
  const mb = $('#megabtn'), mega = $('#mega');
  const pb = $('#postersbtn'), megaposters = $('#megaposters');
  let tMega, tPosters;

  const openMega = () => {
    if (megaposters) megaposters.classList.remove('is-open');
    if (pb) pb.setAttribute('aria-expanded', 'false');
    if (!mb || !mega) return;
    const r = mb.getBoundingClientRect();
    const w = mega.offsetWidth || 432;
    const left = Math.max(16, Math.min(window.innerWidth - w - 16, r.left + r.width / 2 - w / 2));
    mega.style.left = `${left}px`;
    mega.classList.add('is-open'); mb.setAttribute('aria-expanded', 'true');
  };
  const shutMega = () => {
    if (mega) mega.classList.remove('is-open');
    if (mb) mb.setAttribute('aria-expanded', 'false');
  };

  const openPosters = () => {
    if (mega) mega.classList.remove('is-open');
    if (mb) mb.setAttribute('aria-expanded', 'false');
    if (!megaposters || !pb) return;
    const r = pb.getBoundingClientRect();
    const w = megaposters.offsetWidth || 300;
    const left = Math.max(16, Math.min(window.innerWidth - w - 16, r.left + r.width / 2 - w / 2));
    megaposters.style.left = `${left}px`;
    megaposters.classList.add('is-open'); pb.setAttribute('aria-expanded', 'true');
  };
  const shutPosters = () => {
    if (megaposters) megaposters.classList.remove('is-open');
    if (pb) pb.setAttribute('aria-expanded', 'false');
  };

  if (mb && mega) {
    mb.addEventListener('click', () => mega.classList.contains('is-open') ? shutMega() : openMega());
    mb.addEventListener('pointerenter', () => { clearTimeout(tMega); clearTimeout(tPosters); shutPosters(); tMega = setTimeout(openMega, 100); });
    [mb, mega].forEach(el => el.addEventListener('pointerleave', () => { clearTimeout(tMega); tMega = setTimeout(shutMega, 240); }));
    mega.addEventListener('pointerenter', () => clearTimeout(tMega));
    mega.addEventListener('click', e => { if (e.target.closest('a')) shutMega(); });
  }

  if (pb && megaposters) {
    pb.addEventListener('pointerenter', () => { clearTimeout(tMega); clearTimeout(tPosters); shutMega(); tPosters = setTimeout(openPosters, 100); });
    [pb, megaposters].forEach(el => el.addEventListener('pointerleave', () => { clearTimeout(tPosters); tPosters = setTimeout(shutPosters, 240); }));
    megaposters.addEventListener('pointerenter', () => clearTimeout(tPosters));
    megaposters.addEventListener('click', e => { if (e.target.closest('a')) shutPosters(); });
    pb.addEventListener('click', () => shutPosters());
  }
  window.addEventListener('scroll', () => { shutMega(); shutPosters(); }, { passive: true });
  document.addEventListener('click', e => {
    if (mega && mega.classList.contains('is-open') && !e.target.closest('#mega') && !e.target.closest('#megabtn')) shutMega();
    if (megaposters && megaposters.classList.contains('is-open') && !e.target.closest('#megaposters') && !e.target.closest('#postersbtn')) shutPosters();
  });
  $('#menu').addEventListener('click', e => { if (e.target.closest('a')) closeAll(); });
  const si = $('#searchinput');
  si.addEventListener('input', () => { $('#searchres').innerHTML = searchResults(si.value); bindEffects($('#searchres')); });
  $('#search').addEventListener('click', e => { if (e.target.closest('a')) closeAll(); });
}

/* The WebGL record (three.js, ~170 KB over the wire) is only ever drawn on screens 768px and up.
   It used to be part of every page load and the whole site waited for it; phones never used it.
   Now it is fetched on larger screens with a real GPU only, and only the home page waits for it. */
function load3d() {
  if (window.mountVinyl) return Promise.resolve(true);            // single-file builds ship it inline
  if (!window.__VINYL3D_URL__ || isPhone() || !fastGL()) return Promise.resolve(false);
  if (!window.__gl3d) window.__gl3d = import(window.__VINYL3D_URL__).then(() => true, () => false);
  return window.__gl3d;
}
const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);

function pfStart() {
  // the realistic pressing (rendered once from the 3D record, brand/disc.webp) under every CSS record
  if (window.__PHOTOS__ && window.__PHOTOS__.disc) document.documentElement.style.setProperty('--disc-img', `url(${window.__PHOTOS__.disc})`);
  document.body.insertAdjacentHTML('afterbegin', chromeHTML());
  const main = document.createElement('main');
  main.id = 'main'; main.setAttribute('tabindex', '-1');
  document.body.appendChild(main);
  document.body.insertAdjacentHTML('beforeend', footerHTML());
  initChrome(); initGrain(); initCursor(); initScroll(); grooveField(); initSound(); initGrounds();
  syncCart();
  cleanHomeUrl();

  // back from a finished order (the Shopify thank-you page can link to /?order=done): empty the crate
  const q = new URLSearchParams(location.search);
  if (q.get('order') === 'done') {
    cart = []; saveCart(); syncCart();
    q.delete('order');
    try { history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q.toString() : '') + location.hash); } catch (e) {}
    setTimeout(() => toast('Order placed. Thank you.'), 600);
  }

  const home = isHome();
  const gl = load3d();
  const first = () => {
    const seoEl = document.getElementById('pf-seo');
    if (seoEl) seoEl.remove();
    render();
    bindEffects(document);
    if (q.get('openmenu') === '1') {
      const m = $('#menu');
      if (m) {
        m.style.transition = 'none';
        m.classList.add('is-open');
        m.querySelectorAll('a').forEach(a => { a.style.opacity = '1'; a.style.transform = 'none'; });
      }
    }
    if (q.get('brief') === '1') document.documentElement.setAttribute('data-confirm-mode', '');
    console.log('[PastForward] catalogue:', COUNTS, '| unresolved sources:', CAT.unresolved.length);
    // trackers start once the first screen is drawn (context-safe invocation preserving window receiver)
    const later = (fn, opt) => {
      if (typeof window.requestIdleCallback === 'function') {
        try { return window.requestIdleCallback(fn, opt); } catch (e) {}
      }
      return setTimeout(fn, 400);
    };
    later(() => {
      try { if (window.__pfPixel) window.__pfPixel(); } catch (e) {}
      try { if (window.__pfClarity) window.__pfClarity(); } catch (e) {}
    }, { timeout: 1500 });
  };
  // the page is ready to be seen once it has rendered and its type has arrived (capped, never a hang)
  // type is preloaded and swaps in; a phone on a slow line should not sit behind the curtain waiting for it
  const fonts = document.fonts && document.fonts.ready ? within(document.fonts.ready, isPhone() ? 350 : 1200) : Promise.resolve();
  const rendered = (home && !isPhone() ? within(gl, 3500) : Promise.resolve()).then(first);
  initPre(Promise.all([rendered, fonts]));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pfStart);
else pfStart();
