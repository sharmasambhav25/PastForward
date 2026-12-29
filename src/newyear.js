/* ============================== NEW YEAR ==============================
   Home, for a few days either side of 1 January. The switch and the dates are `newYear` in src/site.json;
   after `until` the usual home comes back by itself.
   1. The hero: the year in mirror mosaic with a real record for its nought, a mirror ball let down from the
      ceiling and its light going over the posters (drawn by src/nyglass.js). In the last ten seconds of the
      year the ball comes down again, and at midnight in India the light flares and foil falls, once a visit.
   2. Your first record: drop the needle and one of the records on sale is yours for the year, with a card made
      for a story. The link on the card opens the same turntable with that record on it.
   3. A record for every month.
   Pictures: brand/newyear/, modelled and lit in Blender. */
const NY = SITE.newYear || {};
const NY_AT = Date.parse(NY.midnight), NY_END = Date.parse(NY.until);
const nyOn = () => !!NY.on && Date.now() < NY_END;
const nyIn = () => Date.now() >= NY_AT;
document.documentElement.classList.toggle('is-newyear', nyOn());   // the ribbon, on every page
const nyPic = k => photo('newyear/' + k);
const nyHad = () => { try { return bySlug[localStorage.getItem('pf_first')]; } catch (e) { return null; } };   // the record they landed on last time

const nyText = () => nyIn() ? 'Happy New Year' : 'Here comes';
function nyHeroHTML() {
  const had = nyHad(), p = had && variant(had, 'vinyl') ? had : bySlug[NY.record] || withVinyl[0];
  const cell = (k, label) => `<span><b data-ny="${k}"><i>0</i><i>0</i></b><small>${label}</small></span>`;
  return `<div class="ny${nyIn() ? ' is-in' : ''}">
    <span class="lockup__script ny__say">${nyText()}</span>
    <div class="ny__year" role="img" aria-label="${esc(NY.year)}">${String(NY.year) === '2027' ? nyLineHTML() : ''}<div class="ny__rec" aria-hidden="true">${recordHTML(p, { size: 300, eager: true, alt: '' })}</div></div>
    <div class="ny__count" role="timer" aria-label="Countdown to midnight, 31 December">${cell('d', 'days')}${cell('h', 'hours')}${cell('m', 'min')}${cell('s', 'sec')}</div>
    <span class="lockup__tag">Vinyl records for your wall</span>
  </div>`;
}
/* the brass outline of the numerals, there at once; the mirrors light up inside it when their picture has arrived */
const NY_LINE = { 2: 'M2 1000L2 952C2 903 9 859 24 819C38 780 57 743 80 709C103 676 127 643 153 610C178 578 201 546 224 512C246 479 264 443 279 404C293 365 300 321 300 272C300 249 296 229 290 212C283 195 269 187 249 187C217 187 201 216 201 276L201 397L2 397C2 389 1 379 1 368C0 357 0 346 0 336C0 264 7 204 22 154C36 104 61 66 98 39C134 13 185 0 251 0C330 0 391 23 435 70C478 116 500 182 500 268C500 327 493 378 478 422C464 466 445 506 421 542C398 578 372 614 343 650C323 675 304 701 285 727C266 754 250 782 235 812L494 812L494 1000L2 1000Z', 7: 'M42 1000C48 907 61 820 81 739C101 658 124 582 150 512C176 442 201 378 225 320L280 185L0 185L0 0L500 0L500 109C500 149 493 190 480 231C467 272 450 317 428 366C382 473 345 579 317 685C290 791 273 896 266 1000L42 1000Z' };
const nyLineHTML = () => `<svg class="ny__line" viewBox="0 0 2650 1000" aria-hidden="true">${[[2, 0], [2, 1600], [7, 2150]].map(([d, x]) => `<path transform="translate(${x} 0)" d="${NY_LINE[d]}"/>`).join('')}</svg>`;
const nyRoomHTML = () => '<canvas class="ny__room" aria-hidden="true"></canvas>';

