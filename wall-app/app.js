/* PastForward · Make Your Wall
   One wall, one picker, one bar. Tap a cover to add it, tap a piece to change, move or remove it.
   Everything is drawn to scale in centimetres; the URL hash (and localStorage) hold the wall. */
(() => {
'use strict';

/* ===== config ===== */
const CONFIG = {
  PRICE: 999,
  FREE_DELIVERY_FROM: 499,
  DELIVERY_FEE: 99,
  STORE: 'https://shop.pastforward.shop',
  CUSTOM_VARIANT: 46630610108460,   // "Custom Album Artwork — Made to Order" (vinyl)
  WHATSAPP: '918355995807',
  RECORD_CM: 30.5,
  MAX_PIECES: 40,
  MAX_PHOTOS: 12,
  PHOTO_MAX_MB: 25,
  PRINT_MAX_PX: 2400,
  ORIG_MAX_PX: 3000,
  FILE_MAX_MB: 4,
  SAVE_KEY: 'pf-wall-v2'
};

const DATA = window.PF_DATA;
/* artists we never show (site.json "blockedArtists", written into data.js by the build) */
const BLOCKED = DATA.blocked || [];   // [length, hash] pairs, so the names never ship
function blockKey(s) { return String(s || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function fnv1a(s) { let h = 0x811c9dc5; for (const c of new TextEncoder().encode(s)) h = Math.imul(h ^ c, 0x01000193) >>> 0; return h; }
function isBlocked(...xs) { return BLOCKED.length > 0 && xs.some(x => { const k = blockKey(x); return !!k && BLOCKED.some(([n, h]) => { for (let i = 0; i + n <= k.length; i++) if (fnv1a(k.slice(i, i + n)) === h) return true; return false; }); }); }
const ITEMS = DATA.items;
const BY = Object.fromEntries(ITEMS.map(i => [i.s, i]));
const CUSTOM = 'custom';
const MUSIC = {}, PHOTOS = {};
const kindOf = d => !d ? null : d === CUSTOM ? 'custom' : d.startsWith('m:') ? 'music' : d.startsWith('p:') ? 'photo' : 'cat';
const D = CONFIG.RECORD_CM;
const SIZE = { vinyl: [30.5, 30.5], 'poster-a3': [29.7, 42], 'poster-a5': [14.8, 21], 'print-10': [25.4, 25.4] };
const FMTS = Object.keys(SIZE).filter(f => (DATA.formats || {})[f]);
const FNAME = { vinyl: ['record', 'records'], 'poster-a3': ['A3 poster', 'A3 posters'], 'poster-a5': ['A5 poster', 'A5 posters'], 'print-10': ['square print', 'square prints'] };
const FTAB = { vinyl: 'Records', 'poster-a3': 'A3 posters', 'poster-a5': 'A5 posters', 'print-10': 'Square prints' };
const SHORT = { vinyl: 'record', 'poster-a3': 'poster', 'poster-a5': 'poster', 'print-10': 'print' };
const SCALE = { vinyl: ['Record', '30 cm'], 'poster-a3': ['A3 poster', '30 × 42 cm'], 'poster-a5': ['A5 poster', '15 × 21 cm'], 'print-10': ['Square print', '25 cm'] };
const FCODE = { vinyl: 'v', 'poster-a3': 'a3', 'poster-a5': 'a5', 'print-10': 't' };
const RCODE = Object.fromEntries(Object.entries(FCODE).map(([a, b]) => [b, a]));
const fOf = s => (s && s.f) || 'vinyl';
const dims = s => { const z = SIZE[fOf(s)]; return { w: z[0], h: z[1], round: fOf(s) === 'vinyl' }; };
const fprice = f => (DATA.formats[f] || {}).price || CONFIG.PRICE;
const words = (f, n) => n + ' ' + FNAME[f][n === 1 ? 0 : 1];
const an = f => /^[aeiou]/i.test(FNAME[f][0]) ? 'an' : 'a';
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t;
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const money = n => '₹' + Math.round(n).toLocaleString('en-IN');
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FT = 30.48, IN = 2.54;
const wide = () => matchMedia('(min-width:900px)').matches;

if (/[?&]embed=1/.test(location.search) || window.self !== window.top) document.documentElement.classList.add('embed');

function info(d) {
  const k = kindOf(d);
  if (k === 'cat') { const i = BY[d]; return { k, name: i.a + ' – ' + i.t, title: i.t, artist: i.a, src: 'art/' + d + '.webp' }; }
  if (k === 'music') { const m = MUSIC[d.slice(2)]; return m ? { k, name: m.a + ' – ' + m.t, title: m.t, artist: m.a, src: m.th, m } : { k, name: 'Album from your link', title: 'Album from your link', artist: 'We confirm the cover after you order', src: null }; }
  if (k === 'photo') { const p = PHOTOS[d.slice(2)]; return { k, name: 'Your photo', title: 'Your photo', artist: 'Your own', src: p ? p.labelURL : null, p }; }
  if (k === 'custom') return { k, name: 'Custom: ' + (S.customText.trim() || 'details to follow'), title: S.customText.trim() || 'Your album', artist: 'Told to us after you order', src: null };
  return { k: null, name: '', title: '', artist: '', src: null };
}
function pieceSrc(s) { const f = fOf(s); if (f !== 'vinyl' && kindOf(s.d) === 'cat') return 'pimg/' + s.d + '--' + f + '.webp'; return info(s.d).src; }
function tileSrc(slug, f) { return f === 'vinyl' ? `art/${slug}.webp` : `pimg/${slug}--${f}.webp`; }

/* analytics: the host page can listen for these */
function post(ev, data) { try { if (parent !== window) parent.postMessage({ type: 'pf-wall', ev, ...(data || {}) }, location.origin); } catch (e) {} }

/* ===== walls ===== */
function texture(kind) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  if (kind === 'brick') {
    c.width = 240; c.height = 160; x.fillStyle = '#d9d2c7'; x.fillRect(0, 0, 240, 160);
    const bh = 20, bw = 60;
    for (let r = 0; r < 8; r++) for (let q = -1; q < 5; q++) {
      const off = r % 2 ? bw / 2 : 0, h = 18 + (r * 7 + q * 13) % 10;
      x.fillStyle = `hsl(${12 + (r * 5 + q * 3) % 8},${38 + (q * 7 + r) % 12}%,${h + 22}%)`;
      x.fillRect(q * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
    }
  } else if (kind === 'concrete') {
    c.width = c.height = 200; x.fillStyle = '#9d9993'; x.fillRect(0, 0, 200, 200);
    const img = x.getImageData(0, 0, 200, 200);
    for (let i = 0; i < img.data.length; i += 4) { const n = ((i * 7919) % 26) - 13; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
    x.putImageData(img, 0, 0);
  } else if (kind === 'wood') {
    c.width = 240; c.height = 200;
    for (let i = 0; i < 8; i++) { x.fillStyle = `hsl(28,${35 + i % 3 * 6}%,${36 + (i * 7) % 12}%)`; x.fillRect(i * 30, 0, 29, 200); }
  }
  return c.toDataURL('image/png');
}
const WALLS = [
  { k: 'white', n: 'Warm white', c: '#EFEBE3' }, { k: 'cream', n: 'Cream', c: '#F3EFE8' }, { k: 'beige', n: 'Beige', c: '#E6D8C3' },
  { k: 'sage', n: 'Sage', c: '#A7B09A' }, { k: 'rose', n: 'Dusty rose', c: '#D9B3AB' }, { k: 'green', n: 'Deep green', c: '#2F4A3C' },
  { k: 'terra', n: 'Terracotta', c: '#B5654D' }, { k: 'ox', n: 'Oxblood', c: '#5B1C24' },
  { k: 'navy', n: 'Navy', c: '#1F2A3C' }, { k: 'char', n: 'Charcoal', c: '#2A282A' },
  { k: 'brick', n: 'Brick', c: '#a8553f', tex: 'brick' }, { k: 'concrete', n: 'Concrete', c: '#9d9993', tex: 'concrete' },
  { k: 'wood', n: 'Wood panel', c: '#7a4f2e', tex: 'wood' }
];
const MAIN_WALLS = ['white', 'cream', 'beige', 'sage', 'rose', 'green'];
const TEX = {}, TEXCM = { brick: 92, concrete: 100, wood: 120 };
const wallInfo = k => WALLS.find(w => w.k === k) || (/^#?[0-9a-f]{6}$/i.test(k) ? { k, n: 'Your colour', c: k[0] === '#' ? k : '#' + k } : WALLS[1]);
function lum(hex) { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; }

/* ===== furniture: line drawings, real sizes in cm ===== */
const LINE = (vb, body) => col => `<svg viewBox="${vb}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="${col}" stroke-width="1.25" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const SVGS = {
  sofa: LINE('0 0 200 85', '<path d="M18 46V16q0-8 8-8h148q8 0 8 8v30"/><rect x="1" y="30" width="24" height="44" rx="8"/><rect x="175" y="30" width="24" height="44" rx="8"/><path d="M25 46h150v28H25z"/><path d="M100 46v28"/><path d="M15 74v10M185 74v10"/>'),
  bed: LINE('0 0 160 100', '<rect x="6" y="1" width="148" height="48" rx="3"/><rect x="18" y="34" width="52" height="12" rx="5"/><rect x="90" y="34" width="52" height="12" rx="5"/><path d="M0 48h160v20H0z"/><path d="M2 68h156v20H2z"/><path d="M8 88v11M152 88v11"/>'),
  desk: LINE('0 0 120 110', '<path d="M0 35h120v4H0z"/><path d="M5 39v71M115 39v71"/><path d="M78 39h37v22H78zM90 50h13"/><path d="M98 35v-6h10v6"/><path d="M103 29l-9-19"/><path d="M86 10l16-6 4 10z"/>'),
  switch: LINE('0 0 22 12', '<rect x=".5" y=".5" width="21" height="11" rx="1.5"/><rect x="3" y="3" width="3.2" height="6" rx=".6"/><rect x="7.3" y="3" width="3.2" height="6" rx=".6"/><rect x="11.6" y="3" width="3.2" height="6" rx=".6"/><rect x="15.9" y="3" width="3.2" height="6" rx=".6"/>'),
  person: LINE('0 0 50 170', '<circle cx="25" cy="12" r="11"/><path d="M12 28 Q25 24 38 28 Q45 31 46 40 L48 92 Q48 96 44 96 L41 96 L39 60 L38 100 L37 167 Q37 170 33 170 L28 170 L26 104 L24 104 L22 170 L17 170 Q13 170 13 167 L12 100 L11 60 L9 96 L6 96 Q2 96 2 92 L4 40 Q5 31 12 28Z"/>')
};
/* top = height of the furniture's top edge from the floor; pieces hang 25 cm above it */
const FURN = {
  bed: { w: 160, h: 100, top: 100, n: 'bed' },
  sofa: { w: 200, h: 85, top: 85, n: 'sofa' },
  desk: { w: 120, h: 110, top: 75, n: 'desk', clear: 36 },
  switch: { w: 22, h: 12, top: null, n: 'small wall', at: 120 },
  person: { w: 50, h: 170, top: null, n: 'person' },
  none: { top: null, n: 'wall' }
};
const UNDER = [
  { r: 'bed', n: 'Above a bed', w: 8, h: 9 },
  { r: 'sofa', n: 'Above a sofa', w: 10, h: 9 },
  { r: 'desk', n: 'Above a desk', w: 6, h: 8 },
  { r: 'switch', n: 'A small wall', w: 4, h: 7 }
];

/* ===== state ===== */
const S = { u: 'ft', W: 8 * FT, H: 9 * FT, wall: 'cream', ref: 'bed', lay: 'free', gap: 3 * IN, slots: [], customText: '' };
let photoURL = null, sel = -1, fmt = 'vinyl', filter = 'all', query = '', zoom = true, starterId = null, edited = false;
let sheetMode = null, changeIdx = -1, lockFmt = false, moving = false, warn = null;

/* old links: preset layouts are still decoded, then the wall becomes Freestyle */
const LAYOUTS = {
  row3: { p: [[0, 0], [1, 0], [2, 0]] }, g23: { p: [0, 1].flatMap(r => [0, 1, 2].map(c => [c, r])) },
  g33: { p: [0, 1, 2].flatMap(r => [0, 1, 2].map(c => [c, r])) }, stair: { p: [0, 1, 2, 3, 4].map(i => [i, -i * 0.6]) },
  heart: { p: [[-1, 0], [1, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [-1, 2], [0, 2], [1, 2], [0, 3]].map(([x, y]) => [x, y * 0.9]) }, free: { p: null }
};
function preset(lay) {
  const L = LAYOUTS[lay]; if (!L || !L.p) return;
  const pitch = D + S.gap, xs = L.p.map(p => p[0]), ys = L.p.map(p => p[1]);
  const minx = Math.min(...xs), miny = Math.min(...ys);
  const old = S.slots.filter(s => fOf(s) === 'vinyl').map(s => s.d), others = S.slots.filter(s => fOf(s) !== 'vinyl');
  S.slots = L.p.map((p, i) => ({ x: (p[0] - minx) * pitch, y: (p[1] - miny) * pitch, d: old[i] || null })).concat(others);
}

/* ===== hanging maths ===== */
function hangBottom(bh) {   // y (cm from the top of the wall) of the group's bottom edge
  const F = FURN[S.ref] || FURN.none;
  let floorUp = F.top != null ? F.top + (F.clear || 25) : 150 - bh / 2;   // 25 cm above furniture, else centred at eye level
  floorUp = Math.max(floorUp, 10);
  return Math.min(S.H - floorUp, S.H - 5);
}
function groupBox(list) {
  const L = list || S.slots;
  if (!L.length) return null;
  const x0 = Math.min(...L.map(s => s.x - dims(s).w / 2)), x1 = Math.max(...L.map(s => s.x + dims(s).w / 2));
  const y0 = Math.min(...L.map(s => s.y - dims(s).h / 2)), y1 = Math.max(...L.map(s => s.y + dims(s).h / 2));
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
}
/* move the whole arrangement so it is centred and hangs at the right height */
function rehang() {
  const b = groupBox(); if (!b) return;
  let bottom = hangBottom(b.h);
  if (bottom - b.h < 5) bottom = Math.min(S.H - 5, b.h + 5);
  const dx = S.W / 2 - (b.x0 + b.x1) / 2, dy = bottom - b.y1;
  S.slots.forEach(s => { s.x += dx; s.y += dy; });
}

/* ===== starting walls ===== */
const small = [-2, 16, 34].flatMap(x => [-11.5, 11.5].map(y => ['poster-a5', x, y, null]));
const STARTERS = [
  { id: 'three-row', n: 'Three in a row', line: 'Three records over a bed.', ref: 'bed', p: [['vinyl', -36, 0, 'karan-aujla-at-peace'], ['vinyl', 0, 0, 'frank-ocean-blonde'], ['vinyl', 36, 0, 'pink-floyd-the-dark-side-of-the-moon-1973']] },
  { id: 'rec-print', n: 'Record and print', line: 'A record and a square print over a desk.', ref: 'desk', p: [['vinyl', -17, 0, 'the-weeknd-after-hours'], ['print-10', 17, 0, 'pink-floyd-the-dark-side-of-the-moon-1973']] },
  { id: 'collage', n: 'Collage corner', line: 'Six A5 posters beside an A3 poster.', ref: 'bed', p: [['poster-a3', -30, 0, 'travis-scott-utopia'], ...small] },
  { id: 'hostel', n: 'Hostel wall', line: 'A record and five A5 posters.', ref: 'switch', size: [4, 7], p: [['vinyl', 0, 0, 'taylor-swift-1989'], ['poster-a5', -33, -11.5, null], ['poster-a5', -33, 11.5, null], ['poster-a5', 33, -11.5, null], ['poster-a5', 33, 11.5, null], ['poster-a5', 0, 32, null]] },
  { id: 'big', n: 'Big sofa wall', line: 'Six records in two rows over a sofa.', ref: 'sofa', size: [10, 9], p: [-36, 0, 36].flatMap(x => [-18, 18].map(y => ['vinyl', x, y, null])) }
];
/* "Surprise me" mixes */
const MIXES = [
  [['poster-a3', -74, 0], ['vinyl', -37, 0], ['vinyl', 0, 0], ['vinyl', 37, 0], ['poster-a3', 74, 0]],
  [['poster-a3', 0, 0], ['vinyl', -37, -6], ['vinyl', 37, -6], ['poster-a5', -37, 26], ['poster-a5', 37, 26], ['poster-a5', 0, 34]],
  [['vinyl', -19, -17], ['vinyl', 19, -17], ['vinyl', 0, 17], ['poster-a5', -40, 17], ['poster-a5', 40, 17]],
  [['poster-a3', -37, 0], ['vinyl', 0, -12], ['vinyl', 0, 25], ['print-10', 34, -14], ['poster-a5', 30, 22]],
  [['vinyl', -37, -19], ['vinyl', 0, -19], ['vinyl', 37, -19], ['print-10', -35, 17], ['poster-a5', 0, 19], ['print-10', 35, 17]]
];
function favsFirst(f) { const l = ITEMS.filter(i => i.fm[f]); return l.filter(i => i.f).concat(l.filter(i => !i.f)); }
function fillSlots(spec, shuffle) {
  const used = new Set(), out = [];
  spec.forEach(([f, x, y, slug]) => {
    let d = slug && BY[slug] && BY[slug].fm[f] && !used.has(f + slug) ? slug : null;
    if (!d) {
      let pool = favsFirst(f).filter(i => !used.has(f + i.s));
      if (shuffle && pool.length) { const r = shuffle(pool.length); pool = pool.slice(r).concat(pool.slice(0, r)); }
      d = pool[0] ? pool[0].s : null;
    }
    if (!d) return;
    used.add(f + d);
    const s = { x, y, d }; if (f !== 'vinyl') s.f = f; out.push(s);
  });
  return out;
}
function loadStarter(st) {
  const z = st.size || (UNDER.find(u => u.r === st.ref) ? [UNDER.find(u => u.r === st.ref).w, UNDER.find(u => u.r === st.ref).h] : [8, 9]);
  S.W = z[0] * FT; S.H = z[1] * FT; showDims();
  S.ref = st.ref; S.lay = 'free';
  S.slots = fillSlots(st.p);
  rehang(); sel = -1; starterId = st.id; edited = false;
}
function pickOpener() {   // a random wall that looks good at this width
  const pool = wide() ? ['three-row', 'rec-print', 'big', 'collage'] : ['three-row', 'rec-print', 'hostel'];
  return STARTERS.find(x => x.id === pool[Math.floor(Math.random() * pool.length)]) || STARTERS[0];
}
let mixTurn = 0;
function surprise() {
  const fits = MIXES.filter(t => { const b = groupBox(t.map(([f, x, y]) => { const s = { x, y }; if (f !== 'vinyl') s.f = f; return s; })); return b.w <= S.W - 10 && b.h <= S.H - 10; });
  if (!fits.length) return false;
  mixTurn++;
  const t = fits[mixTurn % fits.length];
  S.slots = fillSlots(t.map(([f, x, y]) => [f, x, y, null]), n => (mixTurn * 7 + 3) % n);
  S.lay = 'free'; rehang(); sel = -1; starterId = 'surprise'; edited = false;
  return true;
}

/* ===== URL + autosave ===== */
function encode() {
  const p = new URLSearchParams();
  p.set('w', +S.W.toFixed(1)); p.set('h', +S.H.toFixed(1)); p.set('u', S.u); p.set('c', S.wall.replace('#', ''));
  p.set('r', S.ref); p.set('l', 'free'); p.set('g', +S.gap.toFixed(2));
  const keep = S.slots.filter(s => s.d && kindOf(s.d) !== 'photo');
  p.set('d', keep.map(s => s.d).join(','));
  p.set('p', keep.map(s => Math.round(s.x) + ':' + Math.round(s.y)).join(','));
  if (keep.some(s => fOf(s) !== 'vinyl')) p.set('f', keep.map(s => FCODE[fOf(s)]).join(','));
  if (S.customText && keep.some(s => s.d === CUSTOM)) p.set('ct', S.customText);
  return p.toString();
}
function decode(hash) {
  try {
    const p = new URLSearchParams(String(hash).replace(/^#/, '')); if (!p.get('w')) return false;
    const num = (k, lo, hi, def) => { const v = parseFloat(p.get(k)); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def; };
    S.W = num('w', 60, 3000, S.W); S.H = num('h', 60, 3000, S.H);
    S.u = p.get('u') === 'cm' ? 'cm' : 'ft';
    const c = p.get('c') || 'cream'; S.wall = WALLS.some(w => w.k === c) ? c : (/^[0-9a-f]{6}$/i.test(c) ? '#' + c : 'cream');
    S.ref = ['sofa', 'person', 'none', 'bed', 'desk', 'switch'].includes(p.get('r')) ? p.get('r') : 'sofa';
    const lay = LAYOUTS[p.get('l')] ? p.get('l') : 'free';
    S.gap = num('g', 0, 63.5, S.gap);
    S.customText = (p.get('ct') || '').slice(0, 300);
    const ds = (p.get('d') || '').split(',').slice(0, CONFIG.MAX_PIECES).map(d => (d === CUSTOM || BY[d] || /^m:z?\d+$/.test(d)) ? d : null);
    const fs = (p.get('f') || '').split(',');
    if (p.get('p')) {
      const ps = p.get('p').split(',');
      S.slots = ds.map((d, i) => {
        const [x, y] = (ps[i] || '').split(':').map(Number), f = RCODE[fs[i]] || 'vinyl';
        const sl = { x: isFinite(x) ? x : S.W / 2, y: isFinite(y) ? y : S.H / 2, d };
        if (f !== 'vinyl') sl.f = f;
        if (fs[i] && !RCODE[fs[i]]) sl.d = null;   // a format we no longer sell (polaroids, code p): the piece is left out
        if (d && kindOf(d) === 'cat' && !BY[d].fm[f]) sl.d = null;
        return sl;
      });
    } else { S.slots = ds.map(d => ({ d: d && kindOf(d) === 'cat' && !BY[d].fm.vinyl ? null : d })); preset(lay); rehang(); }
    S.slots = S.slots.filter(s => s.d);   // no empty spots any more
    S.lay = 'free';
    return true;
  } catch (e) { return false; }
}
let urlTimer, chosen = false;   // chosen: the shopper picked a starter wall themselves
function syncURL() {
  clearTimeout(urlTimer);
  urlTimer = setTimeout(() => {
    if (!edited && !chosen) { try { history.replaceState(history.state, '', location.pathname + location.search); localStorage.removeItem(CONFIG.SAVE_KEY); } catch (e) {} return; }
    const h = encode();
    try { history.replaceState(history.state, '', '#' + h); } catch (e) {}
    try { localStorage.setItem(CONFIG.SAVE_KEY, h); } catch (e) {}
  }, 250);
}
const shareURL = () => (document.documentElement.classList.contains('embed') ? 'https://pastforward.shop/make-your-wall' : location.origin + location.pathname.replace(/index\.html$/, '')) + '#' + encode();

/* ===== undo ===== */
let undoSnap = null;
function snapshot() { undoSnap = JSON.stringify({ slots: S.slots, W: S.W, H: S.H, wall: S.wall, ref: S.ref, starterId, edited }); }
function undo() {
  if (!undoSnap) return; const o = JSON.parse(undoSnap); undoSnap = null;
  S.slots = o.slots; S.W = o.W; S.H = o.H; S.wall = o.wall; S.ref = o.ref; starterId = o.starterId; edited = o.edited;
  sel = -1; moving = false; hintText = o.edited ? "" : hintText; showDims(); refreshAll(); rail(); colours();
}
let snackT;
function snack(text, withUndo) {
  $('#snack').hidden = false;
  requestAnimationFrame(() => { $('#snackT').textContent = text; $('#snackUndo').hidden = !withUndo; $('#snack').classList.add('on'); });
  clearTimeout(snackT); snackT = setTimeout(() => { $('#snack').classList.remove('on'); setTimeout(() => { $('#snack').hidden = true; }, 180); }, 5000);
}
$('#snackUndo').onclick = () => { undo(); $('#snack').classList.remove('on'); $('#snack').hidden = true; };

/* ===== the stage ===== */
const stage = $('#stage'), recsEl = $('#recs');
let k = 1, V = { x: 0, y: 0 };
function sheetOpenOnPhone() { return !wide() && document.body.classList.contains('sheet-open'); }
function sizeStage() {
  const box = $('#stagebox'), W = wide();
  const cw = box.clientWidth, availW = cw - 22;
  const ctxH = 48, rulers = zoom ? 6 : 34, ih = window.innerHeight;
  let availH;
  if (W) availH = ih - 64 - ctxH - 72;
  else if (sheetOpenOnPhone()) availH = ih * 0.28 - rulers;
  else availH = Math.min(Math.max(ih * (ih < 620 ? 0.32 : ih < 720 ? 0.38 : 0.44), 170), 400) - rulers;
  let w = availW, h = w * S.H / S.W;
  if (h > availH) { h = availH; w = h * S.W / S.H; }
  let view = null;
  if (zoom) {   // close up: frame the pieces (and the top of the furniture), at the stage's own shape
    const F = FURN[S.ref] || FURN.none, pad = D * 0.6, b = groupBox();
    let x0, x1, y0, y1;
    if (b) { x0 = b.x0 - pad; x1 = b.x1 + pad; y0 = b.y0 - pad * 1.7; y1 = b.y1 + pad; }
    else { x0 = S.W / 2 - 90; x1 = S.W / 2 + 90; y0 = S.H - 200; y1 = S.H - 60; }
    const zw = cw, zh = Math.min(availH, Math.max(availH * 0.6, availW * 0.78)), ar = zw / zh;
    const fit = (ext) => {   // frame the group, with the top of the furniture when it fits
      let a0 = x0, a1 = x1, b0 = y0, b1 = y1;
      if (ext && F.top != null) b1 = Math.max(b1, S.H - F.top + Math.min(F.h * 0.45, 40));
      let vw = a1 - a0, vh = b1 - b0;
      if (vw / vh > ar) { const nh = vw / ar; b0 -= (nh - vh) / 2; vh = nh; } else { const nw = vh * ar; a0 -= (nw - vw) / 2; vw = nw; }
      return vw < S.W && vh < S.H ? { x0: a0, y0: b0, vw, vh } : null;
    };
    const f = fit(true) || fit(false);
    if (f) { x0 = f.x0; y0 = f.y0; const vw = f.vw, vh = f.vh;
      x0 = Math.max(0, Math.min(x0, S.W - vw)); y0 = Math.max(0, Math.min(y0, S.H - vh));
      w = zw; h = zh; view = { x0, y0, vw };
    }
  }
  const left = view ? (cw - w) / 2 : 22 + (availW - w) / 2;
  $('.rule--w').style.width = w + 'px'; $('.rule--w').style.left = left + 'px';
  $('.rule--h').style.left = (left - 22) + 'px'; $('.rule--h').style.height = h + 'px';
  stage.style.width = w + 'px'; stage.style.height = h + 'px';
  if (view) { k = w / view.vw; V = { x: view.x0, y: view.y0 }; } else { k = w / S.W; V = { x: 0, y: 0 }; }
  const fl = $('#floor'); fl.style.width = w + 'px'; fl.style.left = left + 'px'; fl.style.top = (h + 18) + 'px';
  document.body.classList.toggle('is-zoom', !!view);
}
function fmtLen(cm) {
  if (S.u === 'cm') return Math.round(cm) + ' cm';
  const r = Math.round(cm / FT * 10) / 10;
  return (r % 1 === 0 ? r.toFixed(0) : r.toFixed(1)) + ' ft';
}
function fmtSpan(cm) {   // short lengths for the caption
  if (S.u === 'cm') return cm < 100 ? Math.round(cm) + ' cm' : (Math.round(cm / 10) / 10) + ' m';
  const inch = Math.round(cm / IN); if (inch < 24) return inch + ' in';
  const ft = Math.floor(inch / 12), r = inch % 12; return r ? `${ft} ft ${r} in` : ft + ' ft';
}
function wallBg() {
  if (photoURL) return { css: `url(${photoURL}) center/cover`, dark: false };
  const w = wallInfo(S.wall);
  if (w.tex) { TEX[w.tex] = TEX[w.tex] || texture(w.tex); return { css: `url(${TEX[w.tex]}) repeat ${w.c}`, dark: lum(w.c) < .5, tex: TEX[w.tex], c: w.c }; }
  return { css: w.c, dark: lum(w.c) < .5, c: w.c };
}
function refSVG(dark) {
  const F = FURN[S.ref]; if (!F || !SVGS[S.ref]) return null;
  const col = dark ? 'rgba(243,239,232,.42)' : 'rgba(6,5,6,.40)';
  if (S.ref === 'person') return { svg: SVGS.person(col), w: F.w, h: F.h, x: Math.max(4, S.W - F.w - Math.min(40, S.W * .06)), up: 0 };
  if (S.ref === 'switch') return { svg: SVGS.switch(col), w: F.w, h: F.h, x: Math.min(S.W - F.w - 20, S.W / 2 + 70), up: F.at };
  return { svg: SVGS[S.ref](col), w: F.w, h: F.h, x: S.W / 2 - F.w / 2, up: 0 };
}
const xo = src => /^https?:/.test(src) ? 'crossorigin="anonymous" referrerpolicy="no-referrer"' : '';
function pieceHTML(s, i, out) {
  const z = dims(s), f = fOf(s), inf = info(s.d);
  const cls = ['rec', z.round ? '' : 'pc pc--' + f, i === sel ? 'sel' : '', out.has(i) ? 'out' : ''].join(' ');
  let inner;
  if (z.round) inner = `<img class="disc" src="disc.webp" alt="">` + (inf.src ? `<div class="lab"><img src="${esc(inf.src)}" alt="" ${xo(inf.src)}></div>` : `<div class="lab lab--txt">${inf.k === 'custom' ? 'Yours' : '…'}</div>`);
  else { const src = pieceSrc(s); inner = src ? `<img class="art" src="${esc(src)}" alt="" ${xo(src)}>` : `<div class="art art--txt">${inf.k === 'custom' ? 'Yours' : '…'}</div>`; }
  return `<div class="${cls}" data-i="${i}" role="button" tabindex="0" aria-label="${esc(cap(FNAME[f][0]) + ': ' + inf.name)}" style="left:${(s.x - V.x - z.w / 2) * k}px;top:${(s.y - V.y - z.h / 2) * k}px;width:${z.w * k}px;height:${z.h * k}px">${inner}</div>`;
}
function renderStage() {
  sizeStage();
  const bg = wallBg(); stage.style.background = bg.css;
  if (photoURL) { stage.style.backgroundSize = `${S.W * k}px ${S.H * k}px`; stage.style.backgroundPosition = `${-V.x * k}px ${-V.y * k}px`; stage.style.backgroundRepeat = 'no-repeat'; }
  else if (bg.tex) { stage.style.backgroundSize = `${TEXCM[wallInfo(S.wall).tex] * k}px auto`; stage.style.backgroundPosition = `${-V.x * k}px ${-V.y * k}px`; }
  stage.style.setProperty('--wall', bg.c || '#F3EFE8');
  stage.classList.toggle('is-dark', bg.dark); stage.classList.toggle('is-photo', !!photoURL);
  const ref = refSVG(bg.dark), refEl = $('#ref'), floorY = ((V.y + stage.clientHeight / k) - S.H) * k;
  if (ref) { refEl.innerHTML = ref.svg; const sv = refEl.firstChild; sv.style.width = ref.w * k + 'px'; sv.style.height = ref.h * k + 'px'; sv.style.left = (ref.x - V.x) * k + 'px'; sv.style.bottom = (floorY + ref.up * k) + 'px'; }
  else refEl.innerHTML = '';
  const sk = $('#skirt'); sk.style.height = Math.max(3, 10 * k) + 'px'; sk.style.bottom = floorY + 'px';
  $('#zoomBtn').textContent = zoom ? 'See whole wall' : 'Zoom in';
  $('#ruleW').textContent = fmtLen(S.W); $('#ruleH').textContent = fmtLen(S.H);
  const out = outOf();
  recsEl.innerHTML = S.slots.map((s, i) => pieceHTML(s, i, out)).join('');
  $('#emptyWall').hidden = S.slots.length > 0;
  scaleChip();
}
function outOf() {
  const o = new Set();
  S.slots.forEach((s, i) => { const z = dims(s), hw = z.w / 2 - .01, hh = z.h / 2 - .01; if (s.x - hw < 0 || s.x + hw > S.W || s.y - hh < 0 || s.y + hh > S.H) o.add(i); });
  return o;
}
function hits(a, b, m = 0.5) {
  const A = dims(a), B = dims(b);
  if (A.round && B.round) return Math.hypot(a.x - b.x, a.y - b.y) < (A.w + B.w) / 2 - m;
  return Math.abs(a.x - b.x) < (A.w + B.w) / 2 - m && Math.abs(a.y - b.y) < (A.h + B.h) / 2 - m;
}
function overlaps() { let n = 0; for (let i = 0; i < S.slots.length; i++) for (let j = i + 1; j < S.slots.length; j++) if (hits(S.slots[i], S.slots[j])) n++; return n; }
function findSpot(f) {
  const [w, h] = SIZE[f], gap = Math.max(3, S.gap);
  const b = groupBox();
  const anchor = b ? { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 } : { x: S.W / 2, y: hangBottom(h) - h / 2 };
  const step = Math.max(1.5, Math.min(w, h) / 3, Math.max(S.W, S.H) / 160);
  let best = null, bd = Infinity;
  for (let y = h / 2; y <= S.H - h / 2 + .01; y += step) for (let x = w / 2; x <= S.W - w / 2 + .01; x += step) {
    const dd = Math.hypot(x - anchor.x, (y - anchor.y) * 1.4); if (dd >= bd) continue;
    const t = { x, y, f }; if (S.slots.every(s => !hits(s, t, -gap))) { best = { x, y }; bd = dd; }
  }
  return best;
}

/* ===== the line under the wall ===== */
function countLabel(cnt, n) { const fs = FMTS.filter(f => cnt[f]); return fs.length === 1 ? words(fs[0], cnt[fs[0]]) : n + (n === 1 ? ' piece' : ' pieces'); }
function caption() {
  const el = $('#caption'), m = maths(), out = outOf();
  el.classList.remove('is-warn', 'is-hint');
  if (!S.slots.length) { el.textContent = 'Your wall is empty.'; return; }
  if (out.size) { el.classList.add('is-warn'); el.textContent = `${out.size === 1 ? '1 piece is' : out.size + ' pieces are'} past the edge of the wall.`; return; }
  if (overlaps()) { el.classList.add('is-warn'); el.textContent = 'Two pieces overlap. Drag one aside.'; return; }
  if (hintText) { el.classList.add('is-hint'); el.textContent = hintText; return; }
  const b = groupBox(), F = FURN[S.ref] || FURN.none;
  let t = `${countLabel(m.cnt, m.n)}, ${fmtSpan(b.w)} across`;
  if (F.top != null) { const gapUp = (S.H - b.y1) - F.top; t += gapUp >= 0 ? `, hung ${fmtSpan(Math.round(gapUp / IN) * IN)} above the ${F.n}.` : `, low over the ${F.n}.`; }
  else t += ', centred at eye level.';
  el.textContent = t;
}

/* ===== selection ===== */
function select(i) {
  sel = i; moving = false;
  if (i >= 0 && S.slots[i]) { post('piece_selected', { format: fOf(S.slots[i]) }); if (hintText) hintText = ''; say(`${info(S.slots[i].d).title} selected. Change, Move or Remove are under the wall.`); }
  $$('#recs .rec').forEach((n, j) => n.classList.toggle('sel', j === i));
  scaleChip(); ctx();
}
function scaleChip() {
  const fs = S.slots.map(fOf), f = fs.includes('vinyl') ? 'vinyl' : fs.includes('poster-a3') ? 'poster-a3' : (fs[0] || 'vinyl'), sc = $('#scaleChip'), t = SCALE[f];
  sc.hidden = !document.body.classList.contains('is-zoom') || sel >= 0;
  sc.innerHTML = `<span>${t[0]}</span> <span class="num">${t[1]}</span>`;
}
function ctx() {
  const s = S.slots[sel];
  $('#ctxIdle').hidden = !!s; $('#ctxSel').hidden = !s || moving; $('#ctxMove').hidden = !s || !moving;
  if (!s) { caption(); return; }
  const f = fOf(s), inf = info(s.d), z = dims(s);
  $('#selTitle').textContent = inf.title;
  const size = z.round ? '30 cm' : `${Math.round(z.w)} × ${Math.round(z.h)} cm`;
  $('#selMeta').innerHTML = (wide() && inf.artist ? esc(inf.artist) + ' · ' : '') + `${cap(FNAME[f][0])} · <span class="num">${size}</span>` + (wide() && z.round ? ' · hangs from the centre hole' : '');
  $('#actEdit').hidden = kindOf(s.d) !== 'photo';
  $('#actEdit').textContent = 'Edit';
}
let hintText = '';
function done(action) {   // the first real action removes the example hint
  if (!edited) { edited = true; starterId = null; rail(); }
  hintText = '';
  if (action) post(action);
}
$('#actClose').onclick = () => select(-1);
$('#actChange').onclick = () => openSheet('change');
$('#actRemove').onclick = () => removeSel();
$('#actEdit').onclick = () => { const d = S.slots[sel] && S.slots[sel].d; if (kindOf(d) === 'photo' && PHOTOS[d.slice(2)]) openEditor(null, PHOTOS[d.slice(2)]); };
$('#actMove').onclick = () => { moving = true; ctx(); };
$('#mvDone').onclick = () => { moving = false; ctx(); };
$('#mvCentre').onclick = () => { const b = groupBox(); if (!b) return; snapshot(); const dx = S.W / 2 - (b.x0 + b.x1) / 2; S.slots.forEach(s => { s.x += dx; }); done('piece_moved'); refreshAll(); snack('Wall centred.', true); say('Wall centred.'); };
$$('#ctxMove [data-mv]').forEach(b => b.onclick = () => { const [dx, dy] = b.dataset.mv.split(',').map(Number); nudgePiece(dx * 5, dy * 5); });
function nudgePiece(dx, dy) {
  const s = S.slots[sel]; if (!s) return; const z = dims(s);
  s.x = Math.min(Math.max(s.x + dx, z.w / 2), S.W - z.w / 2); s.y = Math.min(Math.max(s.y + dy, z.h / 2), S.H - z.h / 2);
  done('piece_moved'); renderStage(); price(); syncURL(); say(`${info(s.d).title} moved.`);
}
function removeSel() {
  if (!S.slots[sel]) return; snapshot();
  S.slots.splice(sel, 1); sel = -1; moving = false; done('piece_removed');
  refreshAll(); snack('Removed.', true);
}
function say(t) { $('#live').textContent = t; }

/* ===== drag: pointer events for mouse and touch ===== */
let drag = null;
function pieceAt(cx, cy) {
  const r = stage.getBoundingClientRect(), px = V.x + (cx - r.left) / k, py = V.y + (cy - r.top) / k;
  for (let j = S.slots.length - 1; j >= 0; j--) { const s = S.slots[j], z = dims(s); if (Math.abs(px - s.x) <= z.w / 2 && Math.abs(py - s.y) <= z.h / 2) return j; }
  let best = -1, bd = 22 / k;
  S.slots.forEach((s, j) => { const z = dims(s), dx = Math.max(0, Math.abs(px - s.x) - z.w / 2), dy = Math.max(0, Math.abs(py - s.y) - z.h / 2), dd = Math.hypot(dx, dy); if (dd < bd) { bd = dd; best = j; } });
  return best;
}
recsEl.addEventListener('pointerdown', e => {
  const i = pieceAt(e.clientX, e.clientY); if (i < 0) return;
  const el = recsEl.children[i]; if (!el) return;
  drag = { i, el, sx: e.clientX, sy: e.clientY, ox: S.slots[i].x, oy: S.slots[i].y, moved: false };
  try { el.setPointerCapture(e.pointerId); } catch (er) {}
});
recsEl.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
  if (!drag.moved && Math.hypot(dx, dy) < 6) return;
  if (!drag.moved) { drag.moved = true; drag.el.classList.add('drag'); try { navigator.vibrate && navigator.vibrate(10); } catch (er) {} }
  e.preventDefault();
  drag.el.style.transform = `translate3d(${dx}px,${dy}px,0) scale(1.03)`;
});
function endDrag(e) {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.moved) { select(sel === d.i ? -1 : d.i); return; }
  const s = S.slots[d.i], z = dims(s);
  s.x = Math.min(Math.max(d.ox + (e.clientX - d.sx) / k, z.w / 2 - z.w * .4), S.W - z.w / 2 + z.w * .4);
  s.y = Math.min(Math.max(d.oy + (e.clientY - d.sy) / k, z.h / 2 - z.h * .4), S.H - z.h / 2 + z.h * .4);
  done('piece_moved'); refreshAll();
}
recsEl.addEventListener('pointerup', endDrag);
recsEl.addEventListener('pointercancel', () => { drag = null; renderStage(); });
recsEl.addEventListener('keydown', e => {
  const el = e.target.closest('.rec'); if (!el) return; const i = +el.dataset.i;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (sel !== i) select(i); else openSheet('change'); }
});
document.addEventListener('keydown', e => {
  if (e.target.matches('input,textarea')) return;
  if (e.key === 'Escape') { if (!$('#receipt').hidden) return toggleReceipt(false); if (sheetMode && !wide()) return closeSheet(); if (sel >= 0) return select(-1); }
  if (sel < 0 || !e.target.closest('#stage,#ctx')) return;
  const step = e.shiftKey ? 1 : 5, mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (mv) { e.preventDefault(); nudgePiece(mv[0], mv[1]); const n = recsEl.children[sel]; if (n) n.focus(); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSel(); }
});
stage.addEventListener('click', e => { if ((e.target === stage || e.target.id === 'recs' || e.target.closest('#ref')) && sel >= 0) select(-1); });
$('#zoomBtn').onclick = e => { e.stopPropagation(); zoom = !zoom; renderStage(); };
$('#emptyAdd').onclick = () => { fmt = 'vinyl'; fmtChips(); openSheet('add'); };

/* ===== "your wall" ===== */
let sizeSet = false;
function underHTML() {
  return UNDER.map(u => `<button type="button" class="ucard ${S.ref === u.r ? 'is-on' : ''}" data-r="${u.r}" data-w="${u.w}" data-h="${u.h}">${SVGS[u.r]('currentColor')}<b>${u.n}</b><span class="num">${u.w} × ${u.h} ft</span></button>`).join('');
}
function under() {
  $('#under').innerHTML = underHTML(); $('#underSheet').innerHTML = underHTML();
  $$('.ucard').forEach(b => { b.setAttribute('aria-pressed', S.ref === b.dataset.r); b.onclick = () => {
    snapshot(); S.ref = b.dataset.r; sizeSet = true; done('wall_preset');
    if (sizeTyped) { rehang(); refreshAll(); } else setSize(b.dataset.w * FT, b.dataset.h * FT, true);
    snack('Wall changed.', true);
    post('wall_preset', { r: S.ref });
  }; });
}
function setSize(w, h, quiet) {
  const msg = $('#sizeMsg');
  if (!(w >= 60 && h >= 60)) { msg.textContent = 'A record is 30 cm across. The wall needs to be at least 2 ft wide.'; return false; }
  if (w > 3000 || h > 3000) { msg.textContent = 'That is bigger than we can draw. Try under 100 ft.'; return false; }
  msg.textContent = '';
  S.W = w; S.H = h; rehang(); showDims(); refreshAll();
  return true;
}
const inW = $('#inW'), inH = $('#inH');
function showDims() {
  const f = v => S.u === 'cm' ? Math.round(v) : Math.round(v / FT * 10) / 10;
  inW.value = f(S.W); inH.value = f(S.H);
  inW.step = inH.step = S.u === 'cm' ? 5 : 0.5;
  $$('#unitSeg button').forEach(b => b.classList.toggle('is-on', b.dataset.u === S.u));
}
let sizeTyped = false;
function readDims() { const m = S.u === 'cm' ? 1 : FT; sizeSet = true; sizeTyped = true; done('wall_size'); setSize(parseFloat(inW.value) * m, parseFloat(inH.value) * m); }
inW.addEventListener('change', readDims); inH.addEventListener('change', readDims);
$$('#unitSeg button').forEach(b => b.onclick = () => { S.u = b.dataset.u; showDims(); refreshAll(); });
function colours() {
  const chip = w => { if (w.tex) TEX[w.tex] = TEX[w.tex] || texture(w.tex);
    return `<button type="button" class="col ${S.wall === w.k && !photoURL ? 'is-on' : ''}" data-k="${w.k}"><i style="background:${w.tex ? `url(${TEX[w.tex]}) center/80px` : w.c}"></i><span>${w.n}</span></button>`; };
  $('#colours').innerHTML = WALLS.filter(w => MAIN_WALLS.includes(w.k)).map(chip).join('');
  const isCustom = S.wall[0] === '#';
  $('#coloursMore').innerHTML = WALLS.filter(w => !MAIN_WALLS.includes(w.k)).map(chip).join('')
    + `<label class="col ${isCustom ? 'is-on' : ''}"><i class="col--pick"${isCustom ? ` style="background:${S.wall}"` : ''}></i><span>Pick any</span><input type="color" id="customColor" value="${isCustom ? S.wall : '#c9b8a6'}"></label>`;
  $$('.col[data-k]').forEach(b => b.onclick = () => { S.wall = b.dataset.k; done('wall_colour'); clearPhoto(true); colours(); refreshAll(); });
  $('#customColor').addEventListener('change', e => { S.wall = e.target.value; done('wall_colour'); clearPhoto(true); colours(); refreshAll(); });
  if (!MAIN_WALLS.includes(S.wall) && !photoURL) $('#coloursMore').hidden = false;
  $('#moreColours').textContent = $('#coloursMore').hidden ? 'More colours' : 'Fewer colours';
}
$('#moreColours').onclick = () => { $('#coloursMore').hidden = !$('#coloursMore').hidden; $('#moreColours').textContent = $('#coloursMore').hidden ? 'More colours' : 'Fewer colours'; };
$('#photoIn').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  if (photoURL) URL.revokeObjectURL(photoURL);
  photoURL = URL.createObjectURL(f); $('#photoClear').hidden = false; $('#photoNote').hidden = false; $('#exact').open = true; colours(); refreshAll();
});
function clearPhoto(quiet) { if (!photoURL) return; URL.revokeObjectURL(photoURL); photoURL = null; $('#photoClear').hidden = true; $('#photoNote').hidden = true; $('#photoIn').value = ''; if (!quiet) { colours(); refreshAll(); } }
$('#photoClear').onclick = () => clearPhoto();
$('#wallBtn').onclick = () => openSheet('wall');
$('#wallMore').onclick = () => openSheet('wall');
$('#wallBack').onclick = () => wide() ? openSheet('add') : closeSheet();

/* ===== formats, collections, tiles ===== */
const COLLINE = { 'desi-lineage': 'Punjabi, Hindi and desi hip-hop', 'the-classics': 'Rock and the old greats', 'pop-canon': 'Pop', 'k-wave': 'K-pop', 'drop-zone': 'Hip-hop and rap', 'three-am': 'Slow, late-night, a bit sad', 'main-stage': 'EDM', 'off-genre': 'Films, TV and wrestling' };
function shape(f) { if (f === 'vinyl') return '<i class="shape shape--round" style="width:14px;height:14px"></i>'; const [w, h] = SIZE[f], H = 16; return `<i class="shape" style="width:${Math.round(H * w / h)}px;height:${H}px"></i>`; }
function fmtChips() {
  const html = FMTS.map(f => `<button type="button" data-f="${f}" class="fmt ${f === fmt ? 'is-on' : ''}" aria-pressed="${f === fmt}">${shape(f)}<b>${FTAB[f].replace(/ (posters|prints)$/, ' <span class="fmt__long">$1</span>')}</b><span class="num">${money(fprice(f))}</span></button>`).join('');
  $('#fmtPeek').innerHTML = html; $('#fmtSheet').innerHTML = html;
  $$('.fmt').forEach(b => b.onclick = () => setFmt(b.dataset.f));
  const help = $('#fmtHelp'); if (help) help.hidden = true;
  peek();
}
function setFmt(f) {
  fmt = f; filter = 'all';
  if (fmt !== 'vinyl' && $('[data-srcpane="photo"]').classList.contains('is-on')) srcTab('cat');
  fmtChips(); filters(); gallery(); sheetTitle();
}
function filters() {
  const cols = DATA.collections.filter(c => ITEMS.some(i => i.fm[fmt] && i.c.includes(c.s)));
  if (filter !== 'all' && !cols.some(c => c.s === filter)) filter = 'all';
  $('#filters').innerHTML = [{ s: 'all', n: 'All' }, ...cols].map(c => `<button type="button" class="chip ${filter === c.s ? 'is-on' : ''}" aria-pressed="${filter === c.s}" data-f="${c.s}">${esc(c.n)}</button>`).join('');
  $$('#filters .chip').forEach(b => b.onclick = () => { filter = b.dataset.f; filters(); gallery(); });
  const cl = $('#colLine'); cl.hidden = filter === 'all'; cl.textContent = COLLINE[filter] || '';
}
function onWall() { const c = {}; S.slots.forEach(s => { const key = s.d + '|' + fOf(s); c[key] = (c[key] || 0) + 1; }); return c; }
function tileHTML(slug, f, title, artist, src, cnt) {
  const n = cnt[slug + '|' + f] || 0;
  return `<button type="button" class="tile ${f === 'vinyl' ? 'tile--rec' : 'tile--paper'}" data-s="${esc(slug)}"><span class="tile__art"><img src="${esc(src)}" alt="" loading="lazy" decoding="async" width="104" height="${f === 'vinyl' ? 104 : 139}" ${xo(src)}>${n ? `<span class="onwall">On wall${n > 1 ? ' ×' + n : ''}</span>` : ''}</span><span class="tile__t">${esc(title)}</span><span class="tile__a">${esc(artist)}</span></button>`;
}
function utilTiles(f) {
  return `<button type="button" class="tile tile--util" data-util="music"><span class="tile__art tile__art--util"><span>Any album</span></span><span class="tile__t">Search any album</span><span class="tile__a">Same price. We print its cover.</span></button>`
    + (f === 'vinyl' ? `<button type="button" class="tile tile--util" data-util="photo"><span class="tile__art tile__art--util"><span>Your photo</span></span><span class="tile__t">Your own photo</span><span class="tile__a">On a record's centre label</span></button>` : '');
}
function gallery() {
  const q = query.trim().toLowerCase(), cnt = onWall();
  const list = favsFirst(fmt).filter(i => (filter === 'all' || i.c.includes(filter)) && (!q || (i.a + ' ' + i.t).toLowerCase().includes(q)));
  let empty = '';
  if (!list.length) empty = q ? `<div class="empty"><p>Nothing called “${esc(query)}” yet.</p><button type="button" class="btnline" data-util="music">Search any album</button></div>`
    : `<div class="empty"><p>Nothing from this collection as ${an(fmt)} ${FNAME[fmt][0]} yet.</p><button type="button" class="btnline" data-all>See all ${FNAME[fmt][1]}</button></div>`;
  const tiles = list.map(i => tileHTML(i.s, fmt, i.t, i.a, tileSrc(i.s, fmt), cnt));
  $('#gallery').innerHTML = (q ? tiles.join('') : tiles.slice(0, 8).join('') + utilTiles(fmt) + tiles.slice(8).join('')) + empty;
  $('#gallery').classList.toggle('grid--paper', fmt !== 'vinyl');
}
function peek() {
  const cnt = onWall();
  const all = favsFirst(fmt), fresh = all.filter(i => !cnt[i.s + '|' + fmt]), on = all.filter(i => cnt[i.s + '|' + fmt]);
  $('#peek').innerHTML = fresh.concat(on).slice(0, 12).map(i => tileHTML(i.s, fmt, i.t, i.a, tileSrc(i.s, fmt), cnt)).join('') + utilTiles(fmt);
}
function counts() {
  const cnt = onWall();
  $$('.tile[data-s]').forEach(b => {
    const f = b.closest('#photoLib') ? 'vinyl' : fmt, n = cnt[b.dataset.s + '|' + f] || 0;
    let c = b.querySelector('.onwall');
    if (n) { if (!c) { c = document.createElement('span'); c.className = 'onwall'; b.querySelector('.tile__art').appendChild(c); } c.textContent = 'On wall' + (n > 1 ? ' ×' + n : ''); } else if (c) c.remove();
  });
  $('#customForm').hidden = !S.slots.some(s => s.d === CUSTOM);
}
function onTile(e) {
  const b = e.target.closest('.tile,[data-util],[data-all]'); if (!b) return;
  if (b.dataset.all !== undefined) { filter = 'all'; filters(); gallery(); return; }
  if (b.dataset.util) { if (!sheetMode || (sheetMode !== 'add' && sheetMode !== 'change')) openSheet('add'); srcTab(b.dataset.util); return; }
  pick(b.dataset.s, b.closest('#photoLib') ? 'vinyl' : fmt);
}
$('#gallery').addEventListener('click', onTile);
$('#peek').addEventListener('click', e => { if (sel >= 0) select(-1); onTile(e); });
$('#mgrid').addEventListener('click', onTile);
$('#photoLib').addEventListener('click', onTile);
$('#seeAll').onclick = () => openSheet('add');
$('#q').addEventListener('input', e => { query = e.target.value; gallery(); });
$('#customText').addEventListener('input', e => { S.customText = e.target.value; syncURL(); });
function srcTab(t) {
  $$('.src').forEach(p => p.classList.toggle('is-on', p.dataset.srcpane === t));
  if (t === 'music' && !$('#mchips').children.length) mchips();
  if (t === 'music') setTimeout(() => $('#mq').focus({ preventScroll: true }), 60);
  $('#sheetBody').scrollTop = 0;
}
$$('[data-back]').forEach(b => b.onclick = () => srcTab('cat'));
$('#describeBtn').onclick = () => {
  if (sheetMode === 'change' && S.slots[changeIdx]) { snapshot(); S.slots[changeIdx].d = CUSTOM; done('piece_changed'); refreshAll(); }
  else pick(CUSTOM, fmt);
  setTimeout(() => { const t = $('#customText'); t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'center' }); }, 80);
};

/* ===== adding and changing ===== */
function pick(d, f) {
  if (kindOf(d) === 'photo') f = 'vinyl';
  if (kindOf(d) === 'cat' && !BY[d].fm[f]) return snack(`${BY[d].t} isn't made as ${an(f)} ${FNAME[f][0]} yet.`);
  if (kindOf(d) === 'photo' && S.slots.filter(x => kindOf(x.d) === 'photo').length >= CONFIG.MAX_PHOTOS) return snack(`Up to ${CONFIG.MAX_PHOTOS} photo records per wall.`);
  if (sheetMode === 'change' && S.slots[changeIdx]) {
    snapshot();
    const s = S.slots[changeIdx]; s.d = d; if (f === 'vinyl') delete s.f; else s.f = f;
    done('piece_changed'); sel = changeIdx;
    closeSheet(true); refreshAll(); snack('Changed.', true);
    return;
  }
  if (S.slots.length >= CONFIG.MAX_PIECES) return snack(`Up to ${CONFIG.MAX_PIECES} pieces per wall.`);
  const spot = findSpot(f);
  if (!spot) return snack('No room left on this wall. Make the wall bigger or take one off.');
  const ns = { ...spot, d }; if (f !== 'vinyl') ns.f = f;
  S.slots.push(ns); sel = -1; done();
  post('piece_added', { format: f, source: kindOf(d) });
  refreshAll();
  if (nudgeTitle && !nextBundle(maths().cnt)) nudgeTitle = '';
  sheetTitle();
  say(`${info(d).title} added. ${S.slots.length} on the wall, ${money(maths().total)}.`);
  const el = recsEl.children[S.slots.length - 1]; if (el) { el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 900); }
  try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
}

/* ===== the sheet: one picker, three modes ===== */
function sheetTitle() {
  const t = $('#sheetTitle');
  if (sheetMode === 'wall') t.textContent = 'Your wall';
  else if (sheetMode === 'change' && S.slots[changeIdx]) t.textContent = `Change this ${SHORT[fOf(S.slots[changeIdx])]}`;
  else if (nudgeTitle) t.textContent = nudgeTitle;
  else t.textContent = 'Add a piece';
}
let nudgeTitle = '', fmtBefore = null, opener = null;
function openSheet(mode, opts) {
  opts = opts || {};
  const was = sheetMode;
  if (!was) opener = document.activeElement;
  sheetMode = mode; nudgeTitle = opts.title || '';
  if (mode === 'change') { changeIdx = sel; const s = S.slots[sel]; if (!s) { sheetMode = 'add'; } else { if (fmtBefore === null) fmtBefore = fmt; fmt = fOf(s); lockFmt = true; } }
  else { changeIdx = -1; lockFmt = false; }
  if (opts.fmt) fmt = opts.fmt;
  $('#modePick').hidden = mode === 'wall'; $('#modeWall').hidden = mode !== 'wall';
  $('#lockLine').hidden = !lockFmt; $('#fmtSheet').hidden = lockFmt;
  if (lockFmt) $('#lockFmt').textContent = `${cap(FNAME[fmt][0])} · ${money(fprice(fmt))}`;
  if (mode !== 'wall') srcTab('cat');
  fmtChips(); filters(); gallery(); sheetTitle();
  const sh = $('#sheet'); sh.hidden = false; $('#sheetBody').scrollTop = 0;
  if (!wide()) {
    if (!was) { try { history.pushState({ pfSheet: 1 }, '', location.href); } catch (e) {} }
    document.body.classList.add('sheet-open');
    if (mode === 'wall') { prevZoom = zoom; zoom = false; }
    requestAnimationFrame(() => { renderStage(); placeSheet(); sh.classList.add('on'); if (!was) $('#sheetTitle').focus({ preventScroll: true }); });
  } else if (mode === 'wall') { prevZoom = zoom; zoom = false; renderStage(); }
  nudge();
  post('sheet_open', { mode });
}
let prevZoom = null;
function placeSheet() { const r = $('#stagewrap').getBoundingClientRect(); $('#sheet').style.top = Math.max(0, r.bottom) + 'px'; }
function closeSheet(fromPick) {
  if (!sheetMode) return;
  if (wide()) { restoreFmt(); sheetMode = 'add'; changeIdx = -1; lockFmt = false; nudgeTitle = ''; $('#modePick').hidden = false; $('#modeWall').hidden = true; $('#lockLine').hidden = true; $('#fmtSheet').hidden = false; if (prevZoom !== null) { zoom = prevZoom; prevZoom = null; } sheetTitle(); renderStage(); return; }
  if (history.state && history.state.pfSheet) { try { history.back(); return; } catch (e) {} }
  hideSheet();
}
function restoreFmt() { if (fmtBefore !== null) { fmt = fmtBefore; fmtBefore = null; fmtChips(); filters(); gallery(); } }
function hideSheet() {
  restoreFmt();
  sheetMode = null; changeIdx = -1; lockFmt = false; nudgeTitle = '';
  const sh = $('#sheet'); sh.classList.remove('on'); document.body.classList.remove('sheet-open');
  if (prevZoom !== null) { zoom = prevZoom; prevZoom = null; }
  setTimeout(() => { if (!sheetMode) sh.hidden = true; }, 220);
  renderStage(); ctx(); nudge();
  try { if (opener && opener.isConnected) opener.focus({ preventScroll: true }); } catch (e) {} opener = null;
}
window.addEventListener('popstate', () => {
  if (!$('#receipt').hidden) { toggleReceipt(false, true); return; }
  if (sheetMode && !wide()) hideSheet();
});
$('#sheetDone').onclick = () => closeSheet();
$('#unlockFmt').onclick = () => { lockFmt = false; $('#lockLine').hidden = true; $('#fmtSheet').hidden = false; };

/* ===== starters rail ===== */
function starterSlots(st) {
  const keep = { W: S.W, H: S.H, ref: S.ref, slots: S.slots };
  { const u = UNDER.find(x => x.r === st.ref), z = st.size || (u ? [u.w, u.h] : [8, 9]); S.W = z[0] * FT; S.H = z[1] * FT; }
  S.ref = st.ref; S.slots = fillSlots(st.p); rehang();
  const out = { slots: S.slots, W: S.W, H: S.H, ref: S.ref, m: maths() };
  Object.assign(S, keep);
  return out;
}
function thumb(cv, st) {
  const o = starterSlots(st), x = cv.getContext('2d'), w = cv.width, h = cv.height;
  x.fillStyle = wallInfo(S.wall).c || '#F3EFE8'; x.fillRect(0, 0, w, h);
  const b = groupBox(o.slots), F = FURN[o.ref] || FURN.none;
  const fx0 = F.top != null ? Math.min(b.x0, o.W / 2 - F.w / 2) : b.x0, fx1 = F.top != null ? Math.max(b.x1, o.W / 2 + F.w / 2) : b.x1;
  const y0 = b.y0, y1 = F.top != null ? o.H : b.y1;
  const sc = Math.min((w - 16) / (fx1 - fx0), (h - 12) / (y1 - y0)), ox = (w - (fx1 - fx0) * sc) / 2 - fx0 * sc, oy = (h - (y1 - y0) * sc) / 2 - y0 * sc;
  if (F.top != null && SVGS[o.ref]) {
    const im = new Image(), fw = F.w * sc, fh = F.h * sc, fx = ox + (o.W / 2 - F.w / 2) * sc, fy = oy + (o.H - F.h) * sc;
    im.onload = () => x.drawImage(im, fx, fy, fw, fh);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVGS[o.ref]('rgba(6,5,6,.45)').replace('stroke-width="1.25" vector-effect="non-scaling-stroke"', 'stroke-width="2.4"'));
  }
  o.slots.forEach(s => {   // flat first, then the real art as it loads
    const z = dims(s), f = fOf(s), cx = ox + s.x * sc, cy = oy + s.y * sc;
    if (z.round) {
      x.fillStyle = '#121012'; x.beginPath(); x.arc(cx, cy, z.w / 2 * sc, 0, 7); x.fill();
      loadImg('art/' + s.d + '.webp').then(im => { x.save(); x.beginPath(); x.arc(cx, cy, z.w * .165 * sc, 0, 7); x.clip(); x.drawImage(im, cx - z.w * .165 * sc, cy - z.w * .165 * sc, z.w * .33 * sc, z.w * .33 * sc); x.restore(); }).catch(() => {});
    } else {
      const X = cx - z.w / 2 * sc, Y = cy - z.h / 2 * sc, W2 = z.w * sc, H2 = z.h * sc;
      x.fillStyle = '#2a2628'; x.fillRect(X, Y, W2, H2);
      loadImg(tileSrc(s.d, f)).then(im => { x.drawImage(im, X, Y, W2, H2); }).catch(() => {});
    }
  });
  return o.m;
}
function rail() {
  const r = $('#rail');
  r.innerHTML = STARTERS.map(st => `<button type="button" class="card ${starterId === st.id ? 'is-on' : ''}" data-st="${st.id}"><canvas width="296" height="200"></canvas><b>${st.n}</b><span class="card__l">${st.line}</span><span class="card__p num"></span>${starterId === st.id ? '<span class="card__on">On your wall</span>' : ''}</button>`).join('')
    + `<button type="button" class="card card--mix ${starterId === 'surprise' ? 'is-on' : ''}" data-st="surprise"><span class="card__mix">A different mix each time</span><b>Surprise me</b><span class="card__l">Records, posters, prints</span>${starterId === 'surprise' ? '<span class="card__on">On your wall</span>' : ''}</button>`;
  $$('#rail .card[data-st]').forEach(c => {
    const st = STARTERS.find(x => x.id === c.dataset.st);
    if (st) { const m = thumb(c.querySelector('canvas'), st); c.querySelector('.card__p').textContent = money(m.total); }
    c.onclick = () => {
      const wasEdited = edited;
      if (wasEdited) snapshot();
      if (st) loadStarter(st); else if (!surprise()) return snack('This wall is too small for a mix. Make it bigger first.');
      chosen = true;
      post('starter_selected', { id: c.dataset.st });
      hintText = ''; refreshAll(); rail();
      if (wasEdited) snack('New wall loaded.', true);
    };
  });
}

/* ===== price, bar, receipt, nudge ===== */
function bestBundle(cnt) {
  return (DATA.bundles || []).filter(b => b.pair ? cnt.vinyl && cnt['print-10'] : Object.entries(b.need || {}).every(([f, q]) => (cnt[f] || 0) >= q)).sort((a, b) => b.off - a.off)[0] || null;
}
function maths() {
  const filled = S.slots.filter(s => s.d), n = filled.length, cnt = {};
  filled.forEach(s => { const f = fOf(s); cnt[f] = (cnt[f] || 0) + 1; });
  const sub = filled.reduce((a, s) => a + fprice(fOf(s)), 0);
  const bundle = bestBundle(cnt), goods = sub - (bundle ? bundle.off : 0);
  const ship = goods > 0 && goods < CONFIG.FREE_DELIVERY_FROM ? CONFIG.DELIVERY_FEE : 0;
  return { n, cnt, sub, bundle, goods, ship, total: goods + ship };
}
function price() {
  const m = maths(), c = countLabel(m.cnt, m.n);
  $('#pbTotal').textContent = money(m.total);
  $('#pbLine').innerHTML = !m.n ? 'Nothing on the wall yet' : `<span class="bar__cnt">${c} · </span>` + (m.bundle ? `<em>you save ${money(m.bundle.off)}</em>` : m.ship ? `${money(m.ship)} delivery` : 'free delivery');
  const btn = $('#cartBtn');
  if (!cartBusy) { btn.disabled = !m.n; btn.textContent = 'Go to checkout'; }
  if (!$('#receipt').hidden) receipt();
}
function nextBundle(cnt) {
  const cur = bestBundle(cnt), curOff = cur ? cur.off : 0; let best = null;
  (DATA.bundles || []).forEach(b => {
    let f, q;
    if (b.pair) { if (!cnt.vinyl) return; f = 'print-10'; q = cnt['print-10'] ? 0 : 1; }
    else { const e = Object.entries(b.need || {})[0]; if (!e) return; f = e[0]; q = e[1] - (cnt[f] || 0); }
    const gain = b.off - curOff;
    if (q <= 0 || gain <= 0 || q > 2 || !cnt[f] && !b.pair) return;
    if (!best || gain > best.gain) best = { b, f, q, gain };
  });
  return best;
}
let lastNudge = '';
function nudge() {
  const el = $('#nudge');
  if (warn && warnEdge && !outOf().size) { warn = null; warnEdge = false; }
  if (warn) { el.hidden = false; el.className = 'nudge nudge--warn'; el.innerHTML = warn; document.body.classList.add('has-nudge'); return; }
  const m = maths(), nb = m.n ? nextBundle(m.cnt) : null;
  let html = '', go = null;
  if (nb) {
    const what = nb.b.pair ? 'a square print' : nb.q === 1 ? `1 more ${FNAME[nb.f][0]}` : `${nb.q} more ${FNAME[nb.f][1]}`;
    html = `Add ${what} and save ${money(nb.b.off)} in all.`;
    go = { fmt: nb.f, title: nb.b.pair ? 'Pick a square print' : `Pick ${nb.q} more ${FNAME[nb.f][nb.q === 1 ? 0 : 1]}`, code: nb.b.code };
  } else if (m.n && m.ship && CONFIG.FREE_DELIVERY_FROM - m.goods <= 150) html = `Add ${money(CONFIG.FREE_DELIVERY_FROM - m.goods)} more for free delivery.`;
  const show = html && (wide() || !sheetMode) && $('#receipt').hidden;
  el.hidden = !show; el.className = 'nudge'; document.body.classList.toggle('has-nudge', !!show);
  if (!show) return;
  el.innerHTML = `<button type="button">${html}</button>`;
  if (go && go.code !== lastNudge) { lastNudge = go.code; post('nudge_shown', { code: go.code }); }
  el.firstChild.onclick = () => { if (go) { post('nudge_clicked', { code: go.code }); setFmt(go.fmt); openSheet('add', { fmt: go.fmt, title: go.title }); } else openSheet('add'); };
}
function receipt() {
  const m = maths(), os = orderedSlots();
  const rows = os.map(s => { const f = fOf(s), inf = info(s.d), src = pieceSrc(s);
    return `<li class="rc__i"><span class="rc__th ${f === 'vinyl' ? 'rc__th--rec' : ''}">${src ? `<img src="${esc(src)}" alt="" ${xo(src)}>` : ''}</span><span class="rc__n"><b>${esc(inf.title)}</b><span>${cap(FNAME[f][0])}</span></span><span class="num">${money(fprice(f))}</span></li>`; }).join('');
  const lead = (a, b, cls) => `<li class="rc__l ${cls || ''}"><span>${a}</span><i></i><span class="num">${b}</span></li>`;
  const lines = FMTS.filter(f => m.cnt[f]).map(f => lead(`${m.cnt[f]} × ${cap(FNAME[f][m.cnt[f] === 1 ? 0 : 1])}`, money(m.cnt[f] * fprice(f)))).join('')
    + (m.bundle ? lead(esc(m.bundle.name), '−' + money(m.bundle.off), 'rc__save') : '')
    + lead('Delivery', m.ship ? money(m.ship) : 'free')
    + (m.cnt.vinyl ? lead('Wall hooks', 'included') : '')
    + lead('Total', money(m.total), 'rc__tot');
  $('#receipt').innerHTML = `<ul class="rc__list">${rows}</ul><ul class="rc__sum">${lines}</ul><p class="helper">One offer per order. We apply the best one.</p><p class="rc__foot"><a class="ulink" id="waUs" href="https://wa.me/${CONFIG.WHATSAPP}?text=${encodeURIComponent('Hi PastForward, I have a question about my wall: ' + shareURL())}" target="_blank" rel="noopener">Questions? Ask us on WhatsApp</a> <button type="button" class="ulink" id="rcHide">Hide details</button></p>`;
  $('#rcHide').onclick = () => toggleReceipt(false);
}
function toggleReceipt(on, fromPop) {
  const r = $('#receipt');
  if (on) { if (!maths().n) return; receipt(); r.hidden = false; $('#pbDet').textContent = 'Hide details'; $('#pbSr').textContent = ', hide price breakdown'; $('#barL').setAttribute('aria-expanded', 'true'); post('receipt_open'); try { history.pushState({ pfReceipt: 1 }, '', location.href); } catch (e) {} }
  else { if (!fromPop && history.state && history.state.pfReceipt) { try { history.back(); return; } catch (e) {} } r.hidden = true; $('#pbDet').textContent = 'Details'; $('#pbSr').textContent = ', show price breakdown'; $('#barL').setAttribute('aria-expanded', 'false'); }
  nudge();
}
$('#barL').onclick = () => toggleReceipt($('#receipt').hidden);

/* ===== cart ===== */
function wallName(s) { const i = info(s.d); return i.k === 'photo' ? 'Customer photo' : i.name; }
function orderedSlots() { return S.slots.map((s, i) => ({ ...s, i })).filter(s => s.d).sort((a, b) => (Math.abs(a.y - b.y) < D * .5 ? a.x - b.x : a.y - b.y)); }
function cartPayload() {
  const os = orderedSlots(), N = os.length, items = [], files = [];
  os.forEach((s, j) => {
    const f = fOf(s), inf = info(s.d), pr = { 'Wall slot': `${j + 1} of ${N}`, 'Format': (DATA.formats[f] || {}).n || f };
    let v = (DATA.custom || {})[f] || CONFIG.CUSTOM_VARIANT;
    if (inf.k === 'cat') { v = BY[s.d].fm[f]; pr['Design'] = inf.name; }
    else if (inf.k === 'music' && !inf.m) { pr['Design'] = `Album id ${s.d.slice(2)} (cover lookup failed, confirm with customer)`; }
    else if (inf.k === 'music') {
      pr['Design'] = inf.name + ' (not in catalogue: print this album art)';
      pr['Artist'] = inf.m.a; pr['Album'] = inf.m.t; pr['Artwork URL'] = inf.m.art;
      if (inf.m.link) pr['Album link'] = inf.m.link;
    } else if (inf.k === 'photo') {
      pr['Design'] = 'Customer photo on the centre label';
      pr['Photo consent'] = 'Customer confirmed they own or have permission to use this photo';
      files.push({ item: items.length, name: 'Photo print file', blob: inf.p.printBlob, file: `wall-slot-${j + 1}-print.jpg` });
      files.push({ item: items.length, name: 'Photo original', blob: inf.p.origBlob, file: `wall-slot-${j + 1}-original.jpg` });
    } else { pr['Design'] = 'Custom album (describe)'; pr['Custom request'] = S.customText.trim() || 'details to follow'; }
    items.push({ v, pr });
  });
  const m = maths();
  const lines = os.map((s, j) => {
    const inf = info(s.d), fl = `[${(DATA.formats[fOf(s)] || {}).n || 'Vinyl'}] `;
    if (inf.k === 'music') return inf.m ? `${j + 1}. ${fl}${inf.name} | artwork ${inf.m.art}` : `${j + 1}. ${fl}Album id ${s.d.slice(2)} (confirm with customer)`;
    if (inf.k === 'photo') return `${j + 1}. ${fl}CUSTOMER PHOTO (see the "Photo print file" and "Photo original" links on this line item)`;
    return `${j + 1}. ${fl}${wallName(s)}`;
  });
  let note = `Make Your Wall: ${fmtLen(S.W)} × ${fmtLen(S.H)}, Freestyle, gap ${fmtLen(S.gap)}. Slots run left to right, top to bottom. Details are also on each line item.\n` + lines.join('\n');
  if (note.length > 4000) note = note.slice(0, 3950) + '\n…(more on the line items)';
  const attrs = { 'Wall layout': `Freestyle · ${countLabel(m.cnt, m.n)} · ${fmtLen(S.W)} × ${fmtLen(S.H)}`, 'Wall link': shareURL() };
  const ret = '/checkout' + (m.bundle ? '?discount=' + encodeURIComponent(m.bundle.code) : '');
  return { items, files, note, attrs, ret, url: CONFIG.STORE + '/cart/add' };
}
window.__pfCartPayload = cartPayload; window.__pfState = S; window.__pfMaths = maths;
function submitCart(P) {
  const fm = document.createElement('form');
  fm.method = 'post'; fm.enctype = 'multipart/form-data'; fm.action = P.url; fm.target = '_top'; fm.style.display = 'none';
  const add = (n, v) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = n; i.value = v; fm.appendChild(i); };
  P.items.forEach((it, i) => { add(`items[${i}][id]`, it.v); add(`items[${i}][quantity]`, '1'); Object.entries(it.pr).forEach(([kk, v]) => add(`items[${i}][properties][${kk}]`, v)); });
  P.files.forEach(f => {
    const fi = document.createElement('input'); fi.type = 'file'; fi.name = `items[${f.item}][properties][${f.name}]`;
    const dt = new DataTransfer(); dt.items.add(new File([f.blob], f.file, { type: 'image/jpeg' })); fi.files = dt.files; fm.appendChild(fi);
  });
  add('note', P.note); Object.entries(P.attrs).forEach(([kk, v]) => add(`attributes[${kk}]`, v)); add('return_to', P.ret);
  document.body.appendChild(fm); fm.submit();
}
let cartBusy = false, cartTimer, warnEdge = false;
function setWarn(html, actions) {
  warn = html ? `<p>${html}</p><div class="nudge__a">${actions.map((a, i) => `<button type="button" data-a="${i}">${a[0]}</button>`).join('')}</div>` : null;
  nudge();
  if (html) $$('#nudge [data-a]').forEach(b => b.onclick = () => { const a = actions[+b.dataset.a]; warn = null; nudge(); a[1](); });
}
function goCart(skip) {
  skip = skip || {};
  const m = maths(); if (!m.n) return;
  const out = outOf();
  if (out.size && !skip.edge) { warnEdge = true; } else warnEdge = false;
  if (out.size && !skip.edge) return setWarn(`${out.size === 1 ? '1 piece is' : out.size + ' pieces are'} past the edge of the wall.`, [['Fix it', () => { zoom = true; select([...out][0]); }], ['Add anyway', () => goCart({ ...skip, edge: 1 })]]);
  if (S.slots.some(s => s.d === CUSTOM) && !S.customText.trim() && !skip.custom) return setWarn('Tell us which album first, or add it now and tell us after you order.', [['Write it now', () => { openSheet('add'); setTimeout(() => $('#customText').focus(), 80); }], ['Add anyway', () => goCart({ ...skip, custom: 1 })]]);
  if (musicPending) return snack('Still loading an album. One moment.');
  const P = cartPayload(); if (!P.items.length) return;
  post('add_to_cart_click', { n: m.n, total: m.total, bundle: m.bundle ? m.bundle.code : '' });
  cartBusy = true; const btn = $('#cartBtn'); btn.disabled = true; btn.textContent = 'Adding…';
  clearTimeout(cartTimer);
  cartTimer = setTimeout(() => { cartBusy = false; price(); setWarn('Still here? Check your connection and tap to try again.', [['Try again', () => goCart(skip)]]); }, P.files.length ? 90000 : 20000);
  submitCart(P);
}
$('#cartBtn').onclick = () => goCart();
window.addEventListener('pageshow', () => { cartBusy = false; clearTimeout(cartTimer); price(); });

