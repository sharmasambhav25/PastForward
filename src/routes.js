/* ============================================================
   PastForward — route views
   ============================================================ */
const photo = (k) => (window.__PHOTOS__ || {})[k] || '';
const hasPhotos = () => Object.keys(window.__PHOTOS__ || {}).length > 0;
const figure = (k, cap, cls = '') => photo(k) ? `<figure class="shot ${cls}">
  <img src="${photo(k)}" alt="${esc(cap)}" loading="lazy" decoding="async">
  <figcaption class="mono-xs dim">${esc(cap)}</figcaption></figure>` : '';

const FORMAT_PHOTO = { 'poster-a3':'wall-white', 'poster-a5':'wall-white',
                       'print-10':'wall-full' };
/* extra photos per record, per format: [photo key, alt text] in scroll order */
const GALLERY = {
  'sabrina-carpenter-espresso': { vinyl: [
    ['sabrina-espresso-wall', 'Espresso vinyl by PastForward hung on a bedroom wall in evening light'],
    ['sabrina-espresso-bed', 'Espresso vinyl by PastForward on a bed with a lilac lamp'],
  ] },
};
const galleryOf = (p, f) => ((GALLERY[p.slug] || {})[f] || []).filter(([k]) => photo(k));
const galleryThumbs = (p, sel) => Object.entries(GALLERY[p.slug] || {}).flatMap(([f, list]) => list.filter(([k]) => photo(k)).map(([k, alt]) =>
  `<button class="pdp__thumb pdp__thumb--gal" data-gal="${k}" data-galfmt="${f}" aria-label="Photo: ${esc(alt)}"${f === sel ? '' : ' style="display:none"'}>
    <img src="${photo(k)}" alt="${esc(alt)}" loading="lazy" decoding="async"></button>`)).join('');
// FORMAT_PHOTO pictures are one example per format, not this album: say so
const shotIsOwn = (p, f) => !!(p && p.slug === 'rose-apt' && f === 'vinyl');
const shotLabel = (p, f) => shotIsOwn(p, f) ? 'Photo of this record' : 'Size example: a PastForward ' + FMT[f].label + ', photographed';
const shotTag = (p, f) => shotIsOwn(p, f) ? 'PHOTO' : 'SIZE';
const getFormatPhoto = (p, f) => {
  if (p && p.slug === 'rose-apt' && f === 'vinyl') return 'record-in-hand';
  return FORMAT_PHOTO[f] || '';
};

/* ---------- v2 composition helpers ---------- */

/* the brand collage, at a strength you can actually see */
const col = (kind = 'g', cls = '') => photo('col-' + kind)
  ? `<div class="col col--${kind === 'r' ? 'r' : 'g'} ${cls}" style="background-image:url(${photo('col-' + kind)})"></div>` : '';
/* the postcard's hard 50/50 split — grey left, red right */
const split = () => (photo('col-g') && photo('col-r'))
  ? `<div class="split"><i style="background-image:url(${photo('col-g')})"></i><i style="background-image:url(${photo('col-r')})"></i></div>` : '';

/* PHOTOGRAPH — no border, no card, no shadow.
   caption in tiny mono, OUTSIDE the frame, above-left. */
const plate = (key, cap, cls = '', style = '') => photo(key)
  ? `<figure class="plate reveal ${cls}" style="${style}">
      ${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}
      <img src="${photo(key)}" alt="${esc(cap || '')}" loading="lazy" decoding="async"></figure>` : '';

/* THE ARTWORK WALL — the catalogue hung on shelves, not photographs of it.
   Each entry is [product, kind, width%, rotation, vertical nudge]. Pieces hang
   from a shared baseline and keep their true proportions: nothing is cropped. */
const hangShelf = (items, cls = '') => `<div class="shelf ${cls}">
  ${items.map(([p, kind, w, rot, dy], i) => {
    if (!p) return '';
    const v = kind === 'rec' ? variant(p, 'vinyl')
            : (variant(p, 'poster-a3') || variant(p, 'poster-a5') || variant(p, 'print-10'));
    if (!v) return '';
    const inner = kind === 'rec'
      ? recordHTML(p, { size: 300, style: 'width:100%' })
      : frameHTML(v);
    return `<a class="hw hw--${kind} ${i > 2 ? 'hw--hide' : ''}" href="/product/${p.slug}"
       data-cursor="VIEW" style="width:${w}%;--rot:${rot || 0}deg;--dy:${dy || 0}px;--d:${i * 60}ms">
      ${inner}<span class="hw__t">${esc(p.artist)}</span></a>`;
  }).join('')}
</div>`;

const hangWall = (shelves) => `<div class="hang-wall" id="hangwall">
  ${shelves.map((row, i) => hangShelf(row, i ? '' : 'shelf--top')).join('')}</div>`;

/* a block of type that lives inside a photo field, so the air carries something */
const isle = (cap, html, cls = '') => `<div class="isle reveal ${cls}">
  <span class="cap">${esc(cap)}</span>${html}</div>`;

/* the ad-card lockup: script over didone caps over grotesque */
const lockup = (script, caps, tag, cls = '') => `<div class="lockup ${cls}">
  <span class="lockup__script">${esc(script)}</span>
  <span class="lockup__caps">${esc(caps)}</span>
  ${tag ? `<span class="lockup__tag">${esc(tag)}</span>` : ''}</div>`;

/* a line of type cropped by the viewport on both sides */
const marq = (text, variant, speed) => `<div class="marq ${variant}" data-marq="${speed}">
  <div class="marq__t">${Array(6).fill(0).map((_, i) => `<span${i ? ' aria-hidden="true"' : ''}>${esc(text)}</span>`).join('')}</div></div>`;   // read once, not six times

const bleed = (key, cap, sub, cls = '') => photo(key) ? `<div class="bleed ${cls}">
  <img src="${photo(key)}" alt="${esc(cap)}" loading="lazy" decoding="async">
  <div class="bleed__cap">${sub ? `<div class="d-s">${esc(sub)}</div>` : ''}
  <div class="mono-xs dim" style="margin-top:8px">${esc(cap)}</div></div></div>` : '';
const step = (n, key, title, body) => photo(key) ? `<div class="step reveal">
  <div class="step__media"><img src="${photo(key)}" alt="${esc(title)}" loading="lazy" decoding="async"></div>
  <div class="step__info"><div class="step__n">${n}</div><h3>${esc(title)}</h3>
  <p class="body-s dim step__desc">${esc(body)}</p></div></div>` : '';

const eyebrow = t => `<div class="mono dim" data-txt="${esc(t)}">${esc(t)}</div>`;
const secHead = (eb, head, sub) => `${eyebrow(eb)}<h2 class="d-l reveal" style="margin:14px 0 0">${head}</h2>${sub ? `<p class="body-l dim reveal measure" style="margin-top:16px">${sub}</p>` : ''}`;

/* a transition band between two chapter grounds */
const seam = (kind) => `<div class="seam seam--${kind}">${photo('col-g')
  ? `<div class="seam__col" style="background-image:url(${photo('col-g')})"></div>` : ''}</div>`;

/* the tagline, set the way the brand sets it on the flex */
const TAGLINE = `<span class="tagline">designed from <em>memory,</em> made for <em>now</em></span>`;

/* ============================== HOME ============================== */
function viewHome() {
  const feat = withVinyl.filter(p => p.featured).sort((a, b) => a.rank - b.rank);
  const pickers = feat.slice(0, 8);
  const posters = [];   /* filled for the catalogue wall */
  const pickStart = pickers.find(p => p.slug === 'pink-floyd-the-dark-side-of-the-moon-1973') || pickers[2];
  const closeRec  = pickers.find(p => p.slug === 'karan-aujla-at-peace') || pickers[3];

  const seenArt = new Set();
  P.filter(p => variant(p, 'poster-a3') && !seenArt.has(p.artist))
   .slice(0, 3).forEach(p => { posters.push(p); seenArt.add(p.artist); });

  return `
  <h1 class="sr-only">PastForward — Upcycled Vinyl Records & Custom Music Album Art</h1>

  <!-- 6 ============ THE AD CARD, AS A SECTION ============
       Script over didone caps over grotesque, white, on a darkened
       photograph of the real wall. Straight out of the brand's own ads. -->
  <section class="stage stage--hero" data-section="WALL DECOR">
    <div class="stage__img"><img class="stage__bg" src="${photo('wall-full')}" alt="" aria-hidden="true" decoding="async"><img class="stage__fg" src="${photo('wall-full')}" alt="A PastForward wall" fetchpriority="high"></div>
    ${nyOn() ? nyRoomHTML() : ''}
    <div class="stage__in">
      ${nyOn() ? nyHeroHTML() : lockup('Classic', 'Vinyl Records', 'Wall Decor')}
      <div style="text-align:center;margin-top:24px">
        ${ctaShop('Shop vinyls', '/vinyl')}
      </div>
    </div>
  </section>

  ${homeCatsHTML()}

  ${nyOn() ? nyFirstHTML() : ''}

  ${bestHTML(8)}

  ${nyOn() ? nySkyHTML(true) + nyMonthsHTML() : ''}

  ${dialHTML()}

  ${homeBundlesHTML()}

  ${homeBannerHTML()}

  ${railHTML('Posters', '/posters', homePicks(['poster-a3'], 10).map(p => cardHTML(p, 'poster-a3')), 'A3 ' + money(FMT['poster-a3'].price) + ' · A5 ' + money(FMT['poster-a5'].price))}

  ${formatsHTML()}

  ${reviewsSectionHTML({ id: 'homereviews', cls: 'sec ground', limit: 6 })}

  <!-- THE CUT / MARQUEE: two lines of typography running opposite ways -->
  <section data-section="THE OBJECT" style="padding-block:clamp(34px,6vw,74px);position:relative;overflow:hidden">
    ${col('r', 'col--soft col--mask')}
    <div style="position:relative;z-index:2">
      ${marq('Designed from memory  ·  Made for now  ·', 'marq--serif', '-1')}
      <div style="height:clamp(6px,1.4vw,20px)"></div>
      ${marq('THE ALBUM THAT RAISED YOU  ·  ON YOUR WALL  ·', 'marq--shout marq--out', '1')}
    </div>
  </section>

  <!-- formats and the common questions, in words (search engines and assistants read these) -->
  <section class="wrap sec col-720 hfaq" data-section="QUESTIONS">
    <h2 class="d-s">Formats and sizes</h2>
    <div class="spec" style="margin:14px 0 34px">${Object.values(FMT).map(f => `<div>${esc(f.label)}${customSize(f) ? ' · ' + esc(customSize(f)) : ''} <span class="num" style="float:right;color:var(--cream)">${money(f.price)}</span></div>`).join('')}</div>
    <h2 class="d-s" style="margin-bottom:14px">Questions</h2>
    ${(SITE.faq || []).slice(0, 6).map(([q, a]) => `<div class="acc"><h3 class="acc__h"><button aria-expanded="false">${esc(q)} <span>+</span></button></h3>
      <div class="panel"><div class="panel__in">${a}</div></div></div>`).join('')}
    <p class="dim" style="margin-top:18px"><a href="/faq">All questions</a> · <a href="/vinyl-record-wall-decor">Vinyl record wall decor</a> · <a href="/album-cover-posters">Album cover posters</a> · <a href="/how-to-hang-vinyl-records-on-a-wall">How to hang vinyl records on a wall</a> · <a href="/poster-size-guide">Poster size guide</a> · <a href="/rap-posters">Rap posters</a> · <a href="/custom">Custom vinyls</a></p>
  </section>

  <!-- 12 ============ THE DROP ============ -->
  <section class="sec ground" data-section="THE DROP" style="text-align:center;position:relative;overflow:hidden">
    ${split()}
    <div class="wrap" style="display:flex;flex-direction:column;align-items:center;gap:26px;position:relative;z-index:2">
      ${recordHTML(closeRec, { size: 300, big: true, id: 'droprec' })}
      <h2 class="d-l reveal" style="margin-top:10px">Be first to the next drop.</h2>
      <p class="body-l reveal dropsub">New records and limited runs.</p>
      <div class="reveal dropcta">${listHTML('listform--lg')}</div>
    </div>
  </section>`;
}

/* The bestsellers as a grid you can buy from. Phones always get this (the crate below is a
   desktop piece; on a phone the home page used to show no record you could actually tap), and
   so does any larger screen where the 3D crate can't run (no GPU, or the module didn't arrive). */
function bestHTML(n = 8) {
  const list = crateList().slice(0, n);
  return `
  <section class="best sec ground hm" data-section="BESTSELLERS">
    <div class="wrap">
      ${secRow('Bestsellers', '/vinyl', 'Every record ' + money(FMT.vinyl.price), 's-gold')}
      <div class="grid best__grid">${list.map(p => cardHTML(p, 'vinyl')).join('')}</div>
      <div class="hm__more"><a class="btn btn--secondary" href="/vinyl"><span class="btn__mag">See all ${COUNTS.vinyl} records</span></a></div>
    </div>
  </section>`;
}

/* ---- Home building blocks (clean pass, Nov 2026): a heading row with "View all", a row of
   category tiles, a sideways rail of cards, and a full-width photo that introduces a category. ---- */
function secRow(title, href, sub, pic) {
  return `<div class="secrow${pic ? ' secrow--pic' : ''}">${pic ? icon3d(pic, 60) : ''}<div><h2 class="secrow__h">${title}</h2>${sub ? `<p class="secrow__sub">${sub}</p>` : ''}</div>
    ${href ? `<a class="secrow__all" href="${href}">View all</a>` : ''}</div>`;
}
function homePicks(formats, n) {
  // featured designs first, one per artist, so a rail never repeats a face
  const seen = new Set(), out = [];
  const pool = P.filter(p => p.album !== '[CONFIRM]' && formats.some(f => variant(p, f)))
    .sort((a, b) => (b.featured - a.featured) || (a.rank - b.rank));
  for (const p of pool) { if (seen.has(p.artist)) continue; seen.add(p.artist); out.push(p); if (out.length === n) break; }
  return out;
}
function railHTML(title, href, cards, sub) {
  if (!cards.length) return '';
  return `
  <section class="sec ground hm hm--rail" data-section="${title.toUpperCase()}">
    <div class="wrap">${secRow(title, href, sub, href.startsWith('/posters') ? 's-posters' : '')}</div>
    <div class="hrail__nav" aria-hidden="true"><button type="button" data-rail="-1" tabindex="-1">←</button><button type="button" data-rail="1" tabindex="-1">→</button></div>
    <div class="hrail" tabindex="0" aria-label="${title}">${cards.join('')}
      <a class="hrail__end" href="${href}"><span>View all<br>${title.toLowerCase()}</span><i aria-hidden="true">→</i></a></div>
  </section>`;
}
function homeCatsHTML() {
  const im = (slug, f) => { const p = bySlug[slug], v = p && variant(p, f); return v ? imgSrc(v.image) : ''; };
  const tile = (href, label, sub, inner, cls = '') => `<a class="cat ${cls}" href="${href}">${inner}<span class="cat__t"><b>${label}</b><small>${sub}</small></span></a>`;
  const ph = (k, pos = '50% 50%', w = 1) => `<img class="cat__img" data-w="${w}" src="${photo(k)}" alt="" loading="lazy" fetchpriority="low" decoding="async" style="object-position:${pos}">`;
  return `
  <section class="cats" data-section="SHOP" aria-label="Shop by category">
    <div class="cats__row">
      ${tile('/vinyl', 'Vinyls', money(FMT.vinyl.price), ph('vinyl-wall-tile', '30% 50%'))}
      ${tile('/custom', 'Custom vinyl', 'any album', ph('record-in-hand', '50% 40%'))}
      ${tile('/posters', 'Posters', 'from ' + money(FMT['poster-a5'].price), ph('wall-white', '50% 30%'))}
      ${tile('/bundles', 'Bundles', 'save up to ' + money(BUNDLE_MAX), ph('bundles-wall', '50% 0', 1.5), 'cat--bun')}
    </div>
    ${trustLineHTML('trustline--home', 'Real 12-inch records, ' + money(FMT.vinyl.price))}
  </section>`;
}
function homeBannerHTML() {
  const pic = photo('prints-spread') || photo('album-posters') || photo('poster-wall');
  if (!pic) return '';
  return `
  <section class="hbanner" data-section="POSTERS">
    <img class="hbanner__img" src="${pic}" alt="PastForward album posters spread across a table" loading="lazy" decoding="async" style="object-position:45% 55%">
    <div class="hbanner__in">
      <span class="hbanner__k">For the rest of the wall</span>
      <h2 class="hbanner__h">Album posters</h2>
      <p class="hbanner__p">The covers you grew up with, printed to hang. A3 and A5.</p>
      <a class="btn btn--light" href="/posters"><span class="btn__mag">Shop posters</span></a>
    </div>
  </section>`;
}

function homeBundlesHTML() {
  if (!photo('bundles-wall')) return '';
  return `
  <!-- ============ BUNDLES SPOTLIGHT ============ -->
  <section class="sec ground home-bundles" data-section="BUNDLES">
    <div class="wrap">
      <div class="home-bundles__layout">
        <div class="home-bundles__visual">
          <img class="home-bundles__img" src="${photo('bundles-wall')}" alt="Buy bundles, save up to ${money(BUNDLE_MAX)}" loading="lazy">
        </div>
        <div class="home-bundles__content">
          <div class="home-bundles__intro">
            <span class="mono-xs home-bundles__eyebrow">Wall Bundles · Automatic Savings</span>
            <h2 class="d-l home-bundles__title">Mix your wall.<br>Save up to ${money(BUNDLE_MAX)}.</h2>
            <p class="body-l dim home-bundles__sub">Combine vinyl records, posters and prints. Pick your favorite albums and the best bundle discount is applied automatically in your crate at checkout.</p>
          </div>
          <div class="home-bundles__deals">
            <a class="home-bundles__deal" href="/vinyl">
              <span class="home-bundles__deal-name">Any 3 Vinyl Records</span>
              <span class="home-bundles__deal-price"><b class="num">${money(2499)}</b> <s class="dim num">${money(2997)}</s></span>
            </a>
            <a class="home-bundles__deal" href="/bundles">
              <span class="home-bundles__deal-name">Record + 10×10 Print Pair</span>
              <span class="home-bundles__deal-price"><b class="num">${money(FMT.vinyl.price + FMT['print-10'].price - 149)}</b> <s class="dim num">${money(FMT.vinyl.price + FMT['print-10'].price)}</s></span>
            </a>
            <a class="home-bundles__deal" href="/posters/a5">
              <span class="home-bundles__deal-name">Any 5 A5 Posters</span>
              <span class="home-bundles__deal-price"><b class="num">${money(799)}</b> <s class="dim num">${money(FMT['poster-a5'].price * 5)}</s></span>
            </a>
          </div>

          <div class="home-bundles__btnwrap">
            ${ctaShop('Shop all bundles', '/bundles', 'Save up to ' + money(BUNDLE_MAX))}
          </div>
        </div>
      </div>
    </div>
  </section>`;
}

/* ============================== THE CRATE ==============================
   A diagonal row of records you flip through by scrolling (see vinylcrate.js).
   Real catalogue data only: artist, album, price, formats, collection. */
