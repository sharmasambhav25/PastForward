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
  santa:  'https://assets-v2.lottiefiles.com/a/3074fcce-1175-11ee-911c-cb732b2ddd5e/w11IZXdm4f.lottie',
};
const XT = { on: false, sleigh: null, santa: null, gift: null, timer: 0, flying: null, drift: null };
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
    const make = (sel, src, o = {}) => {
      const c = $(sel);
      return c ? new DotLottie({ canvas: c, src, autoplay: false, loop: true, renderConfig: { autoResize: true }, ...o }) : null;
    };
    XT.sleigh = make('.xsleigh canvas', XLOTTIE.sleigh);
    XT.santa = make('.xsanta canvas', XLOTTIE.santa);
    XT.gift = make('.xgift canvas', XLOTTIE.gift, { loop: false });
    if (XT.santa) XT.santa.addEventListener('load', () => { $('.xsanta').classList.add('is-on'); xToysSync(); initSantaFall(); });
    if (XT.gift) XT.gift.addEventListener('load', () => { XT.gift.setFrame(0); $('.xgift').classList.add('is-on'); });
    initGift();
    XT.timer = setTimeout(flySleigh, 2500);
  });
}
/* the sleigh crosses the top of the screen, rising a little, every half minute */
function flySleigh() {
  clearTimeout(XT.timer);
  XT.timer = setTimeout(flySleigh, 30000);
  const el = $('.xsleigh');
  if (!el || !XT.sleigh || xOff() || document.hidden || XT.flying) return;
  const w = el.offsetWidth, phone = innerWidth < 700;
  el.classList.add('is-on');
  XT.sleigh.play();
  XT.flying = el.animate([
    { transform: `translate3d(${-w}px, 40px, 0)` },
    { transform: `translate3d(${innerWidth * .5 - w / 2}px, 4px, 0)`, offset: .5 },
    { transform: `translate3d(${innerWidth + 20}px, -26px, 0)` },
  ], { duration: phone ? 7500 : 12000, easing: 'linear' });
  XT.flying.onfinish = XT.flying.oncancel = () => { el.classList.remove('is-on'); XT.sleigh.pause(); XT.flying = null; };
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
  const cap = x => MAX * Math.pow(Math.max(0, 1 - x / Math.min(W, 280)), 1.35) + 3;  // the resting shape: deepest in the corner
  function size() {
    const w = Math.round(cv.clientWidth), hh = Math.round(cv.clientHeight);
    if (!w || (w === W && hh === H)) return;
    const old = h, oldW = W;
    W = w; H = hh; MAX = Math.round(H * .5);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    h = new Float32Array(W);
    budget = 0; for (let x = 0; x < W; x++) budget += cap(x);
    for (let x = 0; x < W; x++) h[x] = oldW ? old[Math.min(oldW - 1, Math.round(x * oldW / W))] : cap(x) * .5;
  }
  size();
  addEventListener('resize', () => requestAnimationFrame(size));
  const flakes = [], puffs = [];
  let raf = 0, lastT = 0;
  const total = () => { let s = 0; for (let i = 0; i < W; i++) s += h[i]; return s; };
  const spawn = () => {
    const corner = Math.min(W, 280);
    const x = Math.random() < .8 ? Math.pow(Math.random(), 1.4) * corner : Math.random() * W;
    flakes.push({ x, y: -4, v: 18 + Math.random() * 22, r: .9 + Math.random() * 1.5, ph: Math.random() * 6 });
  };
  function land(x) {
    if (total() > budget) return;                                              // full: the drift stops growing
    const c = Math.round(x);
    for (let i = -6; i <= 6; i++) {
      const j = c + i; if (j < 0 || j >= W) continue;
      h[j] = Math.min(XTILT.on ? MAX : Math.max(cap(j), h[j]), h[j] + 1.6 * Math.exp(-(i * i) / 12));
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
    if (flakes.length < 40 && Math.random() < .7) spawn();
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
    flow(dt); settle(); draw();
  }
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

/* ---------- Christmas music, the opening scene, Santa's fall, sparkles ----------
   Music: "Jingle Bells (Calm)" by Kevin MacLeod (incompetech.com), CC BY 3.0, streamed from
   Wikimedia Commons and played through a faint record crackle, as if off a turntable.
   Browsers only let sound start from a tap, so the opening scene asks for one ("Drop the needle").
   Photo: Courtney Spittle on Unsplash (Unsplash License). */
const XMUSIC_SRC = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4f/Jingle_Bells_(Calm)_(Kevin_MacLeod)_(ISRC_USUAN1100188).oga/Jingle_Bells_(Calm)_(Kevin_MacLeod)_(ISRC_USUAN1100188).oga.mp3';
const XINTRO_IMG = 'https://images.unsplash.com/photo-1715220288864-878d9232a192?auto=format&fit=crop&q=78';
const XM = { a: null, ctx: null, gain: null, crackle: null, on: false };

function xAudioCtx() {
  if (!XM.ctx) { try { XM.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { XM.ctx = null; } }
  if (XM.ctx && XM.ctx.state === 'suspended') XM.ctx.resume().catch(() => {});
  return XM.ctx;
}
/* surface noise: a low hiss with sparse pops, looped quietly under the song */
function xCrackleBuffer(ctx) {
  const rate = ctx.sampleRate, buf = ctx.createBuffer(1, rate * 3, rate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    d[i] = (Math.random() * 2 - 1) * .012;
    if (Math.random() < .00045) { const amp = .25 + Math.random() * .6, len = 8 + Math.random() * 40; for (let k = 0; k < len && i + k < d.length; k++) d[i + k] += (Math.random() * 2 - 1) * amp * (1 - k / len); }
  }
  return buf;
}
function xMusicUI() {
  const b = $('.christmas-music');
  if (!b) return;
  b.classList.toggle('is-on', XM.on);
  b.setAttribute('aria-pressed', String(XM.on));
  b.title = XM.on ? 'Stop the Christmas music' : 'Play Christmas music';
  b.setAttribute('aria-label', b.title);
}
function xMusicPlay() {
  if (!XM.a) {
    XM.a = new Audio();
    XM.a.crossOrigin = 'anonymous';
    XM.a.preload = 'auto';
    XM.a.src = XMUSIC_SRC;
    XM.a.addEventListener('ended', () => xMusicStop(true));
    const ctx = xAudioCtx();
    if (ctx) {
      try {
        const src = ctx.createMediaElementSource(XM.a);
        const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 9500;
        XM.gain = ctx.createGain(); XM.gain.gain.value = 0;
        src.connect(warm); warm.connect(XM.gain); XM.gain.connect(ctx.destination);
      } catch { XM.gain = null; }
    }
  }
  const ctx = xAudioCtx();
  if (ctx && XM.gain) {
    const n = ctx.createBufferSource(); n.buffer = xCrackleBuffer(ctx); n.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const g = ctx.createGain(); g.gain.value = 0;
    n.connect(hp); hp.connect(g); g.connect(ctx.destination); n.start();
    const t = ctx.currentTime;
    g.gain.linearRampToValueAtTime(.5, t + .15);              // the needle lands, crackle first
    XM.gain.gain.cancelScheduledValues(t); XM.gain.gain.setValueAtTime(0, t);
    XM.gain.gain.linearRampToValueAtTime(.62, t + 2.2);
    XM.crackle = { n, g };
  } else XM.a.volume = .55;
  XM.a.play().catch(() => { XM.on = false; xMusicUI(); });
  XM.on = true; xMusicUI();
  try { sessionStorage.setItem('pf_xmusic', 'on'); } catch {}
}
function xMusicStop(ended) {
  XM.on = false; xMusicUI();
  if (!ended) try { sessionStorage.setItem('pf_xmusic', 'off'); } catch {}
  const ctx = XM.ctx, c = XM.crackle;
  XM.crackle = null;
  if (ctx && XM.gain) {
    const t = ctx.currentTime;
    XM.gain.gain.cancelScheduledValues(t); XM.gain.gain.setValueAtTime(XM.gain.gain.value, t); XM.gain.gain.linearRampToValueAtTime(0, t + .6);
    if (c) { c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + .6); setTimeout(() => { try { c.n.stop(); } catch {} }, 700); }
    setTimeout(() => { if (!XM.on && XM.a) { XM.a.pause(); if (ended) XM.a.currentTime = 0; } }, 650);
  } else if (XM.a) XM.a.pause();
}
function initXmasMusic() {
  const b = $('.christmas-music');
  if (!b) return;
  b.hidden = false;
  b.addEventListener('click', () => { xMotionPerm(); XM.on ? xMusicStop() : xMusicPlay(); });
  xMusicUI();
}

/* ---- the opening scene: home, once per visit, while the sale is on ---- */
function xIntro(ready, done) {
  const el = document.createElement('div');
  el.id = 'xintro';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Merry Christmas from PastForward');
  let price = '';
  try { if (MRP.vinyl > FMT.vinyl.price) price = `Every vinyl <b>${money(FMT.vinyl.price)}</b> <s>${money(MRP.vinyl)}</s>`; } catch {}
  const w = Math.min(2000, Math.round(Math.max(innerWidth, innerHeight * .67) * Math.min(devicePixelRatio || 1, 2)));
  el.innerHTML = `
    <div class="xintro__blur" aria-hidden="true" style="background-image:url('${XINTRO_IMG}&w=400')"></div>
    <div class="xintro__photo"><img src="${XINTRO_IMG}&w=${w}" alt="" decoding="async" fetchpriority="high"></div>
    <div class="xintro__bokeh" aria-hidden="true">${'<i></i>'.repeat(9)}</div>
    <canvas class="xintro__snow" aria-hidden="true"></canvas>
    <div class="xintro__in">
      <img class="xintro__mark" src="${window.__WORDMARK__}" alt="PastForward">
      <p class="xintro__script">Merry Christmas</p>
      <p class="xintro__sale"><span>The Christmas Record Sale</span>${price ? `<span class="xintro__price">${price}</span>` : ''}</p>
      <div class="xintro__load" aria-hidden="true"><span></span></div>
      <div class="xintro__go">
        <button class="xintro__play" type="button"><i aria-hidden="true"></i>Drop the needle</button>
        <button class="xintro__quiet" type="button">Enter without sound</button>
      </div>
    </div>
    <p class="xintro__credit">Photo: Courtney Spittle, Unsplash · Music: Jingle Bells (Calm), Kevin MacLeod, CC BY 3.0</p>`;
  document.body.appendChild(el);
  done();                                                    // the black boot curtain goes; this scene takes over
  document.documentElement.classList.add('xintro-open');
  const img = $('.xintro__photo img', el);
  const shown = () => el.classList.add('is-photo');
  if (img.complete && img.naturalWidth) shown(); else { img.onload = shown; img.onerror = shown; }
  setTimeout(shown, 2500);
  const snowStop = xIntroSnow($('.xintro__snow', el));
  const bar = $('.xintro__load span', el);
  const t0 = performance.now();
  let isReady = false;
  const onReady = () => { isReady = true; };
  Promise.resolve(ready).then(onReady, onReady);
  (function load(t) {
    const age = t - t0;
    if (age > 3500) isReady = true;
    bar.style.transform = `scaleX(${isReady ? 1 : .9 * (1 - Math.exp(-age / 900))})`;
    if (isReady && age > 1300) { el.classList.add('is-ready'); setTimeout(() => $('.xintro__play', el).focus({ preventScroll: true }), 400); return; }
    requestAnimationFrame(load);
  })(t0);
  const leave = music => {
    if (el.classList.contains('is-out')) return;
    xMotionPerm();
    if (music) xMusicPlay();
    el.classList.add('is-out', music ? 'is-needle' : 'is-quiet');
    document.documentElement.classList.remove('xintro-open');
    setTimeout(() => { snowStop(); el.parentNode && el.parentNode.removeChild(el); }, 1100);
  };
  $('.xintro__play', el).addEventListener('click', () => leave(true));
  $('.xintro__quiet', el).addEventListener('click', () => leave(false));
  el.addEventListener('keydown', e => { if (e.key === 'Escape') leave(false); });
}
function xIntroSnow(cv) {
  const ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
  let W, H, raf = 0;
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size();
  const N = innerWidth < 700 ? 60 : 120;
  const f = Array.from({ length: N }, () => ({ x: Math.random() * W, y: Math.random() * H, z: .3 + Math.random() * .7, ph: Math.random() * 6 }));
  (function tick(t) {
    raf = requestAnimationFrame(tick);
    ctx.clearRect(0, 0, W, H);
    for (const p of f) {
      p.y += .35 + p.z * 1.1; p.x += Math.sin(t / 1300 + p.ph) * .35 * p.z;
      if (p.y > H + 4) { p.y = -4; p.x = Math.random() * W; }
      ctx.globalAlpha = .25 + p.z * .6;
      ctx.beginPath(); ctx.arc(p.x, p.y, .6 + p.z * 2.1, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
    }
  })(0);
  addEventListener('resize', size);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
}

/* ---- tap Santa and he falls off the string, lands head first in the snow, and is lowered back ---- */
function xFallSound(kind) {
  if (!XM.on && !(typeof Sound !== 'undefined' && Sound.enabled)) return;
  const ctx = xAudioCtx(); if (!ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.connect(g); g.connect(ctx.destination);
  if (kind === 'whistle') {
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
function initSantaFall() {
  const s = $('.xsanta');
  if (!s || s.dataset.fall) return;
  s.dataset.fall = '1';
  let busy = false;
  s.addEventListener('click', e => {
    e.stopPropagation();
    if (busy || xOff()) return;
    busy = true;
    const r = s.getBoundingClientRect();
    const drop = innerHeight - r.bottom + r.height * .22;
    const dir = r.left + r.width / 2 > innerWidth / 2 ? -1 : 1, dx = dir * Math.min(70, innerWidth * .08);
    $$('.xlights--hdr .xbulb').forEach(b => {
      const br = b.getBoundingClientRect();
      if (Math.abs(br.left - (r.left + r.width / 2)) < 260 && !b.classList.contains('is-swing')) {
        b.classList.add('is-swing');
        b.addEventListener('animationend', () => b.classList.remove('is-swing'), { once: true });
      }
    });
    xFallSound('whistle');
    const fall = s.animate([
      { transform: 'translate(0,0) rotate(0deg)' },
      { transform: `translate(${-dx * .15}px,-18px) rotate(${-dir * 10}deg)`, offset: .14, easing: 'cubic-bezier(.5,0,1,.5)' },
      { transform: `translate(${dx}px,${drop}px) rotate(${dir * 170}deg)`, offset: .82, easing: 'ease-out' },
      { transform: `translate(${dx}px,${drop - 22}px) rotate(${dir * 178}deg)`, offset: .9, easing: 'ease-in' },
      { transform: `translate(${dx}px,${drop}px) rotate(${dir * 180}deg)` },
    ], { duration: 1500, fill: 'forwards' });
    setTimeout(() => {
      xFallSound('thud');
      const lx = r.left + r.width / 2 + dx;
      xPuff(lx, innerHeight - 10, 26);
    }, 1230);
    fall.onfinish = () => {
      const out = s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 1500, fill: 'forwards' });
      out.onfinish = () => {
        fall.cancel(); out.cancel();
        const back = s.animate([
          { transform: 'translateY(-130%)', opacity: 1 },
          { transform: 'translateY(8%)', offset: .7 },
          { transform: 'translateY(-3%)', offset: .85 },
          { transform: 'translateY(0)' },
        ], { duration: 1300, delay: 1600, easing: 'ease-out', fill: 'backwards' });
        back.onfinish = () => { busy = false; };
      };
    };
  });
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
  initXmasSparkle();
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