/* a record for every month of the year */
function nyMonthsHTML() {
  const rows = (NY.months || []).map(([m, slug, why]) => [m, bySlug[slug], why]).filter(([, p]) => p && variant(p, 'vinyl'));
  if (rows.length < 12) return '';
  return `
  <section class="sec ground hm hm--rail nymonths" data-section="THE YEAR AHEAD">
    <div class="wrap">${secRow('Twelve months, twelve records', '/vinyl', 'One for every page of the ' + esc(NY.year) + ' calendar', 's-clock')}</div>
    <div class="hrail__nav" aria-hidden="true"><button type="button" data-rail="-1" tabindex="-1">←</button><button type="button" data-rail="1" tabindex="-1">→</button></div>
    <div class="hrail" tabindex="0" aria-label="A record for every month">${rows.map(([m, p, why]) =>
      `<div class="nymonth"><p class="nymonth__t"><img src="${nyPic('m-' + m.toLowerCase())}" alt="" width="72" height="72" loading="lazy" decoding="async"><span><b>${esc(m)}</b><span>${esc(why)}</span></span></p>${cardHTML(p, 'vinyl')}</div>`).join('')}</div>
  </section>`;
}

/* ---- your first record of the year ---- */
const nyPool = () => withVinyl.filter(p => (NY.first || {})[p.slug] && !p.accessory);
const nyLine = p => (NY.first || {})[p.slug] || '';
function nyFirstHTML() {
  if (nyPool().length < 12 || !nyPic('deck')) return '';
  const from = bySlug[parseHash().params.get('first')], p = from && variant(from, 'vinyl') ? from : nyHad() || bySlug[NY.record] || withVinyl[0];
  return `
  <section class="sec ground nyfirst" id="first" data-section="FIRST RECORD">
    <div class="wrap nyfirst__in">
      <div class="nyfirst__deck" data-nydrop><img class="nyfirst__base" src="${nyPic('deck')}" alt="" width="1200" height="960" loading="lazy" decoding="async">
        <div class="nyfirst__rec">${recordHTML(p, { size: 300, alt: '' })}</div>
        <img class="nyfirst__arm" src="${nyPic('arm')}" alt="" width="1200" height="960" loading="lazy" decoding="async"></div>
      <div class="nyfirst__say">
        <div class="nyfirst__ask">
          <h2 class="secrow__h">${from ? `Someone’s first record of ${esc(NY.year)} is ${esc(albumText(from))}. What’s yours?` : `What’s your first record of ${esc(NY.year)}?`}</h2>
          <p>They say the first thing you play sets the tone for the whole year. Drop the needle and find out what yours is.</p>
          <button class="btn btn--light" type="button" data-nydrop><span class="btn__mag">Drop the needle</span></button>
        </div>
        <div class="nyfirst__got" hidden></div>
      </div>
    </div>
  </section>`;
}
function nyGotHTML(p) {
  const v = variant(p, 'vinyl');
  return `<p class="nyfirst__k">Your first record of ${esc(NY.year)}</p>
    <h2 class="nyfirst__name" tabindex="-1">${esc(albumText(p))}</h2><p class="nyfirst__by">${esc(p.artist)}</p>
    <p class="nyfirst__line">${esc(nyLine(p))}</p>
    <div class="nyfirst__do"><button class="btn btn--light" type="button" data-nyshare><span class="btn__mag">Share my record</span></button>
      <button class="btn btn--secondary" type="button" data-add="${p.slug}|vinyl"><span class="btn__mag">Add to cart · ${money(v.price)}</span></button></div>
    <p class="nyfirst__more"><a href="/product/${p.slug}?format=vinyl">See the record</a><button type="button" data-nydrop>Drop it again</button></p>`;
}
function mountFirst() {
  const root = $('.nyfirst'); if (!root) return;
  const deck = $('.nyfirst__deck', root), arm = $('.nyfirst__arm', root), disc = $('[data-disc]', deck), art = $('.record__art', deck), got = $('.nyfirst__got', root), ask = $('.nyfirst__ask', root), calm = RM();
  let alive = true, seen = false, busy = false, a = 0, v = 0, want = 0, last = 0, on = false, decoys = [], card = null, mine = null;
  const pics = new Map(), src = p => imgSrc(variant(p, 'vinyl').image);
  const fetchPic = p => { if (!pics.has(p.slug)) { const i = new Image(); i.decoding = 'async'; i.src = src(p); pics.set(p.slug, (i.decode ? i.decode() : new Promise(r => { i.onload = r; })).catch(() => {})); } return pics.get(p.slug); };
  const pick = () => { const had = (() => { try { return JSON.parse(sessionStorage.getItem('pf_drops') || '[]'); } catch (e) { return []; } })(), all = nyPool(), left = all.filter(p => !had.includes(p.slug)), from = left.length ? left : all, p = from[Math.floor(Math.random() * from.length)]; try { sessionStorage.setItem('pf_drops', JSON.stringify([...had, p.slug].slice(-40))); } catch (e) {} return p; };
  const near = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; near.disconnect(); const all = nyPool().slice(); for (let i = 0; i < (isPhone() ? 5 : 8); i++) { const p = all.splice(Math.floor(Math.random() * all.length), 1)[0]; fetchPic(p).then(() => decoys.push(p)); } }, { threshold: .25 }); near.observe(root);
  const loop = now => { if (!alive || !on) return; const dt = Math.min(.05, (now - last) / 1000); last = now; v += (want - v) * Math.min(1, dt * (want > v ? 3.4 : 2.6)); a = (a + v * dt) % 360; disc.style.transform = `rotate(${a}deg)`; if (Math.abs(v) < .4 && !want) { on = false; return; } requestAnimationFrame(loop); };
  const run = () => { if (on || calm || !seen) return; on = true; last = performance.now(); requestAnimationFrame(loop); };
  const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen && want) run(); else on = false; }); io.observe(deck);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function drop() {
    if (busy) return; busy = true; card = null;
    const p = mine = pick(), ready = fetchPic(p);
    Sound.tick(); root.classList.add('is-busy'); deck.classList.remove('is-down');
    if (!calm) {
      await wait(380); want = 1500; run(); await wait(420); deck.classList.add('is-fast');
      const t0 = performance.now(); let i = 0;
      while (alive && performance.now() - t0 < 1150) { if (decoys.length) art.src = src(decoys[i++ % decoys.length]); await wait(105); }
    }
    await Promise.race([ready, wait(2500)]); if (!alive) return;
    art.src = src(p); deck.classList.remove('is-fast'); want = calm ? 0 : 200;            // 33⅓ turns a minute
    if (!calm) await wait(520);
    if (!alive) return; deck.classList.add('is-down'); if (!calm) await wait(760);
    if (!alive) return; Sound.needleDrop(); nyRing($('.nyfirst__rec', root), { fit: 1.02, life: 1.7 });
    ask.hidden = true; got.hidden = false; got.innerHTML = nyGotHTML(p); root.classList.remove('is-busy'); root.classList.add('is-got'); busy = false;
    const n = $('.nyfirst__name', got); if (n && n.focus) n.focus({ preventScroll: true });
    if (!calm) [...got.children].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: i * 70, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    try { localStorage.setItem('pf_first', p.slug); } catch (e) {}
    const nought = $('.ny__rec .record__art'); if (nought) nought.src = src(p);            // and it becomes the nought in the year
    Track.mark('FirstRecordDrop');
    card = nyCard(p).catch(() => null);
  }
  const link = p => ORIGIN + '/?first=' + p.slug + '&utm_source=first_record';
  async function share() {
    const p = mine; if (!p) return; const text = `My first record of ${NY.year} is ${albumText(p)} by ${p.artist}. Drop the needle on yours:`;
    const blob = await (card || (card = nyCard(p).catch(() => null))), file = blob && new File([blob], `my-first-record-of-${NY.year}.png`, { type: 'image/png' });
    Track.mark('FirstRecordShare');
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: text + ' ' + link(p) }); return; }
      if (navigator.share && isPhone()) { await navigator.share({ text, url: link(p) }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }                               // they closed the share sheet
    let copied = false; try { await navigator.clipboard.writeText(text + ' ' + link(p)); copied = true; } catch (e) {}
    if (blob) { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = file.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
    toast(blob ? 'Card saved' + (copied ? ', and the link is copied' : '') : copied ? 'Link copied' : 'Couldn’t make the card. Try again.');
  }
  root.addEventListener('click', e => { if (e.target.closest('[data-nyshare]')) { share(); return; } if (e.target.closest('[data-nydrop]')) { e.preventDefault(); drop(); } });
  // a shared link opens here
  if (parseHash().params.get('first')) { const go = () => { if (alive) root.scrollIntoView({ block: 'center', behavior: 'instant' }); }; requestAnimationFrame(go); setTimeout(go, 700); }
  onUnmount(() => { alive = false; on = false; io.disconnect(); near.disconnect(); });
}