/* ===== share ===== */
$('#waShare').onclick = () => {
  const m = maths(), text = `My wall plan from PastForward: ${countLabel(m.cnt, m.n)}, ${money(m.total)}. See it here: ${shareURL()}`;
  post('share_whatsapp');
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
};
$('#copyLink').onclick = async () => {
  const u = shareURL();
  try { await navigator.clipboard.writeText(u); snack('Link copied.'); }
  catch (e) { $('#copyFall').hidden = false; const i = $('#copyInput'); i.value = u; i.focus(); i.select(); }
};
$('#startOver').onclick = () => { snapshot(); S.wall = 'cream'; clearPhoto(true); sizeSet = false; chosen = false; loadStarter(pickOpener()); hintText = 'An example wall. Tap a piece to change it.'; colours(); refreshAll(); rail(); snack('Back to the example.', true); };
$('#realBtn').onclick = () => { const img = $('#realImg'); if (!img.src) img.src = 'real/record-in-hand.webp'; $('#realModal').hidden = false; };
$('#realClose').onclick = () => { $('#realModal').hidden = true; };
$('#realModal').addEventListener('click', e => { if (e.target.id === 'realModal') $('#realModal').hidden = true; });

/* the downloadable picture: the wall, then the list, then the price */
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); if (/^https?:/.test(src)) { i.crossOrigin = 'anonymous'; i.referrerPolicy = 'no-referrer'; } i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function drawPNG() {
  await document.fonts.ready;
  const W = 1080, pad = 72, m = maths(), os = orderedSlots();
  const b = groupBox() || { x0: 0, x1: S.W, y0: 0, y1: S.H }, F = FURN[S.ref] || FURN.none;
  // frame: the pieces plus some wall, plus the furniture when there is some
  let fx0 = b.x0 - 40, fx1 = b.x1 + 40, fy0 = b.y0 - 40, fy1 = F.top != null ? S.H : b.y1 + 40;
  if (F.top != null) { fx0 = Math.min(fx0, S.W / 2 - F.w / 2 - 20); fx1 = Math.max(fx1, S.W / 2 + F.w / 2 + 20); }
  fx0 = Math.max(0, fx0); fx1 = Math.min(S.W, fx1); fy0 = Math.max(0, fy0); fy1 = Math.min(S.H, fy1);
  const ww = W - pad * 2, kk = ww / (fx1 - fx0), wallH = Math.min((fy1 - fy0) * kk, 1000);
  const listH = os.length * 40;
  const Hc = 120 + wallH + 60 + listH + 220;
  const c = document.createElement('canvas'); c.width = W; c.height = Hc; const x = c.getContext('2d');
  x.fillStyle = '#060506'; x.fillRect(0, 0, W, Hc);
  const wm = await loadImg('wordmark.webp'); x.drawImage(wm, pad, 48, 300, 300 * wm.height / wm.width);
  x.fillStyle = '#E0A6A0'; x.font = 'italic 30px "Bodoni Moda", Georgia, serif'; x.textAlign = 'right'; x.fillText('My wall', W - pad, 80);
  const top = 120, wx = pad;
  x.save(); x.beginPath(); x.rect(wx, top, ww, wallH); x.clip();
  const bg = wallBg();
  if (photoURL) { const im = await loadImg(photoURL); x.drawImage(im, wx - fx0 * kk, top - fy0 * kk, S.W * kk, S.H * kk); }
  else { x.fillStyle = bg.c; x.fillRect(wx, top, ww, wallH); }
  const ref = refSVG(bg.dark);
  if (ref) { const im = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ref.svg.replace('vector-effect="non-scaling-stroke"', ''))); x.drawImage(im, wx + (ref.x - fx0) * kk, top + (S.H - ref.up - ref.h - fy0) * kk, ref.w * kk, ref.h * kk); }
  const disc = await loadImg('disc.webp');
  for (const s of S.slots) {
    const z = dims(s), cx = wx + (s.x - fx0) * kk, cy = top + (s.y - fy0) * kk;
    let im = null; const src = pieceSrc(s); if (src) { try { im = await loadImg(src); } catch (e) { im = null; } }
    if (!z.round) {
      const w = z.w * kk, h = z.h * kk, X = cx - w / 2, Y = cy - h / 2;
      x.save(); x.shadowColor = 'rgba(0,0,0,.22)'; x.shadowBlur = 8; x.shadowOffsetX = 2; x.shadowOffsetY = 3;
      if (im) { const ir = im.width / im.height, tr = w / h; let sw = im.width, sh = im.height, sx = 0, sy = 0; if (ir > tr) { sw = im.height * tr; sx = (im.width - sw) / 2; } else { sh = im.width / tr; sy = (im.height - sh) / 2; } x.drawImage(im, sx, sy, sw, sh, X, Y, w, h); }
      else { x.fillStyle = '#F3EFE8'; x.fillRect(X, Y, w, h); }
      x.restore(); continue;
    }
    const d = z.w * kk;
    x.save(); x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 10; x.shadowOffsetX = 3; x.shadowOffsetY = 6; x.drawImage(disc, cx - d / 2, cy - d / 2, d, d); x.restore();
    const lr = d * .165; x.save(); x.beginPath(); x.arc(cx, cy, lr, 0, 7); x.clip();
    if (im) x.drawImage(im, cx - lr, cy - lr, lr * 2, lr * 2); else { x.fillStyle = '#F3EFE8'; x.fillRect(cx - lr, cy - lr, lr * 2, lr * 2); }
    x.restore(); x.fillStyle = '#060506'; x.beginPath(); x.arc(cx, cy, d * .014, 0, 7); x.fill();
  }
  x.restore();
  let y = top + wallH + 64; x.textAlign = 'left';
  os.forEach((s, j) => {
    const inf = info(s.d);
    x.fillStyle = '#8E8781'; x.font = '22px "IBM Plex Mono", monospace'; x.fillText(String(j + 1).padStart(2, '0'), pad, y);
    x.fillStyle = '#F3EFE8'; x.font = '600 24px "Public Sans", sans-serif';
    let t = inf.title; while (x.measureText(t).width > 560 && t.length > 4) t = t.slice(0, -2); if (t !== inf.title) t += '…';
    x.fillText(t, pad + 60, y);
    x.fillStyle = '#A39C95'; x.font = '22px "Public Sans", sans-serif'; x.textAlign = 'right';
    x.fillText(`${inf.artist ? inf.artist + ' · ' : ''}${cap(FNAME[fOf(s)][0])}`.slice(0, 40), W - pad, y); x.textAlign = 'left';
    y += 40;
  });
  y += 30; x.fillStyle = 'rgba(243,239,232,.18)'; x.fillRect(pad, y - 20, W - pad * 2, 1);
  x.fillStyle = '#A39C95'; x.font = '22px "IBM Plex Mono", monospace';
  x.fillText(`${fmtLen(S.W)} × ${fmtLen(S.H)} wall`, pad, y + 20);
  x.fillStyle = '#F3EFE8'; x.font = '44px Anton, Impact, sans-serif'; x.textAlign = 'right'; x.fillText(money(m.total), W - pad, y + 30);
  x.fillStyle = '#C0353F'; x.font = '22px "IBM Plex Mono", monospace'; x.textAlign = 'left'; x.fillText('pastforward.shop', pad, Hc - 48);
  return c;
}
$('#dlPng').onclick = async () => {
  post('share_png');
  try {
    const c = await drawPNG();
    c.toBlob(async blob => {
      const file = new File([blob], 'my-pastforward-wall.png', { type: 'image/png' });
      try { if (navigator.canShare && navigator.canShare({ files: [file] }) && !wide()) { await navigator.share({ files: [file], title: 'My PastForward wall' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-pastforward-wall.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      snack('Saved as my-pastforward-wall.png');
    }, 'image/png');
  } catch (e) { console.warn(e); snack('Could not make the picture. Try again.'); }
};
window.__pfPNG = async () => (await drawPNG()).toDataURL('image/png');

/* ===== any album: iTunes search, Deezer fallback through /api/music when it exists ===== */
const norm1 = r => ({ id: String(r.collectionId), a: r.artistName, t: r.collectionName,
  art: r.artworkUrl100.replace(/\/\d+x\d+bb\.(jpg|png)$/, '/1000x1000bb.$1'), th: r.artworkUrl100.replace(/\/\d+x\d+bb\.(jpg|png)$/, '/300x300bb.$1'),
  link: r.collectionViewUrl || '', n: r.trackCount || 0 });
async function jget(url, ms = 12000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); }
}
async function itunes(term, country, artist, limit = 40) {
  const u = 'https://itunes.apple.com/search?entity=album&limit=' + limit + '&country=' + country + (artist ? '&attribute=artistTerm' : '') + '&term=' + encodeURIComponent(term);
  const j = await jget(u); return (j.results || []).filter(r => r.collectionId && r.artworkUrl100 && r.collectionName).map(norm1);
}
async function deezer(term) { const j = await jget('api/music?q=' + encodeURIComponent(term), 9000); return j.results || []; }
function dedupe(list) {
  const seen = new Set(), out = [];
  for (const m of list) { const k2 = (m.a + '|' + m.t).toLowerCase().replace(/\s*[\(\[].*?[\)\]]/g, ''); if (seen.has(m.id) || seen.has(k2)) continue; seen.add(m.id); seen.add(k2); out.push(m); }
  return out;
}
const qCache = new Map();
const isSingle = m => /\s-\s(Single|EP)$/i.test(m.t);
function rank(list) { const l = dedupe(list.filter(m => !isBlocked(m.a))); return [...l.filter(m => !isSingle(m)), ...l.filter(isSingle)]; }
async function searchMusic(term, onPart) {
  const key = term.toLowerCase(); if (qCache.has(key)) return qCache.get(key);
  if (isBlocked(term)) return [];
  const parts = [[], [], [], []]; let fail = 0;
  const jobs = [itunes(term, 'in', true), itunes(term, 'us', true), itunes(term, 'in', false), itunes(term, 'us', false)]
    .map((p, i) => p.then(r => { parts[i] = r; const cur = rank(parts.flat()); if (onPart && cur.length) onPart(cur); }).catch(() => { fail++; }));
  await Promise.all(jobs);
  let res = rank(parts.flat());
  if (!res.length || fail === 4) { try { res = rank(await deezer(term)); } catch (e) { if (fail === 4) throw e; } }
  res.forEach(m => { MUSIC[m.id] = m; });
  qCache.set(key, res); return res;
}
const MCHIPS = ['Arijit Singh', 'Bollywood', 'Punjabi', 'Tamil', 'Telugu', 'A. R. Rahman', 'Diljit Dosanjh', 'Queen', 'Taylor Swift', 'K-pop', 'Hip-hop', 'Rock'];
function mchips() {
  $('#mchips').innerHTML = MCHIPS.map(c => `<button type="button" class="chip" data-t="${esc(c)}">${esc(c)}</button>`).join('');
  $$('#mchips .chip').forEach(b => b.onclick = () => { $('#mq').value = b.dataset.t; runSearch(b.dataset.t); });
}
function mgrid(list) { const cnt = onWall(); $('#mgrid').innerHTML = list.map(m => tileHTML('m:' + m.id, fmt, m.t, m.a, m.th, cnt)).join(''); }
let mseq = 0;
async function runSearch(term) {
  term = term.trim(); const my = ++mseq; const st = $('#mstatus');
  if (term.length < 2) { st.textContent = 'Type an artist or album. Bollywood, Punjabi, K-pop, anything.'; $('#mgrid').innerHTML = ''; return; }
  st.textContent = 'Looking…';
  try {
    const part = list => { if (my !== mseq) return; list.forEach(m => { MUSIC[m.id] = m; }); mgrid(list); };
    const res = await searchMusic(term, part); if (my !== mseq) return;
    if (!res.length) { st.innerHTML = `Couldn't find “${esc(term)}”. Check the spelling, or tell us the album and we'll find the cover after you order.`; $('#mgrid').innerHTML = ''; return; }
    st.textContent = `${res.length} albums. Same price as our designs.`;
    mgrid(res);
  } catch (e) { if (my !== mseq) return; st.textContent = 'No connection. Our own designs still work.'; $('#mgrid').innerHTML = ''; }
}
let mtimer; $('#mq').addEventListener('input', e => { clearTimeout(mtimer); const v = e.target.value; mtimer = setTimeout(() => runSearch(v), 450); });
$('#mq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(mtimer); runSearch(e.target.value); e.target.blur(); } });
let musicPending = 0; const MFAIL = new Set();
async function restoreMusic(ids) {
  musicPending++;
  const itn = ids.filter(i => !i.startsWith('z')), dz = ids.filter(i => i.startsWith('z'));
  try {
    if (itn.length) for (const c of ['in', 'us']) {
      const need = itn.filter(i => !MUSIC[i]); if (!need.length) break;
      const j = await jget(`https://itunes.apple.com/lookup?id=${need.join(',')}&entity=album&country=${c}`);
      (j.results || []).filter(r => r.collectionId && r.artworkUrl100 && !isBlocked(r.artistName)).forEach(r => { const m = norm1(r); MUSIC[m.id] = m; });
    }
    if (dz.length) { const j = await jget('api/music?lookup=' + dz.join(',')); (j.results || []).filter(m => !isBlocked(m.a)).forEach(m => { MUSIC[m.id] = m; }); }
  } catch (e) {}
  finally { musicPending--; ids.forEach(i => { if (!MUSIC[i]) MFAIL.add(i); }); }
  refreshAll();
}

/* ===== your photo on a record ===== */
const ED = { img: null, iw: 0, ih: 0, z: 1, rot: 0, px: 0, py: 0, name: '', editing: null, cs: 300 };
const cv = $('#cropCv'), cx2 = cv.getContext('2d');
let nextPhoto = 1, discBase = null;
function toBlob(c, q) { return new Promise(r => c.toBlob(r, 'image/jpeg', q)); }
function paint(ctx2, size, st, overlay) {
  ctx2.fillStyle = '#F3EFE8'; ctx2.fillRect(0, 0, size, size);
  ctx2.save(); ctx2.translate(size / 2, size / 2); ctx2.rotate(st.rot * Math.PI / 180);
  const sc = size / Math.min(st.iw, st.ih) * st.z; ctx2.scale(sc, sc); ctx2.drawImage(st.img, -st.px, -st.py); ctx2.restore();
  if (overlay) {
    ctx2.save(); ctx2.fillStyle = 'rgba(6,5,6,.66)'; ctx2.beginPath(); ctx2.rect(0, 0, size, size); ctx2.arc(size / 2, size / 2, size / 2 - 3, 0, Math.PI * 2, true); ctx2.fill('evenodd');
    ctx2.strokeStyle = 'rgba(224,166,160,.9)'; ctx2.lineWidth = 2; ctx2.beginPath(); ctx2.arc(size / 2, size / 2, size / 2 - 3, 0, Math.PI * 2); ctx2.stroke(); ctx2.restore();
  }
}
function edDraw() {
  const dpr = Math.min(2, window.devicePixelRatio || 1), cs = ED.cs;
  cv.width = cv.height = Math.round(cs * dpr); cv.style.width = cv.style.height = cs + 'px';
  cx2.setTransform(dpr, 0, 0, dpr, 0, 0); paint(cx2, cs, ED, true);
  const dp = $('#discPrev'), dc = dp.getContext('2d'), n = 96; dc.clearRect(0, 0, n, n);
  const lab = document.createElement('canvas'); lab.width = lab.height = 64; paint(lab.getContext('2d'), 64, ED, false);
  const draw = () => { dc.drawImage(discBase, 0, 0, n, n); dc.save(); dc.beginPath(); dc.arc(n / 2, n / 2, n * .165, 0, 7); dc.clip(); dc.drawImage(lab, n / 2 - n * .165, n / 2 - n * .165, n * .33, n * .33); dc.restore(); dc.fillStyle = '#060506'; dc.beginPath(); dc.arc(n / 2, n / 2, n * .014, 0, 7); dc.fill(); };
  if (discBase && discBase.complete) draw(); else { discBase = new Image(); discBase.onload = draw; discBase.src = 'disc.webp'; }
  const crop = Math.min(ED.iw, ED.ih) / ED.z, q = $('#photoQ');
  q.className = 'helper' + (crop < 1000 ? ' is-warn' : '');
  q.textContent = crop >= 1500 ? 'Sharp enough to print.' : crop >= 1000 ? 'Good enough to print.' : 'This may print soft. Use a bigger photo or zoom out.';
}
function clampPan() { ED.px = Math.min(ED.iw, Math.max(0, ED.px)); ED.py = Math.min(ED.ih, Math.max(0, ED.py)); }
async function openEditor(file, existing) {
  let img;
  if (existing) { img = existing.img; ED.name = existing.name; Object.assign(ED, { z: existing.z, rot: existing.rot, px: existing.px, py: existing.py }); ED.editing = existing.uid; }
  else {
    if (!file) return;
    if (file.size > CONFIG.PHOTO_MAX_MB * 1048576) return snack(`That photo is over ${CONFIG.PHOTO_MAX_MB} MB. Try a smaller one.`);
    if (file.type && !/^image\/(jpeg|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.type)) return snack('Please use a JPG, PNG or WebP photo.');
    try { img = await createImageBitmap(file); } catch (e) {
      try { img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); }
      catch (e2) { return snack('Could not open that photo. Please use a JPG, PNG or WebP.'); }
    }
    ED.name = file.name || 'photo'; ED.editing = null;
  }
  ED.img = img; ED.iw = img.width; ED.ih = img.height;
  if (!existing) { ED.z = 1; ED.rot = 0; ED.px = ED.iw / 2; ED.py = ED.ih / 2; }
  $('#zoom').value = ED.z; $('#rot').value = ED.rot; $('#consent').checked = !!existing; $('#photoUse').disabled = !existing;
  $('#photoModal').hidden = false; document.body.style.overflow = 'hidden';
  ED.cs = Math.min(340, Math.floor(Math.min(window.innerWidth - 56, window.innerHeight * 0.46)));
  edDraw();
}
function closeEditor() { $('#photoModal').hidden = true; document.body.style.overflow = ''; $('#photoPick').value = ''; }
$('#photoPick').addEventListener('change', e => openEditor(e.target.files[0]));
$('#photoCancel').onclick = closeEditor;
$('#photoModal').addEventListener('click', e => { if (e.target.id === 'photoModal') closeEditor(); });
$('#zoom').addEventListener('input', e => { ED.z = parseFloat(e.target.value); edDraw(); });
$('#rot').addEventListener('input', e => { ED.rot = parseFloat(e.target.value); edDraw(); });
$('#rot90').onclick = () => { ED.rot = ((ED.rot + 90 + 180) % 360) - 180; $('#rot').value = ED.rot; edDraw(); };
$('#consent').addEventListener('change', e => { $('#photoUse').disabled = !e.target.checked; });
const ptrs = new Map(); let pinch0 = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), z: ED.z }; } });
cv.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 2 && pinch0) { const [a, b] = [...ptrs.values()]; ED.z = Math.min(5, Math.max(1, pinch0.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch0.d)); $('#zoom').value = ED.z; }
  else if (ptrs.size === 1) { const sc = ED.cs / Math.min(ED.iw, ED.ih) * ED.z, r = ED.rot * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); ED.px -= (dx * c + dy * s) / sc; ED.py -= (-dx * s + dy * c) / sc; clampPan(); }
  edDraw();
});
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = null; }));
cv.addEventListener('wheel', e => { e.preventDefault(); ED.z = Math.min(5, Math.max(1, ED.z * (e.deltaY < 0 ? 1.06 : 0.94))); $('#zoom').value = ED.z; edDraw(); }, { passive: false });
async function capped(canvas, startQ) { let q = startQ, b = await toBlob(canvas, q); while (b.size > CONFIG.FILE_MAX_MB * 1048576 && q > 0.5) { q -= 0.08; b = await toBlob(canvas, q); } return b; }
$('#photoUse').onclick = async () => {
  const btn = $('#photoUse'); btn.disabled = true; btn.textContent = 'Preparing…';
  try {
    const crop = Math.min(ED.iw, ED.ih) / ED.z;
    const out = Math.max(600, Math.min(CONFIG.PRINT_MAX_PX, Math.round(crop)));
    const pc = document.createElement('canvas'); pc.width = pc.height = out; paint(pc.getContext('2d'), out, ED, false);
    const lc = document.createElement('canvas'); lc.width = lc.height = 480; paint(lc.getContext('2d'), 480, ED, false);
    const long = Math.max(ED.iw, ED.ih), f = Math.min(1, CONFIG.ORIG_MAX_PX / long);
    const oc = document.createElement('canvas'); oc.width = Math.round(ED.iw * f); oc.height = Math.round(ED.ih * f);
    const octx = oc.getContext('2d'); octx.imageSmoothingQuality = 'high'; octx.drawImage(ED.img, 0, 0, oc.width, oc.height);
    const [printBlob, origBlob, labBlob] = [await capped(pc, 0.9), await capped(oc, 0.88), await toBlob(lc, 0.9)];
    const uid = ED.editing || String(nextPhoto++);
    if (PHOTOS[uid]) URL.revokeObjectURL(PHOTOS[uid].labelURL);
    PHOTOS[uid] = { uid, img: ED.img, name: ED.name, z: ED.z, rot: ED.rot, px: ED.px, py: ED.py, printBlob, origBlob, labelURL: URL.createObjectURL(labBlob), lowres: crop < 1000 };
    const wasEdit = !!ED.editing; closeEditor(); photoLib();
    if (wasEdit) { refreshAll(); snack('Photo updated.'); } else pick('p:' + uid, 'vinyl');
  } catch (e) { console.warn(e); snack('Could not prepare the photo. Try again.'); }
  finally { btn.textContent = 'Use this'; btn.disabled = !$('#consent').checked; }
};
function photoLib() {
  const ids = Object.keys(PHOTOS), cnt = onWall();
  $('#photoLib').innerHTML = ids.map(id => tileHTML('p:' + id, 'vinyl', 'Photo ' + id, PHOTOS[id].lowres ? 'May print soft' : 'Ready', PHOTOS[id].labelURL, cnt)).join('');
}