const CRATE_SCROLL = 3;   // records the page scroll moves through before carrying on down
const FMT_SHORT = { 'poster-a3': 'POSTER', 'poster-a5': 'POSTER', 'print-10': 'PRINT' };
function crateList() {
  // best-selling artists from the 2025 run lead, then the rest of the featured records
  const TOP = ['The Weeknd', 'Travis Scott', 'Taylor Swift', 'Billie Eilish'];
  const ok = p => p.album !== '[CONFIRM]' && variant(p, 'vinyl');
  const pool = withVinyl.filter(ok);
  const lead = TOP.map(a => pool.find(p => p.artist === a && p.featured) || pool.find(p => p.artist === a)).filter(Boolean);
  const rest = pool.filter(p => !lead.includes(p) && !TOP.includes(p.artist))
    .sort((a, b) => (b.featured - a.featured) || (a.rank - b.rank) || (b.variants.length - a.variants.length));
  return lead.concat(rest).slice(0, 10);
}
function crateFacts(p) {
  const col = COLS.find(c => p.tags.includes(c.slug));
  const also = [...new Set(p.variants.filter(v => v.format !== 'vinyl').map(v => FMT_SHORT[v.format]).filter(Boolean))];
  return {
    album: albumText(p), artist: p.artist,
    collection: col ? col.name : 'PastForward',
    price: money(variant(p, 'vinyl').price),
    otherLabel: also.length ? 'ALSO AS' : 'ARRIVES',
    other: also.length ? also.join(' · ') : 'Ready to hang'
  };
}
/* phones: the same crate — collage, big record, album panel, arrows — drawn with CSS records instead of WebGL */
/* the rest of the wall: a full-bleed slider, one slide per format (blurred photo, big title, framed thumbnail strip) */
// the slides are the designs themselves: the poster is the thumbnail and, blurred, the background
const FORMAT_SLIDES = () => {
  const plan = [['poster-a3', 4], ['print-10', 3], ['poster-a5', 3]], used = new Set(), out = [];
  const label = { 'poster-a3': 'A3 poster', 'poster-a5': 'A5 poster', 'print-10': '10×10 print' };
  plan.forEach(([f, n]) => {
    P.filter(p => !used.has(p.slug) && variant(p, f)).slice(0, n).forEach(p => {
      used.add(p.slug); const v = variant(p, f);
      out.push({ t: albumText(p), by: p.artist, img: imgSrc(v.image), fmt: label[f], price: v.price, href: `/product/${p.slug}?format=${f}` });
    });
  });
  // interleave the formats so neighbours differ
  return out.sort((x, y) => (out.indexOf(x) % 4) - (out.indexOf(y) % 4) || out.indexOf(x) - out.indexOf(y));
};
function formatsHTML() {
  const S = FORMAT_SLIDES(), reps = 3;
  return `
  <section class="fmts" id="fmts" data-section="THE REST OF THE WALL" aria-roledescription="carousel" aria-label="Posters and prints">
    <div class="fmts__bgs" aria-hidden="true">${S.map((x, i) => `<img class="fmts__bg${i === 0 ? ' is-on' : ''}" src="${x.img}" alt="" loading="lazy" decoding="async">`).join('')}</div>
    <i class="fmts__plus fmts__plus--tl" aria-hidden="true"></i><i class="fmts__plus fmts__plus--tr" aria-hidden="true"></i>
    <i class="fmts__plus fmts__plus--bl" aria-hidden="true"></i><i class="fmts__plus fmts__plus--br" aria-hidden="true"></i>
    <div class="fmts__in">
      <div class="cap fmts__cap">EVERYTHING · POSTERS &amp; PRINTS · <span data-fn>01</span> / ${String(S.length).padStart(2, '0')}</div>
      <div class="fmts__titles">${S.map((x, i) => `<p class="fmts__t${i === 0 ? ' is-on' : ''}"${i ? ' aria-hidden="true"' : ''}>${esc(x.t)}</p>`).join('')}</div>
      <div class="fmts__strip">
        <button class="fmts__arr fmts__arr--prev" type="button" data-fp aria-label="Previous design"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button class="fmts__arr fmts__arr--next" type="button" data-fx aria-label="Next design"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
        <div class="fmts__track">${Array.from({ length: reps }, (_, r) => S.map((x, i) => `<button class="fmts__th" type="button" data-k="${r * S.length + i}" aria-label="${esc(x.t)} by ${esc(x.by)}"${r === 1 ? '' : ' tabindex="-1"'}><img src="${x.img}" alt="" loading="lazy" decoding="async"></button>`).join('')).join('')}</div>
        <span class="fmts__frame" aria-hidden="true"></span>
      </div>
      <div class="fmts__caps">${S.map((x, i) => `<div class="fmts__c${i === 0 ? ' is-on' : ''}"${i ? ' aria-hidden="true"' : ''}><p>${esc(x.by)} · ${esc(x.fmt)} · <span class="num">${money(x.price)}</span></p>${ctaShop('View this design', x.href, '', { sm: true, cls: 'fmts__go', attrs: i ? ' tabindex="-1"' : '' })}</div>`).join('')}</div>
    </div>
  </section>`;
}
function mountFormats() {
  const root = document.getElementById('fmts'); if (!root) return;
  const n = FORMAT_SLIDES().length, track = root.querySelector('.fmts__track'), ths = [...root.querySelectorAll('.fmts__th')];
  const bgs = [...root.querySelectorAll('.fmts__bg')], ts = [...root.querySelectorAll('.fmts__t')], cs = [...root.querySelectorAll('.fmts__c')];
  const fn = root.querySelector('[data-fn]'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let k = n, timer = 0, visible = false, hold = false;
  const place = (animate = true) => {
    const th = ths[k], strip = track.parentElement;
    track.style.transition = animate && !reduce ? '' : 'none';
    track.style.transform = `translateX(${strip.clientWidth / 2 - (th.offsetLeft + th.offsetWidth / 2)}px)`;
    if (!animate) { track.offsetWidth; track.style.transition = ''; }
    const i = k % n;
    ths.forEach((t, j) => t.classList.toggle('is-on', j === k));
    [bgs, ts, cs].forEach(list => list.forEach((el, j) => { el.classList.toggle('is-on', j === i); if (el.tagName !== 'IMG') el.setAttribute('aria-hidden', j === i ? 'false' : 'true'); }));
    cs.forEach((c, j) => c.querySelector('a').tabIndex = j === i ? 0 : -1);
    fn.textContent = String(i + 1).padStart(2, '0');
  };
  const go = to => {
    k = to; place(true);
    // stay in the middle copy so the strip never runs out
    clearTimeout(go.t); go.t = setTimeout(() => { if (k < n || k >= 2 * n) { k = n + (k % n); place(false); } }, 650);
    restart();
  };
  // always moves on by itself while on screen; a click/swipe just restarts the 4s count
  const restart = () => { clearInterval(timer); if (visible) timer = setInterval(() => go(k + 1), 4000); };
  // the design in the frame is the way in: tapping it, its title or the backdrop opens it
  const openCur = () => { const a = cs[k % n] && cs[k % n].querySelector('a'); if (a) navigate(a.getAttribute('href')); };
  root.querySelector('.fmts__titles').addEventListener('click', openCur);
  root.querySelector('[data-fp]').addEventListener('click', () => go(k - 1));
  root.querySelector('[data-fx]').addEventListener('click', () => go(k + 1));
  ths.forEach(t => {
    t.addEventListener('click', () => { if (+t.dataset.k === k) openCur(); else go(+t.dataset.k); });
    t.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') e.preventDefault(); });   // no focus-scroll on touch
  });
  root.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(k + 1); if (e.key === 'ArrowLeft') go(k - 1); });
  let sx = 0, sy = 0;
  root.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  root.addEventListener('touchend', e => { const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) go(k + (dx < 0 ? 1 : -1)); }, { passive: true });
  const io = new IntersectionObserver(en => { visible = en[0].isIntersecting; restart(); }, { threshold: .15 });
  io.observe(root); onUnmount(() => { io.disconnect(); clearInterval(timer); clearTimeout(go.t); });
  const onR = () => place(false); addEventListener('resize', onR); onUnmount(() => removeEventListener('resize', onR));
  place(false);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(false));
}
function crateMobileHTML() {
  const list = crateList(), f0 = crateFacts(list[0]), n = list.length;
  return `
  <section class="crate crate--css" id="cratecss" data-section="BESTSELLERS">
    <div class="crate__stage">
      <div class="crate__bg" aria-hidden="true">
        <i style="background-image:url(${photo('col-g')})"></i>
        <i style="background-image:url(${photo('col-r')})"></i>
      </div>
      <div class="ccss" aria-hidden="true">${list.map((p, i) => `<a class="ccss__rec" data-i="${i}" href="/product/${p.slug}?format=vinyl" tabindex="-1">${recordHTML(p, { size: 300, eager: i < 2 })}</a>`).join('')}</div>
      <div class="crate__meta">
        <h2 class="crate__head">Bestsellers</h2>
        <dl class="crate__rows" aria-live="polite">
          <div><dt>ALBUM</dt><dd><span data-cm="album">${esc(f0.album)}</span></dd></div>
          <div><dt>ARTIST</dt><dd><span data-cm="artist">${esc(f0.artist)}</span></dd></div>
        </dl>
      </div>
      <div class="crate__facts">
        <div><div class="crate__fl">THE RECORD</div><div class="crate__fv"><span class="crate__price">${priceHTML('vinyl', variant(list[0], 'vinyl').price)}</span></div></div>
        <div><div class="crate__fl"><span data-cm="otherLabel">${f0.otherLabel}</span></div><div class="crate__fv"><span data-cm="other">${esc(f0.other)}</span></div></div>
      </div>
      <div class="crate__nav">
        <button class="crate__arrow" type="button" data-crate-prev aria-label="Previous record" disabled>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <span class="crate__count mono-xs" aria-hidden="true"><span data-cm="n">01</span> / ${String(n).padStart(2, '0')}</span>
        <button class="crate__arrow" type="button" data-crate-next aria-label="Next record">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
    </div>
  </section>`;
}
function mountCrateCss() {
  const root = document.getElementById('cratecss'); if (!root) return;
  const list = crateList(), facts = list.map(crateFacts), recs = [...root.querySelectorAll('.ccss__rec')];
  const prevB = root.querySelector('[data-crate-prev]'), nextB = root.querySelector('[data-crate-next]');
  const cm = k => root.querySelector(`[data-cm="${k}"]`);
  let at = 0;
  const place = () => {
    recs.forEach((r, i) => {
      const d = i - at;
      r.classList.toggle('is-front', d === 0);
      r.style.transform = d === 0 ? 'translate(-50%,-50%)'
        : `translate(calc(-50% + ${d * 74}%), calc(-50% + ${-d * 16}%)) scale(${d > 0 ? 0.8 : 0.72})`;
      r.style.opacity = Math.abs(d) > 1 ? 0 : d === 0 ? 1 : 0.5;
      r.style.zIndex = 10 - Math.abs(d);
      r.style.pointerEvents = d === 0 ? 'auto' : 'none';
    });
    const f = facts[at];
    ['album', 'artist', 'otherLabel', 'other'].forEach(k => { const el = cm(k); if (el) el.textContent = f[k]; });
    cm('n').textContent = String(at + 1).padStart(2, '0');
    prevB.disabled = at === 0; nextB.disabled = at === list.length - 1;
  };
  const go = d => { const t = Math.max(0, Math.min(list.length - 1, at + d)); if (t !== at) { at = t; place(); try { Sound.tick(); } catch (e) {} } };
  prevB.addEventListener('click', () => go(-1));
  nextB.addEventListener('click', () => go(1));
  // horizontal swipe on the stage; vertical drags stay page scrolls
  let sx = 0, sy = 0, moved = false;
  const stage = root.querySelector('.crate__stage');
  stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; moved = false; }, { passive: true });
  stage.addEventListener('touchend', e => {
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { moved = true; go(dx < 0 ? 1 : -1); }
  }, { passive: true });
  recs.forEach(r => r.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }));
  place();
}
function crateHTML() {
  const list = crateList(), f0 = crateFacts(list[0]), n = list.length;
  return `
  <!-- 3 ============ BESTSELLERS: THE CRATE ============
       Records on a diagonal, like flipping through a crate at the stall.
       Arrows (or a swipe) bring the next one to the front; click it to open it. -->
  <section class="crate ground" id="crate" data-section="BESTSELLERS" style="--steps:${CRATE_SCROLL}">
    <!-- a live wallpaper behind the records (wallpaper.js); the collage shows if WebGL can't -->
    <div class="crate__stage" tabindex="-1">
      <div class="crate__bg" aria-hidden="true">
        <i style="background-image:url(${photo('col-g')})"></i>
        <i style="background-image:url(${photo('col-r')})"></i>
        <div class="crate__wall" id="cratewall"></div>
      </div>
      <div class="crate__gl" aria-hidden="true"></div>
      <svg class="crate__scribble" aria-hidden="true"><path pathLength="1"/></svg>
      <div class="crate__meta">
        <h2 class="crate__head">Bestsellers</h2>
        <dl class="crate__rows" aria-live="polite">
          <div><dt>ALBUM</dt><dd><span data-cm="album">${esc(f0.album)}</span></dd></div>
          <div><dt>ARTIST</dt><dd><span data-cm="artist">${esc(f0.artist)}</span></dd></div>
          <div><dt>COLLECTION</dt><dd><span data-cm="collection">${esc(f0.collection)}</span></dd></div>
        </dl>
        <div class="crate__hint mono-xs" aria-hidden="true"><span class="crate__hint-d">SCROLL OR USE THE ARROWS TO FLIP THROUGH<br>CLICK THE RECORD TO OPEN IT</span><span class="crate__hint-m">SWIPE OR USE THE ARROWS · TAP TO OPEN</span></div>
      </div>
      <div class="crate__facts">
        <div><div class="crate__fl">THE RECORD</div><div class="crate__fv"><span class="crate__price">${priceHTML('vinyl', variant(P.find(x => albumText(x) === f0.album) || P[0], 'vinyl').price)}</span></div></div>
        <div><div class="crate__fl"><span data-cm="otherLabel">${f0.otherLabel}</span></div><div class="crate__fv"><span data-cm="other">${esc(f0.other)}</span></div></div>
      </div>
      <div class="crate__nav">
        <button class="crate__arrow" type="button" data-crate-prev aria-label="Previous record" disabled>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <span class="crate__count mono-xs" aria-hidden="true"><span data-cm="n">01</span> / ${String(n).padStart(2, '0')}</span>
        <button class="crate__arrow" type="button" data-crate-next aria-label="Next record">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
      <a class="crate__open sr-focus" href="/product/${list[0].slug}" data-crate-open>Open ${esc(f0.album)} by ${esc(f0.artist)}</a>
    </div>
  </section>`;
}
function mountCrateSection(onUnmount) {
  const root = document.getElementById('crate'); if (!root) return null;
  const list = crateList(), facts = list.map(crateFacts);
  const cm = k => root.querySelector(`[data-cm="${k}"]`);
  const prevB = root.querySelector('[data-crate-prev]'), nextB = root.querySelector('[data-crate-next]');
  const openA = root.querySelector('[data-crate-open]');
  let shown = 0;
  const swap = (i) => {
    prevB.disabled = i <= 0; nextB.disabled = i >= list.length - 1;
    cm('n').textContent = String(i + 1).padStart(2, '0');
    openA.href = '/product/' + list[i].slug;
    openA.textContent = `Open ${facts[i].album} by ${facts[i].artist}`;
    if (i === shown) return; const dir = i > shown ? 1 : -1; shown = i;
    const f = facts[i];
    ['album', 'artist', 'collection', 'otherLabel', 'other'].forEach((k, j) => {
      const el = cm(k); if (!el || el.textContent === f[k]) return;
      el.textContent = f[k];
      if (!RM() && el.animate) {
        try {
          el.animate([{ transform: `translateY(${dir * 105}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
            { duration: 420, delay: j * 28, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
        } catch (e) {}
      }
    });
  };
  let api = null;
  if (window.mountCrate && fastGL()) {
    try {
      api = window.mountCrate(root, list.map(p => ({ slug: p.slug, image: imgSrc(variant(p, 'vinyl').image) })), {
        reducedMotion: RM(),
        onActive: (_, i) => swap(i),
        onOpen: (item) => { try { Sound.needleDrop(); } catch (e) {} go('/product/' + item.slug); }
      });
    } catch (e) { api = null; }
  }
  // the live wallpaper; ?wall=dots|chrome|blobs previews the other looks
  const wallHost = document.getElementById('cratewall');
  if (wallHost && window.mountWallpaper && !isPhone() && fastGL()) {
    try {
      const mode = new URLSearchParams(location.search).get('wall') || new URLSearchParams(routeHash().split('?')[1] || '').get('wall') || 'contours';
      const wall = window.mountWallpaper(wallHost, { mode, focus: innerWidth / innerHeight < 0.8 ? [0.5, 0.48] : [0.56, 0.5], reducedMotion: RM() });
      if (wall) { root.classList.add('crate--live'); onUnmount(() => wall.cleanup()); }
    } catch (e) {}
  }
  if (!api) { root.classList.add('crate--flat'); return null; }
  onUnmount(() => api.cleanup());
  const tick = () => { try { Sound.tick(); } catch (e) {} };
  prevB.addEventListener('click', () => { tick(); api.prev(); });
  nextB.addEventListener('click', () => { tick(); api.next(); });
  // ←/→ while anything in the crate has focus
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); api.next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); api.prev(); }
  });
  return api;
}

/* ============================== CATALOGUE ============================== */
const FORMAT_ROUTES = { vinyl: ['vinyl'], posters: ['poster-a3', 'poster-a5', 'print-10'], prints: ['print-10'] };
function filterProducts(params, routeFormats, requiredTag, only) {
  const fmts = (params.getAll('format').length ? params.getAll('format') : routeFormats) || [];
  const cols = params.getAll('collection');
  const price = params.get('price');
  let list = P.filter(p => {
    if (only && !only.has(p.slug)) return false;
    if (requiredTag && !p.tags.includes(requiredTag)) return false;
    if (fmts.length && !p.variants.some(v => fmts.includes(v.format))) return false;
    if (cols.length && !cols.some(c => p.tags.includes(c))) return false;
    if (price) {
      const matchVariants = fmts.length ? p.variants.filter(v => fmts.includes(v.format)) : p.variants;
      const f = matchVariants.length ? Math.min(...matchVariants.map(v => v.price)) : p.from;
      if (price === 'u200' && f >= 200) return false;
      if (price === '200-500' && (f < 200 || f > 500)) return false;
      if (price === '500-1000' && (f < 500 || f > 1000)) return false;
      if (price === '1000+' && f < 1000) return false;
    }
    return true;
  });
  const sort = params.get('sort') || 'featured';
  if (sort === 'price-asc') list.sort((a, b) => {
    const pa = fmts.length ? Math.min(...a.variants.filter(v => fmts.includes(v.format)).map(v => v.price), a.from) : a.from;
    const pb = fmts.length ? Math.min(...b.variants.filter(v => fmts.includes(v.format)).map(v => v.price), b.from) : b.from;
    return pa - pb;
  });
  else if (sort === 'price-desc') list.sort((a, b) => {
    const pa = fmts.length ? Math.max(...a.variants.filter(v => fmts.includes(v.format)).map(v => v.price), a.from) : a.from;
    const pb = fmts.length ? Math.max(...b.variants.filter(v => fmts.includes(v.format)).map(v => v.price), b.from) : b.from;
    return pb - pa;
  });
  else if (sort === 'artist') list.sort((a, b) => a.artist.localeCompare(b.artist));
  else list.sort((a, b) => (b.featured - a.featured) || a.artist.localeCompare(b.artist));
  return list;
}
/* ---------- artist groups (vinyl and posters pages) ----------
   One card per artist instead of one per album: the artist's first design as the
   cover, their name, how many albums, and a dropdown of the albums. Each album opens
   its product page in the format being browsed. */
const FMT_TAG = { 'poster-a3': 'A3', 'poster-a5': 'A5', 'print-10': '10×10', vinyl: '12″' };
function artistGroups(list) {
  const map = new Map();
  list.forEach(p => { if (!map.has(p.artist)) map.set(p.artist, []); map.get(p.artist).push(p); });
  return [...map.entries()];
}
function artistCardHTML([artist, items], routeFormats, idx) {
  const first = items[0];
  const v0 = routeFormats.map(f => variant(first, f)).find(Boolean) || primary(first);
  const ar = v0.format === 'vinyl' || v0.format === 'print-10' ? 1 : '3/4';
  // artist cover photos for the vinyl section (photos/artist-<slug>.webp)
  const artistPhoto = null;   // artist cover photos retired: the record reads better
  const cover = v0.format === 'vinyl' && artistPhoto ? `<img class="ag__photo" src="${artistPhoto}" alt="${esc(artist)} wall" loading="lazy" decoding="async">`
    : v0.format === 'vinyl' ? recordHTML(first, { size: 210 })
    : frameHTML(v0, { style: 'height:100%;width:auto;aspect-ratio:' + v0.ratio });
  const prices = items.flatMap(p => routeFormats.map(f => variant(p, f)).filter(Boolean).map(v => v.price));
  const arh = v0.format === 'vinyl' || v0.format === 'print-10' ? 1 : 1.3333;   // tile height ÷ width, for the add chip
  const from = Math.min(...prices), id = 'ag' + idx;
  const n = items.length, word = n === 1 ? 'album' : 'albums';
  // one artist, one piece: nothing to pick between, so the card IS the product (no dropdown step)
  const only = n === 1 ? routeFormats.map(f => variant(first, f)).filter(Boolean) : [];
  if (only.length === 1) {
    const v = only[0];
    return `<div class="ag ag--solo" data-artist="${esc(artist)}" style="--arh:${arh}">
      <a class="ag__head" href="/product/${first.slug}?format=${v.format}"${artistPhoto && v.format === 'vinyl' ? '' : ` data-card="${first.slug}"`}>
        <span class="card__media ag__media" style="aspect-ratio:${ar}" data-media>${cover}</span>
        <span class="ag__meta">
          <span class="ag__name">${esc(artist)}</span>
          <span class="ag__alb">${albumOf(first)}</span>
          <span class="ag__sub"><span>${priceHTML(v.format, v.price)}</span></span>
        </span>
      </a>
      ${sizeChipsHTML(first, v.format, routeFormats)}
      <button class="ag__quick" data-add="${first.slug}|${v.format}" aria-label="Add ${esc(albumText(first))} by ${esc(artist)} to cart"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/><path d="M12 12v4M10 14h4"/></svg><span class="card__addt">Add to cart</span></button>
    </div>`;
  }
  // Several albums (or several sizes): the card opens the lead album's own page, and the albums
  // are chosen there (see albumPickHTML). No dropdown step on the catalogue.
  const lead = items.find(p => routeFormats.some(f => variant(p, f))) || first;
  const lv = routeFormats.map(f => variant(lead, f)).find(Boolean) || primary(lead);
  return `<div class="ag ag--go" data-artist="${esc(artist)}">
    <a class="ag__head" href="/product/${lead.slug}?format=${lv.format}" aria-label="${esc(artist)}: ${n} ${word}, from ${money(from)}">
      <span class="card__media ag__media${n > 1 ? ' ag__media--stack' : ''}" style="aspect-ratio:${ar}">${cover}</span>
      <span class="ag__meta">
        <span class="ag__name">${esc(artist)}</span>
        ${n === 1 ? `<span class="ag__alb">${albumOf(lead)}</span>` : ''}
        <span class="ag__sub">${n > 1 ? `<span class="ag__n">${n} ${word}</span>` : ''}<span>from ${routeFormats.length === 1 ? priceHTML(routeFormats[0], from) : money(from)}</span></span>
      </span>
      <span class="ag__chev ag__chev--go" aria-hidden="true"></span>
      <span class="ag__choose" aria-hidden="true">Choose ${n > 1 ? 'album' : 'size'}<i>→</i></span>
    </a>
  </div>`;
}
/* Poster cards: pick the size on the card itself (A3 / A5 / 10×10), the way poster stores let you
   buy straight from the grid. The chip swaps the price, the add button and the link. */
const CHIP_FMTS = ['poster-a3', 'poster-a5', 'print-10'];
function sizeChipsHTML(p, sel, routeFormats) {
  if (!routeFormats.some(f => CHIP_FMTS.includes(f))) return '';
  const vs = CHIP_FMTS.map(f => variant(p, f)).filter(Boolean);
  if (vs.length < 2) return '';
  return `<div class="chips" role="group" aria-label="Size">${vs.map(x => `<button type="button" class="chip${x.format === sel ? ' is-on' : ''}" data-chip="${p.slug}|${x.format}" aria-pressed="${x.format === sel}">${FMT_TAG[x.format]}</button>`).join('')}</div>`;
}
function sizeTabsHTML(active) {
  return `<nav class="stabs" aria-label="Poster sizes">${SIZE_TABS.map(t => `<a class="stab${t.key === active ? ' is-on' : ''}" href="${t.href}"${t.key === active ? ' aria-current="page"' : ''}>
      <span class="stab__name">${t.short || t.name}</span>
      ${t.f ? `<span class="stab__meta mono-xs num">${money(FMT[t.f].price)}</span>` : `<span class="stab__meta mono-xs">every size</span>`}
    </a>`).join('')}</nav>`;
}
/* vinyl: every record, or the same records grouped by artist, plus a quick row of artists */
function vinylTabsHTML(active, list) {
  const nArt = new Set(withVinyl.map(p => p.artist)).size;
  const tabs = [['all', '/vinyl', 'Every record', withVinyl.length + ' designs'], ['artists', '/vinyl-by-artist', 'By artist', nArt + ' artists']];
  const counts = new Map();
  withVinyl.forEach(p => counts.set(p.artist, (counts.get(p.artist) || 0) + 1));
  const TOP = ['The Weeknd', 'Travis Scott', 'Taylor Swift', 'Billie Eilish'];
  const pages = Object.assign({}, SITE.artistMeta || {}, SITE.artistPages || {});
  const rank = a => TOP.includes(a) ? TOP.indexOf(a) : TOP.length;   // best-selling artists lead
  const arts = [...counts.keys()].filter(a => pages[artistSlug(a)])
    .sort((a, b) => (rank(a) - rank(b)) || (counts.get(b) - counts.get(a)) || a.localeCompare(b))
    .slice(0, 14);
  const chips = active === 'all' && arts.length ? `<nav class="vchips" aria-label="Shop vinyl by artist">
      ${arts.map(a => `<a class="vchip" href="/artist/${artistSlug(a)}?format=vinyl">${esc(a)}</a>`).join('')}
      <a class="vchip vchip--all" href="/vinyl-by-artist">All artists →</a></nav>` : '';
  return `<nav class="stabs stabs--vinyl${chips ? '' : ' stabs--solo'}" aria-label="Browse vinyl">${tabs.map(([k, href, name, meta]) => `<a class="stab${k === active ? ' is-on' : ''}" href="${href}"${k === active ? ' aria-current="page"' : ''}>
      <span class="stab__name">${name}</span><span class="stab__meta mono-xs num">${meta}</span></a>`).join('')}</nav>${chips}`;
}
function viewCatalog(category, subType, params) {
  let routeFormats = [];
  let h1 = '', sub = '';
  let targetFormat = null;
  let requiredTag = null;
  let only = null, landing = null;

  if (category === 'vinyl') {
    routeFormats = ['vinyl'];
    targetFormat = 'vinyl';
    h1 = subType === 'artists' ? 'Vinyl by artist.' : 'Vinyl Records India.';
    sub = subType === 'artists'
      ? 'Every artist we make records for. Pick one, then the album. ' + money(FMT.vinyl.price) + ' each, wall hook included.'
      : 'Authentic 12-inch upcycled records with iconic album art on the centre label. Made to hang, not to play. Wall hook included, ' + money(FMT.vinyl.price) + ' each, with free delivery across India over ' + money(SHIP.freeFrom) + '.';
  } else if (category === 'posters') {
    h1 = 'Posters.';
    sub = 'A3 and A5 posters, and 10×10 square prints of the albums that mattered.';

    let selSizes = params.getAll('size').filter(s => s !== 'all');
    if (!selSizes.length && subType) {
      if (subType === 'a3' || subType === 'poster-a3') selSizes = ['poster-a3'];
      else if (subType === 'a5' || subType === 'poster-a5') selSizes = ['poster-a5'];
      else if (subType === '10x10' || subType === 'print-10' || subType === 'prints') selSizes = ['print-10'];
    }
    if (!selSizes.length) selSizes = ['poster-a3'];   // no "all posters" view: the posters page opens on A3

    const one = selSizes.length === 1 ? SIZE_TABS.find(t => t.f === selSizes[0]) : null;
    if (one) { h1 = one.name + '.'; sub = `${one.dim} · ${money(FMT[one.f].price)} each. Pick an artist, then the album.`; }
    if (selSizes.length) {
      routeFormats = selSizes;
      targetFormat = selSizes.length === 1 ? selSizes[0] : 'posters';
    } else {
      routeFormats = ['poster-a3', 'poster-a5', 'print-10'];
      targetFormat = 'posters';
    }
  } else if (category === 'collections') {
    const colSlug = subType || 'the-classics';
    const c = COLS.find(x => x.slug === colSlug) || COLS[0];
    requiredTag = c.slug;
    h1 = `${c.name}.`;
    sub = c.desc;
    const reqFmts = params.getAll('format');
    if (reqFmts.length === 1) {
      targetFormat = reqFmts[0];
      routeFormats = reqFmts;
    } else if (reqFmts.length > 1) {
      targetFormat = null;
      routeFormats = reqFmts;
    } else {
      targetFormat = null;
      routeFormats = [];
    }
  } else if (category === 'landing') {
    // a page written for a search ("vinyl record wall decor") or an artist: a fixed set of products
    landing = subType;
    only = new Set(landing.items);
    h1 = esc(landing.h1);
    sub = esc(landing.sub);
    const reqFmts = params.getAll('format');
    routeFormats = reqFmts.length ? reqFmts : (landing.formats || []);
    targetFormat = routeFormats.length === 1 ? routeFormats[0] : (routeFormats.length ? routeFormats : (landing.cardFormats || null));
  } else {
    routeFormats = ['vinyl'];
    targetFormat = 'vinyl';
    h1 = 'Vinyl Records India.';
    sub = 'Authentic 12-inch upcycled records with iconic album art on the centre label. Made to hang, not to play. Wall hook included, ' + money(FMT.vinyl.price) + ' each, with free delivery across India over ' + money(SHIP.freeFrom) + '.';
  }

  const list = filterProducts(params, routeFormats, requiredTag, only);
  const cnt = f => P.filter(p => p.variants.some(v => v.format === f)).length;
  const posterTotal = P.filter(p => p.variants.some(v => ['poster-a3', 'poster-a5', 'print-10'].includes(v.format))).length;
  const on = (k, v) => params.getAll(k).includes(v) ? 'checked' : '';
  const shown = +(params.get('n') || 100);
  // vinyl shows every record; the artist view lives at /vinyl-by-artist
  const byArtist = (category === 'vinyl' && subType === 'artists') || category === 'posters';
  const groups = byArtist ? artistGroups(list) : null;
  const total = byArtist ? groups.length : list.length;

  let railContentHTML = '';
  if (category === 'landing') {
    const inPage = P.filter(p => only.has(p.slug));
    const fmtOpts = [['vinyl', 'Vinyls'], ['poster-a3', 'A3 Poster'], ['poster-a5', 'A5 Poster'], ['print-10', '10×10 Format']]
      .filter(([v]) => !(landing.formats || []).length || landing.formats.includes(v))
      .map(([v, l]) => [v, l, inPage.filter(p => p.variants.some(x => x.format === v)).length]).filter(x => x[2]);
    railContentHTML = fmtOpts.length > 1 ? `<div class="rail__grp"><p class="lbl">Format</p>
      ${fmtOpts.map(([v, l, count]) => `<label class="chk"><input type="checkbox" data-f="format" value="${v}" ${on('format', v)}><span>${l}</span><span class="n num">${count}</span></label>`).join('')}
    </div>` : '';
  } else if (category === 'collections') {
    const colSlug = requiredTag;
    const countInCol = f => P.filter(p => p.tags.includes(colSlug) && p.variants.some(v => v.format === f)).length;
    railContentHTML = `
      <div class="rail__grp"><p class="lbl">Collection</p>
        ${COLS.map(c => `
          <label class="chk">
            <input type="radio" name="col_nav" data-f="col_nav" value="${c.slug}" ${c.slug === colSlug ? 'checked' : ''}>
            <span>${esc(c.name)}</span>
            <span class="n num">${P.filter(p => p.tags.includes(c.slug)).length}</span>
          </label>
        `).join('')}
      </div>
      <div class="rail__grp"><p class="lbl">Format</p>
        ${[
          ['vinyl', 'Vinyls', countInCol('vinyl')],
          ['poster-a3', 'A3 Poster', countInCol('poster-a3')],
          ['poster-a5', 'A5 Poster', countInCol('poster-a5')],
          ['print-10', '10×10 Format', countInCol('print-10')]
        ].map(([v, l, count]) => `
          <label class="chk">
            <input type="checkbox" data-f="format" value="${v}" ${on('format', v)}>
            <span>${l}</span>
            <span class="n num">${count}</span>
          </label>
        `).join('')}
      </div>
    `;
  } else {
    let sizeFilterHTML = '';
    if (category === 'posters') {
      const hasExplicitSize = params.has('size') ? params.getAll('size').filter(s => s !== 'all').length > 0 : Boolean(subType);
      const isAllChecked = !hasExplicitSize;
      const isA3Checked = hasExplicitSize && routeFormats.includes('poster-a3');
      const isA5Checked = hasExplicitSize && routeFormats.includes('poster-a5');
      const is10x10Checked = hasExplicitSize && routeFormats.includes('print-10');

      sizeFilterHTML = `
        <div class="rail__grp"><p class="lbl">Size</p>
          <label class="chk">
            <input type="checkbox" data-f="size" value="all" ${isAllChecked ? 'checked' : ''}>
            <span>All Poster</span>
            <span class="n num">${posterTotal}</span>
          </label>
          <label class="chk">
            <input type="checkbox" data-f="size" value="poster-a3" ${isA3Checked ? 'checked' : ''}>
            <span>A3 Poster</span>
            <span class="n num">${cnt('poster-a3')}</span>
          </label>
          <label class="chk">
            <input type="checkbox" data-f="size" value="poster-a5" ${isA5Checked ? 'checked' : ''}>
            <span>A5 Poster</span>
            <span class="n num">${cnt('poster-a5')}</span>
          </label>
          <label class="chk">
            <input type="checkbox" data-f="size" value="print-10" ${is10x10Checked ? 'checked' : ''}>
            <span>10×10 Format</span>
            <span class="n num">${cnt('print-10')}</span>
          </label>
        </div>`;
    }

    railContentHTML = `
      ${sizeFilterHTML}
      <div class="rail__grp"><p class="lbl">Collection</p>
        ${COLS.map(c => `<label class="chk"><input type="checkbox" data-f="collection" value="${c.slug}" ${on('collection', c.slug)}><span>${esc(c.name)}</span><span class="n num">${P.filter(p => p.tags.includes(c.slug) && p.variants.some(v => routeFormats.includes(v.format))).length}</span></label>`).join('')}
      </div>
    `;
  }

  let topContentHTML = '';
  if (category === 'posters' && photo('poster-wall')) {
    const heroPic = photo('prints-spread') || photo('poster-wall');
    const heroAlt = heroPic === photo('poster-wall') ? 'Album cover posters hung on a bedroom wall' : 'PastForward album posters spread across a table';
    topContentHTML = `
      <div class="posters-hero">
        <div class="posters-hero__frame">
          <img class="posters-hero__img" src="${heroPic}" alt="${heroAlt}" loading="eager" fetchpriority="high">
          <!-- Soft bottom gradient, thinned on phone -->
          <div class="posters-hero__grad"></div>
          <div class="posters-hero__content">
            <div class="posters-hero__left">
              <span class="mono-xs posters-hero__eyebrow">Wall Decor · On The Wall</span>
              <h1 class="d-l posters-hero__title">${h1}</h1>
              <p class="body-l posters-hero__sub">${sub}</p>
            </div>
            <div class="posters-hero__right">
              <span class="mono-xs posters-hero__badge">${FMT[targetFormat] ? `${money(FMT[targetFormat].price)} each` : `From ${money(FMT['poster-a5'].price)}`}${SHIP.label ? ' · ' + esc(SHIP.label) : ''}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  } else if (category === 'vinyl' && photo('vinyl-wall')) {
    topContentHTML = `
      <div class="posters-hero">
        <div class="posters-hero__frame">
          <img class="posters-hero__img" src="${photo('vinyl-wall')}" alt="Real vinyl records hung on a gallery wall" style="object-position:center 40%" loading="eager" fetchpriority="high">
          <!-- Soft bottom gradient, thinned on phone -->
          <div class="posters-hero__grad"></div>
          <div class="posters-hero__content">
            <div class="posters-hero__left">
              <span class="mono-xs posters-hero__eyebrow">Wall Decor · Real Records</span>
              <h1 class="d-l posters-hero__title">${h1}</h1>
              <p class="body-l posters-hero__sub">${sub}</p>
            </div>
            <div class="posters-hero__right">
              <span class="mono-xs posters-hero__badge">${money(FMT.vinyl.price)} · Free delivery from ${money(SHIP.freeFrom)}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  } else {
    topContentHTML = `
      <div class="masthead" style="border:0;padding-bottom:28px">
        <h1 class="d-l">${h1}</h1>
        <p class="body-l dim measure" style="margin-top:14px">${sub}</p>
      </div>
    `;
  }

  return `<div class="wrap sec" style="padding-top:calc(var(--nav-h) + 40px)">
    ${topContentHTML}
    ${landing && landing.copyFirst ? landingCopyHTML(landing) + `<h2 class="mono-xs dim lcopy__shophead">${esc(landing.shopHeading || 'The pieces')}</h2>` : ''}
    ${category === 'vinyl' ? vinylTabsHTML(subType === 'artists' ? 'artists' : 'all', list) : ''}
    ${category === 'posters' ? sizeTabsHTML((SIZE_TABS.find(t => t.f === routeFormats[0]) || {}).key) : ''}
    <div class="shop">
      <aside class="rail" id="rail" aria-label="Filters">
        ${railContentHTML}
      </aside>
      <div>
        <div class="shop__bar">
          <div style="display:flex;align-items:center;gap:12px">
            <button class="btn btn--secondary filterbtn" id="filtertgl" aria-expanded="false" aria-controls="rail">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
              <span>Filter</span>
            </button>
            <span class="mono dim num">${list.length} piece${list.length === 1 ? '' : 's'}</span>
          </div>
          <span class="sortw"><select class="sort" id="sort" aria-label="Sort">
            ${[['featured', 'Featured'], ['price-asc', 'Price low→high'], ['price-desc', 'Price high→low'], ['artist', 'Artist A→Z']]
              .map(([v, l]) => `<option value="${v}" ${(params.get('sort') || 'featured') === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select></span>
        </div>
        ${activePills(params)}
        ${category === 'posters' ? anyAlbumHTML('', routeFormats[0]) : ''}
        ${list.length ? `${byArtist
            ? `<div class="grid ag-grid" id="agrid">${groups.slice(0, shown).map((g, i) => artistCardHTML(g, routeFormats, i)).join('')}</div>`
            : `<div class="grid" id="grid">${list.slice(0, shown).map(p => cardHTML(p, targetFormat)).join('')}</div>`}
          ${total > shown ? `<div style="text-align:center;margin-top:48px"><button class="btn btn--secondary" id="loadmore"><span class="btn__mag">Load more</span></button></div>` : ''}
          ${category === 'posters' ? '' : anyAlbumHTML('', FMT[targetFormat] ? targetFormat : 'vinyl')}`
        : `<div style="padding:80px 0;text-align:center">
            <p class="d-s">Nothing matches that combination.</p>
            <p class="body-s dim" style="margin:8px 0 20px">Loosen a filter.</p>
            <button class="btn btn--secondary" data-clear><span class="btn__mag">Clear all</span></button></div>`}
      </div>
    </div>${category === 'vinyl' && subType === 'artists' ? allArtistsHTML() : ''}${catalogGuidesHTML(category)}${landing && !landing.copyFirst ? landingCopyHTML(landing) : ''}${category === 'collections' && (SITE.collectionCopy || {})[subType] ? landingCopyHTML(SITE.collectionCopy[subType]) : ''}</div>`;
}
function catalogGuidesHTML(category) {
  if (category === 'vinyl') return `<p class="lcopy__links body-s">Guides: <a href="/vinyl-record-wall-decor">Vinyl record wall decor</a> · <a href="/how-to-hang-vinyl-records-on-a-wall">How to hang vinyl records on a wall</a> · <a href="/bundles">3-record bundle (₹2,499)</a> · <a href="/custom">Order a custom vinyl</a></p>`;
  if (category === 'posters') return `<p class="lcopy__links body-s">Guides: <a href="/album-cover-posters">Album cover posters</a> · <a href="/poster-size-guide">Poster size guide (A3, A5 &amp; 10×10)</a> · <a href="/best-music-posters-india">Best music posters in India</a> · <a href="/rap-posters">Rap posters</a> · <a href="/posters-for-bedroom">Bedroom wall layouts</a></p>`;
  return '';
}
function allArtistsHTML() {
  const a = Object.entries(Object.assign({}, SITE.artistMeta || {}, SITE.artistPages || {})).sort((x, y) => x[1].name.localeCompare(y[1].name));
  return a.length ? `<nav class="lcopy allart" aria-label="Every artist"><h2 class="d-s">Every artist</h2>
    <p class="dim">${a.map(([k, v]) => `<a href="/artist/${k}">${esc(v.name)}</a>`).join(' · ')}</p></nav>` : '';
}
/* a paragraph, unless the text brings its own blocks (a table, a list). Same rule as copy_block() in build.py */
const copyBlock = t => /<(table|ol|ul|p)\b/.test(t) ? `<div class="dim lcopy__block">${t}</div>` : `<p class="dim">${t}</p>`;
function landingCopyHTML(L) {
  if (!L || (!(L.sections && L.sections.length) && !(L.faq && L.faq.length))) return '';
  const pics = (L.photos || []).map(([k, alt]) => photo(k) ? `<figure class="lcopy__pic"><img src="${photo(k)}" alt="${esc(alt)}" loading="lazy" decoding="async"><figcaption>${esc(alt)}</figcaption></figure>` : '').join('');
  // guides (copyFirst) read top to bottom above the pieces; shop pages keep their words under the grid
  const secs = (L.sections || []).map(([h, t]) => `<div><h2 class="d-s">${esc(h)}</h2>${copyBlock(t)}</div>`).join('');
  const faq = (L.faq || []).map(([q, a]) => `<div><h3 class="body-l">${esc(q)}</h3>${copyBlock(a)}</div>`).join('');
  return `<section class="lcopy${L.copyFirst ? ' lcopy--guide' : ''}">
    ${L.updatedLabel ? `<p class="mono-xs dim lcopy__date">${esc(L.updatedLabel)}</p>` : ''}
    ${pics ? `<div class="lcopy__pics">${pics}</div>` : ''}
    ${secs ? `<div class="lcopy__grid">${secs}</div>` : ''}
    ${faq ? `<div class="lcopy__faq"><h2 class="mono-xs dim">Questions</h2>${faq}</div>` : ''}
  </section>`;
}
function viewShop(routeKey, params) {
  return viewCatalog(routeKey || 'vinyl', null, params);
}
function activePills(params) {
  const items = [];
  params.getAll('size').forEach(v => {
    const lbl = v === 'poster-a3' ? 'A3 Poster' : v === 'poster-a5' ? 'A5 Poster' : v === 'print-10' ? '10×10 Format' : v;
    if (v !== 'all') items.push(['size', v, lbl]);
  });
  params.getAll('format').forEach(v => {
    const lbl = v === 'vinyl' ? 'Vinyls' : v === 'poster-a3' ? 'A3 Poster' : v === 'poster-a5' ? 'A5 Poster' : v === 'print-10' ? '10×10 Format' : (FMT[v] ? FMT[v].label : v);
    items.push(['format', v, lbl]);
  });
  params.getAll('collection').forEach(v => { const c = COLS.find(c => c.slug === v); items.push(['collection', v, c ? c.name : v]); });
  if (params.get('price')) items.push(['price', params.get('price'), params.get('price')]);
  if (!items.length) return '';
  return `<div class="pills">${items.map(([k, v, l]) => `<button class="pill" data-unset="${k}|${v}">${esc(l)} ×</button>`).join('')}
    <button class="pill" data-clear style="border-color:var(--oxblood)">Clear all</button></div>`;
}

/* ============================== PDP ============================== */
/* Which format a product page opens on: ?format=poster-a3 (links inside the site), or
   ?variant=<Shopify variant id> (what catalogue ads and Shopify's own links carry), else the first. */
function formatFromParams(p, params) {
  const f = params.get('format'); if (f && variant(p, f)) return f;
  const vid = params.get('variant');
  if (vid) { const v = p.variants.find(x => String((window.__SHOPIFY_VARIANTS__ || {})[x.sku]) === vid); if (v) return v.format; }
  return primary(p).format;
}
function artistSlug(s) { return String(s).toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
/* The albums by this artist, chosen on the product page itself. The catalogue's artist card lands
   on one album; this is where the others are. Each link keeps the format being looked at when that
   album comes in it. */
function albumPickInner(p, sel) {
  const all = P.filter(x => x.artist === p.artist);
  return all.map(x => {
    const v = variant(x, sel) || primary(x), on = x.slug === p.slug;
    // a small record of its own (the full record component is built for 200px and up)
    const th = `<span class="apick__th${v.format === 'vinyl' ? ' apick__th--rec' : ''}"><img src="${imgSrc(v.image)}" alt="" loading="lazy" decoding="async"></span>`;
    return `<a class="apick__a${on ? ' is-on' : ''}" href="/product/${x.slug}?format=${v.format}"${on ? ' aria-current="true"' : ''}>
      ${th}<span class="apick__n">${albumOf(x)}${!on && v.format !== sel ? `<span class="apick__f">${x.variants.length === 1 ? esc(FMT[v.format].label) + ' only' : 'Not in ' + esc(FMT[sel].label)}</span>` : ''}</span></a>`;
  }).join('');
}
/* the closed dropdown: the album on screen now, and a chevron */
function albumDropBtn(p, sel) {
  const v = variant(p, sel) || primary(p);
  return `<span class="apick__th${v.format === 'vinyl' ? ' apick__th--rec' : ''}"><img src="${imgSrc(v.image)}" alt="" decoding="async"></span>
    <span class="apick__n">${albumOf(p)}</span><span class="adrop__chev" aria-hidden="true"></span>`;
}
function albumPickHTML(p, sel) {
  const n = P.filter(x => x.artist === p.artist).length;
  if (n < 2) return '';
  return `<nav class="apick" id="apick" aria-label="Albums by ${esc(p.artist)}">
    <p class="apick__k mono-xs"><b>Choose the album</b><span>${esc(p.artist)} · ${n} to pick from</span></p>
    <div class="adrop" id="adrop">
      <button type="button" class="adrop__btn" id="adropbtn" aria-haspopup="true" aria-expanded="false" aria-controls="apickrow">${albumDropBtn(p, sel)}</button>
      <div class="apick__row adrop__list" id="apickrow" hidden>${albumPickInner(p, sel)}</div>
    </div>
  </nav>`;
}
function viewProduct(p, params) {
  const sel = formatFromParams(p, params);
  const shotPic = photo(getFormatPhoto(p, sel));
  const v = variant(p, sel);
  const col = COLS.find(c => p.tags.includes(c.slug));
  const related = P.filter(x => x.slug !== p.slug && (col ? x.tags.includes(col.slug) : x.artist === p.artist)).slice(0, 4);
  const rel2 = related.length ? related : P.filter(x => x.slug !== p.slug).slice(0, 4);
  return `<div class="pliq" id="pliq" aria-hidden="true"></div>
  <div class="wrap sec pdp-wrap" style="padding-top:calc(var(--nav-h) + 24px)">
    <div class="pdp__top dim">
      <span><a href="/">Home</a> / <a href="${sel === 'vinyl' ? '/vinyl' : '/posters'}" id="pdpcrumb">${sel === 'vinyl' ? 'Vinyls' : 'Posters'}</a> / <span>${esc(albumText(p))}</span></span>
      <button class="pdp__share" type="button" data-share>Share <span aria-hidden="true">↗</span></button>
    </div>
    <div class="pdp${P.filter(x => x.artist === p.artist).length > 1 ? ' pdp--pick' : ''}">
      ${albumPickHTML(p, sel)}
      <div class="pdp__media">
        <div class="pdp__stage" id="stage"><div class="roomlight"></div>
          <button class="pdp__zoom" type="button" data-zoom aria-label="See it larger"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6"/></svg></button>
          <div id="stagemedia" style="position:relative">${stageMedia(p, sel)}</div>
        </div>
        <div class="pdp__thumbs">
          ${p.variants.map(x => `<button class="pdp__thumb ${x.format === sel ? 'is-on' : ''}" data-fmt="${x.format}"${x.format === sel ? '' : ' style="display:none"'} aria-label="${esc(x.label)}">
            <img src="${imgSrc(x.image)}" alt="${esc(albumOf(p))} ${esc(x.label)} artwork by PastForward"><span>${esc(x.badge)}</span></button>`).join('')}
          ${(p.colourway || []).map(c => `<button class="pdp__thumb" data-cw="${esc(c.image)}" aria-label="${esc(c.name)} colourway"><img src="${imgSrc(c.image)}" alt="${esc(albumOf(p))} ${esc(c.name)} colourway by PastForward"></button>`).join('')}
          ${galleryThumbs(p, sel)}
          ${Object.keys(FMT).some(f => photo(getFormatPhoto(p, f))) ? `<button class="pdp__thumb pdp__thumb--photo" data-shot aria-label="${esc(shotLabel(p, sel))}"${shotPic ? '' : ' style="display:none"'}>
            ${shotPic ? `<img src="${shotPic}" alt="${esc(shotLabel(p, sel))}">` : ''}<span>${shotTag(p, sel)}</span></button>` : ''}
        </div>
      </div>
      <div class="pdp__info">
        <div class="card__artist">${((SITE.artistPages || {})[artistSlug(p.artist)] || (SITE.artistMeta || {})[artistSlug(p.artist)]) ? `<a href="/artist/${artistSlug(p.artist)}">${esc(p.artist)}</a>` : esc(p.artist)}</div>
        <h1 class="pdp__h">${albumOf(p)}</h1>
        ${pdpRatingPillHTML(p.slug)}
        <div class="num" id="pdpprice" style="font-size:1.3rem">${priceHTML(v.format, v.price)}${v.confirmPrice ? ' ' + CONFIRM('Price for this format not set yet') : ''}</div>
        <div id="pdpbundle">${pdpBundleHTML(p, sel)}</div>
        <p class="pdp__blurb" id="pdpblurb">${esc(prodBlurb(p, sel))}</p>

        <div class="fmt" style="margin-top:28px">
          ${Object.entries(FMT).map(([k, f]) => {
            const has = variant(p, k);
            return `<button data-fmt="${k}" class="${k === sel ? 'is-on' : ''}" ${has ? '' : 'disabled'} aria-pressed="${k === sel}">
              <span class="f-name">${esc(f.label)}</span>
              <span class="f-size">${esc(sizeOf(f))}</span>
              <span class="f-price num">${has ? priceHTML(k, f.price) : '—'}</span></button>`;
          }).join('')}
        </div>

        <div style="display:flex;gap:12px;margin-top:26px;flex-wrap:wrap">
          <span class="qty"><button data-pq="-1" aria-label="Decrease">−</button><span class="num" id="pdpqty">1</span><button data-pq="1" aria-label="Increase">+</button></span>
          <button class="btn btn--buy pdp__buy" style="flex:1;min-width:180px" id="pdpbuy" data-buynow><span class="btn__mag">Buy now</span></button>
        </div>
        <button class="btn btn--add pdp__atc" id="pdpadd"><span class="btn__mag">Add to cart</span><span class="btn__amt num" data-amt>${money(v.price)}</span></button>
        <div id="pdpstand">${sel === 'vinyl' ? pdpHolderHTML() : ''}</div>
        ${trustLineHTML('trustline--pdp')}${waOrderHTML('id="pdpwa"')}
        <p class="eta" id="pdpeta">${ICON_TRUCK}<span>Order today, arrives <b>${arriveWindow()}</b></span></p>
        <p class="pdp__ret">Made to order, so no change-of-mind returns. If it arrives damaged or wrong, send us a photo within 7 days and we replace it. <a href="/policies/returns">Returns policy</a></p>
        <div id="pdpaddons">${pdpAddonsHTML(p, sel)}</div>
        <div id="pdpassure">${assureHTML(sel)}</div>
        <p class="payline mono-xs dim">${payLine()}</p>

        <div class="spec" style="margin-top:28px">
          <div id="whatyouget">${sel === 'vinyl' ? 'Upcycled 12-inch record, printed centre label' : FMT[sel].label + ', printed to order on 300 GSM paper'}</div>
          <div id="hangnote">${sel === 'vinyl' ? 'Free no-drill wall hook included' : 'Ready for your wall'}</div>
        </div>

        <div style="margin-top:28px">
          <div class="acc"><button aria-expanded="false">Shipping &amp; returns <span>+</span></button>
            <div class="panel"><div class="panel__in">Delivered in ${DELIVERY} anywhere in India${SHIP.free && !SHIP.freeFrom ? ', and delivery is free' : ''}.${SHIP.free && SHIP.freeFrom ? ' ' + esc(SHIP.line) : ''} If it arrives damaged or isn't what you ordered, send us a photo within 7 days of delivery, on WhatsApp or by email, and we'll replace it, or refund you if we can't. Full details in <a href="/policies/shipping">shipping</a> and <a href="/policies/returns">returns</a>.</div></div></div>
          <div class="acc" id="hangacc" ${sel === 'vinyl' ? '' : 'hidden'}><button aria-expanded="false">How it hangs <span>+</span></button>
            <div class="panel"><div class="panel__in">Every record comes with a self-adhesive wall hook, so there's no drilling and no nails. Wipe the spot clean and dry, press the hook on firmly for 30 seconds, and give it a few hours before you hang the record. It holds best on smooth painted walls. On textured, damp or freshly painted walls, use a small nail instead. <a href="/how-to-hang-vinyl-records-on-a-wall">Full vinyl wall mounting guide</a>.</div></div></div>
          <div class="acc"><button aria-expanded="false">Care <span>+</span></button>
            <div class="panel"><div class="panel__in">Wipe with a dry cloth. Keep it out of direct sunlight — same as the original.</div></div></div>
        </div>
      </div>
    </div>

    <section class="sec" data-section="SCALE">
      <div class="secrow"><div><h2 class="secrow__h">How big it actually is</h2></div></div>
      <div class="scaleview" id="scaleview">${scaleSVG(sel)}</div>
      <p class="dim" style="margin-top:14px;font-size:.9rem">A 12-inch record is 30.5 centimetres across. Wider than most keyboards. See <a href="/how-to-hang-vinyl-records-on-a-wall" style="color:var(--cream);text-decoration:underline;text-underline-offset:3px">how to hang vinyl records on a wall</a> or compare formats in our <a href="/poster-size-guide" style="color:var(--cream);text-decoration:underline;text-underline-offset:3px">poster size guide</a>.</p>
    </section>

    ${reviewsSectionHTML({ slug: p.slug, id: 'pdpreviews', cls: 'sec revs--pdp', nowrap: true, limit: 6 })}

    <section class="sec" style="padding-top:0">
      ${secRow('You may also like', col ? '/collections/' + col.slug : '/vinyl')}
      <div class="grid">${rel2.map(cardHTML).join('')}</div>
      ${moreLinksHTML(p, col)}
    </section>

    <div class="buybar" id="buybar">
      <img class="buybar__th${sel === 'vinyl' ? ' is-rec' : ''}" id="barth" src="${imgSrc(v.image)}" alt="" decoding="async">
      <span class="buybar__t"><b>${albumOf(p)}</b><i id="barfmt">${esc(FMT[sel].label)}</i></span>
      <button class="btn btn--primary" id="baradd"><span class="btn__mag">Add to cart</span><span class="btn__amt num" data-amt>${money(v.price)}</span></button>
    </div></div>`;
}
function moreLinksHTML(p, col) {
  const more = P.filter(x => x.slug !== p.slug && x.artist === p.artist);
  const hasPage = (SITE.artistPages || {})[artistSlug(p.artist)] || (SITE.artistMeta || {})[artistSlug(p.artist)];
  if (!more.length && !hasPage && !col) return '';
  return `<nav class="pdp__more dim" aria-label="More like this">
    ${more.length ? `<h2 class="mono-xs">More from ${esc(p.artist)}</h2><p>${more.map(x => `<a href="/product/${x.slug}">${esc(albumText(x))}</a>`).join(' · ')}</p>` : ''}
    <p>${hasPage ? `<a href="/artist/${artistSlug(p.artist)}">Everything by ${esc(p.artist)}</a>` : ''}${hasPage && col ? ' · ' : ''}${col ? `Also in <a href="/collections/${col.slug}">${esc(col.name)}</a>` : ''}</p>
  </nav>`;
}
function stageMedia(p, fmt) {
  const v = variant(p, fmt);
  if (fmt === 'vinyl') return recordHTML(p, { size: 400, sheen: true, big: true, cls: 'pdp-record' });
  return frameHTML(v, { big: true, style: `width:min(${fmt === 'print-10' ? 380 : 330}px,72vw);aspect-ratio:${v.ratio}` });
}
function scaleSVG(sel) {
  const O = { 'poster-a3': [297, 420, 'A3 POSTER', '297 × 420 MM'], 'poster-a5': [148, 210, 'A5 POSTER', '148 × 210 MM'],
    'print-10': [254, 254, '10×10 PRINT', '254 × 254 MM'], vinyl: [305, 305, '12-INCH RECORD', '12-INCH'],
  };
  const baseline = 440, order = [];
  if (O[sel] && sel !== 'vinyl' && sel !== 'poster-a3') order.push(sel);
  order.push('poster-a3', 'vinyl');
  let x = 30; const nodes = [];
  order.forEach(k => {
    const [w, h, name, dim] = O[k]; const y = baseline - h; const on = k === sel;
    if (k === 'vinyl') nodes.push(`<circle class="obj ${on ? 'is-on' : ''}" cx="${x + w / 2}" cy="${y + h / 2}" r="${w / 2}"/>
      <circle cx="${x + w / 2}" cy="${y + h / 2}" r="${w * .15}" fill="none" stroke="${on ? 'var(--oxblood)' : 'var(--border-2)'}"/>`);
    else nodes.push(`<rect class="obj ${on ? 'is-on' : ''}" x="${x}" y="${y}" width="${w}" height="${h}"/>`);
    nodes.push(`<path class="dim-line" d="M${x} ${baseline + 14} L${x} ${baseline + 30} M${x + w} ${baseline + 14} L${x + w} ${baseline + 30}"/>
      <path class="dim-line" d="M${x} ${baseline + 22} L${x + w} ${baseline + 22}" marker-start="url(#a)" marker-end="url(#a)"/>
      <text class="${on ? 'on' : ''}" x="${x}" y="${baseline + 58}">${name}</text>
      <text class="sub" x="${x}" y="${baseline + 84}">${dim}</text>`);
    x += w + 56;
  });
  const total = x - 26;
  return `<svg viewBox="0 0 ${total} ${baseline + 150}" role="img" aria-label="Relative size diagram">
    <defs><marker id="a" markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto">
      <path d="M0 3.5 L7 1 L7 6 Z" fill="var(--muted)"/></marker></defs>
    ${nodes.join('')}
    <path class="dim-line" d="M30 ${baseline + 122} L130 ${baseline + 122} M30 ${baseline + 114} L30 ${baseline + 130} M130 ${baseline + 114} L130 ${baseline + 130}"/>
    <text class="sub" x="142" y="${baseline + 129}">= 10 CM</text></svg>`;
}

/* ============================== COLLECTION ============================== */
function viewCollection(slug, params) {
  return viewCatalog('collections', slug || 'the-classics', params);
}

/* ============================== CUSTOM ============================== */
/* Two ways a custom order can be confirmed:
   - canPay: the "Custom Album Artwork" product exists in Shopify (SKUs PF-CUSTOM-* in
     shopify_variants.json) -> the button takes payment on the Shopify checkout.
   - otherwise: the request goes out over WhatsApp (or email) already written, and payment
     follows by link. The page says which of the two is happening. */
function viewCustom() {
  const defaultFormat = FMT.vinyl;
  const canPay = !!customVariantId('vinyl');
  const stepsList = canPay
    ? [['01', 'Tell us the album, send a photo'], ['02', 'Pay to place the order'], ['03', 'We make it and ship it']]
    : [['01', 'Choose format & album'], ['02', 'We confirm the artwork and send a payment link'], ['03', 'We craft it and ship it']];
  return `<div class="wrap sec" style="padding-top:calc(var(--nav-h) + 56px)">
    <div class="cgrid" id="customgrid">
      <div class="cgrid__head">
        <h1 class="d-l" style="max-width:22ch">Custom Vinyl Records &amp; Custom Posters</h1>
        <p class="cprice"><b class="num">${money(defaultFormat.price)}</b> for a 12-inch record${SHIP.free && (!SHIP.freeFrom || defaultFormat.price >= SHIP.freeFrom) ? ', delivered free' : ''}. Posters from <span class="num">${money(FMT['poster-a5'].price)}</span>.</p>
        <p class="body-l dim measure" style="margin-top:14px">Not in the catalogue? Say the word. Turn any artist, album, playlist or personal artwork into custom vinyl records, or custom posters (A3, A5, 10×10). Hand-crafted and delivered across India in ${DELIVERY}.</p>
        ${trustLineHTML('trustline--pdp', 'Custom centre label, wall hook included')}
      </div>
      <div class="cprev">
        <div class="cprev__rec"><img src="${photo('disc')}" alt="" aria-hidden="true"><div id="customlabel"></div></div>
        <p class="cprev__t">Your label, as you type it</p>
      </div>
      <div class="cgrid__form">
        <form data-form="custom" data-success="Got it. We'll be in touch." class="customform">
          <div class="frow">
            <label class="field"><span>Artist <i class="req">*</i></span><input name="artist" required placeholder="e.g. Travis Scott" autocomplete="off"></label>
            <label class="field"><span>Album <i class="req">*</i></span><input name="album" required placeholder="e.g. Utopia" autocomplete="off"></label>
          </div>
          <div class="frow">
            <label class="field"><span>Track (optional)</span><input name="track" placeholder="e.g. My Eyes" autocomplete="off"></label>
            <label class="field"><span>Format <i class="req">*</i></span><select name="format" id="customformat" required><option value="" selected disabled>Choose a format</option>${Object.entries(FMT).map(([k, f]) => `<option value="${k}">${esc(f.label)} · ${money(f.price)}</option>`).join('')}</select></label>
          </div>
          <div class="frow">
            ${canPay ? '' : `<label class="field"><span>Your name <i class="req">*</i></span><input name="name" required placeholder="Your name" autocomplete="name"></label>`}
            <label class="field"><span>WhatsApp number <i class="req">*</i></span><span class="telin"><b>+91</b><input name="whatsapp" type="tel" inputmode="numeric" pattern="[6-9][0-9]{9}" placeholder="98765 43210" required autocomplete="tel-national" title="A 10-digit mobile number"></span></label>
          </div>
          ${canPay ? '' : `<label class="field"><span>Email <i class="req">*</i></span><input name="email" type="email" required placeholder="your@email.com" autocomplete="email"></label>`}
          <div class="frow">
            <label class="field"><span>Reference link (optional)</span><input name="ref" type="url" inputmode="url" placeholder="https://… Spotify, Pinterest, Instagram"></label>
            <label class="field"><span>Or upload an image (optional)</span><span class="filein"><input name="refimg" type="file" accept="image/*" id="customimg"><span class="filein__ui" id="customimgui"><b>Choose image</b><em>JPG or PNG, up to 10 MB</em></span></span></label>
          </div>
          <label class="field"><span>Notes or special requests</span><textarea name="notes" rows="3" placeholder="Tell us if you want specific album art, text, or styling"></textarea></label>

          <div class="custom-summary" id="customsummary">
            <div>
              <div class="mono-xs dim" id="customsummaryformat">Format: choose one above</div>
              <div class="body-s dim" style="margin-top:4px">Includes custom design, printing and safe packaging${SHIP.free && !SHIP.freeFrom ? ', with free delivery' : SHIP.fee && SHIP.freeFrom ? `. Delivery ${money(SHIP.fee)}, free over ${money(SHIP.freeFrom)}` : ''}</div>
            </div>
            <div style="text-align:right">
              <div class="num" id="customsummaryprice" style="font-size:1.35rem;font-weight:600;color:var(--cream)">${money(defaultFormat.price)}</div>
              <div class="mono-xs dim" style="font-size:.6rem">${canPay ? 'PAID AT CHECKOUT' : 'PAID BY LINK'}</div>
            </div>
          </div>

          ${canPay ? `<button class="btn btn--primary" id="customsubmitbtn" style="justify-self:start">
              <span class="btn__mag" id="custombtntext">Pay ${money(defaultFormat.price)} and confirm</span></button>
            <ul class="customnext body-s">
              <li><b>Next:</b> your address on Shopify's secure checkout.</li>
              <li><b>After you pay:</b> we make it to order and ship it in ${DELIVERY}.</li>
            </ul>
            <p class="payline mono-xs dim">${payLine()}</p>`
          : `<div class="btnrow">
              <button class="btn btn--primary" id="customsubmitbtn" data-via="whatsapp"><span class="btn__mag">Send request on WhatsApp</span></button>
              <button class="btn btn--secondary" data-via="email"><span class="btn__mag">Send by email</span></button>
            </div>
            <p class="body-s dim" style="margin:0">Opens with your request already written. We confirm the artwork there and send a payment link for <span id="custombtntext">${money(defaultFormat.price)}</span>.</p>`}
        </form>
        <div data-form-msg></div>
        <p class="body-s dim" style="margin-top:24px">Every piece is custom made and quality inspected before dispatch.</p>
        ${SITE.customCopy ? landingCopyHTML(SITE.customCopy) : ''}
        <div class="steps" style="margin-top:64px">
          ${stepsList.map(([n, t]) =>
            `<div class="reveal"><div class="mono num" style="color:var(--ember-ink)">${n}</div>
              <div class="d-s" style="margin-top:8px">${t}</div>${wave('wave--divider', 'margin-top:14px')}</div>`).join('')}
        </div>
      </div>
      <aside class="cgrid__side">
        <figure class="shot offright" style="margin:0 0 8px">
          <img src="${photo('printer')}" alt="Artwork printing to order" loading="lazy">
          <figcaption class="mono-xs dim">EVERY ORDER IS PRINTED TO ORDER</figcaption></figure>
        <figure class="shot offright" style="margin:24px 0 8px">
          <img src="${photo('record-in-hand')}" alt="Custom 12-inch upcycled vinyl record held in hand" loading="lazy">
          <figcaption class="mono-xs dim">REAL 12-INCH UPCYCLED RECORD</figcaption></figure>
        <p class="lbl mono dim" style="margin:26px 0 14px">Formats we can make</p>
        <div class="spec">${Object.values(FMT).map(f => `<div>${esc(f.label)}${customSize(f) ? ' · ' + esc(customSize(f)) : ''} <span class="num" style="float:right;color:var(--cream)">${money(f.price)}</span></div>`).join('')}</div>
        <p class="body-s dim" style="margin-top:18px"><a href="/how-to-hang-vinyl-records-on-a-wall" style="color:var(--cream);text-decoration:underline;text-underline-offset:3px">How to hang vinyl records on a wall</a> · <a href="/poster-size-guide" style="color:var(--cream);text-decoration:underline;text-underline-offset:3px">Poster size guide</a></p>
      </aside>
    </div>
    ${reviewsSectionHTML({ slug: 'custom', id: 'customreviews', heading: 'Custom order reviews', cls: 'sec revs--custom', nowrap: true, limit: 6 })}
    </div>`;
}
function mountCustom() {
  const host = $('#customlabel');
  const form = document.querySelector('form[data-form="custom"]');
  if (!form) return;

  const artistInput = form.querySelector('[name="artist"]'), titleInput = form.querySelector('[name="album"]');
  // arriving from search or "don't see your album?": keep what they typed, and the format they were shopping
  { const params = parseHash().params, q = (params.get('q') || '').trim().slice(0, 80), f = params.get('format'), fs = form.querySelector('[name="format"]');
    const a = (params.get('artist') || '').trim().slice(0, 80), al = (params.get('album') || '').trim().slice(0, 80);
    if (a && artistInput && !artistInput.value) artistInput.value = a;
    if (al && titleInput && !titleInput.value) titleInput.value = al;
    { const tr = (params.get('track') || '').trim().slice(0, 80), ti = form.querySelector('[name="track"]'); if (tr && ti && !ti.value) ti.value = tr; }
    if (q && titleInput && !titleInput.value) titleInput.value = q;
    if (f && fs && fs.querySelector(`option[value="${CSS.escape(f)}"]`) && !fs.value) fs.value = f; }
  if (host && window.mountVinylLabel) {
    let label;
    try { label = window.mountVinylLabel(host, { artist: artistInput?.value, title: titleInput?.value }); }
    catch (e) {}
    const sync = () => label?.update(artistInput?.value, titleInput?.value);
    artistInput?.addEventListener('input', sync);
    titleInput?.addEventListener('input', sync);
  }

  // price follows the format
  const formatSelect = form.querySelector('[name="format"]');
  const btnText = document.getElementById('custombtntext');
  const sumFormat = document.getElementById('customsummaryformat');
  const sumPrice = document.getElementById('customsummaryprice');
  const canPay = !!customVariantId('vinyl');
  const updatePrice = () => {
    const chosen = FMT[formatSelect?.value], f = chosen || FMT.vinyl;
    const fee = SHIP.free && SHIP.freeFrom && f.price < SHIP.freeFrom ? (SHIP.fee || 0) : 0;
    if (btnText) btnText.textContent = canPay ? `Pay ${money(f.price + fee)}${fee ? ' incl. delivery' : ''} and confirm` : money(f.price);
    if (sumPrice) sumPrice.textContent = money(f.price);
    if (sumFormat) sumFormat.textContent = chosen ? `Format: ${f.label}${customSize(f) ? ` (${customSize(f)})` : ''}` : 'Format: choose one above';
  };
  // WhatsApp: digits only, at most 10
  const tel = form.querySelector('[name="whatsapp"]');
  tel?.addEventListener('input', () => { let d = tel.value.replace(/\D/g, ''); if (d.length > 10) d = d.replace(/^(91|0)/, ''); d = d.slice(0, 10); if (d !== tel.value) tel.value = d; });
  // reference image: show the chosen file, refuse anything too big
  const img = $('#customimg'), ui = $('#customimgui');
  img?.addEventListener('change', () => {
    const f = img.files && img.files[0];
    if (f && f.size > 10 * 1024 * 1024) { img.value = ''; toast('That image is over 10 MB. Please pick a smaller one.'); }
    const ok = img.files && img.files[0];
    ui.classList.toggle('is-set', !!ok);
    ui.innerHTML = ok ? `<b>${esc(ok.name.length > 28 ? ok.name.slice(0, 25) + '…' : ok.name)}</b><em>Tap to change</em>` : '<b>Choose image</b><em>JPG or PNG, up to 10 MB</em>';
  });
  formatSelect?.addEventListener('change', updatePrice);
  updatePrice();
}

/* ============================== STORY ============================== */
function viewStory() {
  const objectRec = bySlug['travis-scott-utopia'] || withVinyl.find(p => p.featured) || withVinyl[0];
  const mu = 'VINYL-PASTFORWARDxMasters\' Union.webp';
  return `<!-- THE OBJECT -->
  <section class="sec ground" data-section="THE OBJECT" style="overflow:hidden;padding-top:calc(var(--nav-h) + clamp(16px, 2.5vw, 32px));padding-bottom:clamp(28px, 4vw, 56px)">
    ${col('g', 'col--soft col--mask')}
    <div class="wrap beat3-wrap">
      <div id="beat3">
        <div class="reveal beat3__visual" style="position:relative">
          <div class="beat3__discwrap">
            ${recordHTML(objectRec, { size: 300, big: true, id: 'beat3rec', style: 'width:100%' })}
          </div>
          ${plate('board-display', 'HUNG, NOT SPUN', 'f-m', 'position:relative;z-index:1;width:52%;margin:-14% 0 0 auto')}
        </div>
        <div class="beat3__copy">
          <div class="cap">THE OBJECT</div>
          <h1 class="d-l reveal" style="margin:14px 0 20px">A record you don't play.</h1>
          <p class="body-l dim reveal measure">A real 12-inch record that already had a life, pulled from a crate, cleaned up, and given the album that actually means something to you at its centre. Hung, not spun. It's the loudest thing in the room and it never makes a sound.</p>
          <div class="spec-retro reveal" role="list">
            <div class="spec-retro__item" role="listitem">
              <span class="spec-retro__bullet" aria-hidden="true"></span>
              <span class="spec-retro__text">12-INCH DIAMETER</span>
            </div>
            <div class="spec-retro__item" role="listitem">
              <span class="spec-retro__bullet" aria-hidden="true"></span>
              <span class="spec-retro__text">UPCYCLED RECORD<span class="spec-retro__dot">·</span>PRINTED CENTRE LABEL</span>
            </div>
            <div class="spec-retro__item" role="listitem">
              <span class="spec-retro__bullet" aria-hidden="true"></span>
              <span class="spec-retro__text">READY TO HANG</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <div class="wrap col-720" style="padding-top:clamp(28px, 4vw, 48px);padding-bottom:12px">
    ${eyebrow('WHERE THEY END UP')}
    <h2 class="d-l" style="margin:12px 0 0">On somebody's wall.</h2>
  </div>
  <div class="wrap" style="max-width:1120px">
    <div class="pair">
      <figure class="pair__a reveal"><img src="${photo('wall-person')}" alt="Someone looking at a finished PastForward wall" loading="lazy"></figure>
      <figure class="pair__b reveal"><img src="${photo('board-closeup')}" alt="Prints up close" loading="lazy"></figure>
    </div>
  </div>

  <div class="wrap col-720" style="padding-top:clamp(24px, 3.5vw, 44px)">
    <h2 class="d-s">How a record gets here</h2>
    ${(SITE.storyCopy || []).map(x => `<p class="body-l dim" style="margin:14px 0 0">${x}</p>`).join('')}
    <h2 class="d-s" style="margin-top:28px">Formats and sizes</h2>
    <div class="spec" style="margin-top:12px">${Object.values(FMT).map(f => `<div>${esc(f.label)}${customSize(f) ? ' · ' + esc(customSize(f)) : ''} <span class="num" style="float:right;color:var(--cream)">${money(f.price)}</span></div>`).join('')}</div>
  </div>

  <div class="wrap sec col-720" style="padding-top:clamp(24px, 3.5vw, 44px)">
    <h2 class="d-s" style="margin-top:16px">Artefacts</h2>
    <div style="display:grid;gap:24px;grid-template-columns:1fr 1fr;margin-top:22px">
      <figure style="margin:0"><div style="display:grid;place-items:center;background:var(--elevated);border:1px solid var(--border);padding:20px">
        <img src="${imgSrc(mu)}" alt="PastForward × Masters' Union record" style="width:78%;border-radius:50%" loading="lazy"></div>
        <figcaption class="mono-xs dim" style="margin-top:10px">PASTFORWARD × MASTERS' UNION — NOT FOR SALE</figcaption></figure>
      <figure style="margin:0"><div style="display:grid;place-items:center;background:var(--elevated);border:1px solid var(--border);padding:20px;height:100%">
        <img src="${imgSrc('PastForward Logo.webp')}" alt="The PastForward record-label mark" style="width:70%" loading="lazy"></div>
        <figcaption class="mono-xs dim" style="margin-top:10px">THE LABEL MARK, ESTD 2025</figcaption></figure>
    </div>
  </div>

  <!-- THE CUT: two lines of type running opposite ways, cropped by the page -->
  <section id="storymarquee" style="padding-block:clamp(34px,6vw,74px);position:relative;overflow:hidden">
    ${col('r', 'col--soft col--mask')}
    <div style="position:relative;z-index:2">
      ${marq('Designed from memory  ·  Made for now  ·', 'marq--serif', '-1')}
      <div style="height:clamp(6px,1.4vw,20px)"></div>
      ${marq('THE ALBUM THAT RAISED YOU  ·  ON YOUR WALL  ·', 'marq--shout marq--out', '1')}
    </div>
  </section>`;
}

/* ============================== FAQ / CONTACT ============================== */
function viewFaq() {
  return `<div class="wrap sec col-720" style="padding-top:calc(var(--nav-h) + 64px)">
    <h1 class="d-l">Questions.</h1>
    <p class="body-l dim" style="margin:16px 0 40px">The short answers. Anything else, <a href="/contact" style="color:var(--ember)">ask us</a>.</p>
    ${(SITE.faq || []).map(([q, a]) => `<div class="acc"><h2 class="acc__h"><button aria-expanded="false">${esc(q)} <span>+</span></button></h2>
      <div class="panel"><div class="panel__in">${a}</div></div></div>`).join('')}</div>`;
}
function viewContact() {
  return `<div class="wrap sec col-720" style="padding-top:calc(var(--nav-h) + 64px)">
    <h1 class="d-l">Talk to us.</h1>
    <p class="body-l dim" style="margin:16px 0 28px">Two reasons people usually write: an order that's already placed, or an album we haven't made yet.</p>
    <div class="reach">
      <a class="reach__a" href="${waLink('Hi PastForward, ')}" target="_blank" rel="noopener"><span class="mono-xs dim">WhatsApp</span><span>Message us</span></a>
      <a class="reach__a" href="${IG_URL}" target="_blank" rel="noopener"><span class="mono-xs dim">Instagram</span><span>@${esc(SITE.instagram)}</span></a>
      <a class="reach__a" href="mailto:${CONTACT_EMAIL}"><span class="mono-xs dim">Email</span><span>${CONTACT_EMAIL}</span></a>
    </div>
    <p class="body-s dim" style="margin:0 0 36px">Want an album that isn't in the catalogue? <a href="/custom" style="color:var(--ember)">Start a custom order</a>.</p>
    <h2 class="d-s" style="margin:0 0 18px">Or write it here</h2>
    <form data-form="contact" data-success="Message sent. We'll reply." style="display:grid;gap:18px;max-width:520px">
      <label class="field"><span>Name</span><input name="name" required autocomplete="name"></label>
      <label class="field"><span>Message</span><textarea name="message" rows="4" required placeholder="If it's about an order, include the order number"></textarea></label>
      <div class="btnrow">
        <button class="btn btn--primary" data-via="whatsapp"><span class="btn__mag">Send on WhatsApp</span></button>
        <button class="btn btn--secondary" data-via="email"><span class="btn__mag">Send by email</span></button>
      </div>
    </form><div data-form-msg></div>
    <p class="body-s dim" style="margin-top:20px">We usually reply the same day.</p></div>`;
}

/* ============================== SEARCH / CART / WALL / POLICY / 404 ============================== */
function viewSearch(params) {
  const q = params.get('q') || '';
  return `<div class="wrap sec searchwrap" style="padding-top:calc(var(--nav-h) + 56px)">
    <h1 class="d-l" style="margin-bottom:20px">Search.</h1>
    <input id="pagesearch" value="${esc(q)}" placeholder="ARTIST OR ALBUM" aria-label="Search the catalogue" autocomplete="off">
    <div id="pagesearchres" style="margin-top:36px">${searchResults(q)}</div></div>`;
}
function viewCart() {
  const m = cartMaths();
  return `<div class="wrap sec col-720" style="padding-top:calc(var(--nav-h) + 64px)">
    <h1 class="d-l">The crate.</h1>
    ${!cart.length ? `<p class="body-l dim" style="margin:20px 0 26px">Nothing in it yet.</p>
      <a class="btn btn--secondary" href="/vinyl"><span class="btn__mag">Browse the catalogue</span></a>`
    : `<div class="mono-xs dim num" style="margin:16px 0 26px">${cartCount()} IN THE CRATE</div>
      ${cartLinesHTML()}
      <div style="margin-top:28px">${freeShipHTML(m)}${holderOfferHTML() || addonHTML()}</div>
      <div class="receipt" style="margin-top:20px">
        <div class="row"><span>Subtotal</span><span>${money(m.sub)}</span></div>
        ${bundleRowsHTML(m)}
        <div class="row"><span>Delivery</span>${shippingRow(m.goods)}</div>
        <div class="row total"><span>Total</span><span>${money(m.total)}</span></div>
      </div>
      <button class="btn btn--primary" style="width:100%;margin-top:24px" data-checkout><span class="btn__mag">Checkout</span><span class="btn__amt num">${money(m.total)}</span></button>
      ${trustLineHTML()}${waOrderHTML('data-wacart', 'Or order this on WhatsApp')}
      <p class="payline mono-xs dim">${payLine()}</p>
      ${assureHTML(cart.some(l => l.format === 'vinyl') ? 'vinyl' : '')}
      <h2 class="d-s" style="margin:64px 0 20px">You might also want</h2>
      <div class="grid">${P.filter(p => p.featured).slice(0, 4).map(cardHTML).join('')}</div>`}</div>`;
}
function viewWall() {
  const ratios = [1, .707, .617, 1, .707, .617, 1, .707];
  const photoRevs = (REVIEWS.reviews || []).filter(r => r.photos && r.photos.length);
  const slots = ratios.map((r, i) => {
    const rev = photoRevs[i];
    if (!rev) return `<div class="emptyframe" style="aspect-ratio:${r}">AWAITING WALL №${i + 1}</div>`;
    const ph = rev.photos[0], label = `${rev.author}${rev.productTitle ? ' · ' + rev.productTitle : ''}`;
    const prodHref = rev.slug === 'custom' ? '/custom' : rev.slug ? '/product/' + rev.slug : '';
    return `<article class="wallshot"><button type="button" class="wallshot__pic" data-revphoto="${esc(ph.url)}" data-revalt="${esc(label)}"><img src="${esc(ph.thumb || ph.url)}" alt="${esc(label)}" loading="lazy" decoding="async"></button><div class="wallshot__cap"><span class="mono-xs">${esc(rev.author)}</span>${prodHref && rev.productTitle ? `<a class="mono-xs dim" href="${prodHref}">${esc(rev.productTitle)}</a>` : ''}</div></article>`;
  });
  return `<div class="wrap sec" style="padding-top:calc(var(--nav-h) + 64px)">
    <h1 class="d-l">Send us a wall.</h1>
    <p class="body-l dim measure" style="margin:16px 0 40px">Tag @pastforward.shop or send us a photo — the good ones go up here.</p>
    </div>
    ${bleed('wall-white', 'OURS, TO START — THE STAND, 2025', 'Ours, to start.')}
    <div class="wrap" style="padding-top:56px">
    <div class="grid">${slots.join('')}</div>
    <p class="mono-xs dim" style="margin-top:32px">${photoRevs.length ? 'Photos from verified buyers. Nothing here is a stock photo.' : 'This page is empty on purpose. Nothing here is a stock photo.'}</p></div>`;
}
/* Policy copy lives in src/site.json > policies (drafted from PastForward's answers, Nov 2026). */
function viewPolicy(slug) {
  const pol = (SITE.policies || {})[slug];
  if (!pol) return view404();
  const [title, body] = pol;
  return `<div class="wrap sec col-720" style="padding-top:calc(var(--nav-h) + 64px)">
    <h1 class="d-l">${title}.</h1>
    <div class="mono-xs dim" style="margin-top:14px">LAST UPDATED — ${esc(String(SITE.policiesUpdated || '').toUpperCase())}</div>
    <div class="policy">${body.map(([h, t]) => `<section><h2 class="d-s">${h}</h2><p class="body-l dim">${t}</p></section>`).join('')}</div>
    <nav class="policy__nav mono-xs" aria-label="Policies">${Object.entries(SITE.policies).map(([k, [t]]) => `<a href="/policies/${k}" class="${k === slug ? 'is-on' : ''}">${t}</a>`).join('')}</nav>
  </div>`;
}
function view404() {
  const p = withVinyl[3] || withVinyl[0];
  return `<div class="wrap sec" style="padding-top:calc(var(--nav-h) + 80px);position:relative;min-height:70vh">
    <div class="roomlight"></div>
    <div style="position:absolute;right:6%;top:20%;opacity:.5">${recordHTML(p, { size: 260, cls: 'spin-slow' })}</div>
    <h1 class="d-l" style="max-width:12ch;position:relative">This one's not in the crate.</h1>
    <p class="body-l dim" style="margin:18px 0 30px;position:relative">The page you're after doesn't exist, or moved.</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;position:relative">
      <a class="btn btn--primary" href="/vinyl"><span class="btn__mag">Back to the catalogue</span></a>
      <a class="btn btn--secondary" href="/"><span class="btn__mag">Home</span></a></div></div>`;
}

/* ============================== MOUNT ============================== */
window.__mount = function (seg, params) {
  const page = seg[0] || 'home';
  const needle = $('#needlelabel'); if (needle) needle.textContent = (page === 'home' ? 'HOME' : page.toUpperCase());

  if (page === 'home') {
    mountHome();
    mountCrateCss();
    mountFormats();
    const attachCrate = () => {
      const crate = mountCrateSection(onUnmount);
      if (!crate) return;
      // the first CRATE_SCROLL records slide past as you scroll through the pinned section
      const root = document.getElementById('crate');
      const onCrate = () => {
        const r = root.getBoundingClientRect(), span = root.offsetHeight - innerHeight;
        // 1 while the section is still rising into view, 0 once it's pinned: drives the fade-in from the hero
        if (innerWidth >= 768) root.style.setProperty('--enter', Math.min(1, Math.max(0, r.top / innerHeight)).toFixed(3));
        if (!window.matchMedia('(max-width:767px)').matches && span > 0 && r.top < innerHeight && r.bottom > 0) crate.fromScroll(Math.min(1, Math.max(0, -r.top / span)) * CRATE_SCROLL);
      };
      const prev = window.__onScroll;
      window.__onScroll = y => { if (prev) prev(y); onCrate(); };
      onCrate();
    };
    attachCrate();
    if (!window.mountCrate && !isPhone() && fastGL()) {
      window.__attachCrate = attachCrate;
      onUnmount(() => { window.__attachCrate = null; });
    }
  }
  if (page === 'vinyl' || page === 'vinyl-by-artist' || page === 'posters' || page === 'shop' || page === 'collections'
      || page === 'artist' || (SITE.landing || {})['/' + page] || (SITE.landingMeta || {})['/' + page]) mountCatalog(seg, params);
  if (page === 'product') mountProduct(bySlug[seg[1]], params);
  if (page === 'collections') mountCollection();
  if (page === 'search') mountSearchPage();
  if (page === 'custom') mountCustom();
  if (page === 'story') mountStory();
  if (page === 'build-your-wall') mountBuildWall();
  if (page === 'bundles') mountBundles();
  mountAccordions();
  mountMarquees();
  mountReviews();
};

function mountReviews() {
  $$('[data-revjump]').forEach(a => a.addEventListener('click', e => {
    const t = document.getElementById('pdpreviews');
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
  }));
  $$('[data-revphoto]').forEach(b => b.addEventListener('click', () => {
    openZoom(b.dataset.revphoto, b.dataset.revalt || 'Customer wall photo');
  }));
}

function mountStory() {
  const host = document.getElementById('beat3rec');
  const disc = host && host.querySelector('[data-disc]');
  if (!disc || RM()) return;
  let alive = true, angle = 0, rate = 7.5, last = performance.now();
  host.addEventListener('pointerenter', () => { rate = 0; });
  host.addEventListener('pointerleave', () => { rate = 7.5; });
  host.addEventListener('pointermove', e => {
    const bx = host.getBoundingClientRect();
    host.style.setProperty('--sheen-a', (Math.atan2(e.clientY - (bx.top + bx.height / 2), e.clientX - (bx.left + bx.width / 2)) * 180 / Math.PI - 30) + 'deg');
  });
  onUnmount(() => { alive = false; });
  (function spin(t) {
    if (!alive) return;
    angle += rate * Math.min(64, t - last) / 1000; last = t;
    disc.style.transform = `rotate(${angle.toFixed(2)}deg)`;
    requestAnimationFrame(spin);
  })(last);
}

function mountMarquees() {
  const marqs = $$('[data-marq]').map(m => ({
    el: m, t: m.querySelector('.marq__t'),
    dir: parseFloat(m.dataset.marq) || 1, x: 0, w: 0
  }));
  if (!marqs.length || RM()) return;
  marqs.forEach(m => { m.w = m.t.scrollWidth / 6; });
  let mlast = performance.now();
  let alive = true;
  let boost = 0;
  let lastY = window.scrollY || 0;
  const onScroll = () => {
    const y = window.scrollY || 0;
    const dy = Math.abs(y - lastY);
    lastY = y;
    boost = Math.min(180, boost + dy * 0.45);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onUnmount(() => {
    alive = false;
    window.removeEventListener('scroll', onScroll);
  });
  (function mloop(t) {
    if (!alive) return;
    const dt = Math.min(64, t - mlast); mlast = t;
    boost = Math.max(0, boost - dt * 0.12);
    marqs.forEach(m => {
      if (!m.w || m.w < 20) m.w = m.t.scrollWidth / 6;
      m.x -= m.dir * (26 + boost * 0.18) * dt / 1000;
      if (m.w) { if (m.x <= -m.w) m.x += m.w; if (m.x >= 0) m.x -= m.w; }
      m.t.style.transform = `translate3d(${m.x.toFixed(1)}px,0,0)`;
    });
    requestAnimationFrame(mloop);
  })(performance.now());
}

function mountAccordions() {
  $$('.acc button').forEach(b => {
    if (b.__b) return; b.__b = 1;
    b.addEventListener('click', () => {
      const panel = b.closest('.acc').querySelector('.panel'), open = b.getAttribute('aria-expanded') === 'true';
      $$('.acc button').forEach(o => { if (o !== b) { o.setAttribute('aria-expanded', 'false'); const op = o.closest('.acc').querySelector('.panel'); if (op) op.style.height = '0px'; const s = $('span', o); if (s) s.textContent = '+'; } });
      b.setAttribute('aria-expanded', String(!open));
      if (panel) panel.style.height = open ? '0px' : panel.firstElementChild.offsetHeight + 'px';
      const s = $('span', b); if (s) s.textContent = open ? '+' : '−';
    });
  });
}

function mountHome() {
  mountDial();
  mountNewYear();
  // the hero photo is what people tap first; it opens the records instead of doing nothing
  const hero = $('.stage--hero');
  if (hero) { hero.style.cursor = 'pointer'; hero.addEventListener('click', e => { if (!e.target.closest('a,button')) navigate('/vinyl'); }); }
  // laptop: arrows page a rail sideways (a phone just swipes it)
  $$('.hrail__nav button').forEach(b => b.addEventListener('click', () => {
    const r = b.closest('section').querySelector('.hrail'); if (r) r.scrollBy({ left: +b.dataset.rail * r.clientWidth * .8, behavior: 'smooth' });
  }));
  /* One rAF loop drives every disc. Each keeps its own angle, so no two records
     are ever in phase. Rate = idle spin + scroll boost + drag momentum. */
  const spins = [];
  const addSpin = (id, rate, opt = {}) => {
    const host = document.getElementById(id);
    const el = host && host.querySelector('[data-disc]');
    if (el) spins.push(Object.assign({ host, el, rate, base: rate, angle: 0, kick: 0, mom: 0 }, opt));
  };
  addSpin('droprec', 12, { boost: true, stopper: true });

  /* the flex hero disc: same drag/momentum/scratch-sound loop as every other record —
     rendered in WebGL when available (a real lit, physical disc), falling back to the
     original CSS-composited disc if WebGL can't be created for any reason. */
  (function () {
    const host = document.getElementById('fdisc');
    if (!host) return;
    const glHost = document.getElementById('fdiscgl');
    let vinylApi = null;
    if (glHost && window.mountVinyl && !isPhone() && fastGL()) {
      try { vinylApi = window.mountVinyl(glHost); } catch (e) { vinylApi = null; }
    }
    if (vinylApi) {
      onUnmount(() => vinylApi.cleanup());
      host.classList.add('is-gl');
      spins.push({ host, vinylApi, rate: 9, base: 9, angle: 0, kick: 0, mom: 0, boost: true });
    } else {
      const el = document.getElementById('fdiscspin');
      if (el) spins.push({ host, el, rate: 9, base: 9, angle: 0, kick: 0, mom: 0, boost: true });
      // phones: the photographed record spins in CSS, and the label cycles through album art
      const lab = host.querySelector('.fdisc__lab');
      if (lab) {
        host.classList.add('is-css');
        const arts = crateList().map(p => imgSrc(variant(p, 'vinyl').image)).filter(Boolean);
        let k = 0;
        const show = () => { lab.style.backgroundImage = `url("${arts[k % arts.length]}")`; k++; };
        show();
        const id = setInterval(show, 2600);
        onUnmount(() => clearInterval(id));
      }
    }
  })();

  let boost = 0, last = performance.now(), lastY = scrollY;

  let homeAlive = true;
  onUnmount(() => { homeAlive = false; });   // stop this loop when leaving the home page
  if (!RM() && spins.length) {
    (function loop(t) {
      if (!homeAlive) return;
      const dt = Math.min(64, t - last); last = t;
      // decay is defined per 60fps frame below (0.93, 0.94, 0.88 all assume a ~16.7ms
      // tick) — raise each factor to the number of 60fps frames actually elapsed so a
      // flick dies at the same real-world speed on a 120Hz screen as on a 60Hz one.
      const f = dt / 16.6667;
      boost *= Math.pow(0.94, f);
      for (const s of spins) {
        if (s.stopping) {
          const k = Math.min(1, (t - s.stopAt) / 1800);
          s.rate = s.stopFrom * Math.pow(1 - k, 2.6);
          if (k === 1) { s.stopping = false; s.stopped = true; s.base = 0; s.rate = 0; }
        }
        const paint = () => s.vinylApi ? s.vinylApi.setAngleDeg(s.angle) : (s.el.style.transform = `rotate(${s.angle}deg)`);
        if (s.dragging) { paint(); continue; }
        let rate = s.rate + (s.boost && !s.stopped ? boost : 0) + s.mom;
        s.angle += rate * dt / 1000;
        if (s.mom) { s.mom *= Math.pow(0.93, f); if (Math.abs(s.mom) < 1) s.mom = 0; }
        if (s.kick) { const step = s.kick * (1 - Math.pow(0.88, f)); s.kick -= step; s.angle += step; if (Math.abs(s.kick) < 0.2) s.kick = 0; }
        paint();
      }
      requestAnimationFrame(loop);
    })(performance.now());
  }

  /* --- drag to spin: the disc (and the artwork on it) follows the pointer --- */
  const angleAt = (host, e) => {
    const r = host.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  };
  spins.forEach(s => {
    if (RM()) return;
    s.host.setAttribute('data-cursor', 'SPIN');
    s.host.style.cursor = 'grab';
    // touch: a sideways drag spins the record; an up/down drag stays a page scroll (touch-action: pan-y)
    s.host.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') { s.pend = { x: e.clientX, y: e.clientY, id: e.pointerId, e }; return; }
      e.preventDefault();
      s.dragging = true; s.mom = 0; s.kick = 0;
      s.stopping = false; s.stopped = true;        // a dragged record is under the user's control
      s.grabAngle = angleAt(s.host, e); s.grabFrom = s.angle;
      s.lastA = s.grabAngle; s.lastT = performance.now(); s.vel = 0;
      s.host.style.cursor = 'grabbing';
      try { s.host.setPointerCapture(e.pointerId); } catch (_) {}
      Sound.scratchStart();
    });
    s.host.addEventListener('pointermove', e => {
      if (s.pend && !s.dragging) {
        const dx = e.clientX - s.pend.x, dy = e.clientY - s.pend.y;
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { s.pend = null; return; }
        if (Math.abs(dx) < 8) return;
        s.pend = null;
        s.dragging = true; s.mom = 0; s.kick = 0; s.stopping = false; s.stopped = true;
        s.grabAngle = angleAt(s.host, e); s.grabFrom = s.angle;
        s.lastA = s.grabAngle; s.lastT = performance.now(); s.vel = 0;
        try { s.host.setPointerCapture(e.pointerId); } catch (_) {}
        Sound.scratchStart();
      }
      if (!s.dragging) return;
      let cur = angleAt(s.host, e);
      let d = cur - s.lastA;
      if (d > 180) d -= 360; else if (d < -180) d += 360;   // unwrap across ±180
      const now = performance.now(), dt = Math.max(8, now - s.lastT);
      s.vel = Math.max(-1400, Math.min(1400, d / (dt / 1000)));
      s.angle += d; s.lastA = cur; s.lastT = now;
      Sound.scratchUpdate(s.vel);
    });
    const release = () => {
      s.pend = null;
      if (!s.dragging) return;
      s.dragging = false;
      s.host.style.cursor = 'grab';
      s.mom = s.vel;                                // flick carries through
      if (!s.stopper) { s.stopped = false; s.rate = s.base; }
      Sound.scratchStop();
    };
    s.host.addEventListener('pointerup', release);
    s.host.addEventListener('pointercancel', release);
  });

  // the examined record pauses under the pointer, but not while being dragged
  spins.filter(s => s.hover).forEach(s => {
    s.host.addEventListener('pointerenter', () => { if (!s.dragging) s.rate = 0; });
    s.host.addEventListener('pointerleave', () => { if (!s.dragging) s.rate = s.base; });
  });
  // pointer-tracked specular highlight (the light stays fixed while the disc turns)
  $$('.record--lg').forEach(rec => {
    rec.addEventListener('pointermove', e => {
      if (RM()) return;
      const bx = rec.getBoundingClientRect();
      const ang = Math.atan2(e.clientY - (bx.top + bx.height / 2), e.clientX - (bx.left + bx.width / 2)) * 180 / Math.PI;
      rec.style.setProperty('--sheen-a', (ang - 30) + 'deg');
    });
  });

  const hint = $('#scrollhint');
  const build = $('#wallbuild');
  const parallaxEls = $$('[data-par]');
  if (build) {
    if (window.__wbSwapTimer) {
      clearInterval(window.__wbSwapTimer);
      window.__wbSwapTimer = null;
    }

    const posterEls = Array.from(build.querySelectorAll('.wb--poster'));
    const polaEls = Array.from(build.querySelectorAll('.wb--pola'));

    const DESKTOP_POSTER_SLOTS = [
      { left: '1%', top: '8%', width: '27%', rot: -1.4, par: 0.10, z: 1 },
      { left: '31%', top: '0%', width: '31%', rot: 0.8, par: 0.20, z: 2 },
      { left: '75%', top: '14%', width: '23%', rot: -0.6, par: 0.05, z: 1 }
    ];

    const DESKTOP_POLA_SLOTS = [
      { left: '22%', top: '47%', width: '14%', rot: -7, par: 0.30, z: 10 },
      { left: '57%', top: '41%', width: '13%', rot: 5, par: 0.26, z: 11 },
      { left: '7%', top: '55%', width: '12.5%', rot: 3, par: 0.36, z: 12 },
      { left: '76.5%', top: '52%', width: '13.5%', rot: -4.5, par: 0.22, z: 13 },
      { left: '40%', top: '58%', width: '12%', rot: 8, par: 0.42, z: 14 }
    ];

    const MOBILE_POSTER_SLOTS = [
      { left: '1%', top: '4%', width: '48%', rot: -2, z: 1 },
      { left: '25%', top: '0%', width: '52%', rot: 1, z: 2 },
      { left: '51%', top: '6%', width: '48%', rot: -1.5, z: 1 }
    ];

    const MOBILE_POLA_SLOTS = [
      { left: '2%', top: '48%', width: '29%', rot: -6, z: 10 },
      { left: '23%', top: '40%', width: '28%', rot: 5, z: 11 },
      { left: '45%', top: '47%', width: '29%', rot: -3, z: 13 },
      { left: '69%', top: '42%', width: '28%', rot: 6, z: 12 },
      { left: '32%', top: '58%', width: '32%', rot: 2, z: 15 }
    ];

    let posterStep = 0;
    let polaStep = 0;
    let isPaused = false;

    const applySlots = () => {
      if (!document.getElementById('wallbuild')) {
        clearInterval(window.__wbSwapTimer);
        window.__wbSwapTimer = null;
        return;
      }
      const isMob = window.innerWidth < 768;
      const pSlots = isMob ? MOBILE_POSTER_SLOTS : DESKTOP_POSTER_SLOTS;
      const oSlots = isMob ? MOBILE_POLA_SLOTS : DESKTOP_POLA_SLOTS;

      posterEls.forEach((el, i) => {
        const slotIdx = (i + posterStep) % pSlots.length;
        const slot = pSlots[slotIdx];
        el.style.left = slot.left;
        el.style.right = 'auto';
        el.style.top = slot.top;
        el.style.width = slot.width;
        el.style.zIndex = slot.z;
        el.style.setProperty('--rot', slot.rot + 'deg');
        if (slot.par !== undefined) el.style.setProperty('--par', slot.par);
        el.style.transform = `rotate(${slot.rot}deg) translateY(var(--py,0px))`;
      });

      polaEls.forEach((el, i) => {
        const slotIdx = (i + polaStep) % oSlots.length;
        const slot = oSlots[slotIdx];
        el.style.left = slot.left;
        el.style.right = 'auto';
        el.style.top = slot.top;
        el.style.width = slot.width;
        el.style.zIndex = slot.z;
        el.style.setProperty('--rot', slot.rot + 'deg');
        if (slot.par !== undefined) el.style.setProperty('--par', slot.par);
        el.style.transform = `rotate(${slot.rot}deg) translateY(var(--py,0px))`;
      });
    };

    applySlots();

    $$('.wb', build).forEach((el, i) => el.style.setProperty('--d', (i * 70) + 'ms'));
    const onEnter = () => {
      build.classList.add('is-in');
      setTimeout(() => {
        $$('.wb', build).forEach(el => el.style.setProperty('--d', '0ms'));
      }, 900);
    };

    if (RM()) onEnter();
    else new IntersectionObserver((es, io) => es.forEach(e => {
      if (e.isIntersecting) { onEnter(); io.disconnect(); }
    }), { threshold: 0.12 }).observe(build);

    build.addEventListener('pointerenter', () => { isPaused = true; });
    build.addEventListener('pointerleave', () => { isPaused = false; });
    window.addEventListener('resize', applySlots, { passive: true });

    window.__wbSwapTimer = setInterval(() => {
      if (isPaused) return;
      if (!document.getElementById('wallbuild')) {
        clearInterval(window.__wbSwapTimer);
        window.__wbSwapTimer = null;
        return;
      }
      posterStep = (posterStep + 1) % 3;
      polaStep = (polaStep + 1) % 5;
      applySlots();
    }, 2000);
  }

  window.__onScroll = (y) => {
    const dy = Math.abs(y - lastY); lastY = y;
    boost = Math.min(220, boost + dy * 0.5);
    if (hint && y > 40) hint.style.opacity = '0';

    if (!RM() && innerWidth >= 768) {
      parallaxEls.forEach(el => {
        const f = parseFloat(getComputedStyle(el).getPropertyValue('--par')) || 0;
        const r1 = el.getBoundingClientRect();
        const off = (r1.top + r1.height / 2 - innerHeight / 2) / innerHeight;
        el.style.setProperty('--py', (-off * f * 150).toFixed(1) + 'px');
      });
    }
    /* the closing record: carries scroll velocity in, then loses all of it */
    const drop = spins.find(s => s.stopper);
    if (drop && !drop.stopping && !drop.stopped && drop.host.getBoundingClientRect().top < innerHeight * 0.72) {
      drop.stopping = true;
      drop.stopAt = performance.now();
      drop.stopFrom = drop.rate + boost;          // freeze whatever speed it arrived at
      drop.boost = false;
    }
  };

  /* ---- photographs: greyscale until they arrive, then colour ---- */
  const plates = $$('.plate');
  if (plates.length) {
    if (RM()) plates.forEach(pl => pl.classList.add('is-in'));
    else {
      const pio = new IntersectionObserver((es) => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); pio.unobserve(e.target); }
      }), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
      plates.forEach(pl => pio.observe(pl));
    }
  }

  /* ---- the artwork wall hangs itself, piece by piece ---- */
  const hw = $('#hangwall');
  if (hw) {
    if (RM()) hw.classList.add('is-in');
    else new IntersectionObserver((es, io) => es.forEach(e => {
      if (e.isIntersecting) { hw.classList.add('is-in'); io.disconnect(); }
    }), { threshold: 0.08 }).observe(hw);
  }

  /* ---- annotation markers over the hero record ---- */
  const annot = $('#heroannot');
  if (annot) annot.classList.add('is-in');

}

/* a change of state on the page you're already on (filter, sort, load more, format, search text).
   silent: only the address changes; otherwise the page re-renders in place. Neither adds a
   history entry or moves the scroll position. */
function setParams(mut, opt = {}) {
  const { path, params } = parseHash(); mut(params);
  const q = params.toString(), to = path + (q ? '?' + q : '');
  if (opt.silent) replaceUrl(to); else navigate(to, { replace: true, keepScroll: true });
}
function mountCatalog(seg, params) {
  // the banner photo gets tapped (Clarity dead clicks): it takes you down to the pieces
  $$('.posters-hero__frame').forEach(f => { f.style.cursor = 'pointer'; f.addEventListener('click', e => {
    if (e.target.closest('a,button')) return;
    const g = $('.ag-grid, .grid'); if (g) scrollTo({ top: g.getBoundingClientRect().top + scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 64) - 70, behavior: RM() ? 'auto' : 'smooth' });
  }); });
  const currentPath = '#' + (seg.join('/') || 'vinyl');
  const grid = $('#grid');
  const ftgl = $('#filtertgl'), rail = $('#rail');
  if (ftgl && rail) {
    ftgl.addEventListener('click', () => {
      const open = rail.classList.toggle('is-open');
      ftgl.setAttribute('aria-expanded', String(open));
      const sp = ftgl.querySelector('span');
      if (sp) sp.textContent = open ? 'Hide filters' : 'Filter';
    });
  }
  const rects = grid ? new Map($$('.card', grid).map(c => [c.dataset.card, c.getBoundingClientRect()])) : null;
  $$('#rail input').forEach(inp => inp.addEventListener('change', () => {
    const { path, params: pp } = parseHash();
    let targetPath = path;
    if (path.startsWith('/posters')) targetPath = '/posters';

    if (inp.dataset.f === 'col_nav') {
      navigate('/collections/' + inp.value);
      return;
    }

    if (inp.dataset.f === 'price') {
      inp.checked ? pp.set('price', inp.value) : pp.delete('price');
    } else if (inp.dataset.f === 'size') {
      if (inp.value === 'all') {
        pp.delete('size');
      } else {
        let cur = pp.getAll('size').filter(v => v !== 'all' && v !== inp.value);
        if (!pp.has('size') && path.startsWith('/posters/')) {
          const sub = path.split('/')[2];
          const map = { 'a3': 'poster-a3', 'a5': 'poster-a5', '10x10': 'print-10' };
          if (map[sub] && map[sub] !== inp.value) cur.push(map[sub]);
        }
        if (inp.checked) cur.push(inp.value);
        pp.delete('size');
        cur.forEach(v => pp.append('size', v));
      }
    } else {
      const cur = pp.getAll(inp.dataset.f).filter(v => v !== inp.value);
      if (inp.checked) cur.push(inp.value);
      pp.delete(inp.dataset.f); cur.forEach(v => pp.append(inp.dataset.f, v));
    }
    pp.delete('n');
    const q = pp.toString();
    navigate(targetPath + (q ? '?' + q : ''), { replace: true, keepScroll: true });
  }));
  const sort = $('#sort'); if (sort) sort.addEventListener('change', () => setParams(pp => pp.set('sort', sort.value)));
  $$('[data-unset]').forEach(b => b.addEventListener('click', () => {
    const [k, v] = b.dataset.unset.split('|');
    const { path, params: pp } = parseHash();
    let targetPath = path;
    if (path.startsWith('/posters')) targetPath = '/posters';
    const cur = pp.getAll(k).filter(x => x !== v);
    pp.delete(k); cur.forEach(x => pp.append(k, x));
    const q = pp.toString();
    navigate(targetPath + (q ? '?' + q : ''), { replace: true, keepScroll: true });
  }));
  $$('[data-clear]').forEach(b => b.addEventListener('click', () => {
    const { path } = parseHash();
    const basePath = path.startsWith('/posters') ? '/posters' : path;
    navigate(basePath, { replace: true, keepScroll: true });
  }));
  const more = $('#loadmore'); if (more) more.addEventListener('click', () => setParams(pp => pp.set('n', String((+(pp.get('n') || 24)) + 24))));
  // FLIP re-flow
  if (grid && window.__lastGridRects && !RM()) {
    $$('.card', grid).forEach(c => {
      const old = window.__lastGridRects.get(c.dataset.card); if (!old) {
        if (c.animate) {
          try {
            c.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
              { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)', delay: Math.random() * 120 });
          } catch (e) {}
        }
        return;
      }
      const now = c.getBoundingClientRect();
      const dx = old.left - now.left, dy = old.top - now.top;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        if (c.animate) {
          try {
            c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }],
              { duration: 400, easing: 'cubic-bezier(.76,0,.24,1)' });
          } catch (e) {}
        }
      }
    });
  }
  window.__lastGridRects = rects;
}
function mountShop(routeKey, params) { mountCatalog(['shop', routeKey].filter(Boolean), params); }

function mountProduct(p, params) {
  if (!p) return;
  /* the liquid backdrop: the album art flowing behind the page (see liquid.js) */
  const liq = $('#pliq');
  if (liq && window.matchMedia('(max-width:767px)').matches) {
    const artV = variant(p, 'print-10') || variant(p, 'vinyl') || primary(p);
    liq.classList.add('pliq--static'); liq.style.backgroundImage = `url("${imgSrc(artV.image, true)}")`;
  } else if (liq && window.mountLiquid && fastGL()) {
    const artV = variant(p, 'print-10') || variant(p, 'vinyl') || primary(p);
    try {
      const api = window.mountLiquid(liq, imgSrc(artV.image, true), { round: artV.format === 'vinyl', reducedMotion: RM() });
      if (api) onUnmount(() => api.cleanup());
    } catch (e) {}
  }
  playFlip($('#stagemedia'));
  let qty = 1, sel = formatFromParams(p, params);
  if (sel === 'vinyl') setTimeout(() => Sound.needleDrop(), 260);
  /* a subtle WebGL ripple on the framed stage photo — vinyl stays a real
     composited record, not an <img>, so it's untouched */
  let rippleCleanup = null;
  const mountRipple = () => {
    if (rippleCleanup) { try { rippleCleanup(); } catch (e) {} rippleCleanup = null; }
    // vinyl's own <img> is the label art inside a composited, draggable, sound-wired
    // record — wrapping it for the ripple shader would fight that, so skip it there.
    if (sel === 'vinyl') return;
    const img = $('#stagemedia img');
    if (!img || !window.mountImageRipple || isPhone() || !fastGL()) return;
    try { rippleCleanup = window.mountImageRipple(img); } catch (e) { rippleCleanup = null; }
  };
  if (!RM()) {
    if (window.mountImageRipple) mountRipple();
    else { window.__attachRipple = mountRipple; onUnmount(() => { if (window.__attachRipple === mountRipple) window.__attachRipple = null; }); }
  }
  // the buttons carry the amount for the chosen format and quantity
  const setAmt = () => { const v = variant(p, sel); $$('[data-amt]').forEach(el => { el.textContent = money(v.price * qty); }); };
  // the thumb row only shows pictures of the chosen format; one picture alone needs no row
  const syncThumbRow = () => { const row = $('.pdp__thumbs'); if (!row) return;
    row.style.display = $$('.pdp__thumb', row).filter(b => b.style.display !== 'none').length > 1 ? '' : 'none'; };
  syncThumbRow();
  const setFmt = f => {
    if (!variant(p, f)) return; sel = f;
    const v = variant(p, f);
    if (f === 'vinyl') Sound.needleDrop(); else Sound.tick();
    $('#stagemedia').innerHTML = stageMedia(p, f);
    if (!RM()) {
    if (window.mountImageRipple) mountRipple();
    else { window.__attachRipple = mountRipple; onUnmount(() => { if (window.__attachRipple === mountRipple) window.__attachRipple = null; }); }
  }
    $('#pdpprice').innerHTML = priceHTML(v.format, v.price) + (v.confirmPrice ? ' ' + CONFIRM('Price for this format not set yet') : '');
    const bf = $('#barfmt'); if (bf) bf.textContent = FMT[f].label;
    const cr = $('#pdpcrumb'); if (cr) { cr.textContent = f === 'vinyl' ? 'Vinyls' : 'Posters'; cr.setAttribute('href', f === 'vinyl' ? '/vinyl' : '/posters'); }
    setAmt();
    $('#whatyouget').innerHTML = f === 'vinyl' ? 'Upcycled 12-inch record, printed centre label'
      : FMT[f].label + ', printed to order on 300 GSM paper';
    const hn = $('#hangnote'); if (hn) hn.textContent = f === 'vinyl' ? 'Free no-drill wall hook included' : 'Ready for your wall';
    const bl = $('#pdpblurb'); if (bl) bl.textContent = prodBlurb(p, f);
    const as = $('#pdpassure'); if (as) as.innerHTML = assureHTML(f);
    const pb = $('#pdpbundle'); if (pb) pb.innerHTML = pdpBundleHTML(p, f);
    const sd = $('#pdpstand'); if (sd) sd.innerHTML = f === 'vinyl' ? pdpHolderHTML() : '';
    const ad = $('#pdpaddons'); if (ad) ad.innerHTML = pdpAddonsHTML(p, f);
    const th = $('#barth'); if (th) { th.src = imgSrc(v.image); th.classList.toggle('is-rec', f === 'vinyl'); }
    const ha = $('#hangacc'); if (ha) ha.hidden = f !== 'vinyl';
    $$('.fmt button').forEach(b => { b.classList.toggle('is-on', b.dataset.fmt === f); b.setAttribute('aria-pressed', String(b.dataset.fmt === f)); });
    $$('.pdp__thumb').forEach(b => b.classList.toggle('is-on', b.dataset.fmt === f));
    if (pick) pick.innerHTML = albumPickInner(p, f);
    const db = $('#adropbtn'); if (db) db.innerHTML = albumDropBtn(p, f);
    $$('.pdp__thumb--gal').forEach(b => { b.style.display = b.dataset.galfmt === f ? '' : 'none'; b.classList.remove('is-on'); });
    $$('.pdp__thumb[data-fmt]').forEach(b => { b.style.display = b.dataset.fmt === f ? '' : 'none'; });
    const pt = $('.pdp__thumb--photo');
    const shotPic = photo(getFormatPhoto(p, f));
    if (pt) {
      if (shotPic) {
        pt.style.display = '';
        const img = $('img', pt) || new Image();
        img.src = shotPic;
        img.alt = shotLabel(p, f);
        if (!img.parentNode) pt.prepend(img);
        pt.setAttribute('aria-label', shotLabel(p, f));
        const tg = $('span', pt); if (tg) tg.textContent = shotTag(p, f);
      } else {
        pt.style.display = 'none';
        if (pt.classList.contains('is-on')) {
          pt.classList.remove('is-on');
          const defThumb = $(`.pdp__thumb[data-fmt="${f}"]`);
          if (defThumb) defThumb.classList.add('is-on');
        }
      }
    }
    syncThumbRow();
    $('#scaleview').innerHTML = scaleSVG(f);
    drawScale();
    setParams(pp => pp.set('format', f), { silent: true });   // the address follows; the page stays put
    Track.view(p, v);
  };
  // another album by the same artist: the page swaps in place (no scroll jump, no extra back-button stop)
  const pick = $('#apickrow');
  if (pick) {
    pick.addEventListener('click', e => {
      const a = e.target.closest('.apick__a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (a.classList.contains('is-on')) return;
      try { Sound.tick(); } catch (err) {}
      navigate(a.getAttribute('href'), { replace: true, keepScroll: true });
    });
    // the album list is a dropdown: the button opens it; a pick, Escape or a click elsewhere closes it
    const dbtn = $('#adropbtn');
    const setOpen = o => { pick.hidden = !o; dbtn.setAttribute('aria-expanded', String(o)); $('#adrop').classList.toggle('is-open', o); };
    dbtn.addEventListener('click', e => { e.stopPropagation(); setOpen(pick.hidden); if (!pick.hidden) { const a = $('.apick__a.is-on', pick) || $('.apick__a', pick); a && a.focus({ preventScroll: true }); } });
    const offClick = e => { if (!document.body.contains(dbtn)) { document.removeEventListener('click', offClick); document.removeEventListener('keydown', offKey); return; }
      if (!pick.hidden && !e.target.closest('#adrop')) setOpen(false); };
    const offKey = e => { if (e.key === 'Escape' && !pick.hidden) { setOpen(false); dbtn.focus(); } };
    document.addEventListener('click', offClick); document.addEventListener('keydown', offKey);
  }
  $$('.fmt button').forEach(b => b.addEventListener('click', () => setFmt(b.dataset.fmt)));
  $$('.pdp__thumb[data-fmt]').forEach(b => b.addEventListener('click', () => setFmt(b.dataset.fmt)));
  $$('.pdp__thumb[data-cw]').forEach(b => b.addEventListener('click', () => {
    const img = $('#stagemedia img'); if (img) img.src = imgSrc(b.dataset.cw);
    $$('.pdp__thumb').forEach(x => x.classList.remove('is-on')); b.classList.add('is-on');
  }));
  /* a photo thumb answers at once (its ring moves), then the big photo swaps in when it's
     decoded, at the size this screen needs, so the tap never waits on a full-size image */
  let swapN = 0;
  const swapStage = html => {
    const n = ++swapN, box = document.createElement('div'); box.innerHTML = withPhotoSets(html);
    const img = box.querySelector('img'), ready = img && img.decode ? img.decode().catch(() => {}) : Promise.resolve();
    ready.then(() => { const st = $('#stagemedia'); if (n === swapN && st) st.replaceChildren(...box.childNodes); });
  };
  $$('.pdp__thumb--gal').forEach(b => b.addEventListener('click', () => {
    const it = galleryOf(p, sel).find(([k]) => k === b.dataset.gal); if (!it) return;
    $$('.pdp__thumb').forEach(x => x.classList.remove('is-on')); b.classList.add('is-on');
    swapStage(`<img class="stagephoto stagephoto--gal" src="${photo(it[0])}" alt="${esc(it[1])}">`);
  }));
  const shotBtn = $('.pdp__thumb--photo');
  if (shotBtn) shotBtn.addEventListener('click', () => {
    const shotPic = photo(getFormatPhoto(p, sel));
    if (!shotPic) return;
    $$('.pdp__thumb').forEach(x => x.classList.remove('is-on'));
    shotBtn.classList.add('is-on');
    swapStage(`<img class="stagephoto" src="${shotPic}" alt="${esc(shotLabel(p, sel))}">${shotIsOwn(p, sel) ? '' : `<span class="stagephoto__note">${esc(FMT[sel].label)} size example, not this design</span>`}`);
  });
  const wa = $('#pdpwa');
  if (wa) wa.addEventListener('click', () => {
    const v = variant(p, sel), goods = v.price * qty, ship = SHIP.free && SHIP.freeFrom && SHIP.fee && goods < SHIP.freeFrom ? SHIP.fee : 0;
    wa.href = waLink(waOrderText([{ slug: p.slug, format: sel, qty }], goods + ship) + '\n' + location.origin + location.pathname);
  });
  $$('[data-pq]').forEach(b => b.addEventListener('click', () => {
    qty = Math.max(1, Math.min(20, qty + (+b.dataset.pq))); $('#pdpqty').textContent = qty; setAmt();
  }));
  const add = e => {
    const btn = e.currentTarget, t = btn.querySelector('.btn__mag');
    addToCart(p.slug, sel, qty, btn);
    // the button itself says it worked
    if (t && !btn.__flash) { btn.__flash = 1; const was = t.textContent; t.textContent = 'Added'; btn.classList.add('is-done');
      setTimeout(() => { t.textContent = was; btn.classList.remove('is-done'); btn.__flash = 0; }, 1400); }
  };
  $('#pdpadd').addEventListener('click', add);
  if (variant(p, 'vinyl')) sweepLater(p.slug);
  const stage = $('#stage');
  if (stage) stage.addEventListener('click', e => {
    if (e.target.closest('.pdp__thumbs')) return;
    const shot = $('#stagemedia img.stagephoto'), v = variant(p, sel);
    openZoom(shot ? shot.src : imgSrc(v.image, true), `${albumText(p)}, ${v.label}`);
  });
  $('#baradd').addEventListener('click', add);
  const std = $('#pdpstand');
  if (std) std.addEventListener('click', e => { if (e.target.closest('[data-standpic]')) openZoom(photo('vinyl-stand'), 'A record standing in the clear vinyl stand'); });
  const pbw = $('#pdpbundle');
  if (pbw) pbw.addEventListener('click', e => { const b = e.target.closest('[data-addpair]'); if (b) { const [r, s] = b.dataset.addpair.split('|'); addMany([wallLine(r, 'vinyl'), wallLine(s, 'print-10')], b); } });
  const buy = $('#pdpbuy');
  if (buy) buy.addEventListener('click', () => {
    const v = variant(p, sel), lines = [{ sku: v.sku, qty, price: v.price }];
    if (sel !== 'vinyl') { checkout(lines, buy); return; }
    askStand(v.price * qty, qty, add => checkout(add ? [...lines, { sku: SITE.holder.sku, qty: 1, price: SITE.holder.price }] : lines, buy));
  });
  // the buy bar shows whenever the real button isn't on screen, including on arrival when it sits below the fold
  const bar = $('#buybar'), mainBtn = $('#pdpadd');
  if (bar && mainBtn && 'IntersectionObserver' in window) {
    const bio = new IntersectionObserver(es => es.forEach(e => bar.classList.toggle('is-on', !e.isIntersecting)), { threshold: 0 });
    bio.observe(mainBtn); onUnmount(() => bio.disconnect());
  }
  function drawScale() {
    if (RM()) return;
    const svg = $('#scaleview svg'); if (!svg) return;
    $$('#scaleview .obj, #scaleview .dim-line').forEach((el, i) => {
      const len = el.getTotalLength ? el.getTotalLength() : 0;
      if (!len) return;
      el.style.strokeDasharray = len; el.style.strokeDashoffset = len;
      if (el.animate) {
        try {
          el.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
            { duration: 700, delay: i * 22, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
        } catch (e) {}
      }
    });
  }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { drawScale(); io.disconnect(); } }), { threshold: .25 });
  const sv = $('#scaleview'); if (sv) io.observe(sv);
}

function mountCollection() {
  const s = $('#sleeve'); if (!s || RM()) { if (s) s.style.clipPath = 'none'; return; }
  if (s.animate) {
    try {
      s.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }],
        { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
    } catch (e) {}
  }
}
function mountSearchPage() {
  const i = $('#pagesearch'), r = $('#pagesearchres'); if (!i) return;
  i.focus();
  i.addEventListener('input', () => {
    r.innerHTML = searchResults(i.value);
    bindEffects(r);
    setParams(pp => i.value ? pp.set('q', i.value) : pp.delete('q'), { silent: true });
  });
}