/* The card: 1080 × 1920, the size of a story, with everything clear of the parts Instagram covers. */
async function nyCard(p) {
  const load = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
  const v = variant(p, 'vinyl'), [bg, yr, disc, art] = await Promise.all([load(nyPic('story')), load(nyPic('year-still')), load(photo('disc')), load(SWEEP_LABEL(p.slug) || imgSrc(v.image, true)).catch(() => load(imgSrc(v.image)))]);
  await Promise.all(['92px "Pinyon Script"', '120px Anton', '400 40px "Public Sans"', 'italic 400 50px "Bodoni Moda"'].map(f => document.fonts.load(f, 'My'))).catch(() => {});
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1080; c.height = 1920; x.drawImage(bg, 0, 0, 1080, 1920);
  const round = (cx, cy, r) => { x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.drawImage(art, cx - r, cy - r, r * 2, r * 2); x.restore(); };
  // the label, larger than life so the album reads on a phone, with the light of the room left on it
  const L = NY.card || { x: 540, y: 985, r: 190 }; round(L.x, L.y, L.r);
  { const g = x.createLinearGradient(L.x - L.r, L.y - L.r, L.x + L.r, L.y + L.r); g.addColorStop(0, 'rgba(255,240,220,.16)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.30)'); x.fillStyle = g; x.beginPath(); x.arc(L.x, L.y, L.r, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#080607'; x.beginPath(); x.arc(L.x, L.y, 11, 0, 7); x.fill(); }
  x.textBaseline = 'alphabetic'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 22;
  x.fillStyle = '#F3EFE8'; x.textAlign = 'left'; x.font = '96px "Pinyon Script"'; x.fillText('My first record of', 78, 300);
  const yh = 196, yx = 78, yy = 336; x.drawImage(yr, yx - yh * .04, yy - yh * .04, yh * 2.73, yh * 1.08); const nx = yx + yh * .55 + yh / 2, ny = yy + yh / 2; x.drawImage(disc, nx - yh / 2, ny - yh / 2, yh, yh); x.shadowBlur = 0; round(nx, ny, yh * .17); x.shadowBlur = 22;
  x.textAlign = 'center'; const name = albumText(p).toUpperCase(); let s = 150; do { x.font = `${s}px Anton`; s -= 4; } while (x.measureText(name).width > 920 && s > 54); x.fillText(name, 540, 1548);
  x.font = '500 42px "Public Sans"'; x.fillStyle = 'rgba(243,239,232,.86)'; x.fillText(p.artist, 540, 1612);
  x.font = 'italic 400 46px "Bodoni Moda"'; x.fillStyle = '#EECB8C'; const words = nyLine(p).split(' '), lines = ['']; for (const w of words) { const t = (lines[lines.length - 1] + ' ' + w).trim(); if (x.measureText(t).width > 880) lines.push(w); else lines[lines.length - 1] = t; } lines.slice(0, 2).forEach((t, i) => x.fillText(t, 540, 1688 + i * 54));
  x.font = '500 34px "Public Sans"'; x.fillStyle = 'rgba(243,239,232,.8)'; x.fillText('Drop the needle on yours at pastforward.shop', 540, 1688 + lines.slice(0, 2).length * 54 + 26);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), 'image/png'));
}

