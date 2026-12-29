/* ============================== NEW YEAR ==============================
   Home, for a few days either side of 1 January. The switch and the dates are `newYear` in src/site.json;
   after `until` the usual hero comes back by itself.
   The year is set in mirror tiles with a real record for its nought. A mirror ball hangs beside it and its
   light goes round the wall photo: every fleck is a ray off the ball meeting a flat wall.
   At midnight in India the countdown gives way to Happy New Year and foil comes down, once a visit. */
const NY = SITE.newYear || {};
const NY_AT = Date.parse(NY.midnight), NY_END = Date.parse(NY.until);
const nyOn = () => !!NY.on && Date.now() < NY_END;
const nyIn = () => Date.now() >= NY_AT;

const nyText = () => nyIn() ? 'Happy New Year' : 'Here comes';
function nyHeroHTML() {
  const p = bySlug[NY.record] || withVinyl[0];
  const cell = (k, label) => `<span><b data-ny="${k}">00</b><small>${label}</small></span>`;
  return `<div class="ny${nyIn() ? ' is-in' : ''}">
    <span class="lockup__script ny__say">${nyText()}</span>
    <div class="ny__year" role="img" aria-label="${esc(NY.year)}"><canvas aria-hidden="true"></canvas><div class="ny__rec" aria-hidden="true">${recordHTML(p, { size: 300, eager: true, alt: '' })}</div></div>
    <div class="ny__count" role="timer" aria-label="Countdown to midnight, 31 December">${cell('d', 'days')}${cell('h', 'hours')}${cell('m', 'min')}${cell('s', 'sec')}</div>
    <span class="lockup__tag">Vinyl records for your wall</span>
  </div>`;
}
const nyRoomHTML = () => '<canvas class="ny__room" aria-hidden="true"></canvas>';

/* a record for every month of the year */
function nyMonthsHTML() {
  const rows = (NY.months || []).map(([m, slug, why]) => [m, bySlug[slug], why]).filter(([, p]) => p && variant(p, 'vinyl'));
  if (rows.length < 12) return '';
  return `
  <section class="sec ground hm hm--rail nymonths" data-section="THE YEAR AHEAD">
    <div class="wrap">${secRow('Twelve months, twelve records', '/vinyl', 'One for every page of the ' + esc(NY.year) + ' calendar')}</div>
    <div class="hrail__nav" aria-hidden="true"><button type="button" data-rail="-1" tabindex="-1">←</button><button type="button" data-rail="1" tabindex="-1">→</button></div>
    <div class="hrail" tabindex="0" aria-label="A record for every month">${rows.map(([m, p, why]) =>
      `<div class="nymonth"><p class="nymonth__t"><b>${esc(m)}</b><span>${esc(why)}</span></p>${cardHTML(p, 'vinyl')}</div>`).join('')}</div>
  </section>`;
}