/* ============================== BUNDLES + BUILD YOUR WALL ============================== */
/* lines -> what the checkout will charge, with the best bundle applied */
function linesPrice(lines) {
  const sub = lines.reduce((n, l) => n + l.price * l.qty, 0), b = bestBundle(lines);
  return { sub, b, total: sub - (b ? b.off : 0) };
}
function wallLine(slug, format) { const p = bySlug[slug], v = p && variant(p, format); return v ? { slug, format, qty: 1, price: v.price } : null; }
/* puts several pieces in the crate at once, with one confirmation */
function addMany(items, originEl) {
  items.forEach(it => {
    const line = cart.find(l => l.slug === it.slug && l.format === it.format);
    if (line) line.qty += it.qty; else cart.push({ ...it });
    Track.add(bySlug[it.slug], variant(bySlug[it.slug], it.format), it.qty);
  });
  saveCart(); syncCart(); Sound.tick();
  const drawerOpens = window.matchMedia('(max-width:1023px)').matches || (items.some(l => l.format === 'vinyl') && !!holderOfferHTML());
  if (!drawerOpens) toast(`Added — ${items.length} pieces to the crate`);
  flyToCart(originEl, () => {});
  if (drawerOpens) openDrawer();
}
/* a small picture of the pieces: records and posters as they'd hang */
function miniWallHTML(lines, cls = '') {
  return `<div class="mwall ${cls}">${lines.map((l, i) => {
    const p = bySlug[l.slug], v = variant(p, l.format);
    const inner = l.format === 'vinyl' ? recordHTML(p, { size: 120 })
      : frameHTML(v, { style: 'aspect-ratio:' + v.ratio });
    return `<span class="mwall__i mwall__i--${l.format}" style="--i:${i}">${inner}</span>`;
  }).join('')}</div>`;
}
const BUNDLE_PICS = {
  records3: () => ['taylor-swift-1989', 'the-weeknd-after-hours', 'frank-ocean-blonde'].map(s => wallLine(s, 'vinyl')),
  pair: () => [wallLine('travis-scott-utopia', 'vinyl'), wallLine('travis-scott-utopia', 'print-10')],
  a3x3: () => ['travis-scott-utopia', 'sabrina-carpenter-espresso', 'pink-floyd-the-dark-side-of-the-moon-1973'].map(s => wallLine(s, 'poster-a3')),
  a5x5: () => P.filter(p => variant(p, 'poster-a5')).slice(0, 5).map(p => wallLine(p.slug, 'poster-a5'))
};
/* ---------- bundles page (Nov 2026 redesign) ----------
   Every bundle is drawn as a real wall: the pieces at their true sizes (a record is 305mm, an A3
   poster 297 × 420mm ...), hung on a painted wall above a skirting board and a floor, so a buyer
   sees what the set will look like at home instead of a few thumbnails floating in a box. */
