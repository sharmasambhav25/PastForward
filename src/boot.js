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
  const start = () => setTimeout(() => { ready = true; update(); }, 400);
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