function mountNewYear() {
  const root = $('.ny'), hero = $('.stage--hero'), room = $('.ny__room'); if (!root || !room) return;
  const year = $('.ny__year', root), cv = $('canvas', year), disc = $('[data-disc]', year);
  const g = cv.getContext('2d'), r = room.getContext('2d'), calm = RM(), TAU = Math.PI * 2;
  const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(2027);   // the same ball every time
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const DARK = [38, 30, 30], W3 = [250, 243, 230], TINTS = [W3, W3, W3, W3, W3, W3, [238, 203, 140], [238, 203, 140], [226, 120, 112]];
  const tone = (k, tint) => `rgb(${mix(DARK, TINTS[tint], Math.min(1, k))})`;
  let alive = true, seen = true, digits = [], W = 0, H = 0, ball = null, last = 0, clock = 0;

  /* ---- the year ---- */
  function cutDigits() {
    const dpr = Math.min(2, devicePixelRatio || 1), h = year.clientHeight, w = year.clientWidth;
    if (!h || !w) return;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const s = String(NY.year), step = Math.max(5, h / 27) * dpr;
    digits = [0, 2, 3].map(i => {
      const box = $('.ny__rec', year), gap = box.offsetLeft, dw = gap - h * .05, x = i === 0 ? 0 : box.offsetLeft + box.offsetWidth + h * .05 + (i - 2) * (dw + h * .05);
      const cut = ch => {
        const m = document.createElement('canvas'); m.width = Math.ceil(dw * dpr); m.height = cv.height;
        const c = m.getContext('2d', { willReadFrequently: true });
        c.font = '400 100px Anton, "Public Sans", sans-serif';
        const b = c.measureText(ch), bw = b.actualBoundingBoxLeft + b.actualBoundingBoxRight, bh = b.actualBoundingBoxAscent + b.actualBoundingBoxDescent;
        c.setTransform(m.width / bw, 0, 0, m.height / bh, 0, 0);
        c.fillText(ch, b.actualBoundingBoxLeft, b.actualBoundingBoxAscent);
        const px = c.getImageData(0, 0, m.width, m.height).data, tiles = [];
        for (let y = 0; y < m.height; y += step) for (let tx = 0; tx < m.width; tx += step) {
          let on = 0;
          for (let a = .1; a < 1; a += .2) for (let e = .1; e < 1; e += .2) { const X = Math.floor(tx + a * step), Y = Math.floor(y + e * step); if (X < m.width && Y < m.height && px[(Y * m.width + X) * 4 + 3] > 90) on++; }
          if (on) tiles.push({ x: tx, y, ph: rnd() * TAU, sp: .5 + rnd() * .9, base: .2 + rnd() * .42, tint: Math.floor(rnd() * TINTS.length) });
        }
        const pic = document.createElement('canvas'); pic.width = m.width; pic.height = m.height;
        return { m, tiles, pic, c: pic.getContext('2d') };
      };
      const to = cut(s[i]);
      return { x: x * dpr, to, from: i === 3 && !nyIn() ? cut(String(NY.year - 1)[3]) : null };
    });
    digits.step = step;
  }
  function paintDigit(d, t) {
    const { c, m, tiles, pic } = d, st = digits.step, sweep = ((t * .16) % 1.6 - .3) * (m.width + m.height);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#0c0909'; c.fillRect(0, 0, pic.width, pic.height);
    for (const q of tiles) {
      const glint = Math.pow(Math.max(0, Math.sin(q.ph + t * q.sp)), 12), band = Math.max(0, 1 - Math.abs(q.x + q.y - sweep) / (st * 5));
      c.fillStyle = tone(q.base + .28 * (1 - q.y / m.height) + glint * .6 + band * .4, q.tint);
      c.fillRect(q.x + .5, q.y + .5, st - 1.4, st - 1.4);
    }
    c.globalCompositeOperation = 'destination-in'; c.drawImage(m, 0, 0);
    return pic;
  }
  function paintYear(t) {
    g.clearRect(0, 0, cv.width, cv.height);
    const k = calm ? 1 : Math.max(0, Math.min(1, (t - 1.3) / .9)), roll = k < .5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2;   // last year's digit rolls up and away
    for (const d of digits) {
      if (!d.from || roll === 1) { g.drawImage(paintDigit(d.to, t), d.x, 0); continue; }
      const h = cv.height;
      g.drawImage(paintDigit(d.from, t), d.x, -roll * h * 1.06);
      g.drawImage(paintDigit(d.to, t), d.x, (1 - roll) * h * 1.06);
    }
  }

  /* ---- the ball and its light ---- */
  const spot = document.createElement('canvas'); spot.width = spot.height = 48;
  { const c = spot.getContext('2d'); c.filter = 'blur(5px)'; c.fillStyle = '#fff4df'; c.fillRect(11, 11, 26, 26); }
  const facets = [], ROWS = 17;
  for (let i = 0; i < ROWS; i++) {
    const a = -Math.PI / 2 + Math.PI * i / ROWS, b = a + Math.PI / ROWS, n = Math.max(5, Math.round(ROWS * 2 * Math.cos((a + b) / 2)));
    for (let j = 0; j < n; j++) facets.push({ a, b, l: TAU * j / n, w: TAU / n, j1: (rnd() - .5) * .5, j2: (rnd() - .5) * .5, tint: Math.floor(rnd() * TINTS.length) });
  }
  let flecks = [];
  function hang() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = hero.clientWidth; H = hero.clientHeight;
    room.width = Math.round(W * dpr); room.height = Math.round(H * dpr); r.setTransform(dpr, 0, 0, dpr, 0, 0);
    const phone = W < 700, hdr = $('#hdr'), top = hdr ? Math.max(0, hdr.offsetHeight - (hero.getBoundingClientRect().top + scrollY)) : 0;
    const R = phone ? 23 : Math.min(92, W * .062);
    ball = { x: W * (phone ? .9 : .855), y: top + (phone ? 12 : H * .13) + R, R };
    const n = phone ? 90 : 190; flecks = [];
    for (let i = 0; i < n; i++) flecks.push({ l: rnd() * TAU, a: (rnd() - .42) * 2, s: .6 + rnd() * .8, o: .3 + rnd() * .55, r: rnd() });
  }
  function paintRoom(t) {
    const { x, y, R } = ball, rot = t * .22, D = Math.max(W, H) * .3;
    r.clearRect(0, 0, W, H);
    r.globalCompositeOperation = 'lighter';
    for (const f of flecks) {
      let l = (f.l + rot) % TAU; if (l > Math.PI) l -= TAU;
      if (Math.abs(l) > 1.4) continue;                         // this ray goes into the room, not to the wall
      const far = 1 / Math.cos(l), fx = x + D * Math.tan(l), fy = y + D * Math.tan(f.a * .75) * far;
      if (fx < -40 || fx > W + 40 || fy < -40 || fy > H + 40) continue;
      const s = (W < 700 ? 15 : 24) * f.s * Math.min(2.2, far);
      r.globalAlpha = f.o * .62 / Math.sqrt(far);
      r.setTransform(room.width / W, 0, 0, room.height / H, 0, 0);
      r.translate(fx, fy); r.rotate(l * .5 + f.r * .5); r.drawImage(spot, -s * far * .5, -s * .5, s * Math.min(2.4, far), s);
    }
    r.setTransform(room.width / W, 0, 0, room.height / H, 0, 0);
    r.globalAlpha = 1; r.globalCompositeOperation = 'source-over';
    const halo = r.createRadialGradient(x, y, R * .8, x, y, R * 2.6); halo.addColorStop(0, 'rgba(255,236,205,.2)'); halo.addColorStop(1, 'rgba(255,236,205,0)');
    r.fillStyle = halo; r.fillRect(x - R * 3, y - R * 3, R * 6, R * 6);
    r.strokeStyle = 'rgba(214,204,192,.55)'; r.lineWidth = 1; r.beginPath(); r.moveTo(x, 0); r.lineTo(x, y - R); r.stroke();
    r.fillStyle = '#9b9187'; r.fillRect(x - R * .13, y - R * 1.09, R * .26, R * .13);
    r.fillStyle = '#0b0808'; r.beginPath(); r.arc(x, y, R, 0, TAU); r.fill();
    const lit = (nx, ny, nz) => {                              // two lamps in front, a red one low on the left
      const k = (lx, ly, lz, p) => Math.pow(Math.max(0, nx * lx + ny * ly + nz * lz), p);
      return .14 + .42 * k(-.5, -.62, .6, 2) + 1.1 * k(-.42, -.5, .76, 26) + .8 * k(.55, -.2, .81, 40) + .25 * k(-.7, .6, .4, 3);
    };
    for (const f of facets) {
      const l = f.l + rot * 1.6, c = l + f.w / 2, m = (f.a + f.b) / 2;
      if (Math.cos(c) < .02) continue;
      const P = (la, lo) => [x + R * Math.cos(la) * Math.sin(lo), y + R * Math.sin(la)], e = f.w * .05, v = (f.b - f.a) * .05;
      const q = [P(f.a + v, l + e), P(f.a + v, l + f.w - e), P(f.b - v, l + f.w - e), P(f.b - v, l + e)];
      r.fillStyle = tone(lit(Math.cos(m) * Math.sin(c + f.j1), Math.sin(m + f.j2), Math.cos(m) * Math.cos(c + f.j1)), f.tint);
      r.beginPath(); q.forEach(([a, b], i) => i ? r.lineTo(a, b) : r.moveTo(a, b)); r.fill();
    }
  }

  /* ---- the clock ---- */
  const cells = ['d', 'h', 'm', 's'].map(k => $(`[data-ny="${k}"]`, root));
  function tick() {
    const left = Math.max(0, Math.ceil((NY_AT - Date.now()) / 1000));
    [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60].forEach((v, i) => { const s = String(v).padStart(2, '0'); if (cells[i].textContent !== s) cells[i].textContent = s; });
    if (left) return;
    clearInterval(clock);
    if (!root.classList.contains('is-in')) { root.classList.add('is-in'); $('.ny__say', root).textContent = nyText(); for (const d of digits) d.from = null; }
    nyFoil();
  }

  const t0 = performance.now();
  const paint = now => { const t = (now - t0) / 1000; if (digits.length) paintYear(t); if (ball) paintRoom(t); if (disc && !calm) disc.style.transform = `rotate(${(t * 20) % 360}deg)`; };
  const loop = now => { if (!alive) return; requestAnimationFrame(loop); if (!seen || document.hidden || now - last < 30) return; last = now; paint(now); };
  const fit = () => { if (!alive) return; hang(); cutDigits(); if (calm) paint(t0 + 4000); };
  const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }); io.observe(hero);
  let fitT = 0; const onSize = () => { clearTimeout(fitT); fitT = setTimeout(() => { if (hero.clientWidth !== W || hero.clientHeight !== H) fit(); }, 120); };
  const ro = new ResizeObserver(onSize); ro.observe(hero);
  fit();
  if (document.fonts && document.fonts.load) document.fonts.load('400 100px Anton', '0267').then(fit, () => {});
  if (!calm) requestAnimationFrame(loop);
  clock = setInterval(tick, 1000); tick();
  onUnmount(() => { alive = false; clearInterval(clock); clearTimeout(fitT); io.disconnect(); ro.disconnect(); });
}