const SCENE_MM = { vinyl: [305, 305], 'poster-a3': [297, 420], 'poster-a5': [148, 210], 'print-10': [254, 254] };
function sceneHTML(items, o = {}) {
  items = items.filter(Boolean);
  const per = items.length > 3 && items.every(l => l.format === 'poster-a5') ? 5 : 6;
  const rows = []; for (let i = 0; i < items.length; i += per) rows.push(items.slice(i, i + per));
  const W = o.mm || 1500;
  const piece = (l, i) => {
    const pr = bySlug[l.slug], v = variant(pr, l.format), [w, h] = SCENE_MM[l.format] || [300, 300];
    const st = `--w:${(w / W * 100).toFixed(2)}%;--i:${i}`;
    if (l.format === 'vinyl') return `<span class="sc__p sc__p--vinyl" style="${st}">${recordHTML(pr, { size: 220 })}</span>`;
    const img = `<img src="${imgSrc(v.image)}" alt="${esc(v.alt)}" loading="lazy" decoding="async">`;
    return `<span class="sc__p sc__p--paper" style="${st};aspect-ratio:${w}/${h}">${img}</span>`;
  };
  let n = 0;
  return `<div class="sc${o.cls ? ' ' + o.cls : ''}" style="--wall:${o.wall || '#E6DED1'}" aria-hidden="true">
    <div class="sc__hang">${rows.map(r => `<div class="sc__row">${r.map(l => piece(l, n++)).join('')}</div>`).join('')}</div>
    <i class="sc__skirt"></i><i class="sc__floor"></i>${o.bench ? '<i class="sc__bench"><b class="sc__vase"></b><b class="sc__books"></b></i>' : ''}
  </div>`;
}
const OFFER_SCENES = {
  records3: { wall: '#E4DCCD', lines: () => ['taylor-swift-1989', 'the-weeknd-after-hours', 'frank-ocean-blonde'].map(s => wallLine(s, 'vinyl')), cta: 'Pick your 3 records', unit: 3, unitWord: 'a record', mm: 1180 },
  pair: { wall: '#A9B39C', lines: () => [wallLine('travis-scott-utopia', 'vinyl'), wallLine('travis-scott-utopia', 'print-10')], cta: 'Pick a record, then its print', mm: 980 },
  a3x3: { wall: '#C48A6A', lines: () => ['frank-ocean-blonde', 'travis-scott-utopia', 'pink-floyd-the-dark-side-of-the-moon-1973'].map(s => wallLine(s, 'poster-a3')), cta: 'Pick 3 posters', unit: 3, unitWord: 'a poster', mm: 1180 },
  a5x5: { wall: '#2E2A2B', lines: () => P.filter(p => variant(p, 'poster-a5')).slice(0, 5).map(p => wallLine(p.slug, 'poster-a5')), cta: 'Pick 5 posters', unit: 5, unitWord: 'a poster', mm: 960 }
};
const pctOff = b => Math.round(b.off / (b.price + b.off) * 100);
function bundleCardHTML(b, i) {
  const sc = OFFER_SCENES[b.id] || { lines: () => [], cta: 'Shop the bundle' };
  const was = b.price + b.off;
  const each = sc.unit ? `<span class="boffer__each">${money(Math.round(b.price / sc.unit))} ${esc(sc.unitWord.replace(/^an? /, 'per '))}</span>` : `<span class="boffer__each">${money(b.off)} off the print</span>`;
  return `<article class="boffer reveal${i === 0 ? ' boffer--lead' : ''}">
    <a class="boffer__pic" href="${b.href}" tabindex="-1" aria-hidden="true">${sceneHTML(sc.lines(), { wall: sc.wall, mm: i === 0 ? 1500 : sc.mm, bench: i === 0, cls: i === 0 ? 'sc--wide' : '' })}
      <span class="boffer__save">Save ${money(b.off)} · ${pctOff(b)}% off</span></a>
    <div class="boffer__body">
      <h3 class="boffer__h">${esc(b.name)}</h3>
      <p class="boffer__price num"><b>${money(b.price)}</b><s>${money(was)}</s>${each}</p>
      <p class="boffer__blurb">${esc(b.blurb)}</p>
      <a class="boffer__cta" href="${b.href}"><span>${esc(sc.cta)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
    </div>
  </article>`;
}
/* a strip of the bundles for other pages */
function bundleStripHTML() {
  if (!LIVE_BUNDLES.length) return '';
  return `<section class="bstrip" data-section="BUNDLES"><div class="wrap">
    <div class="bstrip__hd"><h2 class="bstrip__h">Bundles</h2><a class="mono-xs" href="/bundles">All bundles →</a></div>
    <div class="bstrip__row">${LIVE_BUNDLES.map(b => `<a class="bchip" href="${b.href}">
      <span class="bchip__n">${esc(b.name)}</span><span class="bchip__p num">${money(b.price)} <s>${money(b.price + b.off)}</s></span></a>`).join('')}
      <!-- build-your-wall chip off for now --></div>
  </div></section>`;
}
/* Make Your Wall: the wall designer (wall-app/, first built at pastforward-wall.vercel.app) embedded full height under the
   header. In a frame the app hides its own header, and "Add wall to cart" posts to the Shopify cart
   with target _top, so checkout opens in the main window. */