function mountNewYear() {
  mountFirst();
  const root = $('.ny'), hero = $('.stage--hero'), room = $('.ny__room'); if (!root || !room) return;
  const box = $('.ny__year', root), rec = $('.ny__rec', root), calm = RM(), wall = $('.stage__fg', hero);
  let alive = true, seen = true, clock = 0, flash = 0;
  const plain = () => { if (!alive || $('.ny__still', box)) return; hero.classList.add('ny-plain'); root.classList.add('is-lit'); const i = new Image(); i.className = 'ny__still'; i.alt = ''; i.src = nyPic('year-still'); box.prepend(i); };

  /* ---- the light ---- */
  const G = nyGlass({ canvas: room, hero, box, disc: rec, year: NY.year, calm }), still = calm || !fastGL();
  if (!G) plain();
  const s = { t: 0, spin: 0, lean: [0, 0], roll: calm || nyIn() ? 1 : 0, drop: 0, sway: 0, flash: 0, on: still ? 1 : 0 }, aim = [0, 0];
  let vy = 0, vs = 0, w = .20, rollAt = 0, prev = 0, slow = 0, frames = 0, left = 9e9;
  function step(now) {
    const dt = Math.min(.04, (now - prev) / 1000 || .016); prev = now; s.t += dt;
    w += (.20 - w) * Math.min(1, dt * .9); s.spin += w * dt; s.on = Math.min(1, s.on + dt * .8);
    // the ball hangs on a wire: a spring for the let-down, a pendulum for the swing
    const up = -(G.ball.y + G.ball.r * 2.4), to = left > 60 || left <= 0 ? 0 : left > 10 ? up : up * left / 10;
    vy += ((to - s.drop) * 26 - vy * 6.2) * dt; s.drop += vy * dt; vs += (-s.sway * 9 - vs * .55) * dt; s.sway += vs * dt;
    const m = Math.min(1, dt * 4.5), sc = Math.max(0, scrollY / Math.max(1, hero.clientHeight));
    s.lean[0] += (aim[0] + Math.sin(s.t * .23) * .05 - s.lean[0]) * m; s.lean[1] += (aim[1] + sc * .5 - s.lean[1]) * m;
    flash = Math.max(0, flash - dt * .5); s.flash = flash * flash;
    if (s.roll < 1 && rollAt && s.t > rollAt) { const k = Math.min(1, (s.t - rollAt) / 1.15); s.roll = k < .5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2; }
    G.paint(s);
  }
  const loop = now => { if (!alive) return; requestAnimationFrame(loop); if (!seen || document.hidden) { prev = now; return; }
    if (prev && ++frames > 30 && frames < 240) { slow += now - prev > 27 ? 1 : 0; if (slow > 60) { slow = 0; frames = 30; G.softer(); G.fit(); } }    // a phone that can't keep up gets fewer pixels, not fewer frames
    step(now); };
  const fit = () => { if (!alive || !G) return; G.fit(); if (still) G.paint(s); };
  if (G) {
    fit(); const useWall = () => { if (alive) { G.wallFrom(wall); G.fit(); if (still) G.paint(s); } };
    if (wall) { if (wall.complete && wall.naturalWidth) useWall(); else wall.addEventListener('load', useWall, { once: true }); }
    if (!still) { s.drop = -(G.ball.y + G.ball.r * 3); s.sway = .05; requestAnimationFrame(loop); } else { s.t = 4; s.roll = 1; }
    G.loaded.then(() => { if (!alive) return; room.classList.add('is-lit'); root.classList.add('is-lit'); rollAt = s.t + .9; if (s.t > 1.6) s.roll = 1; if (still) G.paint(s); }, plain);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    const move = e => { if (e.pointerType !== 'mouse') return; const r = hero.getBoundingClientRect(); aim[0] = ((e.clientX - r.left) / r.width - .5) * .62; aim[1] = -((e.clientY - r.top) / r.height - .5) * .5; };
    hero.addEventListener('pointermove', move, { passive: true }); hero.addEventListener('pointerleave', () => { aim[0] = aim[1] = 0; });
    // give the ball a push
    hero.addEventListener('click', e => { const r = hero.getBoundingClientRect(); if (still || !G.near(e.clientX - r.left, e.clientY - r.top)) return; e.stopImmediatePropagation(); w = 3.4; vs += (e.clientX - r.left < G.ball.x ? 1 : -1) * .55; flash = Math.max(flash, .55); Sound.tick(); });
  }
  const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; root.classList.toggle('is-off', !seen); }); io.observe(hero);
  let fitT = 0; const ro = new ResizeObserver(() => { clearTimeout(fitT); fitT = setTimeout(fit, 80); }); ro.observe(hero);

  /* ---- the clock: only the figures that change move ---- */
  const cells = ['d', 'h', 'm', 's'].map(k => $$('i', $(`[data-ny="${k}"]`, root)));
  function set(el, n) {
    if (el.textContent === n) return; const old = el.textContent; el.textContent = n;
    if (calm || !clock || !seen || !el.animate) return;
    el.dataset.was = old; el.classList.remove('is-turn'); void el.offsetWidth; el.classList.add('is-turn');
  }
  function tick() {
    left = Math.max(0, Math.ceil((NY_AT - Date.now()) / 1000));
    [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60].forEach((n, i) => { const t = String(n).padStart(2, '0'); set(cells[i][0], t[0]); set(cells[i][1], t[1]); });
    if (left) return;
    clearInterval(clock);
    if (!root.classList.contains('is-in')) { root.classList.add('is-in'); $('.ny__say', root).textContent = nyText(); flash = 1.25; w = 2.6; if (s.roll < 1 && !rollAt) s.roll = 1; setTimeout(fit, 50); }
    nyFoil();
  }
  tick(); clock = setInterval(tick, 1000); if (!left) clearInterval(clock);
  onUnmount(() => { alive = false; clearInterval(clock); clearTimeout(fitT); io.disconnect(); ro.disconnect(); if (G) G.end(); });
}

