/* ============================== THE DIAL ==============================
   Home: a hi-fi dial that tunes the row of records under it to one of the collections.
   The picture is a Blender render (brand/dial.webp: 8 frames, one above the other). The dial has 96
   ridges, so the picture repeats every 3.75 degrees and 8 frames cover every angle; the red line and
   the lit tick are drawn on top, in the render's own perspective.
   Thumbs that start in the middle of the dial and move up or down still scroll the page. */
const DIAL_STOPS = ['desi-lineage', 'the-classics', 'pop-canon', 'drop-zone', 'three-am', 'k-wave', 'main-stage'];
const DIAL_START = 'drop-zone';
const DIAL_CAP = [[.222163, .195819], [.777837, .195819], [.790683, .747264], [.209317, .747264]];      // the dial's top face, -1..1
const DIAL_PLATE = [[.085553, .103714], [.914447, .103714], [.943696, .938936], [.056304, .938936]];    // the panel round it, -1.6..1.6
/* a point on a flat face of the render -> its place in the picture (0..1) */
function dialPlane([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], half) {
  const a1 = x1 - x2, a2 = x3 - x2, sx = x0 - x1 + x2 - x3, b1 = y1 - y2, b2 = y3 - y2, sy = y0 - y1 + y2 - y3;
  const d = a1 * b2 - a2 * b1, g = (sx * b2 - a2 * sy) / d, h = (a1 * sy - sx * b1) / d;
  return (x, y) => { const u = (x / half + 1) / 2, v = (1 - y / half) / 2, w = g * u + h * v + 1;
    return [((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w, ((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w]; };
}
const dialCap = dialPlane(DIAL_CAP, 1), dialPlate = dialPlane(DIAL_PLATE, 1.6);
const dialAngle = (i, n) => -135 + 270 * i / (n - 1);
const dialCols = () => DIAL_STOPS.map(s => COLS.find(c => c.slug === s)).filter(Boolean);
const dialRecords = slug => P.filter(p => p.tags.includes(slug) && p.album !== '[CONFIRM]' && variant(p, 'vinyl'))
  .sort((a, b) => (b.featured - a.featured) || (a.rank - b.rank));
const dialRail = c => dialRecords(c.slug).slice(0, 12).map(p => cardHTML(p, 'vinyl')).join('')
  + `<a class="hrail__end" href="/collections/${c.slug}"><span>All of<br>${esc(c.name)}</span><i aria-hidden="true">→</i></a>`;

function dialHTML() {
  const cols = dialCols(), at = Math.max(0, cols.findIndex(c => c.slug === DIAL_START)), c = cols[at];
  if (cols.length < 3) return '';
  const stops = cols.map((k, i) => {
    const a = dialAngle(i, cols.length) * Math.PI / 180, [x, y] = dialPlate(Math.sin(a) * 1.56, Math.cos(a) * 1.56);
    return `<button type="button" class="tune__stop" data-stop="${i}" aria-pressed="${i === at}" style="left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%;--tx:${((Math.sin(a) - 1) * 50).toFixed(1)}%;--ty:${((-Math.cos(a) - 1) * 50).toFixed(1)}%;text-align:${Math.sin(a) < -.1 ? 'right' : Math.sin(a) > .1 ? 'left' : 'center'}">${esc(k.name.replace('-', '\u2011'))}</button>`;   // a name never breaks at its hyphen
  }).join('');
  return `
  <section class="tune sec ground hm" data-section="COLLECTIONS" id="tune">
    <div class="tune__in">
      <div class="tune__side">
        ${secRow('What do you play?', '', 'Turn the dial')}
        <div class="tune__dial">
          <canvas class="tune__pic" aria-hidden="true"></canvas>
          <div class="tune__knob" role="slider" tabindex="0" aria-label="Pick a collection" aria-valuemin="1" aria-valuemax="${cols.length}" aria-valuenow="${at + 1}" aria-valuetext="${esc(c.name)}"><i></i><i></i><i></i></div>
          ${stops}
        </div>
      </div>
      <div class="tune__out">
        <div class="tune__now"><div aria-live="polite"><h3 class="tune__name">${esc(c.name)}</h3><p class="tune__say">${esc(c.desc)}</p></div>
          <a class="secrow__all" href="/collections/${c.slug}">View all</a></div>
        <div class="hrail tune__rail" tabindex="0" aria-label="Records in ${esc(c.name)}">${dialRail(c)}</div>
      </div>
    </div>
  </section>`;
}

function mountDial() {
  const root = document.getElementById('tune'); if (!root) return;
  const cols = dialCols(), n = cols.length, pic = root.querySelector('.tune__pic'), knob = root.querySelector('.tune__knob'), rail = root.querySelector('.tune__rail');
  const name = root.querySelector('.tune__name'), say = root.querySelector('.tune__say'), all = root.querySelector('.tune__now .secrow__all'), stops = [...root.querySelectorAll('.tune__stop')];
  const ctx = pic.getContext('2d'), calm = RM(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let at = Math.max(0, cols.findIndex(c => c.slug === DIAL_START)), shown = at, ang = dialAngle(at, n), goal = ang, vel = 0, drag = null, raf = 0, img = null, used = false, alive = true, swapT = 0;

  const poly = (plane, w, r0, r1, a, W) => {   // a rounded bar lying on a face, turned to angle a
    const s = Math.sin(a), c = Math.cos(a); ctx.beginPath();
    for (let k = 0; k < 24; k++) { const t = Math.PI * 2 * k / 24, up = k < 12, x = w * Math.cos(t), y = (up ? r1 : r0) + w * Math.sin(t), [u, v] = plane(x * c + y * s, y * c - x * s); ctx.lineTo(u * W, v * W); }
    ctx.closePath();
  };
  const draw = () => {
    const W = Math.round(pic.clientWidth * Math.min(devicePixelRatio || 1, 2.4)); if (!W || !img) return;
    if (pic.width !== W || pic.height !== W) pic.width = pic.height = W;
    const f = Math.floor((((ang % 3.75) + 3.75) % 3.75) / 3.75 * 8) % 8, S = img.naturalWidth;
    ctx.drawImage(img, 0, f * S, S, S, 0, 0, W, W);
    ctx.save(); ctx.shadowColor = 'rgba(224,60,66,.95)'; ctx.shadowBlur = W * .022; ctx.fillStyle = '#F0646A';
    poly(dialPlate, .013, 1.283, 1.407, dialAngle(at, n) * Math.PI / 180, W); ctx.fill(); ctx.restore();
    const r = ang * Math.PI / 180; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = W * .006; ctx.shadowOffsetY = W * .002; ctx.fillStyle = '#C8101C';
    poly(dialCap, .021, .42, .75, r, W); ctx.fill(); ctx.restore();
  };
  const fill = () => {   // the row of records follows once the dial has settled on a stop
    if (shown === at || !alive) return;
    const c = cols[at], dir = at > shown ? 1 : -1; shown = at;
    const put = () => { if (!alive) return; rail.innerHTML = dialRail(c); rail.scrollLeft = 0; rail.setAttribute('aria-label', 'Records in ' + c.name);
      rail.style.setProperty('--dir', dir); [...rail.children].forEach((el, i) => el.style.setProperty('--i', Math.min(i, 6)));
      rail.classList.remove('is-out'); if (!calm) { rail.classList.remove('is-in'); void rail.offsetWidth; rail.classList.add('is-in'); } };
    if (calm) return put();
    rail.style.setProperty('--dir', dir); rail.classList.add('is-out'); setTimeout(put, 130);
  };
  const tune = i => {
    if (i === at) return; at = i; const c = cols[i];
    name.textContent = c.name; say.textContent = c.desc; all.setAttribute('href', '/collections/' + c.slug);
    stops.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    knob.setAttribute('aria-valuenow', i + 1); knob.setAttribute('aria-valuetext', c.name);
    Sound.tick(); if (used) { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} }
    clearTimeout(swapT); swapT = setTimeout(fill, calm ? 0 : 110);
  };
  const step = () => {
    raf = 0; if (!alive) return;
    if (drag === null) { if (calm) { ang = goal; vel = 0; } else { vel = (vel + (goal - ang) * .16) * .68; ang += vel; } }
    tune(clamp(Math.round((ang + 135) / 270 * (n - 1)), 0, n - 1)); draw();
    if (drag !== null || Math.abs(goal - ang) > .04 || Math.abs(vel) > .04) wake(); else if (ang !== goal) { ang = goal; draw(); }
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(step); };
  const go = i => { used = true; goal = dialAngle(clamp(i, 0, n - 1), n); wake(); };

  const angleAt = e => { const r = knob.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180 / Math.PI; };
  knob.addEventListener('pointerdown', e => { if (e.button) return; used = true; drag = angleAt(e); try { knob.setPointerCapture(e.pointerId); } catch (x) {} knob.classList.add('is-held'); wake(); });
  knob.addEventListener('pointermove', e => { if (drag === null) return; const a = angleAt(e); let d = a - drag; if (d > 180) d -= 360; if (d < -180) d += 360; drag = a; ang = clamp(ang + d, -135, 135); wake(); });
  const drop = () => { if (drag === null) return; drag = null; vel = 0; goal = dialAngle(at, n); knob.classList.remove('is-held'); wake(); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => knob.addEventListener(t, drop));
  knob.addEventListener('keydown', e => { const k = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: n - 1 }[e.key]; if (k === undefined) return; e.preventDefault(); go(k); });
  stops.forEach(b => b.addEventListener('click', () => go(+b.dataset.stop)));

  const near = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; near.disconnect(); const im = new Image(); im.onload = () => { img = im; if (alive) { draw(); pic.classList.add('is-on'); } }; im.src = photo('dial'); }, { rootMargin: '700px 0px' });
  near.observe(root);
  // the first time it is properly in view, a small nudge shows that it turns
  const hint = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; hint.disconnect(); if (!calm && !used) setTimeout(() => { if (alive && !used) { vel = 5.2; wake(); } }, 500); }, { threshold: .9 });
  hint.observe(knob);
  const ro = new ResizeObserver(draw); ro.observe(pic);
  onUnmount(() => { alive = false; cancelAnimationFrame(raf); clearTimeout(swapT); near.disconnect(); hint.disconnect(); ro.disconnect(); });
}