const WALL_APP = '/wall-app/?embed=1';   // our own copy of pastforward-wall.vercel.app, restyled to match the site
function viewMakeWall() {
  const h = location.hash && location.hash.length > 1 && !location.hash.startsWith('#/') ? location.hash : '';
  return `<section class="makewall" aria-label="Make your wall">
    <h1 class="sr-only">Make your wall</h1>
    <iframe class="makewall__frame" src="${WALL_APP}${h}" title="Make your wall: plan a record wall to scale and add it to your cart" allow="clipboard-write; web-share" loading="eager"></iframe>
  </section>`;
}
function viewBundles() {
  const best = LIVE_BUNDLES.reduce((m, b) => Math.max(m, pctOff(b)), 0);
  /* edge to edge, like a lookbook: three real photos of the pieces at home, the headline set over them */
  const shots = [['wall-person', 'Someone looking at a wall of PastForward records and posters'],
                 ['sabrina-espresso-wall', 'A PastForward record and poster above a bed in evening light'],
                 ['sabrina-espresso-bed', 'A PastForward record on a bed with a poster']].filter(([k]) => photo(k));
  return `<div class="bpage">
  <section class="bhero2${shots.length ? '' : ' bhero2--plain'}">
    ${shots.length ? `<div class="bhero2__band bhero2__band--${shots.length}">${shots.map(([k, alt], i) => `<figure class="bhero2__shot"><img src="${photo(k)}" alt="${esc(alt)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"></figure>`).join('')}</div>
    <span class="bhero2__real mono-xs">Real pieces, real walls</span>` : ''}
    <div class="bhero2__over wrap">
      <p class="bhero2__k mono-xs">Bundles · up to ${best}% off</p>
      <h1 class="bhero2__h">Fill a wall<br>for less.</h1>
    </div>
  </section>
  <div class="wrap bhero2__below">
    <p class="body-l bhero2__lede">Put the pieces in your crate and the bundle price comes off at checkout, on its own. No code to type.</p>
    <ol class="bsteps">
      <li><b>1</b><span>Pick your pieces</span></li>
      <li><b>2</b><span>The price drops at checkout</span></li>
      <li><b>3</b><span>Free delivery, ${esc(DELIVERY)}</span></li>
    </ol>
  </div>
  <section class="wrap boffers-wrap" aria-label="The offers">
    <div class="bsec__hd"><h2 class="bsec__h">The offers</h2><p class="bsec__s dim">One bundle per order. If your crate fits more than one, we take the one that saves you the most.</p></div>
    <div class="boffers">${LIVE_BUNDLES.map(bundleCardHTML).join('')}</div>
  </section>
  ${readyWallsHTML()}
  <div class="wrap"><div class="bcta reveal"><p class="d-s">Not sure what goes together?</p>
    ${ctaShop('Shop vinyls', '/vinyl', `Every record ${money(FMT.vinyl.price)}`)}</div></div>
  </div>`;
}