/* foil from the ceiling, turning over in the light, and a few small records in it */
function nyFoil() {
  if (RM() || document.hidden) return;
  try { if (sessionStorage.getItem('pf_ny')) return; sessionStorage.setItem('pf_ny', '1'); } catch (e) {}
  const c = document.createElement('canvas'), x = c.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  c.className = 'ny__foil'; c.setAttribute('aria-hidden', 'true'); c.width = w * dpr; c.height = h * dpr; x.scale(dpr, dpr);
  document.body.appendChild(c);
  const R = Math.random, cols = [[238, 203, 140], [247, 239, 226], [192, 53, 63], [216, 210, 202], [142, 31, 43]];
  const bits = Array.from({ length: w < 700 ? 100 : 200 }, (_, i) => { const z = .55 + R() * .75; return { x: R() * w, y: -R() * h * .9 - 20, z, v: (120 + R() * 110) * z, s: (4 + R() * 6) * z, a: R() * 6, f: 2 + R() * 5, d: R() * 6, c: cols[i % cols.length], rec: i % 12 === 0 }; }).sort((a, b) => a.z - b.z);
  let was = performance.now(); const t0 = was;
  (function fall(now) {
    const dt = Math.min(.05, (now - was) / 1000), t = (now - t0) / 1000; was = now;
    x.clearRect(0, 0, w, h);
    let left = 0;
    for (const b of bits) {
      b.y += b.v * dt * (1 - .28 * Math.abs(Math.cos(t * b.f + b.d))); if (b.y > h + 20) continue; left++;       // flat to the air it hangs, edge on it drops
      const turn = Math.cos(t * b.f + b.d), lit = Math.pow(Math.abs(Math.sin(t * b.f * .5 + b.d)), 14), k = .38 + .5 * Math.abs(turn) + lit * .9;
      x.save(); x.translate(b.x + Math.sin(t * 1.4 + b.d) * 28 * b.z, b.y); x.rotate(b.a + t * b.f * .35); x.scale(1, turn);
      if (b.rec) { const r = 13 * b.z; x.fillStyle = '#0d0b0c'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.strokeStyle = 'rgba(243,239,232,.35)'; x.lineWidth = .7; x.beginPath(); x.arc(0, 0, r * .76, 0, 7); x.stroke(); x.fillStyle = `rgb(${(b.c[0] < 150 ? cols[2] : b.c).join()})`; x.beginPath(); x.arc(0, 0, r * .35, 0, 7); x.fill(); }
      else { x.fillStyle = `rgb(${b.c.map(q => Math.min(255, Math.round(q * k))).join()})`; x.fillRect(-b.s / 2, -b.s, b.s, b.s * 2); }
      x.restore();
    }
    if (left && t < 12) requestAnimationFrame(fall); else c.remove();
  })(was);
}
