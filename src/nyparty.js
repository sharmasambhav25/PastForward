/* ============================== NEW YEAR, ACROSS THE SITE ==============================
   What the fireworks (src/nysky.js) are for, page by page. All of it ends with the season (nyOn).
   - The sky: a band on the home page and above the footer elsewhere. Every firework is a record on sale, its
     cover drawn in sparks; tap anywhere to set one off, and the line below says which it was.
   - Small moments: a sparkler round a record when its page opens or the needle lands, a burst when a bundle comes on.
   - Midnight in India: a show over whatever page is open.
   - Ornaments that hang from the header on the shop pages. */
const nyStill = () => RM() || !fastGL();
const nyPages = seg => nyOn() && !!nyPic('city') && !!seg[0] && !['cart', 'make-your-wall', 'search', 'contact', 'policies', '404'].includes(seg[0]);
function nySkyHTML(home) {
  if (!nyPic('city')) return '';
  const left = Math.max(0, NY_AT - Date.now()), d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24, say = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const head = home ? 'Every firework is a record' : nyIn() ? 'Happy New Year' : esc(NY.year) + ' is ' + (d ? say(d, 'day') + (h ? ' and ' + say(h, 'hour') : '') : h ? say(h, 'hour') : 'minutes') + ' away';
  return `<section class="nysky${home ? ' nysky--home' : ''}" data-section="THE SKY" aria-label="New Year fireworks">
    <div class="nysky__city"><img src="${nyPic(isPhone() ? 'city-p' : 'city')}" alt="A skyline of speakers, amplifiers and records at night" loading="lazy" decoding="async"></div>
    <canvas class="nysky__gl" aria-hidden="true"></canvas>
    <div class="nysky__say"><h2 class="secrow__h">${head}</h2><p class="nysky__hint">${home ? 'Tap the sky and see which one goes up.' : 'Tap the sky. Every firework is a record.'}</p></div>
    <p class="nysky__cap" hidden></p>
  </section>`;
}
/* a cover's strongest colour, so the light it throws on the city is its own */
const nyTint = (() => { const seen = new Map(); return src => { if (!seen.has(src)) seen.set(src, new Promise(ok => { const i = new Image(); i.onload = () => { try { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 12; x.drawImage(i, 0, 0, 12, 12); const d = x.getImageData(0, 0, 12, 12).data; let best = [1, .7, .3], top = -1, sum = 0;
  for (let k = 0; k < d.length; k += 4) { const a = [d[k] / 255, d[k + 1] / 255, d[k + 2] / 255], m = Math.max(...a), s = m ? (m - Math.min(...a)) / m : 0, w = s * m; sum += m; if (w > top) { top = w; best = a.map(v => v / (m || 1)); } } const hue = top < .12 ? [1, .88, .72] : best; hue.lum = sum / (d.length / 4); ok(hue); } catch (e) { ok([1, .7, .3]); } }; i.onerror = () => ok([1, .7, .3]); i.src = src; })); return seen.get(src); }; })();