const WALL_SETS = [
  { name: 'The Swift three', note: 'Three eras, one wall', wall: '#E7DCE0', lines: ['taylor-swift-1989', 'taylor-swift-lover', 'taylor-swift-reputation'].map(s => ['vinyl', s]) },
  { name: 'Rap royalty', note: 'Kendrick twice, and Astroworld', wall: '#C7B49A', lines: ['kendrick-lamar-gnx', 'kendrick-lamar-damn', 'travis-scott-astroworld'].map(s => ['vinyl', s]) },
  { name: 'Desi on repeat', note: 'Diljit, Karan Aujla, AP Dhillon', wall: '#AEB8A2', lines: ['diljit-dosanjh-goat', 'karan-aujla-making-memories', 'ap-dhillon-two-hearts-never-break-the-same'].map(s => ['vinyl', s]) },
  { name: 'After midnight', note: 'SZA, Frank Ocean, The Weeknd', wall: '#3A3436', lines: ['sza-sos', 'frank-ocean-blonde', 'the-weeknd-starboy'].map(s => ['vinyl', s]) },
  { name: 'Pop, loud', note: 'Sabrina, Olivia, Billie', wall: '#E9C9C2', lines: ['sabrina-carpenter-short-n-sweet', 'olivia-rodrigo-sour', 'billie-eilish-hit-me-hard-and-soft'].map(s => ['vinyl', s]) },
  { name: 'Indie corner', note: 'Arctic Monkeys, Tame Impala, The Strokes', wall: '#B9C4CC', lines: ['arctic-monkeys-am', 'tame-impala-the-slow-rush', 'the-strokes-is-this-it'].map(s => ['vinyl', s]) },
  { name: 'Utopia, twice', note: 'The record and its 10×10 print', wall: '#A9B39C', lines: [['vinyl', 'travis-scott-utopia'], ['print-10', 'travis-scott-utopia']] },
  { name: 'The poster row', note: 'Three A3 posters, side by side', wall: '#C48A6A', lines: ['frank-ocean-blonde', 'travis-scott-utopia', 'sabrina-carpenter-espresso'].map(s => ['poster-a3', s]) }
];
function setPriceHTML(lines) {
  const pr = linesPrice(lines);
  return `<span class="num">${money(pr.total)}</span>${pr.b ? ` <s class="dim num">${money(pr.sub)}</s>` : ''}`;
}
function wallSets() {
  return WALL_SETS.map(s => ({ ...s, items: s.lines.map(([f, sl]) => wallLine(sl, f)).filter(Boolean) })).filter(s => s.items.length === s.lines.length);
}
/* ready-made sets: shown on the Bundles page, each one goes into the crate with one tap */
function readyWallsHTML() {
  const sets = wallSets(); if (!sets.length) return '';
  return `<section class="bsets wrap" id="sets" aria-label="Ready-made walls">
    <div class="bsec__hd"><h2 class="bsec__h">Ready-made walls</h2><p class="bsec__s dim">Sets we'd hang ourselves. One tap puts all of it in your crate, already at the bundle price.</p></div>
    <div class="bsets__row">${sets.map((s, i) => {
      const pr = linesPrice(s.items);
      return `<article class="wset reveal">
      ${sceneHTML(s.items, { wall: s.wall, mm: s.items.length === 2 ? 980 : 1150 })}
      <div class="wset__meta">
        <p class="wset__note mono-xs">${esc(s.note)}</p>
        <h3 class="wset__h">${esc(s.name)}</h3>
        <p class="wset__list">${s.items.map(l => esc(bySlug[l.slug].album) + (s.items.some(x => x.slug === l.slug && x !== l) ? ` ${l.format === 'vinyl' ? 'record' : esc(FMT[l.format].label)}` : '')).join(' · ')}</p>
        <div class="wset__foot">
          <p class="wset__p num"><b>${money(pr.total)}</b>${pr.b ? `<s>${money(pr.sub)}</s>` : ''}</p>
          <button class="wset__add" data-addset="${i}"><span class="wset__addt">Add all ${s.items.length}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/></svg></button>
        </div>
      </div>
    </article>`; }).join('')}</div></section>`;
}
function mountBundles() {
  const sets = wallSets();
  $$('[data-addset]').forEach(b => b.addEventListener('click', () => {
    addMany(sets[+b.dataset.addset].items, b);
    const t = b.querySelector('.wset__addt'), was = t.textContent; t.textContent = 'In your crate'; b.classList.add('is-added');
    setTimeout(() => { t.textContent = was; b.classList.remove('is-added'); }, 1600);
  }));
}