/* foil from the ceiling, and a few small records in it */
function nyFoil() {
  if (RM() || document.hidden) return;
  try { if (sessionStorage.getItem('pf_ny')) return; sessionStorage.setItem('pf_ny', '1'); } catch (e) {}
  const c = document.createElement('canvas'), x = c.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  c.className = 'ny__foil'; c.setAttribute('aria-hidden', 'true'); c.width = w * dpr; c.height = h * dpr; x.scale(dpr, dpr);
  document.body.appendChild(c);
  const R = Math.random, cols = ['#eecb8c', '#f7efe2', '#c0353f', '#d8d2ca', '#8e1f2b'];
  const bits = Array.from({ length: w < 700 ? 90 : 180 }, (_, i) => ({ x: R() * w, y: -R() * h * .9 - 20, v: 130 + R() * 150, s: 5 + R() * 7, a: R() * 6, f: 2 + R() * 5, d: R() * 6, c: cols[i % cols.length], rec: i % 12 === 0 }));
  let was = performance.now(); const t0 = was;
  (function fall(now) {
    const dt = Math.min(.05, (now - was) / 1000), t = (now - t0) / 1000; was = now;
    x.clearRect(0, 0, w, h);
    let left = 0;
    for (const b of bits) {
      b.y += b.v * dt; if (b.y > h + 20) continue; left++;
      x.save(); x.translate(b.x + Math.sin(t * 1.4 + b.d) * 26, b.y); x.rotate(b.a + t * b.f * .35); x.scale(1, Math.cos(t * b.f + b.d));
      if (b.rec) { x.fillStyle = '#0d0b0c'; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fill(); x.strokeStyle = 'rgba(243,239,232,.35)'; x.lineWidth = .7; x.beginPath(); x.arc(0, 0, 10, 0, 7); x.stroke(); x.fillStyle = b.c === '#8e1f2b' ? '#c0353f' : b.c; x.beginPath(); x.arc(0, 0, 4.5, 0, 7); x.fill(); }
      else { x.fillStyle = b.c; x.fillRect(-b.s / 2, -b.s, b.s, b.s * 2); }
      x.restore();
    }
    if (left && t < 12) requestAnimationFrame(fall); else c.remove();
  })(was);
}