function mountSky() {
  const root = $('.nysky'); if (!root) return;
  const cv = $('.nysky__gl', root), box = $('.nysky__city', root), img = $('img', box), cap = $('.nysky__cap', root), still = nyStill();
  let sky = null, alive = true, seen = false, next = .4, turn = 0, tapped = 0;
  const pool = withVinyl.filter(p => !p.accessory).sort(() => Math.random() - .5), cover = p => imgSrc(variant(p, 'vinyl').image);
  const rec = (x, y, k = {}, tries = 0) => { const p = pool[turn++ % pool.length], src = cover(p); nyTint(src).then(c => { if (!alive || !sky) return; if (c.lum < .34 && tries < 8) { rec(x, y, k, tries + 1); return; } /* too dark a cover to draw in light */ const [W, H] = sky.size, size = k.size || (W < 700 ? W * .33 : Math.min(H * .30, 210)); sky.launch('record', x, y, { art: src, one: c, two: c.map(v => v * .75), glow: c, size, ...k });
    if (k.name) setTimeout(() => { if (!alive) return; cap.hidden = false; cap.innerHTML = `<a href="/product/${p.slug}?format=vinyl"><b>${esc(albumText(p))}</b> ${esc(p.artist)}<span class="num">${money(variant(p, 'vinyl').price)}</span></a>`; if (!RM()) cap.animate([{ opacity: 0, transform: 'translate(-50%,8px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' }); }, still ? 0 : 1050); }); };
  const R = (a, b) => a + Math.random() * (b - a);
  function auto(clock) {                                              // one at a time, unhurried: a few good ones, not a barrage
    if (clock < next || clock < tapped) return; const [W, H, sea] = sky.size, m = W < 700, top = m ? 150 : 90, x = R(.2, .8) * W, y = R(top + (m ? 40 : 60), Math.max(top + 60, sea * .52)), n = turn + Math.floor(clock);
    if (n % 3 === 0) sky.launch('willow', x, y, { size: m ? W * .30 : 190 }); else if (n % 3 === 1) sky.launch('peony', x, y, { size: m ? W * .24 : 150, one: [1, .90, .74], two: Math.random() < .5 ? [1, .16, .12] : [1, .60, .20] }); else rec(x, y, { name: true });
    turn += n % 3 === 2 ? 0 : 1; next = clock + R(1.5, 2.7);
  }
  function wake() {
    if (sky || !alive) return; sky = nySky(cv, { city: img.currentSrc || img.src, rim: nyPic('city-rim'), cityBox: box, shore: .703, tick: still ? null : auto }); if (!sky) { root.classList.add('is-plain'); return; }
    sky.fit(); if (still) { root.classList.add('is-calm'); const [W, , sea] = sky.size; sky.still([['willow', W * .30, sea * .36, 1.5], ['peony', W * .74, sea * .42, .9]]); } else if (seen) sky.start();
  }
  const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); if (img.complete && img.naturalWidth) wake(); else { img.loading = 'eager'; img.addEventListener('load', wake, { once: true }); } } }, { rootMargin: '300px' }); near.observe(root);
  const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (!sky || still) return; if (seen) sky.start(); else sky.stop(); }, { threshold: .05 }); io.observe(root);
  root.addEventListener('click', e => { if (e.target.closest('a,button') || !sky || still) return; const r = cv.getBoundingClientRect(), [, , sea] = sky.size; tapped = 1e9; clearTimeout(root.__t); root.__t = setTimeout(() => { tapped = 0; next = 0; }, 3600); rec(e.clientX - r.left, Math.min(e.clientY - r.top, sea * .74), { name: true, rise: .7 }); Track.mark('SkyTap'); });
  const ro = new ResizeObserver(() => { if (sky) sky.fit(); }); ro.observe(root);
  onUnmount(() => { alive = false; near.disconnect(); io.disconnect(); ro.disconnect(); clearTimeout(root.__t); if (sky) sky.end(); });
}