/* ---------- build your wall: a blank wall, hang anything, drag it around ---------- */
/* real sizes in millimetres, so pieces are in proportion to each other and to the wall */
const WALL_PIECE = {
  vinyl: { w: 305, h: 305, one: 'record', a: 'a record' },
  'poster-a3': { w: 297, h: 420, one: 'A3 poster', a: 'an A3 poster' },
  'poster-a5': { w: 148, h: 210, one: 'A5 poster', a: 'an A5 poster' },
  'print-10': { w: 254, h: 254, one: '10×10 print', a: 'a 10×10 print' }
};
const WALL_KEY = 'pf_wall_v1';
function viewBuildWall() {
  return `<div class="bw">
  <div class="wrap" style="padding-top:calc(var(--nav-h) + 48px)">
    <p class="cap">Build your own wall</p>
    <h1 class="shout-h">Build your wall.</h1>
    <p class="body-l dim measure" style="margin:12px 0 0">A blank wall. Hang as many records, posters and prints as you like, drag them where you want them, then send the whole wall to your crate.</p>
  </div>
  <section class="bw__build" id="builder" aria-label="Wall builder">
    <div class="wrap">
      <div class="bw__ctrls">
        <div class="bw__adds" aria-label="Add to the wall">${Object.keys(WALL_PIECE).filter(f => FMT[f] && P.some(p => variant(p, f))).map(f =>
          `<button class="bw__addb" data-wadd="${f}"><b>+</b><span>${esc(WALL_PIECE[f].one)}</span><i class="num">${money(FMT[f].price)}</i></button>`).join('')}</div>
        <div class="bw__cols" aria-label="Wall colour">${WALL_COLOURS.map(([c, n], i) => `<button data-wallc="${c}" class="${i ? '' : 'is-on'}" style="--c:${c}" aria-label="${n} wall" aria-pressed="${!i}"></button>`).join('')}</div>
      </div>
      <div class="room" id="bwroom" style="--wall:${WALL_COLOURS[0][0]}">
        <div class="room__wall"></div>
        <div class="room__hang" id="bwwall"></div>
        <div class="room__light" aria-hidden="true"></div>
        <div class="room__skirt" aria-hidden="true"></div>
        <div class="room__floor" aria-hidden="true"></div>
        <div class="room__side" aria-hidden="true"><i class="room__vase"></i><i class="room__books"></i><span></span><span></span><span></span></div>
        <div class="room__empty" id="bwempty"><b>Your wall is empty.</b><span>Add a record or a poster to start, or</span>
          <button class="room__surprise" data-wsurprise>hang a few for me</button></div>
      </div>
      <div class="bw__hint mono-xs dim">Drag a piece to move it · tap it to swap or take it down</div>
    </div>
    <div class="bw__bar" id="bwbar"></div>
  </section>
  <div class="bwpick" id="bwpick" role="dialog" aria-modal="true" aria-label="Choose a piece" hidden>
    <div class="bwpick__in">
      <div class="bwpick__hd"><span class="bwpick__t" id="bwpickt">Choose a record</span><button class="iconbtn" data-bwclose aria-label="Close">×</button></div>
      <input class="bwpick__q" id="bwpickq" placeholder="Search artist or album" aria-label="Search" autocomplete="off">
      <div class="bwpick__grid" id="bwpickgrid"></div>
    </div>
  </div>
  </div>`;
}
function mountBuildWall() {
  const wall = $('#bwwall'), room = $('#bwroom'), bar = $('#bwbar'), pick = $('#bwpick'); if (!wall) return;
  const MM = isPhone() ? 1250 : 2150;                 // how wide the wall is, in millimetres
  let pieces = [], sel = -1, pickFor = { f: 'vinyl', i: -1 };
  try { pieces = (JSON.parse(localStorage.getItem(WALL_KEY)) || []).filter(x => bySlug[x.slug] && variant(bySlug[x.slug], x.format) && WALL_PIECE[x.format]); } catch (e) { pieces = []; }
  const save = () => { try { localStorage.setItem(WALL_KEY, JSON.stringify(pieces)); } catch (e) {} };
  /* a piece's width and height as fractions of the hanging area */
  const dims = f => { const r = wall.getBoundingClientRect(), w = WALL_PIECE[f].w / MM; return { w, h: (WALL_PIECE[f].h / MM) * (r.width / Math.max(1, r.height)) }; };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fit = (x, y, f) => { const d = dims(f); return { x: clamp(x, d.w / 2 + .01, 1 - d.w / 2 - .01), y: clamp(y, d.h / 2 + .02, 1 - d.h / 2 - .02) }; };
  /* the free spot nearest the middle of the wall */
  function spot(f) {
    const d = dims(f), gap = .018, c = [];
    for (let y = d.h / 2 + .03; y <= 1 - d.h / 2 - .03; y += .04) for (let x = d.w / 2 + .02; x <= 1 - d.w / 2 - .02; x += .02) c.push([x, y]);
    c.sort((a, b) => (Math.abs(a[0] - .5) * 1.1 + Math.abs(a[1] - .46) * 1.6) - (Math.abs(b[0] - .5) * 1.1 + Math.abs(b[1] - .46) * 1.6));
    const free = c.find(([x, y]) => pieces.every(p => { const e = dims(p.format); return Math.abs(p.x - x) > (d.w + e.w) / 2 + gap || Math.abs(p.y - y) > (d.h + e.h) / 2 + gap * 2; }));
    return free ? { x: free[0], y: free[1] } : fit(.5 + (Math.random() - .5) * .5, .45 + (Math.random() - .5) * .4, f);
  }
  const tilt = f => +(((Math.random() - .5) * (f === 'vinyl' ? 0 : 2.4))).toFixed(2);
  function pieceHTML(x, i) {
    const p = bySlug[x.slug], v = variant(p, x.format), d = WALL_PIECE[x.format];
    const art = x.format === 'vinyl' ? recordHTML(p, { size: 300 })
      : `<span class="wp__paper"><img src="${imgSrc(v.image, !isPhone())}" alt="" draggable="false" decoding="async"></span><i class="wp__tape wp__tape--l"></i><i class="wp__tape wp__tape--r"></i>`;
    return `<div class="wp wp--${x.format}${i === sel ? ' is-sel' : ''}" data-i="${i}" role="button" tabindex="0"
      aria-label="${esc(p.artist)}, ${esc(albumText(p))}, ${esc(d.one)}" style="left:${(x.x * 100).toFixed(2)}%;top:${(x.y * 100).toFixed(2)}%;width:${(d.w / MM * 100).toFixed(3)}%;aspect-ratio:${d.w}/${d.h};--r:${x.r || 0}deg">
      <div class="wp__in">${art}</div>
      ${i === sel ? `<div class="wp__ctl${x.y < .3 ? ' wp__ctl--below' : ''}"><span class="wp__name">${esc(albumText(p))}</span><button data-wswap="${i}">Swap</button><button data-wrm="${i}">Take down</button></div>` : ''}
    </div>`;
  }
  const lines = () => { const m = {}; pieces.forEach(x => { const k = x.slug + '|' + x.format; if (m[k]) m[k].qty++; else m[k] = { ...wallLine(x.slug, x.format) }; }); return Object.values(m); };
  function drawBar() {
    const L = lines(), n = pieces.length, pr = linesPrice(L);
    bar.innerHTML = `<div class="wrap bw__barin">
      <div class="bw__count mono-xs"><b class="num">${n}</b> ${n === 1 ? 'piece' : 'pieces'} on the wall</div>
      <div class="bw__price">${n ? setPriceHTML(L) : '<span class="dim">—</span>'}</div>
      <button class="btn btn--secondary bw__fill" data-wclear ${n ? '' : 'disabled'}>Clear</button>
      <button class="btn btn--primary bw__go" data-bwgo ${n ? '' : 'disabled'}><span class="btn__mag">${n ? (isPhone() ? 'Add the wall' : 'Add the wall to the crate') : 'Hang something first'}</span></button></div>`;
  }
  function draw() {
    wall.innerHTML = pieces.map(pieceHTML).join('');
    $('#bwempty').hidden = pieces.length > 0;
    drawBar(); save();
  }
  function hang(slug, f) {
    const s = spot(f); pieces.push({ slug, format: f, x: s.x, y: s.y, r: tilt(f) }); sel = -1; draw(); Sound.tick();
    const el = wall.lastElementChild;
    const wpIn = el && el.querySelector('.wp__in');
    if (wpIn && !RM() && wpIn.animate) {
      try {
        wpIn.animate([{ transform: 'translateY(-26px) scale(1.12)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.3,1.5,.5,1)' });
      } catch (e) {}
    }
  }
  /* ---- picker ---- */
  const options = f => P.filter(p => variant(p, f));
  function fillGrid() {
    const f = pickFor.f, q = $('#bwpickq').value.trim().toLowerCase();
    const list = options(f).filter(p => !q || (p.artist + ' ' + albumText(p)).toLowerCase().includes(q));
    $('#bwpickgrid').innerHTML = list.length ? list.map(p => `<button class="bwopt" data-pickslug="${p.slug}">
        <span class="bwopt__img"><img src="${imgSrc(variant(p, f).image)}" alt="" loading="lazy" decoding="async"></span>
        <span class="bwopt__a">${esc(p.artist)}</span><span class="bwopt__b">${esc(albumText(p))}</span></button>`).join('')
      : '<p class="dim">Nothing by that name. Try another spelling.</p>';
  }
  function openPick(f, i = -1) {
    pickFor = { f, i }; $('#bwpickt').textContent = 'Choose ' + WALL_PIECE[f].a;
    $('#bwpickq').value = ''; fillGrid(); pick.hidden = false; document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => pick.classList.add('is-open'));
    if (!isPhone()) $('#bwpickq').focus();
  }
  function closePick() { pick.classList.remove('is-open'); document.body.style.overflow = ''; setTimeout(() => { pick.hidden = true; }, 260); }
  $('#bwpickq').addEventListener('input', fillGrid);
  pick.addEventListener('click', e => {
    if (e.target === pick || e.target.closest('[data-bwclose]')) return closePick();
    const o = e.target.closest('[data-pickslug]'); if (!o) return;
    closePick();
    if (pickFor.i >= 0 && pieces[pickFor.i]) { pieces[pickFor.i].slug = o.dataset.pickslug; sel = -1; draw(); Sound.tick(); }
    else hang(o.dataset.pickslug, pickFor.f);
  });
  const onKey = e => { if (!document.body.contains(pick)) return removeEventListener('keydown', onKey); if (e.key === 'Escape') { if (!pick.hidden) closePick(); else if (sel >= 0) { sel = -1; draw(); } } };
  addEventListener('keydown', onKey);
  $$('[data-wadd]').forEach(b => b.addEventListener('click', () => { Sound.tick(); openPick(b.dataset.wadd); }));
  /* ---- drag, select ---- */
  let drag = null;
  wall.addEventListener('pointerdown', e => {
    if (e.target.closest('.wp__ctl')) return;
    const el = e.target.closest('.wp'); if (!el) { if (sel >= 0) { sel = -1; draw(); } return; }
    if (e.button) return;
    const i = +el.dataset.i, r = wall.getBoundingClientRect();
    drag = { el, i, sx: e.clientX, sy: e.clientY, px: pieces[i].x, py: pieces[i].y, r, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
  });
  wall.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved) { drag.moved = true; drag.el.classList.add('is-drag'); const c = drag.el.querySelector('.wp__ctl'); if (c) c.remove(); }
    const p = pieces[drag.i], q = fit(drag.px + dx / drag.r.width, drag.py + dy / drag.r.height, p.format);
    p.x = q.x; p.y = q.y; drag.el.style.left = (q.x * 100) + '%'; drag.el.style.top = (q.y * 100) + '%';
  });
  const drop = () => {
    if (!drag) return; const d = drag; drag = null;
    if (!d.moved) { sel = sel === d.i ? -1 : d.i; draw(); return; }
    pieces.push(pieces.splice(d.i, 1)[0]); sel = -1; draw(); Sound.tick();   // the one you moved hangs on top
  };
  wall.addEventListener('pointerup', drop); wall.addEventListener('pointercancel', drop);
  wall.addEventListener('dragstart', e => e.preventDefault());
  wall.addEventListener('keydown', e => { const el = e.target.closest('.wp'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sel = +el.dataset.i; draw(); } });
  wall.addEventListener('click', e => {
    const sw = e.target.closest('[data-wswap]'), rm = e.target.closest('[data-wrm]');
    if (sw) openPick(pieces[+sw.dataset.wswap].format, +sw.dataset.wswap);
    if (rm) { pieces.splice(+rm.dataset.wrm, 1); sel = -1; draw(); Sound.tick(); }
  });
  $$('[data-wallc]').forEach(b => b.addEventListener('click', () => {
    room.style.setProperty('--wall', b.dataset.wallc); room.classList.toggle('room--dark', b.dataset.wallc === '#2B2728');
    $$('[data-wallc]').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
  }));
  room.addEventListener('click', e => {
    if (!e.target.closest('[data-wsurprise]')) return;
    const want = isPhone() ? ['vinyl', 'vinyl', 'poster-a3', 'poster-a5'] : ['vinyl', 'vinyl', 'vinyl', 'poster-a3', 'poster-a3', 'poster-a5', 'poster-a5'];
    const used = new Set();
    want.forEach(f => { const pool = options(f).filter(p => !used.has(p.slug)); const p = pool[Math.floor(Math.random() * Math.min(pool.length, 14))]; if (!p) return; used.add(p.slug); const s = spot(f); pieces.push({ slug: p.slug, format: f, x: s.x, y: s.y, r: tilt(f) }); });
    draw(); Sound.tick();
    if (!RM()) $$('.wp__in', wall).forEach((el, k) => {
      if (el.animate) {
        try {
          el.animate([{ transform: 'translateY(-26px) scale(1.12)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: k * 70, fill: 'backwards', easing: 'cubic-bezier(.3,1.5,.5,1)' });
        } catch (e) {}
      }
    });
  });
  bar.addEventListener('click', e => {
    if (e.target.closest('[data-wclear]')) { pieces = []; sel = -1; draw(); return; }
    const go = e.target.closest('[data-bwgo]');
    if (go && !go.disabled) { addMany(lines(), go); const t = go.querySelector('.btn__mag'); t.textContent = 'Added to the crate'; setTimeout(drawBar, 1600); }
  });
  draw();
}

/* product page: the bundle this piece counts towards */
/* "Goes with it": the same album in the smaller formats, one tap each (Daily Objects' add-on rows,
   Pink Matter's frequently-bought-together). A3 next to a record notes the pair price. */
function pdpAddonsHTML(p, f) {
  const cur = variant(p, f); if (!cur) return '';
  const rows = ['poster-a3', 'poster-a5'].filter(x => x !== f).map(x => variant(p, x))
    .filter(v => v && v.price < cur.price).slice(0, 2);
  if (!rows.length) return '';
  return `<div class="paos"><p class="paos__k">Goes with it</p>${rows.map(v => {
    const note = sizeOf(v);
    return `<div class="pao">
      <span class="pao__img"><img src="${imgSrc(v.image)}" alt="" loading="lazy" decoding="async"></span>
      <span class="pao__t"><b>${esc(v.label)}</b><i>${esc(note)}</i></span>
      <span class="pao__p num">${money(v.price)}</span>
      <button class="pao__add" type="button" data-add="${p.slug}|${v.format}" aria-label="Add the ${esc(v.label)} of ${esc(albumText(p))}, ${money(v.price)}">Add</button>
    </div>`; }).join('')}</div>`;
}
/* record pages only: the paid holder, with the free hook named beside it so nobody mixes them up */
function pdpHolderHTML() {
  if (!holderOn()) return '';
  const h = SITE.holder;
  return `<div class="paos paos--holder"><p class="paos__k">Optional add-on, sold separately</p><div class="pao">
      <button class="pao__img" type="button" data-standpic aria-label="See the ${esc(h.name)} larger"><img src="${imgSrc(HOLDER.variants[0].image)}" alt=""></button>
      <span class="pao__t"><b>${esc(h.name)}</b><i>${esc(h.use)}</i></span>
      <span class="pao__p num">${money(h.price)}</span>
      <button class="pao__add" type="button" data-add="${h.slug}|holder" aria-label="Add one ${esc(h.name)}, ${money(h.price)}">Add</button>
    </div><p class="paos__free">${ICON_CHECK}<span>${esc(h.free)}</span></p></div>`;
}
/* Buy now on a record, and a custom record, skip the crate, so the stand is offered here instead: one question, two
   buttons that both go to checkout. done(true) adds the stand, done(false) doesn't; closing the box
   goes back to the page. Browsers without <dialog> go straight to checkout. */
function askStand(goods, n, done) {
  if (!holderOn() || !window.HTMLDialogElement) { done(false); return; }
  const h = SITE.holder, d = document.createElement('dialog');
  d.className = 'ask'; d.setAttribute('aria-labelledby', 'askh');
  d.innerHTML = `<button class="ask__x" type="button" data-askx aria-label="Close">×</button>
    <div class="ask__pics"><img src="${photo('vinyl-stand')}" alt="A record standing in the clear vinyl stand"><img src="${photo('vinyl-stand-solo')}" alt="The clear vinyl stand on its own"></div>
    <h2 class="ask__h" id="askh" tabindex="-1" autofocus>${esc(h.ask)}</h2>
    <p class="ask__p">Add a ${esc(h.name.toLowerCase())} for <b class="num">${money(h.price)}</b>. ${esc(h.use)}</p>
    <p class="ask__free">${ICON_CHECK}<span>${esc(h.free)}</span></p>
    <button class="btn btn--primary" type="button" data-ask="1"><span class="btn__mag">Add the stand</span><span class="btn__amt num">${money(goods + h.price)}</span></button>
    <button class="btn btn--secondary" type="button" data-ask="0"><span class="btn__mag">Just the ${n > 1 ? 'records' : 'record'}</span><span class="btn__amt num">${money(goods)}</span></button>`;
  document.body.appendChild(d);
  d.addEventListener('close', () => { document.body.style.overflow = ''; d.remove(); });
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-ask]');
    if (b) { d.close(); done(b.dataset.ask === '1'); return; }
    if (e.target === d || e.target.closest('[data-askx]')) d.close();
  });
  document.body.style.overflow = 'hidden';
  d.showModal();
}
/* tap the picture to see it larger; tap again, swipe back or Escape to close */
function openZoom(src, alt) {
  let z = document.getElementById('zoom');
  if (!z) {
    z = document.createElement('div'); z.id = 'zoom'; z.className = 'zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true');
    z.innerHTML = '<button class="zoom__x" type="button" aria-label="Close">×</button><img alt="">';
    document.body.appendChild(z);
    const close = () => { z.classList.remove('is-on'); document.documentElement.classList.remove('is-zoom'); setTimeout(() => { z.hidden = true; }, 200); };
    z.addEventListener('click', close);
    addEventListener('keydown', e => { if (e.key === 'Escape' && !z.hidden) close(); });
    addEventListener('popstate', () => { if (!z.hidden) close(); });
  }
  const img = z.querySelector('img'); img.src = src; img.alt = alt || '';
  z.hidden = false; requestAnimationFrame(() => z.classList.add('is-on')); document.documentElement.classList.add('is-zoom');
  z.querySelector('.zoom__x').focus({ preventScroll: true });
}
/* the other half of a record + 10×10 pair: the same album if it comes in that format,
   otherwise the best seller that does */