/* ===== everything that depends on the wall ===== */
function refreshAll() {
  renderStage(); ctx(); price(); counts(); nudge(); syncURL(); if (sheetMode) sheetTitle();
  $$('.ucard').forEach(b => b.classList.toggle('is-on', b.dataset.r === S.ref));
}
let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => {
  if (wide() && !sheetMode) openSheet('add');
  else if (!wide() && sheetMode && !document.body.classList.contains('sheet-open')) { sheetMode = null; $('#sheet').hidden = true; }
  refreshAll(); if (sheetMode && !wide()) placeSheet(); }, 80); });

/* ===== boot: a shared link, else the wall you left, else one of our walls ===== */
let saved = null; try { saved = localStorage.getItem(CONFIG.SAVE_KEY); } catch (e) {}
const fromLink = location.hash.length > 3 && decode(location.hash);
let hint = 'An example wall. Tap a piece to change it.';
if (fromLink) { hint = saved && saved === location.hash.slice(1) ? 'Welcome back. This is the wall you left.' : 'A wall someone planned for you. Change anything, or add it to your cart.'; sizeSet = true; edited = true; }
else if (saved && decode(saved)) { hint = 'Welcome back. This is the wall you left.'; sizeSet = true; edited = true; }
else loadStarter(pickOpener());
hintText = hint;
showDims(); under(); colours(); fmtChips(); filters(); gallery(); peek(); rail();
if (wide()) { openSheet('add'); }
refreshAll();
post('planner_view');
{ const need = [...new Set(S.slots.map(s => s.d).filter(d => kindOf(d) === 'music').map(d => d.slice(2)))]; if (need.length) restoreMusic(need); }
/* the keys go down while they are held, and long enough to be seen (same as src/keys.js in the shop) */
{ let held = null, since = 0;
  const up = now => { if (!held) return; const k = held; held = null; setTimeout(() => { if (held !== k) k.classList.remove('is-down'); }, now ? 0 : Math.max(0, 140 - (performance.now() - since))); };
  document.addEventListener('pointerdown', e => { const k = !e.button && e.target.closest && e.target.closest('.cta,.btnline,.viewbtn,.fmt,.chip,.ucard,.units button'); if (!k || k.disabled) return; up(true); held = k; since = performance.now(); k.classList.add('is-down'); }, { capture: true, passive: true });
  document.addEventListener('pointerup', () => up(), true); document.addEventListener('pointercancel', () => up(true), true); }
})();