/* ---- one sheet of glass over the whole page for the small moments; made the first time it's needed, asleep between them ---- */
const nyGlassSheet = (() => {
  let cv = null, sky = null, no = false;
  return () => { if (no || !nyOn() || nyStill() || document.hidden) return null; if (!sky) { cv = document.createElement('canvas'); cv.className = 'ny__over'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); sky = nySky(cv, { once: true, done: () => { cv.style.display = 'none'; } }); if (!sky) { no = true; cv.remove(); return null; } addEventListener('resize', () => sky.fit(), { passive: true }); } cv.style.display = 'block'; sky.fit(); return sky; };
})();
function nyPop(el, k = {}) { const r = el && el.getBoundingClientRect(); if (!r || !r.width || r.bottom < 0 || r.top > innerHeight) return; const s = nyGlassSheet(); if (s) s.launch('pop', r.left + r.width * (k.at || .5), r.top + r.height / 2, { rise: 0, size: k.size || 80, one: k.one, two: k.two }); }
/* a sparkler taken once round a record */
function nyRing(el, k = {}) { const r = el && el.getBoundingClientRect(); if (!r || !r.width || r.bottom < 40 || r.top > innerHeight - 40) return; const s = nyGlassSheet(); if (s) s.launch('wheel', r.left + r.width / 2, r.top + r.height / 2, { rise: 0, size: r.width / 2 * (k.fit || 1), life: k.life || 2.1, el, wait: k.wait || 0 }); }
function mountRing(seg) {
  if (!nyOn() || seg[0] !== 'product' || nyStill()) return; let live = true; onUnmount(() => { live = false; });
  const go = () => { if (!live) return; const disc = $('#stagemedia .record') || $('#stagemedia canvas'); if (disc) nyRing(disc, { fit: disc.matches('.record') ? 1 : .94 }); };
  setTimeout(go, document.body.classList.contains('is-ready') || performance.now() > 5000 ? 650 : 1500);
}
/* the bundle price has just come on: say so once, where it says so */
let nyBundle = null;
function nyBundleWatch() {
  if (!nyOn()) return; const m = cartMaths(), id = m.bundle ? m.bundle.id || m.bundle.name : ''; const was = nyBundle; nyBundle = id; if (was === null || !id || id === was) return;
  let n = 0; const look = () => { const row = $('#drawer.is-open .bundle-row') || (parseHash().path === '/cart' && $('#main .bundle-row')); if (row && row.offsetWidth && !$('.sweep:not([hidden])')) { setTimeout(() => { const now = $('#drawer.is-open .bundle-row') || $('#main .bundle-row'); if (now) { now.classList.add('is-new'); nyPop(now, { at: .86, size: 110, two: [1, .16, .12] }); nyPop(now, { at: .2, size: 70 }); } }, 420); return; } if (n++ < 30) setTimeout(look, 250); }; look();
}
/* the wish itself: over the page, in the way of nothing */
function nyWish() { if ($('.ny') && scrollY < innerHeight * .6) return; const w = document.createElement('p'); w.className = 'ny__wish'; w.setAttribute('role', 'status'); w.textContent = 'Happy New Year'; document.body.appendChild(w); setTimeout(() => w.remove(), 6000); }
/* midnight, wherever they are */
function nyShow(n = 11) {
  const s = nyGlassSheet(); if (!s) return; const W = innerWidth, H = innerHeight, m = W < 700, pool = crateList().slice(0, 12).filter(p => variant(p, 'vinyl'));
  for (let i = 0; i < n; i++) setTimeout(() => { if (document.hidden) return; const x = (.16 + .68 * ((i * .618) % 1)) * W, y = (.16 + .34 * ((i * .377) % 1)) * H, size = m ? W * .32 : Math.min(H * .27, 240);
    if (i % 3 === 1) { const p = pool[i % pool.length], src = imgSrc(variant(p, 'vinyl').image); nyTint(src).then(c => { if (c.lum < .34) s.launch('willow', x, y, { size }); else s.launch('record', x, y, { art: src, one: c, two: c.map(v => v * .75), glow: c, size }); }); } else s.launch(i % 3 ? 'peony' : 'willow', x, y, { size: size * (i % 3 ? .8 : 1), one: [1, .9, .74], two: i % 2 ? [1, .16, .12] : [1, .6, .2] }); }, i * 780);
}
(function nyMidnight() {
  if (!nyOn() || nyIn()) return; const ms = NY_AT - Date.now(); if (ms > 2e9) return;
  setTimeout(() => { if (nyIn()) { nyShow(); nyFoil(); nyWish(); } else nyMidnight(); }, Math.min(ms + 40, 36e5));
})();

/* ornaments on threads, hung from the header */
function nyHangHTML(seg) {
  if (!nyOn() || !nyPic('h-star') || !['vinyl', 'posters', 'vinyl-by-artist', 'collections', 'artist'].includes(seg[0]) && !(SITE.landingMeta || {})['/' + seg[0]]) return '';
  // on a phone only where a photo stands under them; elsewhere they would hang over the title
  const photoTop = seg[0] === 'vinyl' || seg[0] === 'posters';
  return `<div class="nyhang${photoTop ? '' : ' nyhang--wide'}" aria-hidden="true">${[['h-star', 6, 46, 44, 5.2], ['h-ball', 15, 92, 58, 6.4], ['h-record', 26, 34, 46, 5.7], ['h-moon', 35, 74, 40, 6.9], ['h-star', 45, 26, 30, 4.8]].map(([k, r, l, w, t], i) => `<i style="right:${r}%;--l:${l}px;--w:${w}px;--t:${t}s;--d:${-i * 1.3}s"><img src="${nyPic(k)}" alt="" decoding="async"></i>`).join('')}</div>`;
}