function pairPartner(p, f) {
  const other = f === 'vinyl' ? 'print-10' : 'vinyl';
  if (variant(p, other)) return p;
  return P.filter(q => variant(q, other) && q.album !== '[CONFIRM]' && !/^custom/.test(q.slug))
    .sort((a, b) => (b.featured - a.featured) || (a.rank - b.rank))[0] || null;
}
function pdpBundleHTML(p, f) {
  const pairB = LIVE_BUNDLES.find(x => x.pair), q = pairB && (f === 'vinyl' || f === 'print-10') ? pairPartner(p, f) : null;
  if (q) {
    const rec = f === 'vinyl' ? p : q, pr = f === 'vinyl' ? q : p;
    const total = variant(rec, 'vinyl').price + variant(pr, 'print-10').price - pairB.off;
    const what = rec.slug === pr.slug ? (f === 'vinyl' ? 'this album as a 10×10 print' : 'this album on vinyl')
      : (f === 'vinyl' ? `the ${esc(albumText(pr))} 10×10 print` : `the ${esc(albumText(rec))} record`);
    return `<button class="pdpb" data-addpair="${rec.slug}|${pr.slug}"><span class="pdpb__k mono-xs">Pair</span><span>Record + 10×10 print for <b class="num">${money(total)}</b></span><span class="pdpb__s mono-xs">add ${what} · save ${money(pairB.off)} →</span></button>`;
  }
  const b = LIVE_BUNDLES.find(x => !x.pair && (x.need || {})[f]);
  if (!b) return '';
  return `<a class="pdpb" href="${b.href}"><span class="pdpb__k mono-xs">Bundle</span><span>${esc(b.name)} for <b class="num">${money(b.price)}</b></span><span class="pdpb__s mono-xs">save ${money(b.off)} →</span></a>`;
}

/* phone hero: Bundles and Build your wall on the first screen (option O3) */
function heroTilesHTML() {
  const im = (slug, f) => { const p = bySlug[slug], v = p && variant(p, f); return v ? imgSrc(v.image) : ''; };
  const b = LIVE_BUNDLES.find(x => x.id === 'records3') || LIVE_BUNDLES[0];
  const recs = ['the-weeknd-after-hours', 'taylor-swift-1989', 'frank-ocean-blonde'].map(s => im(s, 'vinyl')).filter(Boolean);
  const wall = [im('travis-scott-utopia', 'poster-a3'), im('taylor-swift-lover', 'vinyl'), im('sabrina-carpenter-espresso', 'poster-a3')];
  return `<nav class="htiles" aria-label="Bundles and Build your wall">
    ${b ? `<a class="htile htile--b" href="/bundles"><span class="htile__recs" aria-hidden="true">${recs.map(u => `<img src="${u}" alt="" decoding="async">`).join('')}</span>
      <b>Bundles</b><small>${esc(b.short || b.name)} ${money(b.price)}</small><span class="htile__ar" aria-hidden="true">→</span></a>` : ''}
    <a class="htile htile--w htile--c" href="/custom"><span class="htile__cdisc" aria-hidden="true"><i>YOUR<br>ALBUM</i></span>
      <b>Custom vinyl</b><small>Any album · ${money(FMT.vinyl.price)}</small><span class="htile__ar" aria-hidden="true">→</span></a>
  </nav>`;
}
