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
    if (XT.santa) XT.santa.addEventListener('load', () => { $('.xsanta').classList.add('is-on'); xToysSync(); });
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
  btn.addEventListener('click', () => card.hidden ? open() : close());
  $('.xpick__x', card).addEventListener('click', close);
  $('.xpick__again', card).addEventListener('click', () => { pick(); if (XT.gift && !xOff()) { XT.gift.setFrame(0); XT.gift.play(); } });
  $('.xpick__add', card).addEventListener('click', () => setTimeout(close, 300));
  $('.xpick__see', card).addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !card.hidden) close(); });
}

/* ---- the snowdrift: flakes fall into the corner and pile up; a cursor ploughs through it ---- */
function initDrift() {
  const cv = $('.xdrift');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = 280, H = 190, MAX = 96, dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
  const cap = x => MAX * Math.pow(1 - x / W, 1.35) + 3;                        // deepest in the corner
  const h = Float32Array.from({ length: W }, (_, x) => cap(x) * .5);
  const flakes = [], puffs = [];
  let raf = 0, lastT = 0;
  const spawn = () => flakes.push({ x: Math.random() * W * .95, y: -4, v: 18 + Math.random() * 22, r: .9 + Math.random() * 1.5, ph: Math.random() * 6 });
  function land(x) {
    const c = Math.round(x);
    for (let i = -6; i <= 6; i++) {
      const j = c + i; if (j < 0 || j >= W) continue;
      h[j] = Math.min(cap(j), h[j] + 1.6 * Math.exp(-(i * i) / 12));
    }
  }
  function settle() {                                                          // snow slides off steep steps
    for (let i = 0; i < W - 1; i++) {
      const d = h[i] - h[i + 1];
      if (Math.abs(d) > 1.6) { const m = d * .25; h[i] -= m; h[i + 1] += m; }
    }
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
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x < W; x += 2) ctx.lineTo(x, H - h[x]);
    ctx.lineTo(W, H); ctx.closePath();
    const top = H - MAX - 4;
    const g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#eef2fa'); g.addColorStop(1, '#c9d3e6');
    ctx.save(); ctx.shadowColor = 'rgba(180,200,255,.35)'; ctx.shadowBlur = 14; ctx.fillStyle = g; ctx.fill(); ctx.restore();
    ctx.beginPath();                                                           // a lit crust along the top
    for (let x = 0; x < W; x += 2) x ? ctx.lineTo(x, H - h[x] + .6) : ctx.moveTo(x, H - h[x] + .6);
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (const f of flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }
    for (const p of puffs) { ctx.globalAlpha = Math.max(0, p.life); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function tick(t) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(.05, (t - (lastT || t)) / 1000); lastT = t;
    if (xOff() || document.hidden) return;
    if (flakes.length < 40 && Math.random() < .7) spawn();
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.y += f.v * dt; f.x += Math.sin(t / 700 + f.ph) * 8 * dt;
      const c = Math.max(0, Math.min(W - 1, Math.round(f.x)));
      if (f.y >= H - h[c]) { land(f.x); flakes.splice(i, 1); }
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.vy += 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.2;
      if (p.life <= 0 || p.y > H) puffs.splice(i, 1);
    }
    settle(); draw();
  }
  const local = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r]; };
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const [x, y, r] = local(e);
    if (x >= 0 && x <= r.width && y >= 0 && y <= r.height) plough(x, y, 1);
  }, { passive: true });
  document.addEventListener('pointerdown', e => {
    const [x, y, r] = local(e);
    if (x >= 0 && x <= r.width && y >= r.height - 90 && y <= r.height) plough(x, y, 3);
  }, { passive: true });
  XT.drift = { stop: () => cancelAnimationFrame(raf) };
  draw(); raf = requestAnimationFrame(tick);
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
