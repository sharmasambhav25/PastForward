#!/usr/bin/env python3
"""Assemble the PastForward site.

    python3 build.py

Targets
  dist/index.html     one file, relative image paths (for the Mac folder)
  dist/artifact.html  one file fragment, every image embedded (for publishing as an artifact)
  dist/qa.html        standalone version of the above (what verify.js loads)
  docs/               THE LIVE SITE (GitHub Pages, pastforward.shop)

The live site is one small HTML page per route (/, /vinyl, /product/<slug>, ...), each with
its own title, description, share image and structured data, plus a plain-HTML version of the
page for anything that reads it without running scripts (link previews, crawlers, AI search).
CSS, JS, fonts and images ship as separate files so they are cached and load in parallel.

Facts that repeat across the site (email, delivery time, shipping, FAQ, policies, page titles)
live in src/site.json. Products live in catalogue.json. Nothing in this file states a fact.
"""
import json, os, re, base64, hashlib, shutil, html, datetime, unicodedata

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
IMG = os.path.join(ROOT, 'img')
DIST = os.path.join(ROOT, 'dist')
DOCS = os.path.join(ROOT, 'docs')
os.makedirs(DIST, exist_ok=True)

def read(path, mode='r'):
    with open(path, mode) as fh:
        return fh.read()

def write(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb' if isinstance(data, bytes) else 'w') as fh:
        fh.write(data)

esc = lambda s: html.escape(str(s), quote=True)

def money(n):
    """₹ with Indian digit grouping: 999, 1,299, 1,00,000."""
    s = str(int(n))
    if len(s) > 3:
        head, tail = s[:-3], s[-3:]
        head = re.sub(r'(\d)(?=(\d\d)+$)', r'\1,', head)
        s = head + ',' + tail
    return '₹' + s

# ------------------------------------------------------------------ sources
css = read(f'{SRC}/style.css')
JS_ORDER = ['shopifyanalytics.js', 'core.js', 'ripple.js', 'vinyllabel.js', 'albumscrub.js', 'liquid.js', 'wallpaper.js', 'keys.js', 'sweep.js', 'dial.js', 'nyglass.js', 'nysky.js', 'newyear.js', 'nyparty.js', 'routes.js', 'boot.js']
js_src = {n: read(f'{SRC}/{n}') for n in JS_ORDER}
js_src['sweep.js'] = js_src['sweep.js'].replace('__SWEEP_LABELS__', ','.join(sorted(f[:-5] for f in os.listdir(f'{ROOT}/brand/scene/labels') if f.endswith('.webp'))))

CAT = json.loads(read(f'{ROOT}/catalogue.json'))
SHOPIFY_VARIANTS = json.loads(read(f'{ROOT}/shopify_variants.json'))   # SKU -> Shopify variant id
RAW_SITE = json.loads(read(f'{SRC}/site.json'))
REVIEWS_PATH = os.path.join(SRC, 'reviews.json')
RAW_REVIEWS = json.loads(read(REVIEWS_PATH)) if os.path.exists(REVIEWS_PATH) else {}

P = CAT['products']
for _p in P:   # the same artist filed under two names (site.json "artistAlias")
    _p['artist'] = {k: v for k, v in RAW_SITE.get('artistAlias', {}).items() if not k.startswith('_')}.get(_p['artist'], _p['artist'])
FMT = CAT['formats']
COLS = CAT['collections']
BY_SLUG = {p['slug']: p for p in P}
URL = RAW_SITE['url'].rstrip('/')

# ------------------------------------------------------------------ site.json -> SITE
def size_of(f):
    return f['size'] if f.get('size') and f['size'] != '[CONFIRM]' else ''

def shipping_line(sh):
    if not sh.get('free'):
        return 'Any delivery charge is shown at checkout, before you pay.'
    if sh.get('freeFrom'):
        below = f"orders below that pay a flat {money(sh['fee'])} delivery charge, shown at checkout before you pay" if sh.get('fee') else "below that, the delivery charge is shown at checkout before you pay"
        return f"Delivery is free on orders of {money(sh['freeFrom'])} and above, anywhere in India; {below}."
    return 'Delivery is free, anywhere in India.'

def shipping_short(sh):
    if not sh.get('free'):
        return ''
    return f"Free delivery from {money(sh['freeFrom'])}" if sh.get('freeFrom') else 'Free delivery across India'

TOKENS = {
    'DELIVERY': RAW_SITE['delivery'],
    'EMAIL': RAW_SITE['email'],
    'EMAIL_LINK': f'<a href="mailto:{RAW_SITE["email"]}">{RAW_SITE["email"]}</a>',
    'PAYMENTS': RAW_SITE['payments'],
    'COD_LINE': 'Cash on delivery is available too.' if RAW_SITE.get('cod') else "Cash on delivery isn't available yet.",
    'SHIPPING_LINE': shipping_line(RAW_SITE['shipping']),
    # one damage promise, used everywhere it comes up
    'DAMAGE_LINE': f"If it arrives damaged or isn't what you ordered, send us a photo within 7 days of delivery, on WhatsApp or to <a href=\"mailto:{RAW_SITE['email']}\">{RAW_SITE['email']}</a>. We'll replace it, or refund you if we can't.",

    'SIZES': '<div class="spec">' + ''.join(
        f"<div>{esc(f['label'])}{' · ' + esc(size_of(f)) if size_of(f) else ''}</div>" for f in FMT.values()) + '</div>',
    'PRICE_VINYL': money(FMT['vinyl']['price']),
    'PRICE_A3': money(FMT['poster-a3']['price']),
    'PRICE_A5': money(FMT['poster-a5']['price']),
    'PRICE_10': money(FMT['print-10']['price']),
}
# catalogue counts, worked out from catalogue.json so no page ever quotes a stale number
def _n(fmts): return sum(1 for p in P if {v['format'] for v in p['variants']} & set(fmts))
COUNTS = {'designs': len(P), 'vinyls': _n(['vinyl']), 'posters': _n(['poster-a3', 'poster-a5', 'print-10'])}
TOKENS.update({'N_DESIGNS': str(COUNTS['designs']), 'N_VINYLS': str(COUNTS['vinyls']),
               'N_POSTERS': str(COUNTS['posters'])})

def expand(o):
    if isinstance(o, str):
        return re.sub(r'\{\{(\w+)\}\}', lambda m: TOKENS.get(m.group(1), m.group(0)), o)
    if isinstance(o, list):
        return [expand(x) for x in o]
    if isinstance(o, dict):
        return {k: expand(v) for k, v in o.items() if not k.startswith('_')}
    return o

SITE = expand(RAW_SITE)

def build_reviews_data(raw):
    items = []
    for r in (raw.get('reviews') or []):
        if not isinstance(r, dict):
            continue
        try:
            rating = int(round(float(r.get('rating', 0))))
        except (TypeError, ValueError):
            continue
        if rating < 1 or rating > 5:
            continue
        title = str(r.get('title') or '').strip()
        body = str(r.get('body') or '').strip()
        photos = [p for p in (r.get('photos') or []) if isinstance(p, dict) and p.get('url')]
        if not body and not title and not photos:
            continue
        slug = str(r.get('slug') or '').strip() or None
        item = {
            'id': str(r.get('id') or ''),
            'scope': 'product' if slug else 'store',
            'rating': rating,
            'author': str(r.get('author') or '').strip() or 'Verified buyer',
            'verified': bool(r.get('verified')),
            'date': str(r.get('date') or '').strip(),
            'title': title,
            'body': body,
        }
        if slug:
            item['slug'] = slug
            if r.get('productTitle'):
                item['productTitle'] = str(r['productTitle']).strip()
        if photos:
            item['photos'] = [{'thumb': p.get('thumb') or p['url'], 'url': p['url']} for p in photos]
        items.append(item)
    by_slug = {}
    for item in items:
        s = item.get('slug')
        if not s:
            continue
        by_slug.setdefault(s, []).append(item)
    avg = lambda xs: round(sum(x['rating'] for x in xs) / len(xs), 1) if xs else 0
    return {
        'syncedAt': raw.get('syncedAt'),
        'shopDomain': raw.get('shopDomain') or SITE.get('reviews', {}).get('shopDomain') or '6gzxdq-ae.myshopify.com',
        'store': {'count': len(items), 'rating': avg(items)},
        'bySlug': {k: {'count': len(v), 'rating': avg(v), 'reviews': v} for k, v in by_slug.items()},
        'reviews': items,
    }

REVIEWS = build_reviews_data(RAW_REVIEWS)
REV_MIN = max(1, int((SITE.get('reviews') or {}).get('minReviewsForSummary') or 1))
# blocked artists ship as hashes, never as names: [length, FNV-1a hash] of the normalised name.
# The page hashes each same-length slice of what it checks (blockKey + fnv1a in core.js and wall-app/app.js).
def block_key(s):
    return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', str(s or '')).lower())
def fnv1a(s):
    h = 0x811c9dc5
    for ch in s.encode():
        h = ((h ^ ch) * 0x01000193) & 0xffffffff
    return h
BLOCK_HASHES = [[len(k), fnv1a(k)] for k in map(block_key, SITE.get('blockedArtists', {}).get('list', [])) if k]
SITE['blockedArtists'] = {'keys': BLOCK_HASHES}
SITE['shipping']['label'] = shipping_short(SITE['shipping'])
SITE['shipping']['line'] = TOKENS['SHIPPING_LINE']

def plain(h):
    """HTML -> text, for structured data and meta."""
    t = re.sub(r'</(span|div|p|li)>', '. ', h)
    t = re.sub(r'<[^>]+>', '', t)
    t = html.unescape(t)
    t = re.sub(r'\s*\.\s*\.', '.', t)
    return re.sub(r'\s+', ' ', t).strip()

def copy_block(t):
    """A paragraph, unless the text brings its own blocks (a table, a list). Same rule as copyBlock() in routes.js."""
    t = site_links(t)
    return f'<div>{t}</div>' if re.search(r'<(table|ol|ul|p)\b', t) else f'<p>{t}</p>'

def site_links(h):
    """In-app #/ links -> real paths, for the plain-HTML version of a page."""
    return h.replace('href="#/', 'href="/')

# ------------------------------------------------------------------ products: copy the page needs
def album_of(p):
    return None if p['album'] == '[CONFIRM]' else p['album']

def name_of(p):
    return f"{album_of(p)} by {p['artist']}" if album_of(p) else p['artist']

def variant(p, f):
    return next((v for v in p['variants'] if v['format'] == f), None)

def blurb(p, f):
    n = name_of(p)
    if f == 'vinyl':
        return (f"A real 12-inch record that already had a life, cleaned up, with {n} printed on the centre label. "
                "Made to hang, not to play. A wall hook comes in the box.")
    meta = FMT[f]
    art = 'an' if meta['label'][0].lower() in 'aeiou' else 'a'
    return f"{n} as {art} {meta['label']}, {meta['size']}. Printed to order."

KIND = {'vinyl': 'Vinyl Wall Art', 'poster-a3': 'Poster', 'poster-a5': 'Poster', 'print-10': 'Print'}
def join_words(xs):
    xs = list(xs)
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' & ' + xs[-1]

TITLE_MAX, DESC_MIN, DESC_MAX = 60, 100, 160   # what Google shows before it cuts a title or description short
def fit(options, limit):
    """The first wording that fits (measured as emitted HTML); the shortest one if none does."""
    return next((o for o in options if len(esc(o)) <= limit), min(options, key=lambda o: len(esc(o))))

def product_seo(p):
    """Titles lead with the words people search: artist, album, then what it is."""
    kinds = list(dict.fromkeys(KIND[v['format']] for v in p['variants']))
    lead = f"{p['artist']} {album_of(p)}" if album_of(p) else p['artist']
    short = 'Vinyl & Posters' if len(kinds) > 1 and 'Vinyl Wall Art' in kinds else 'Vinyl Decor' if kinds == ['Vinyl Wall Art'] else join_words(kinds)
    title = fit([f"{lead} {k} | PastForward" for k in (join_words(kinds), short)] + [f"{lead} {k}" for k in (join_words(kinds), short)] + [lead], TITLE_MAX)
    def option(v, noun):
        return f"{'an' if noun[0].lower() in 'aeiou' else 'a'} {noun} ({money(v['price'])})"
    def listing(vinyl):
        opts = [option(v, vinyl if v['format'] == 'vinyl' else v['label']) for v in p['variants']]
        return opts[0] if len(opts) == 1 else ', '.join(opts[:-1]) + ' or ' + opts[-1]
    base = [f"{name_of(p)} wall art: {listing(v)}. Delivered across India in {SITE['delivery']}." for v in ('upcycled 12-inch vinyl record', '12-inch record')]
    formats = join_words([FMT_SHORT[v['format']] for v in p['variants']])
    more = {'vinyl': ' Wall hook included.'}.get(p['variants'][0]['format'], ' Printed to order on 300 GSM matte card.')
    desc = fit([base[0] + more, base[0], base[1], f"{name_of(p)} as {formats}, from {money(p['from'])}. Delivered across India in {SITE['delivery']}."], DESC_MAX)
    return {'title': title, 'desc': desc}
FMT_SHORT = {'vinyl': '12-inch record', 'poster-a3': 'A3 poster', 'poster-a5': 'A5 poster', 'print-10': '10×10 print'}

for p in P:
    p['seo'] = product_seo(p)
    p['blurbs'] = {v['format']: blurb(p, v['format']) for v in p['variants']}
COL_SEO = {k: v for k, v in SITE.get('collectionSeo', {}).items()}
for c in COLS:
    c['seo'] = COL_SEO.get(c['slug']) or {'title': f"{c['name']} | PastForward",
                'desc': f"{c['desc']} Upcycled vinyl records, posters and prints from the {c['name']} collection, delivered across India."}

def slugify(s):
    s = unicodedata.normalize('NFKD', str(s)).encode('ASCII', 'ignore').decode('utf-8')
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace("'", '')).strip('-')

def featured_order(ps):
    return sorted(ps, key=lambda p: (-int(bool(p.get('featured'))), p['artist'].lower()))

# ---- artist pages: a hub for every artist in the catalogue. Titles and headings use the words people
# search ("travis scott posters"), and each page lists its own albums and formats, so no two read alike.
# ---- artist pages: a hub for every artist in the catalogue. Titles and headings use the words people
# search ("travis scott posters"), and each page lists its own albums and formats, so no two read alike.
ARTIST_COPY = {
    'Diljit Dosanjh': 'Display G.O.A.T. as a real 12-inch upcycled vinyl record (₹999) or pair Don (A3 poster, ₹299) alongside Karan Aujla and AP Dhillon for a Punjabi wall set. Want Diljit albums like MoonChild Era or Ghost on a poster or record? Use custom orders.',
    'Pink Floyd': 'The Dark Side of the Moon (1973) comes in every format — 12-inch upcycled vinyl (₹999), A3 (₹299), 10×10 square print (₹249), and A5 (₹199). Pair the record with the 10×10 print for ₹1,099, or request Wish You Were Here, Animals, or The Wall through custom orders.',
    'Frank Ocean': 'Blonde is available as a 12-inch upcycled vinyl record (₹999), A3 poster (₹299), and A5 print (₹199) — ideal for minimalist late-night walls next to The Weeknd or Lana Del Rey. Want Channel Orange or Nostalgia, Ultra? Request either through custom orders.',
    'Karan Aujla': 'At Peace and Making Memories are pressed onto real 12-inch upcycled vinyl records (₹999 each, or combine any 3 records for ₹2,499). Want Karan Aujla posters (A3/A5) or another album like Four Me or Way Ahead? Request them on custom orders.',
    'Anuv Jain': 'Alag Aasman is available as a ready-to-hang 12-inch upcycled vinyl record (₹999) with a no-drill wall hook in the box. Pair it with Prateek Kuhad or AP Dhillon for an Indian indie wall, or request Baarishein, Husn, or Jo Tum Mere Ho through custom orders.',
    'AP Dhillon': 'Two Hearts Never Break the Same comes on a real 12-inch upcycled vinyl record (₹999, wall hook included). Mix it into a 3-record bundle (₹2,499) with Diljit Dosanjh and Karan Aujla, or request Brown Munde or Hidden Gems as a poster or vinyl via custom orders.',
    'Taylor Swift': 'Build a multi-era wall with 1989, Lover, Reputation, and The Tortured Poets Department across 12-inch records (₹999), A3 posters (₹299), 10×10 square prints (₹249), and A5 desk prints (₹199). Combine any 3 records for ₹2,499 or 3 A3 posters for ₹749 — or request Folklore, Evermore, Midnights, or Red custom.',
    'Travis Scott': 'Shop Utopia across all four formats (12-inch vinyl, A3, A5, and 10×10 square) alongside Astroworld and Rodeo vinyl records (₹999 each, or 3 records for ₹2,499). Pair the Utopia vinyl and 10×10 print together for ₹1,099, or request Birds in the Trap through custom orders.',
    'Olivia Rodrigo': 'SOUR comes as an authentic 12-inch upcycled vinyl record (₹999) and GUTS / Bad Idea Right comes as an A3 poster (₹299). Hang them side by side or order any SOUR track or GUTS cover in another size via custom orders.',
    'The Weeknd': 'After Hours (vinyl, A3, A5) and Starboy (12-inch vinyl) anchor late-night bedroom and studio walls. Pair three records for ₹2,499, or request Dawn FM, House of Balloons, or Trilogy through custom orders.',
    'Billie Eilish': 'Shop Hit Me Hard and Soft, Happier Than Ever, and Bad Guy across 12-inch vinyl records and 300 GSM matte posters (from ₹199). Any 3 vinyls drop to ₹2,499 automatically at checkout.',
    'Sabrina Carpenter': 'Short n\u2019 Sweet comes on a 12-inch upcycled vinyl record (₹999) and Espresso comes in A3 (₹299), 10×10 (₹249), and A5 (₹199) 300 GSM prints — ideal for mixing round discs and square sleeves on one wall.',
    'Arctic Monkeys': 'AM comes on a real 12-inch upcycled vinyl record (₹999) with its waveform centre label and free no-drill wall hook. Request Favourite Worst Nightmare, Tranquility Base, or The Car through custom orders.',
    'Kendrick Lamar': 'GNX and DAMN. come on real 12-inch upcycled vinyl records (₹999 each). Pair them with Travis Scott or Kanye West in a 3-record bundle (₹2,499), or request To Pimp a Butterfly or good kid, m.A.A.d city via custom orders.',
}
FMT_WORD = {'vinyl': 'vinyl record', 'poster-a3': 'A3 poster', 'poster-a5': 'A5 poster', 'print-10': '10×10 print'}
ARTIST_PAGES = {}
_artists = sorted({p['artist'] for p in P}, key=str.lower)
for name in _artists:
    ps = featured_order([p for p in P if p['artist'] == name])
    fmts = {v['format'] for p in ps for v in p['variants']}
    has_poster = bool(fmts & {'poster-a3', 'poster-a5', 'print-10'})
    has_vinyl = 'vinyl' in fmts
    if has_poster and has_vinyl:
        title_core, h1 = f"{name} Posters & Vinyl Wall Art in India", f"{name} posters & vinyl wall art."
    elif has_poster:
        title_core, h1 = f"{name} Posters & Prints in India", f"{name} posters."
    elif has_vinyl:
        title_core, h1 = f"{name} Vinyl Record Wall Art in India", f"{name} vinyl wall art."
    else:
        title_core, h1 = f"{name} Prints & Wall Art in India", f"{name} wall art."
    albums = list(dict.fromkeys(album_of(p) for p in ps if album_of(p)))
    album_list = join_words(albums) if albums else name
    lo = min(v['price'] for p in ps for v in p['variants'])
    lines = []
    for p in ps:
        fs = [v for v in p['variants']]
        what = join_words([f"{FMT_WORD[v['format']]} ({money(v['price'])})" for v in fs])
        lines.append(f"<a href=\"/product/{p['slug']}\">{esc(album_of(p) or name)}</a>: {what}.")
    # artists who share a collection, for people (and Google) to move sideways
    tags = {t for p in ps for t in p['tags']}
    kin = []
    for other in _artists:
        if other != name and any(t in tags for q in P if q['artist'] == other for t in q['tags']):
            kin.append(other)
    kin = kin[:6]
    from urllib.parse import quote as _q
    custom_href = f"/custom?artist={_q(name)}"
    sections = [[f"Every {name} piece", ' '.join(lines)],
                ["Which format to pick",
                 ("A real upcycled 12-inch record with the cover on the centre label is the statement piece, made to hang, not to play, with a wall hook in the box (<a href=\"/how-to-hang-vinyl-records-on-a-wall\">wall mounting guide</a>). " if has_vinyl else '') +
                 ("A3 posters fill a wall, A5 posters suit a desk or shelf, and the 10×10 print keeps the album's square shape (<a href=\"/poster-size-guide\">poster size guide</a>). " if has_poster else '') +
                 f"Save on multiples on <a href=\"/bundles\">bundles</a> (any 3 records ₹2,499, any 3 A3 posters ₹749). {SITE['shipping']['line']} Delivery takes {SITE['delivery']}."]]
    if name in ARTIST_COPY:
        sections.append([f"Styling {name} on your wall",
                         f"{esc(ARTIST_COPY[name])} <a href=\"{custom_href}\">Order a custom {esc(name)} piece</a>."])
    else:
        sections.append([f"Want another {name} album",
                         f"Looking for a specific {esc(name)} album, song, or tracklist not shown here? Request it at the same catalogue price on <a href=\"{custom_href}\">custom orders</a>."])
    if kin:
        sections.append([f"If you like {name}",
                         ', '.join(f"<a href=\"/artist/{slugify(k)}\">{esc(k)}</a>" for k in kin) + '.'])
    kind = 'posters and vinyl wall art' if has_poster and has_vinyl else 'posters' if has_poster else 'vinyl wall art'
    tail = f" From {money(lo)}, delivered across India in {SITE['delivery']}."
    extra = ' Real 12-inch upcycled records, wall hook in the box.' if has_vinyl else ' Printed to order on 300 GSM matte card.'
    artist_desc = fit([f"{name} {kind}: {album_list}.{tail}{extra}", f"{name} {kind}: {album_list}.{tail}", f"{name} {kind}: {len(ps)} designs.{tail}"], DESC_MAX)
    ARTIST_PAGES[slugify(name)] = {
        'name': name,
        'title': fit([f"{title_core} | PastForward", f"{title_core.replace(' in India', '')} | PastForward", title_core, f"{name} Wall Art | PastForward"], TITLE_MAX),
        'desc': artist_desc,
        'h1': h1,
        'sub': f"{album_list}. From {money(lo)}, delivered across India.",
        'items': [p['slug'] for p in ps],
        'cardFormats': ['poster-a3', 'poster-a5', 'print-10', 'vinyl'] if has_poster else None,
        'sections': sections,
        'faq': [
            [f"Is the {name} vinyl a real record?" if has_vinyl else f"What sizes do the {name} posters come in?",
             "Yes. It's a real 12-inch record that already had a life, cleaned up, with the album art on the centre label. It's sold to hang, not to play." if has_vinyl
             else "A3 (297 × 420mm), A5 (148 × 210mm) and a 10×10 inch square, depending on the album."],
            [f"Can I get another {name} album made custom?",
             f"Yes. Any {name} album, song, or Spotify cover not listed above can be ordered at standard prices via <a href=\"{custom_href}\">custom orders</a>."],
            [f"How long does a {name} order take to arrive?",
             f"{SITE['delivery']} anywhere in India. If it arrives damaged, we replace it."],
        ],
    }
SITE['artistPages'] = ARTIST_PAGES

# ---- landing pages (site.json "landing"): resolve each one to the products it shows
def landing_items(L):
    fmts, cap, artists = L.get('formats') or [], L.get('maxPrice'), set(L.get('artists') or [])
    ok = lambda v: (not fmts or v['format'] in fmts) and (cap is None or v['price'] <= cap)
    ps = [p for p in featured_order(P) if not artists or p['artist'] in artists]
    if L.get('cardFormats'):   # what the page leads with: products in the first-listed format come first
        rank = {f: i for i, f in enumerate(L['cardFormats'])}
        ps = sorted(ps, key=lambda p: min(rank.get(v['format'], 99) for v in p['variants']))
    return [p['slug'] for p in ps if any(ok(v) for v in p['variants'])]
for path, L in SITE.get('landing', {}).items():
    L['items'] = landing_items(L)
    if L.get('copyFirst'):   # guides show the same "last updated" date their Article schema gives (bump "updated" only for real edits)
        _d = datetime.date.fromisoformat(L.get('updated', L.get('published', '2026-11-24')))
        L['updatedLabel'] = f"Last updated {_d.day} {_d.strftime('%B %Y')}"

CAT_JSON = json.dumps(CAT, ensure_ascii=False, separators=(',', ':'))
ARTIST_META = {k: {fk: v[fk] for fk in ('name', 'title', 'desc', 'h1', 'sub', 'items', 'cardFormats') if fk in v} for k, v in ARTIST_PAGES.items()}
LANDING_META = {k: {fk: v[fk] for fk in ('title', 'desc', 'h1', 'sub', 'formats', 'maxPrice', 'artists', 'cardFormats', 'items', 'copyFirst', 'shopHeading', 'published', 'updated', 'updatedLabel', 'photos') if fk in v} for k, v in SITE.get('landing', {}).items()}
SITE_BOOT = {**SITE, 'artistPages': {}, 'artistMeta': ARTIST_META, 'landing': {}, 'landingMeta': LANDING_META, 'collectionCopy': {}, 'customCopy': {}}
CAT_BOOT = {**CAT, 'products': [{k: v for k, v in p.items() if k != 'blurbs'} for p in P]}
CAT_BOOT_JSON = json.dumps(CAT_BOOT, ensure_ascii=False, separators=(',', ':'))
PAGES_DATA = {'artistPages': SITE['artistPages'], 'landing': SITE.get('landing', {}), 'collectionCopy': SITE.get('collectionCopy', {}), 'customCopy': SITE.get('customCopy', {})}

# ------------------------------------------------------------------ fonts
FONT_FACES = [
    ('bodoni-moda-latin-400-normal.woff2', 'Bodoni Moda', 400, 'normal'),
    ('bodoni-moda-latin-400-italic.woff2', 'Bodoni Moda', 400, 'italic'),
    ('bodoni-moda-latin-500-normal.woff2', 'Bodoni Moda', 500, 'normal'),
    ('bodoni-moda-latin-500-italic.woff2', 'Bodoni Moda', 500, 'italic'),
    ('bodoni-moda-latin-600-normal.woff2', 'Bodoni Moda', 600, 'normal'),
    ('pinyon-script-latin-400-normal.woff2', 'Pinyon Script', 400, 'normal'),
    ('anton-latin-400-normal.woff2', 'Anton', 400, 'normal'),
    ('public-sans-latin-300-normal.woff2', 'Public Sans', 300, 'normal'),
    ('public-sans-latin-400-normal.woff2', 'Public Sans', 400, 'normal'),
    ('public-sans-latin-500-normal.woff2', 'Public Sans', 500, 'normal'),
    ('public-sans-latin-600-normal.woff2', 'Public Sans', 600, 'normal'),
    ('public-sans-latin-700-normal.woff2', 'Public Sans', 700, 'normal'),
    ('ibm-plex-mono-latin-400-normal.woff2', 'IBM Plex Mono', 400, 'normal'),
    ('ibm-plex-mono-latin-500-normal.woff2', 'IBM Plex Mono', 500, 'normal'),
]
# the faces the first screen of every page needs; the rest load when a page uses them
FONT_PRELOAD = ['ibm-plex-mono-latin-400-normal.woff2', 'bodoni-moda-latin-500-normal.woff2',
                'bodoni-moda-latin-400-normal.woff2', 'public-sans-latin-400-normal.woff2',
                'anton-latin-400-normal.woff2']

def font_css(inline):
    """inline=True: every face as a data URI (single-file builds, no network).
    inline=False: faces as files under /fonts/ (the live site: cached, non-blocking)."""
    out = []
    for fn, fam, wt, st in FONT_FACES:
        path = os.path.join(ROOT, 'fonts', fn)
        if not os.path.exists(path):
            continue
        src = ('data:font/woff2;base64,' + base64.b64encode(read(path, 'rb')).decode()) if inline else f'/fonts/{fn}'
        out.append("@font-face{font-family:'%s';font-style:%s;font-weight:%d;font-display:swap;"
                   "src:url(%s) format('woff2')}" % (fam, st, wt, src))
    return ''.join(out)

# ------------------------------------------------------------------ images
WORDMARK_DATA = 'data:image/webp;base64,' + base64.b64encode(read(f'{ROOT}/brand/wordmark.webp', 'rb')).decode()
PHOTOS_DATA, PHOTO_FILES = {}, {}
for _dir, _keep in ((f'{ROOT}/photos', None), (f'{ROOT}/brand', {'col-g', 'col-r', 'flex-mark', 'disc', 'build-your-wall-btn', 'dial'})):
    if not os.path.isdir(_dir):
        continue
    for _f in sorted(os.listdir(_dir)):
        if not _f.endswith('.webp'):
            continue
        _k = _f[:-5]
        if _keep is not None and _k not in _keep:
            continue
        PHOTOS_DATA[_k] = 'data:image/webp;base64,' + base64.b64encode(read(os.path.join(_dir, _f), 'rb')).decode()
        PHOTO_FILES[_k] = os.path.join(_dir, _f)

# the New Year pictures (brand/newyear, modelled in Blender): shipped as they are, only the page that shows them asks for them
NEWYEAR_DIR = f'{ROOT}/brand/newyear'
NEWYEAR = {f'newyear/{f[:-5]}': f'{NEWYEAR_DIR}/{f}' for f in sorted(os.listdir(NEWYEAR_DIR)) if f.endswith('.webp')} if os.path.isdir(NEWYEAR_DIR) else {}
# the shop's own small pictures (brand/icons, same maker): the promises, the section heads. These stay all year.
ICONS_DIR = f'{ROOT}/brand/icons'
ICONS = {f'icons/{f[:-5]}': f'{ICONS_DIR}/{f}' for f in sorted(os.listdir(ICONS_DIR)) if f.endswith('.webp')} if os.path.isdir(ICONS_DIR) else {}
for _k, _p in {**NEWYEAR, **ICONS}.items():
    PHOTOS_DATA[_k] = 'data:image/webp;base64,' + base64.b64encode(read(_p, 'rb')).decode()

# the keys: every button's picture (brand/keys, rendered in Blender). The live site loads them as files; dist/ carries them inside.
KEYS_DIR = f'{ROOT}/brand/keys'
def css_inline(sheet):
    sheet = re.sub(r'url\(/photos/(newyear/[a-z-]+)\.webp\)', lambda m: f'url({PHOTOS_DATA.get(m[1], "")})', sheet)
    return re.sub(r'url\(/photos/keys/([a-z-]+\.webp)\)', lambda m: 'url(data:image/webp;base64,' + base64.b64encode(read(f'{KEYS_DIR}/{m[1]}', 'rb')).decode() + ')', sheet)

# ------------------------------------------------------------------ the WebGL module (desktop hero + crate)
def vinyl3d_source(three_url):
    js = read(f'{SRC}/vinyl3d.js').replace('__THREE_IMPORT__', three_url)
    crate = os.path.join(SRC, 'vinylcrate.js')
    if os.path.exists(crate):   # shares the module's THREE import and createVinylKit()
        js += '\n' + read(crate)
    return js

THREE_DATA = 'data:text/javascript;base64,' + base64.b64encode(read(f'{ROOT}/vendor/three.module.min.js', 'rb')).decode()

# ------------------------------------------------------------------ JS payload
def js_payload(*, img_data=None, base=None, base_lg=None, photos=None, wordmark=None, extra=None, lite=False):
    site_obj = SITE_BOOT if lite else SITE
    cat_str = CAT_BOOT_JSON if lite else CAT_JSON
    parts = [f'window.__SITE__ = {json.dumps(site_obj, ensure_ascii=False, separators=(",", ":"))};',
             f'window.__CATALOGUE__ = {cat_str};',
             f'window.__SHOPIFY_VARIANTS__ = {json.dumps(SHOPIFY_VARIANTS, separators=(",", ":"))};',
             f'window.__REVIEWS__ = {json.dumps(REVIEWS, ensure_ascii=False, separators=(",", ":"))};',
             f'window.__WORDMARK__ = {json.dumps(wordmark or WORDMARK_DATA)};',
             f'window.__PHOTOS__ = {json.dumps(photos if photos is not None else PHOTOS_DATA)};']
    if img_data is not None:
        parts.append(f'window.__IMG_DATA__ = {json.dumps(img_data)};')
    else:
        parts.append(f'window.__IMG_BASE__ = {json.dumps(base)};')
        parts.append(f'window.__IMG_BASE_LG__ = {json.dumps(base_lg)};')
    for k, v in (extra or {}).items():
        parts.append(f'window.{k} = {json.dumps(v)};')
    return '\n'.join(parts)

APP_JS = '\n'.join(f'/* ===== {n} ===== */\n{js_src[n]}' for n in JS_ORDER)

# ================================================================== single-file builds (dist/)
def head_common(title, desc, canonical, og_image, noindex=False):
    robots = '\n<meta name="robots" content="noindex,follow">' if noindex else ''
    # search-engine ownership tags (site.json "siteVerification"): keep them, or the property unverifies
    robots += ''.join(f'\n<meta name="{esc(k)}" content="{esc(v)}">' for k, v in SITE.get('siteVerification', {}).items())
    return f'''<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{esc(canonical)}">{robots}
<meta name="theme-color" content="#060506">
<meta property="og:type" content="website">
<meta property="og:site_name" content="PastForward">
<meta property="og:url" content="{esc(canonical)}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{esc(og_image)}">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{esc(og_image)}">'''

HOME_META = SITE['meta']['/']

def single_file(payload, standalone):
    head = head_common(HOME_META['title'], HOME_META['desc'], URL + '/', URL + '/og.jpg') + f'''
<style>{font_css(True)}</style>
<style>{css_inline(css)}</style>'''
    body = f'''<script>{payload}</script>
<script>{APP_JS}</script>
<script type="module">{vinyl3d_source(THREE_DATA)}</script>'''
    if standalone:
        return ('<!doctype html><html lang="en" class="js"><head><meta charset="utf-8">'
                '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
                f'{head}</head><body>{body}</body></html>')
    return head + '\n' + body

write(f'{DIST}/index.html', single_file(js_payload(base='07-web-optimized/thumb/', base_lg='07-web-optimized/large/'), True))

IMG_DATA = {}
for f in sorted(os.listdir(IMG)):
    if f.endswith('.webp'):
        IMG_DATA[f] = 'data:image/webp;base64,' + base64.b64encode(read(os.path.join(IMG, f), 'rb')).decode()
write(f'{DIST}/artifact.html', single_file(js_payload(img_data=IMG_DATA), False))
write(f'{DIST}/qa.html', single_file(js_payload(img_data=IMG_DATA), True))

# ================================================================== the live site (docs/)
def abs_img(file):
    from urllib.parse import quote
    return f'{URL}/img/{quote(file)}'

def product_url(p, f=None):
    return f"/product/{p['slug']}" + (f'?format={f}' if f else '')

def from_price(p, fmts=None):
    vs = [v for v in p['variants'] if not fmts or v['format'] in fmts]
    return min(v['price'] for v in vs)

# ---------- structured data
ORG = {'@type': 'Organization', '@id': URL + '/#organization', 'name': 'PastForward',
       'alternateName': ['PastForward Shop', 'Past Forward'], 'url': URL + '/',
       'logo': URL + '/apple-touch-icon.png', 'email': SITE['email'],
       'sameAs': [f"https://www.instagram.com/{SITE['instagram']}/"],
       'areaServed': {'@type': 'Country', 'name': 'India'}}
WEBSITE = {'@type': 'WebSite', '@id': URL + '/#website', 'url': URL + '/', 'name': 'PastForward',
           'alternateName': ['PastForward Shop', 'Past Forward'],
           'publisher': {'@id': URL + '/#organization'},
           'potentialAction': {'@type': 'SearchAction', 'target': URL + '/search?q={search_term_string}',
                               'query-input': 'required name=search_term_string'}}

def crumbs(*items):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': URL + u} for i, (n, u) in enumerate(items)]}

def shipping_ld(price=None):
    """Delivery for one item at this price, as Google reads it. Mirrors site.json "shipping":
    free on everything, or free from `freeFrom` with `fee` below it. None if delivery is not free at all
    (the charge is then only known at checkout)."""
    sh = SITE['shipping']
    if not sh.get('free'):
        return None
    if sh.get('freeFrom') and price is not None and price < sh['freeFrom']:
        if not sh.get('fee'):
            return None
        rate = sh['fee']
    elif sh.get('freeFrom') and price is None:
        return None
    else:
        rate = 0
    return {'@type': 'OfferShippingDetails',
            'shippingRate': {'@type': 'MonetaryAmount', 'value': rate, 'currency': 'INR'},
            'shippingDestination': {'@type': 'DefinedRegion', 'addressCountry': 'IN'},
            'deliveryTime': {
                '@type': 'ShippingDeliveryTime',
                'handlingTime': {'@type': 'QuantitativeValue', 'minValue': 2, 'maxValue': 4, 'unitCode': 'd'},
                'transitTime': {'@type': 'QuantitativeValue', 'minValue': 5, 'maxValue': 6, 'unitCode': 'd'}
            }}

MERCHANT_RETURN_POLICY = {
    '@type': 'MerchantReturnPolicy',
    'applicableCountry': 'IN',
    'returnPolicyCountry': 'IN',
    'returnPolicyCategory': 'https://schema.org/MerchantReturnFiniteReturnWindow',
    'merchantReturnDays': 7,
    'itemCondition': 'https://schema.org/DamagedCondition',
    'returnMethod': 'https://schema.org/ReturnByMail',
    'returnFees': 'https://schema.org/FreeReturn',
    'itemDefectReturnFees': 'https://schema.org/FreeReturn',
    'refundType': ['https://schema.org/ExchangeRefund', 'https://schema.org/FullRefund']
}

def schema_sku(sku):
    """Google Merchant listings caps structured-data sku at 50 chars; checkout keeps the full Shopify SKU."""
    if len(sku) <= 50:
        return sku
    return (sku.replace('THE-DARK-SIDE-OF-THE-MOON-1973', 'DSOTM-1973')
               .replace('THE-TORTURED-POETS-DEPARTMENT', 'TTPD')
               .replace('TWO-HEARTS-NEVER-BREAK-THE-SAME', 'TWO-HEARTS')
               .replace('FINE-LINE-WATERMELON-SUGAR', 'FINE-LINE-WS'))[:50].rstrip('-')

def review_ld_fields(slug):
    bucket = REVIEWS['bySlug'].get(slug)
    if not bucket or bucket['count'] < REV_MIN:
        return {}
    revs = []
    for r in bucket['reviews'][:10]:
        item = {
            '@type': 'Review',
            'author': {'@type': 'Person', 'name': r['author']},
            'reviewRating': {
                '@type': 'Rating',
                'ratingValue': r['rating'],
                'bestRating': 5,
                'worstRating': 1,
            },
        }
        if r.get('date'):
            item['datePublished'] = r['date']
        body = ' '.join(x for x in (r.get('title'), r.get('body')) if x).strip()
        if body:
            item['reviewBody'] = body
        revs.append(item)
    return {
        'aggregateRating': {
            '@type': 'AggregateRating',
            'ratingValue': bucket['rating'],
            'reviewCount': bucket['count'],
            'bestRating': 5,
            'worstRating': 1,
        },
        'review': revs,
    }

def product_ld(p):
    offers = []
    variants_ld = []
    prices = [v['price'] for v in p['variants']]
    for v in p['variants']:
        ld_sku = schema_sku(v['sku'])
        o = {'@type': 'Offer', 'name': v['label'], 'sku': ld_sku, 'price': v['price'], 'priceCurrency': 'INR',
             'availability': 'https://schema.org/InStock', 'url': URL + product_url(p, v['format']),
             'seller': {'@id': URL + '/#organization'},
             'hasMerchantReturnPolicy': MERCHANT_RETURN_POLICY}
        if shipping_ld(v['price']):
            o['shippingDetails'] = shipping_ld(v['price'])
        offers.append(o)

        material = 'Upcycled authentic 12-inch vinyl record with printed center label' if v['format'] == 'vinyl' else '300 GSM Matte Archival Stock'
        condition = 'https://schema.org/RefurbishedCondition' if v['format'] == 'vinyl' else 'https://schema.org/NewCondition'
        var_prod = {
            '@type': 'Product',
            '@id': URL + product_url(p, v['format']) + '#variant',
            'name': f"{name_of(p)} — {v['label']}",
            'sku': ld_sku,
            'image': abs_img(v['image']),
            'description': p['blurbs'].get(v['format']) or p['blurbs'][p['variants'][0]['format']],
            'brand': {'@type': 'Brand', 'name': 'PastForward'},
            'category': 'Wall art',
            'material': material,
            'itemCondition': condition,
            'offers': o
        }
        # Google rejects a variant group that varies by size unless every variant names one
        var_prod['size'] = size_of(v) or size_of(FMT.get(v['format'], {})) or f"One size ({v['label']})"
        variants_ld.append(var_prod)

    rev_extra = review_ld_fields(p['slug'])
    if len(variants_ld) == 1:   # sold in one format: a plain product, not a group of one
        return {**variants_ld[0], '@id': URL + product_url(p) + '#product', 'url': URL + product_url(p), **rev_extra}
    group_name = f"{name_of(p)} — {join_words(list(dict.fromkeys(KIND[v['format']] for v in p['variants'])))}"
    return {'@type': 'ProductGroup', '@id': URL + product_url(p) + '#productgroup', 'name': group_name,
            'productGroupID': f"pf-{p['slug']}",
            'description': p['blurbs'][p['variants'][0]['format']],
            'image': [abs_img(v['image']) for v in p['variants']],
            'brand': {'@type': 'Brand', 'name': 'PastForward'},
            'category': 'Wall art',
            'url': URL + product_url(p),
            'variesBy': ['https://schema.org/size', 'https://schema.org/material'],
            'offers': {
                '@type': 'AggregateOffer', 'priceCurrency': 'INR', 'lowPrice': min(prices), 'highPrice': max(prices),
                'offerCount': len(offers), 'availability': 'https://schema.org/InStock', 'offers': offers},
            'hasVariant': variants_ld,
            **rev_extra}

def list_ld(name, products, fmts=None):
    return {'@type': 'ItemList', 'name': name, 'numberOfItems': len(products), 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': name_of(p),
         'url': URL + product_url(p, next((v['format'] for v in p['variants'] if not fmts or v['format'] in fmts), None) if fmts else None)}
        for i, p in enumerate(products)]}

def graph(*nodes):
    return json.dumps({'@context': 'https://schema.org', '@graph': [ORG, WEBSITE] + [n for n in nodes if n]},
                      ensure_ascii=False, separators=(',', ':'))

# ---------- the plain-HTML version of each page (what a reader without scripts gets)
NAV = [('Vinyls', '/vinyl'), ('Vinyls by artist', '/vinyl-by-artist'), ('Make your wall', '/make-your-wall'), ('A3 posters', '/posters/a3'), ('A5 posters', '/posters/a5'), ('10×10 prints', '/posters/10x10'),
       ('Bundles', '/bundles'), ('Custom vinyls', '/custom'), ('Our story', '/story'), ('Questions', '/faq'), ('Contact', '/contact')]

def popular_links():
    out = [(L['h1'].rstrip('.'), path) for path, L in SITE.get('landing', {}).items()]
    top_artists = {'Travis Scott', 'Karan Aujla', 'Diljit Dosanjh', 'Taylor Swift', 'The Weeknd',
                   'Frank Ocean', 'Billie Eilish', 'Lana Del Rey', 'Kanye West', 'AP Dhillon', 'Anuv Jain',
                   'Arctic Monkeys', 'Pink Floyd', 'Coldplay', 'Drake'}
    for slug, A in SITE.get('artistPages', {}).items():
        if A['name'] in top_artists or len(A['items']) >= 2:
            out.append((A['name'], f'/artist/{slug}'))
    return out

def fb_nav():
    return '<nav><p>' + ' · '.join(f'<a href="{u}">{esc(n)}</a>' for n, u in NAV) + '</p><p>' + \
        ' · '.join(f'<a href="/collections/{c["slug"]}">{esc(c["name"])}</a>' for c in COLS) + '</p><p>' + \
        ' · '.join(f'<a href="{u}">{esc(n)}</a>' for n, u in popular_links()) + '</p><p>' + \
        ' · '.join(f'<a href="/policies/{k}">{esc(v[0])}</a>' for k, v in SITE['policies'].items()) + '</p></nav>'

def fb_facts():
    bits = [SITE['shipping']['label'], f"Delivered in {SITE['delivery']} across India", f"Pay by {SITE['payments']}" + (' or cash on delivery' if SITE.get('cod') else '')]
    return '<p>' + ' · '.join(esc(b) for b in bits if b) + '</p>'

def fb_products(products, fmts=None):
    rows = []
    for p in products:
        vs = [v for v in p['variants'] if not fmts or v['format'] in fmts]
        if not vs:
            continue
        if len(vs) == 1:
            v = vs[0]
            rows.append(f'<li><a href="{product_url(p, v["format"])}">{esc(name_of(p))}</a> — {esc(v["label"])} {money(v["price"])}</li>')
        else:
            lo = min(v['price'] for v in vs)
            labels = ', '.join(v['label'] for v in vs)
            rows.append(f'<li><a href="{product_url(p)}">{esc(name_of(p))}</a> — from {money(lo)} ({esc(labels)})</li>')
    return '<ul>' + ''.join(rows) + '</ul>'

def fb_formats():
    return '<ul>' + ''.join(
        f"<li>{esc(f['label'])}{' · ' + esc(size_of(f)) if size_of(f) else ''} — {money(f['price'])}</li>" for f in FMT.values()) + '</ul>'

def fb_wrap(inner):
    return f'<div id="pf-seo"><p><a href="/">PastForward</a></p>{inner}{fb_nav()}</div>'

def fb_reviews(slug=None, heading='Customer reviews', limit=6):
    rev_cfg = SITE.get('reviews') or {}
    if slug:
        bucket = REVIEWS['bySlug'].get(slug)
        if bucket and bucket['count'] >= REV_MIN:
            revs = bucket['reviews'][:limit]
            summary = f"{bucket['rating']} out of 5 from {bucket['count']} verified {'review' if bucket['count'] == 1 else 'reviews'}"
        elif rev_cfg.get('showStoreFallbackOnProduct', True) and REVIEWS['store']['count'] >= REV_MIN:
            revs = REVIEWS['reviews'][:limit]
            heading = 'Verified reviews across PastForward'
            summary = f"{REVIEWS['store']['rating']} out of 5 from {REVIEWS['store']['count']} verified {'review' if REVIEWS['store']['count'] == 1 else 'reviews'}"
        else:
            return ''
    else:
        if REVIEWS['store']['count'] < REV_MIN:
            return ''
        revs = REVIEWS['reviews'][:limit]
        summary = f"{REVIEWS['store']['rating']} out of 5 from {REVIEWS['store']['count']} verified {'review' if REVIEWS['store']['count'] == 1 else 'reviews'}"
    rows = []
    for r in revs:
        pics = ''.join(f'<img src="{esc(ph["url"])}" alt="Customer wall photo from {esc(r["author"])}">' for ph in (r.get('photos') or [])[:2])
        item_note = f' ({esc(r["productTitle"])})' if not slug and r.get('productTitle') else ''
        title_html = f'<strong>{esc(r["title"])}</strong> — ' if r.get('title') else ''
        rows.append(f'<li><p>{r["rating"]}/5 · {esc(r["author"])}{item_note}{" · Verified buyer" if r.get("verified") else ""}{" · " + esc(r["date"]) if r.get("date") else ""}</p>'
                    f'<p>{title_html}{esc(r.get("body") or "")}</p>{pics}</li>')
    return f'<h2>{esc(heading)}</h2><p>{esc(summary)}.</p><ul>{"".join(rows)}</ul>'

def fb_home():
    faq = ''.join('<h3>%s</h3><div>%s</div>' % (esc(q), site_links(a)) for q, a in SITE['faq'])
    revs_html = fb_reviews(None, 'What buyers say') if (SITE.get('reviews') or {}).get('showStoreReviewsOnHome', True) else ''
    return fb_wrap('<h1>PastForward — upcycled vinyl records and music wall art</h1>'
                   + '<p>' + esc(HOME_META['desc']) + '</p>' + fb_facts()
                   + '<figure><img src="/photos/wall-full.webp" alt="PastForward upcycled 12-inch vinyl records and music posters on a wall"></figure>'
                   + '<h2>Guides &amp; categories</h2><p><a href="/vinyl-record-wall-decor">Vinyl record wall decor</a> · <a href="/album-cover-posters">Album cover posters</a> · <a href="/how-to-hang-vinyl-records-on-a-wall">How to hang vinyl records on a wall</a> · <a href="/poster-size-guide">Poster size guide</a> · <a href="/rap-posters">Rap posters</a> · <a href="/custom">Custom vinyl records</a></p>'
                   + '<h2>What we make</h2>' + fb_formats()
                   + revs_html
                   + '<h2>The catalogue</h2>' + fb_products(P)
                   + '<h2>Questions</h2>' + faq)

def fb_listing(h1, intro, products, fmts=None, extra=''):
    return fb_wrap(f'<h1>{esc(h1)}</h1><p>{esc(intro)}</p>{fb_facts()}{fb_products(products, fmts)}{extra}')

def fb_product(p):
    col = next((c for c in COLS if c['slug'] in p['tags']), None)
    more = [x for x in P if x['slug'] != p['slug'] and x['artist'] == p['artist']]
    also = [x for x in P if x['slug'] != p['slug'] and col and col['slug'] in x['tags'] and x not in more][:6]
    lead_v = p['variants'][0]
    lead_blurb = (p.get('blurbs') or {}).get(lead_v['format']) or f"{name_of(p)} wall art by PastForward."
    alb = album_of(p)
    has_vinyl = any(v['format'] == 'vinyl' for v in p['variants'])
    has_poster = any(v['format'] != 'vinyl' for v in p['variants'])
    out = [f"<h1>{esc(name_of(p))}</h1>", f"<p>{esc(lead_blurb)}</p>"]
    if alb:
        out.append(f"<p>Original music wall art for <strong>{esc(alb)}</strong> by <strong>{esc(p['artist'])}</strong>, produced to order by PastForward.</p>")
    else:
        out.append(f"<p>Original music wall art for <strong>{esc(p['artist'])}</strong>, produced to order by PastForward.</p>")
    out.append('<h2>Available Formats &amp; Dimensions</h2><ul>')
    for v in p['variants']:
        fmt_desc = ""
        if v['format'] == 'vinyl':
            fmt_desc = " — Upcycled authentic 12-inch record (⌀305mm), custom-printed centre label, self-adhesive no-drill wall hook included in the box."
        elif v['format'] == 'poster-a3':
            fmt_desc = " — Statement A3 art print (297 × 420mm) on 300 GSM matte archival stock."
        elif v['format'] == 'poster-a5':
            fmt_desc = " — Compact A5 art print (148 × 210mm) on 300 GSM matte stock, ideal for desks and gallery shelves."
        elif v['format'] == 'print-10':
            fmt_desc = " — 10×10 inch square print (254 × 254mm) preserving 1:1 original vinyl album sleeve proportions."
        out.append(f"<li><a href=\"{product_url(p, v['format'])}\">{esc(v['label'])}</a>"
                   f"{' (' + esc(size_of(v)) + ')' if size_of(v) else ''} — {money(v['price'])}{fmt_desc}</li>")
    out.append('</ul>' + fb_facts())
    guide_links = []
    if has_vinyl:
        guide_links.append('<a href="/how-to-hang-vinyl-records-on-a-wall">How to hang vinyl records on a wall</a>')
        guide_links.append('<a href="/vinyl-record-wall-decor">vinyl record wall decor</a>')
    if has_poster:
        guide_links.append('<a href="/poster-size-guide">poster size guide</a>')
        guide_links.append('<a href="/album-cover-posters">album cover posters</a>')
    out.append('<h2>Specifications &amp; Care</h2><p>'
               + ('Every vinyl piece is made using a real upcycled 12-inch vinyl record that had a previous life, restored and fitted with custom-designed album artwork. Made to hang, not to play. A wall mounting hook is provided in every box. ' if has_vinyl else '')
               + 'Printed works use archival-grade pigment ink on heavyweight 300 GSM paper. To maintain vibrant colors, display out of direct sunlight and wipe gently with a dry microfibre cloth.'
               + (f" See our {' and '.join(guide_links)}." if guide_links else '') + '</p>')
    out.append('<h2>Shipping &amp; Damaged Delivery Guarantee</h2><p>'
               + f"Every piece is printed and assembled when you order. Delivered across India within {SITE['delivery']}. {SITE['shipping']['label']}. {TOKENS['DAMAGE_LINE']} See our <a href=\"/policies/shipping\">shipping policy</a> and <a href=\"/policies/returns\">returns policy</a>.</p>")
    rev_block = fb_reviews(p['slug'], f"Reviews for {name_of(p)}")
    if rev_block:
        out.append(rev_block)
    if more:
        out.append(f"<h2>More from {esc(p['artist'])}</h2>{fb_products(more)}")
    if slugify(p['artist']) in SITE['artistPages']:
        out.append(f"<p><a href=\"/artist/{slugify(p['artist'])}\">Everything by {esc(p['artist'])}</a></p>")
    if also:
        out.append(f"<h2>Also in <a href=\"/collections/{col['slug']}\">{esc(col['name'])}</a></h2>{fb_products(also)}")
    return fb_wrap(''.join(out))

def fb_photos(L):
    ps = L.get('photos') or []
    return ''.join(f'<figure><img src="/photos/{esc(k)}.webp" alt="{esc(alt)}"><figcaption>{esc(alt)}</figcaption></figure>' for k, alt in ps)

def fb_landing(L, products):
    fmts = L.get('formats') or L.get('cardFormats') or None
    pics = fb_photos(L)
    copy = ''.join(f'<h2>{esc(h)}</h2>{copy_block(t)}' for h, t in L.get('sections', []))
    faq = ''.join(f'<h3>{esc(q)}</h3><p>{site_links(a)}</p>' for q, a in L.get('faq', []))
    words = pics + copy + (f'<h2>Questions</h2>{faq}' if faq else '')
    if L.get('copyFirst'):   # guides: the answer first, then the pieces
        return fb_wrap(f"<h1>{esc(L['h1'].rstrip('.'))}</h1><p>{esc(L['sub'])}</p><p><time datetime=\"{L.get('updated', L.get('published', '2026-11-24'))}\">{L['updatedLabel']}</time></p>{words}"
                       f"<h2>{esc(L.get('shopHeading') or 'The pieces')}</h2>{fb_products(products, fmts)}{fb_facts()}")
    return fb_wrap(f"<h1>{esc(L['h1'].rstrip('.'))}</h1><p>{esc(L['sub'])}</p>{fb_facts()}"
                   f"{fb_products(products, fmts)}{words}")

def landing_ld(L, path, products):
    name = L['h1'].rstrip('.')
    nodes = [crumbs(('Home', '/'), (name, path)), list_ld(name, products, L.get('formats') or None)]
    if L.get('copyFirst'):   # a guide is an article as well as a list of pieces
        nodes.append({'@type': 'Article', '@id': URL + path + '#article', 'headline': name,
                      'description': L['desc'], 'url': URL + path, 'inLanguage': 'en-IN',
                      'author': {'@id': URL + '/#organization'}, 'publisher': {'@id': URL + '/#organization'},
                      'datePublished': L.get('published', '2026-11-24'), 'dateModified': L.get('updated', L.get('published', '2026-11-24')),
                      'image': abs_img(products[0]['variants'][0]['image']) if products else None})
    if L.get('faq'):
        nodes.append({'@type': 'FAQPage', '@id': URL + path + '#faq', 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': plain(a)}} for q, a in L['faq']]})
    return graph(*nodes)

def fb_simple(h1, paras, extra=''):
    return fb_wrap(f'<h1>{esc(h1)}</h1>' + ''.join(f'<p>{x}</p>' for x in paras) + extra)

# ---------- page shell
def page(*, title, desc, canonical, og_image, body, ld, noindex=False, head=''):
    preload = ''.join(f'<link rel="preload" href="/fonts/{f}" as="font" type="font/woff2" crossorigin>' for f in FONT_PRELOAD)
    clarity_id = SITE.get('tracking', {}).get('clarityProjectId')
    # Recording only runs on the real site. Without the host test a local preview and every
    # verify_site.js pass would file session replays and heatmap data against the live project,
    # which is the same mistake the Meta pixel made (see the gate in src/core.js).
    clarity = f'''<script type="text/javascript">
(function(c,l,a,r,i,t,y){{
    if(!/(^|\\.)pastforward\\.shop$/.test(l.location.hostname))return;
    if(c.addEventListener){{
        c.addEventListener('error',function(e){{
            var m=e&&(e.message||(e.error&&e.error.message))||'';
            if(/Java object is gone|navigationPerformanceLogger|fb_logger|__gCrWeb|atomic/i.test(m)){{
                if(e.stopImmediatePropagation)e.stopImmediatePropagation();
                if(e.preventDefault)e.preventDefault();
            }}
        }},true);
        c.addEventListener('unhandledrejection',function(e){{
            var m=e&&(e.reason&&(e.reason.message||e.reason))||'';
            if(/AudioContext|not allowed to start|user gesture/i.test(String(m))){{
                if(e.stopImmediatePropagation)e.stopImmediatePropagation();
                if(e.preventDefault)e.preventDefault();
            }}
        }},true);
    }}
    c[a]=c[a]||function(){{(c[a].q=c[a].q||[]).push(arguments)}};
    var done=0;c.__pfClarity=function(){{if(done)return;done=1;try{{t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];if(y&&y.parentNode){{y.parentNode.insertBefore(t,y)}}else{{(l.head||l.body||l.documentElement).appendChild(t)}}}}catch(e){{}}}};
    setTimeout(c.__pfClarity,6000);
}})(window, document, "clarity", "script", "{clarity_id}");
</script>
''' if clarity_id else ''
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script>document.documentElement.className='js'</script>
{head_common(title, desc, canonical, og_image, noindex)}
{clarity}<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="alternate" type="text/markdown" href="/llms.txt" title="PastForward for AI assistants">
<link rel="alternate" type="text/markdown" href="/llms-full.txt" title="PastForward Full Catalogue">
<link rel="alternate" type="text/markdown" href="/pricing.md" title="PastForward Pricing">
{preload}
<link rel="preload" href="/photos/wordmark-900.webp" as="image" media="(max-width:767px)" fetchpriority="high">
<link rel="preload" href="/photos/wordmark.webp" as="image" media="(min-width:768px)" fetchpriority="high">
{head}<link rel="stylesheet" href="{ASSET_CSS}">
<script type="application/ld+json" id="route-schema">{ld}</script>
<script src="{ASSET_JS}" defer fetchpriority="high"></script>
</head><body>
<div id="boot" aria-hidden="true"><picture><source media="(max-width:767px)" srcset="/photos/wordmark-900.webp"><img src="/photos/wordmark.webp" alt="" width="1400" height="167"></picture></div>
{body}
</body></html>'''

# ---- photos sized for every screen, in two formats
# For each photo the build makes a ladder of widths (PHOTO_STEPS) in WebP and AVIF, saved at
# near-lossless quality. The page tells the browser each photo may fill 1.5x the screen width (`sizes`, set in
# withPhotoSets in core.js), so every device picks a copy that is still 1.5x sharper than its screen. AVIF is used where the browser supports it; others get WebP. A copy is only kept when
# it is lighter than the file the browser would otherwise take. Copies are cached in .photocache.
PHOTO_STEPS = (640, 960, 1280, 1600, 1920, 2400)
def _webp_width(path):
    data = read(path, 'rb')[:40]
    if len(data) < 30 or data[:4] != b'RIFF' or data[8:12] != b'WEBP':
        return None
    ck = data[12:16]
    if ck == b'VP8X':
        return 1 + (data[24] | (data[25] << 8) | (data[26] << 16))
    if ck == b'VP8 ':
        return int.from_bytes(data[26:28], 'little') & 0x3fff
    if ck == b'VP8L':
        b = int.from_bytes(data[21:25], 'little')
        return (b & 0x3fff) + 1
    return None

def photo_sizes(k, path):
    import hashlib
    try:
        from PIL import Image
    except ImportError:
        legacy = os.path.join(ROOT, '.photocache', '_legacy')
        if not os.path.isdir(legacy):
            return None
        w0 = _webp_width(path)
        webp_l, avif_l = [], []
        for fn in sorted(os.listdir(legacy)):
            m = re.match(rf'^{re.escape(k)}-(\d+)\.(webp|avif)$', fn)
            if m:
                w, ext = int(m.group(1)), m.group(2)
                shutil.copy2(os.path.join(legacy, fn), os.path.join(DOCS, 'photos', fn))
                (webp_l if ext == 'webp' else avif_l).append((w, f'/photos/{fn} {w}w'))
        if w0:
            webp_l.append((w0, f'/photos/{k}.webp {w0}w'))
        webp_l = sorted(dict(webp_l).items())
        avif_l = sorted(dict(avif_l).items())
        out = {}
        if len(webp_l) >= 2:
            out['webp'] = ', '.join(u for _, u in webp_l)
        if avif_l and (not w0 or any(w >= w0 for w, _ in avif_l)):
            out['avif'] = ', '.join(u for _, u in avif_l)
        return out or None
    key = hashlib.sha1(read(path, 'rb')).hexdigest()[:12]
    cache = os.path.join(ROOT, '.photocache')
    os.makedirs(cache, exist_ok=True)
    orig_size = os.path.getsize(path)
    webp, avif = [], []
    with Image.open(path) as im:
        w0, h0 = im.size
        src = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
        for w in [x for x in PHOTO_STEPS if x < w0 * 0.9] + [w0]:
            small = None
            for ext, kw in (('webp', dict(quality=95, method=6)), ('avif', dict(quality=88, speed=4))):
                fn = f'{k}.{ext}' if w == w0 and ext == 'webp' else f'{k}-{w}.{ext}'
                if w == w0 and ext == 'webp':
                    webp.append((f'/photos/{fn}', w, orig_size))
                    continue
                cached = os.path.join(cache, f'{k}-{w}-{key}.{ext}')
                if not os.path.exists(cached):
                    small = small or (src if w == w0 else src.resize((w, round(h0 * w / w0)), Image.LANCZOS))
                    small.save(cached, ext.upper(), **kw)
                (webp if ext == 'webp' else avif).append((cached, w, os.path.getsize(cached), fn))
    def keep(lst):
        out, cap = [], orig_size
        for item in sorted(lst, key=lambda x: -x[1]):   # largest first: each smaller copy must be lighter than the one above
            if item[2] < cap or item[0].startswith('/photos/'):
                out.append(item); cap = min(cap, item[2]) if not item[0].startswith('/photos/') else cap
        return sorted(out, key=lambda x: x[1])
    def emit(lst):
        parts = []
        for item in lst:
            if item[0].startswith('/photos/'):
                parts.append(f'{item[0]} {item[1]}w')
            else:
                shutil.copy2(item[0], os.path.join(DOCS, 'photos', item[3]))
                parts.append(f'/photos/{item[3]} {item[1]}w')
        return ', '.join(parts)
    webp_k = keep(webp)
    avif_k = [a for a in keep(avif) if a[2] < next((x[2] for x in webp if x[1] == a[1]), orig_size)]
    if len(webp_k) < 2 and not avif_k:
        return None
    use_avif = bool(avif_k) and any(a[1] == w0 for a in avif_k)   # AVIF only when it covers every size up to the original
    if len(webp_k) < 2 and not use_avif:
        return None   # nothing lighter than the original: plain <img>
    out = {'webp': emit(webp_k)}
    if use_avif:
        out['avif'] = emit(avif_k)
    return out

def collection_products(slug, fmts=None):
    return [p for p in P if slug in p['tags'] and (not fmts or any(v['format'] in fmts for v in p['variants']))]

def build_wall_data():
    """wall-app/data.js and wall-app/pimg/: every catalogue design in every format it is sold in."""
    FMTS = ('vinyl', 'poster-a3', 'poster-a5', 'print-10')
    pimg = f'{ROOT}/wall-app/pimg'
    if os.path.isdir(pimg):
        shutil.rmtree(pimg)
    os.makedirs(pimg, exist_ok=True)
    items = []
    for p in CAT['products']:
        fm = {}
        for v in p['variants']:
            f = v['format']
            if f not in FMTS or v['sku'] not in SHOPIFY_VARIANTS:
                continue
            fm[f] = SHOPIFY_VARIANTS[v['sku']]
            if f != 'vinyl':
                src = os.path.join(IMG, v['image'])
                if os.path.exists(src):
                    shutil.copy2(src, os.path.join(pimg, f"{p['slug']}--{f}.webp"))
                else:
                    fm.pop(f)
        if not fm:
            continue
        vin = next((v for v in p['variants'] if v['format'] == 'vinyl'), None)
        items.append({'s': p['slug'], 'a': p['artist'], 't': p['album'], 'v': fm.get('vinyl'), 'sku': vin['sku'] if vin else '',
                      'c': p.get('tags', []), 'f': 1 if p.get('featured') else 0, 'fm': fm})
    fmts = {k: {'n': CAT['formats'][k]['label'], 'price': CAT['formats'][k]['price']} for k in FMTS if k in CAT['formats']}
    custom = {k: SHOPIFY_VARIANTS.get(f'PF-CUSTOM-{k.upper()}') for k in FMTS}
    bundles = [{k: b.get(k) for k in ('code', 'name', 'need', 'pair', 'off')} for b in SITE.get('bundles', {}).get('list', []) if b.get('live')]
    data = {'items': items, 'collections': [{'s': c['slug'], 'n': c['name']} for c in CAT['collections']],
            'formats': fmts, 'custom': custom, 'bundles': bundles,
            'blocked': BLOCK_HASHES}
    write(f'{ROOT}/wall-app/data.js', 'window.PF_DATA=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';')

def build_site():
    global ASSET_CSS, ASSET_JS
    today = datetime.date.today().isoformat()

    # Preserve pre-generated responsive .webp/.avif ladders when PIL isn't installed locally
    photos_dir = os.path.join(DOCS, 'photos')
    legacy_dir = os.path.join(ROOT, '.photocache', '_legacy')
    if os.path.isdir(photos_dir):
        os.makedirs(legacy_dir, exist_ok=True)
        for fn in os.listdir(photos_dir):
            if re.match(r'^.+-\d+\.(?:webp|avif)$', fn):
                shutil.copy2(os.path.join(photos_dir, fn), os.path.join(legacy_dir, fn))

    # ---- start clean: everything the build owns under docs/
    for sub in ('assets', 'fonts', 'img', 'photos', 'vendor', 'product', 'products', 'collections', 'policies', 'posters', 'artist', 'wall-app'):
        d = os.path.join(DOCS, sub)
        if os.path.isdir(d):
            shutil.rmtree(d)
    for f in os.listdir(DOCS):
        if f.endswith('.html'):
            os.remove(os.path.join(DOCS, f))

    # ---- static files
    for sub in ('assets', 'fonts', 'img', 'photos', 'vendor'):
        os.makedirs(os.path.join(DOCS, sub))
    for f in sorted(os.listdir(IMG)):
        if f.endswith('.webp'):
            shutil.copy2(os.path.join(IMG, f), os.path.join(DOCS, 'img', f))
    site_photos, photo_sets = {}, {}
    for k, path in PHOTO_FILES.items():
        shutil.copy2(path, os.path.join(DOCS, 'photos', k + '.webp'))
        site_photos[k] = f'/photos/{k}.webp'
        sizes = photo_sizes(k, path)
        if sizes:
            photo_sets[site_photos[k]] = sizes
    if NEWYEAR:
        shutil.copytree(NEWYEAR_DIR, os.path.join(DOCS, 'photos', 'newyear'), ignore=shutil.ignore_patterns('.*'))
        site_photos.update({k: f'/photos/{k}.webp' for k in NEWYEAR})
    if ICONS:
        shutil.copytree(ICONS_DIR, os.path.join(DOCS, 'photos', 'icons'), ignore=shutil.ignore_patterns('.*'))
        site_photos.update({k: f'/photos/{k}.webp' for k in ICONS})
    shutil.copytree(KEYS_DIR, os.path.join(DOCS, 'photos', 'keys'))
    shutil.copytree(f'{ROOT}/brand/scene', os.path.join(DOCS, 'photos', 'scene'))   # the record scene (src/sweep.js)
    shutil.copy2(f'{ROOT}/brand/wordmark.webp', os.path.join(DOCS, 'photos', 'wordmark.webp'))
    shutil.copy2(f'{ROOT}/brand/wordmark-900.webp', os.path.join(DOCS, 'photos', 'wordmark-900.webp'))   # phones: same mark, 35 KB instead of 85
    # Make Your Wall designer: a self-contained app in wall-app/, served at /wall-app/ and framed by /make-your-wall.
    # Its design list, formats, prices and bundles are written from catalogue.json + site.json on every build.
    build_wall_data()
    shutil.copytree(f'{ROOT}/wall-app', os.path.join(DOCS, 'wall-app'), dirs_exist_ok=True)
    shutil.copy2(f'{ROOT}/vendor/three.module.min.js', os.path.join(DOCS, 'vendor', 'three.module.min.js'))
    for fn, *_ in FONT_FACES:
        shutil.copy2(os.path.join(ROOT, 'fonts', fn), os.path.join(DOCS, 'fonts', fn))
    for fav in ('favicon.ico', 'favicon-32x32.png', 'favicon-16x16.png', 'apple-touch-icon.png', 'favicon.png', 'og.jpg'):
        src = os.path.join(ROOT, 'brand', fav)
        if os.path.exists(src):
            shutil.copy2(src, os.path.join(DOCS, fav))
            shutil.copy2(src, os.path.join(DIST, fav))
    # Google Search Console ownership files (URL-prefix property https://pastforward.shop/). Keep them, or the property unverifies.
    for name in SITE.get('googleVerification', []):
        write(os.path.join(DOCS, name), f'google-site-verification: {name}')
    write(os.path.join(DOCS, '.nojekyll'), '')   # serve the folder as-is; no Jekyll pass, nothing renamed or dropped
    og_default = URL + ('/og.jpg' if os.path.exists(os.path.join(ROOT, 'brand', 'og.jpg')) else '/apple-touch-icon.png')

    # ---- CSS, JS and the WebGL module as files named after their content
    def asset(name, ext, data):
        h = hashlib.sha1(data.encode()).hexdigest()[:10]
        write(os.path.join(DOCS, 'assets', f'{name}.{h}.{ext}'), data)
        return f'/assets/{name}.{h}.{ext}'

    gl_url = asset('vinyl3d', 'js', vinyl3d_source('/vendor/three.module.min.js'))
    pages_url = asset('pages', 'json', json.dumps(PAGES_DATA, ensure_ascii=False, separators=(',', ':')))
    # comments are for us, not for the visitor's phone: the stylesheet holds up the first paint, so it travels without them
    ASSET_CSS = asset('app', 'css', font_css(False) + re.sub(r'\n\s*\n+', '\n', re.sub(r'/\*.*?\*/', '', css, flags=re.S)))
    payload = js_payload(base='/img/', photos=site_photos, wordmark='/photos/wordmark.webp', lite=True,
                         extra={'__CLEAN_URLS__': True, '__VINYL3D_URL__': gl_url, '__PAGES_URL__': pages_url, '__WORDMARK_SM__': '/photos/wordmark-900.webp',
                                '__PHOTO_SETS__': photo_sets})
    # only comments that fill whole lines are dropped, so nothing inside a string or a template is touched
    ASSET_JS = asset('app', 'js', payload + '\n' + re.sub(r'^[ \t]*/\*(?:(?!\*/).)*\*/[ \t]*\n', '', APP_JS, flags=re.S | re.M))

    def route_data_tag(**kwargs):
        s = json.dumps(kwargs, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
        return f'<script id="pf-route-data" type="application/json">{s}</script>\n'

    pages = []   # (path, file, html, indexable)
    content_hash = {}   # path -> hash of what the page says, for sitemap lastmod

    def add(path, file, *, title, desc, body, ld, og_image=None, canonical=None, noindex=False, head=''):
        canon = URL + (canonical or path)
        pages.append((path, file, page(title=title, desc=desc, canonical=canon, og_image=og_image or og_default,
                                       body=body, ld=ld, noindex=noindex, head=head), not noindex and (canonical or path) == path))
        content_hash[path] = hashlib.sha1(repr((title, desc, body, ld)).encode()).hexdigest()[:12]

    # the picture a page opens on is fetched alongside the script, not after it. The address must be
    # spelled exactly as the app spells it (encodeURIComponent), or the browser fetches it twice.
    def pre_img(href, media=''):
        return f'<link rel="preload" as="image" href="{href}"' + (f' media="{media}"' if media else '') + '>\n'
    def js_uri(file):
        from urllib.parse import quote
        return quote(file, safe="!~*'()")

    def pre_photo(k, high=False):
        """The big photo a page opens on, in the size and format the app's <picture> will pick (withPhotoSets in core.js)."""
        src = site_photos.get(k)
        if not src:
            return ''
        fp = ' fetchpriority="high"' if high else ''
        s = photo_sets.get(src)
        if not s:
            return f'<link rel="preload" as="image" href="{src}"{fp}>\n'
        kind = 'avif' if s.get('avif') else 'webp'
        return f'<link rel="preload" as="image" type="image/{kind}" imagesrcset="{s[kind]}" imagesizes="150vw"{fp}>\n'

    M = SITE['meta']

    # home
    add('/', 'index.html', title=M['/']['title'], desc=M['/']['desc'], body=fb_home(),
        ld=graph(list_ld('The PastForward catalogue', P)), head=pre_photo('wall-full', high=True))   # the opening photo: without this it queued behind every picture further down the page

    # format listings
    LIST = [('/vinyl', 'vinyl.html', 'Vinyl Records India', ['vinyl'],
             '<p>Looking for room styling, framed vs unframed records, or mounting instructions? Read our <a href="/vinyl-record-wall-decor">vinyl record wall decor guide</a>, <a href="/how-to-hang-vinyl-records-on-a-wall">how to hang vinyl records on a wall</a>, or request any missing album on <a href="/custom">custom orders</a>.</p>'),
            ('/vinyl-by-artist', 'vinyl-by-artist.html', 'Vinyl Records by Artist', ['vinyl'], ''),
            ('/posters/a3', 'posters/a3.html', 'A3 Music Posters for Wall', ['poster-a3'],
             '<p>Compare A3, A5 and 10×10 formats in our <a href="/poster-size-guide">poster size guide</a>, browse <a href="/album-cover-posters">album cover posters</a>, or explore <a href="/rap-posters">rap posters</a> and <a href="/posters-for-bedroom">posters for your bedroom</a>.</p>'),
            ('/posters/a5', 'posters/a5.html', 'A5 posters', ['poster-a5'],
             '<p>Compact 148 × 210mm prints for desks, study corners, mirror collages and hostel rooms. Compare sizes in our <a href="/poster-size-guide">poster size guide</a> or see <a href="/gifts-under-500">gifts under ₹500</a>.</p>'),
            ('/posters/10x10', 'posters/10x10.html', '10×10 prints', ['print-10'],
             '<p>Square 254 × 254mm prints that keep album covers uncropped. Compare sizes in our <a href="/poster-size-guide">poster size guide</a> or browse <a href="/album-cover-posters">album cover posters</a>.</p>')]
    for path, file, h1, fmts, list_extra in LIST:
        prods = [p for p in P if any(v['format'] in fmts for v in p['variants'])]
        extra = ('<h2>Every artist</h2><p>' + ' · '.join(f'<a href="/artist/{k}">{esc(a["name"])}</a>' for k, a in sorted(SITE['artistPages'].items(), key=lambda x: x[1]['name'].lower())) + '</p>'
                 + '<p>See our <a href="/vinyl-record-wall-decor">vinyl record wall decor</a> guide and <a href="/how-to-hang-vinyl-records-on-a-wall">how to hang vinyl records on a wall</a>.</p>') if path == '/vinyl-by-artist' else list_extra
        add(path, file, title=M[path]['title'], desc=M[path]['desc'], body=fb_listing(h1, M[path]['desc'], prods, fmts, extra),
            ld=graph(crumbs(('Home', '/'), (h1, path)), list_ld(h1, prods, fmts)), head=pre_photo('vinyl-wall' if fmts == ['vinyl'] else 'prints-spread'))
    # /posters opens on A3, so it points at /posters/a3 rather than being a second copy of it
    a3 = [p for p in P if variant(p, 'poster-a3')]
    add('/posters', 'posters/index.html', title=M['/posters']['title'], desc=M['/posters']['desc'], canonical='/posters/a3', noindex=True,
        body=fb_listing('A3 posters', M['/posters']['desc'], a3, ['poster-a3']), ld=graph(crumbs(('Home', '/'), ('A3 posters', '/posters/a3'))), head=pre_photo('prints-spread'))

    # collections
    for c in COLS:
        prods = collection_products(c['slug'])
        path = f"/collections/{c['slug']}"
        cc_slug = SITE.get('collectionCopy', {}).get(c['slug'])
        cc_head = route_data_tag(collectionCopy={c['slug']: cc_slug}) if cc_slug else ''
        add(path, f"collections/{c['slug']}.html", title=c['seo']['title'], desc=c['seo']['desc'],
            head=cc_head,
            body=fb_wrap(f"<h1>{esc(c['name'])}</h1><p>{esc(c['desc'])}</p>{fb_facts()}{fb_products(prods)}" + ''.join(
                f'<h2>{esc(h)}</h2>{copy_block(t)}' for h, t in (cc_slug or {}).get('sections', []))),
            ld=graph(crumbs(('Home', '/'), (c['name'], path)), list_ld(c['name'], prods)))
    c_three = next(c for c in COLS if c['slug'] == 'three-am')
    add('/collections/3-am', 'collections/3-am.html', title=c_three['seo']['title'], desc=c_three['seo']['desc'],
        canonical='/collections/three-am', noindex=True, body=fb_listing(c_three['name'], c_three['desc'], collection_products('three-am')),
        ld=graph(crumbs(('Home', '/'), (c_three['name'], '/collections/three-am'))),
        head='<meta http-equiv="refresh" content="0; url=/collections/three-am">')
    c0 = next(c for c in COLS if c['slug'] == 'the-classics')
    add('/collections', 'collections/index.html', title=c0['seo']['title'], desc=c0['seo']['desc'], canonical='/collections/the-classics', noindex=True,
        body=fb_listing(c0['name'], c0['desc'], collection_products(c0['slug'])), ld=graph())

    # landing pages written for searches, and one page per artist with more than one design
    for path, L in SITE.get('landing', {}).items():
        prods = [BY_SLUG[s] for s in L['items']]
        add(path, path.strip('/') + '.html', title=L['title'], desc=L['desc'], body=fb_landing(L, prods),
            head=route_data_tag(landing={path: L}),
            ld=landing_ld(L, path, prods), og_image=abs_img(prods[0]['variants'][0]['image']) if prods else None)
    for slug, A in SITE.get('artistPages', {}).items():
        path = f'/artist/{slug}'
        prods = [BY_SLUG[s] for s in A['items']]
        add(path, f'artist/{slug}.html', title=A['title'], desc=A['desc'], body=fb_landing(A, prods),
            head=route_data_tag(artistPages={slug: A}),
            ld=landing_ld(A, path, prods), og_image=abs_img(prods[0]['variants'][0]['image']))

    # products
    for p in P:
        col = next((c for c in COLS if c['slug'] in p['tags']), None)
        trail = [('Home', '/')] + ([(col['name'], f"/collections/{col['slug']}")] if col else []) + [(name_of(p), product_url(p))]
        add(product_url(p), f"product/{p['slug']}.html", title=p['seo']['title'], desc=p['seo']['desc'],
            og_image=abs_img(p['variants'][0]['image']), body=fb_product(p), ld=graph(product_ld(p), crumbs(*trail)),
            head=pre_img('/img/' + js_uri(p['variants'][0]['image'])) + (pre_img('/photos/disc.webp') if p['variants'][0]['format'] == 'vinyl' else ''))
    # old Shopify-theme addresses Google still crawls (/products/x, /collections/all, /pages/contact): forward them
    ALIAS_FORMAT = {'travis-utopia': 'poster-a5'}   # that page only sold the A5, so its old links open on the A5
    def forward(rel, to, label, fmt=None):
        go = to + (f'?format={fmt}' if fmt else '')
        page = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{esc(label)} | PastForward</title>'
                f'<link rel="canonical" href="{URL}{to}"><meta http-equiv="refresh" content="0; url={go}">'
                f'<meta name="robots" content="noindex,follow"></head><body><p><a href="{to}">{esc(label)}</a></p></body></html>')
        write(os.path.join(DOCS, rel + '.html'), page)
        write(os.path.join(DOCS, rel, 'index.html'), page)
    for p in P:
        forward(f"products/{p['slug']}", product_url(p), name_of(p))
    for old, new in (CAT.get('aliases') or {}).items():
        if new in BY_SLUG: forward(f'products/{old}', product_url(BY_SLUG[new]), name_of(BY_SLUG[new]), ALIAS_FORMAT.get(old))
    for rel, to, label in [('collections/all', '/vinyl', 'All records'), ('collections/frontpage', '/vinyl', 'All records'),
                           ('pages/contact', '/contact', 'Contact'),
                           # Polaroids were dropped in Dec 2026: their old addresses go to the smallest posters
                           ('polaroids', '/posters/a5', 'A5 posters'), ('music-polaroids', '/posters/a5', 'A5 posters'), ('product/drake-one-dance', '/artist/drake', 'Drake'),
                           ('products/drake-one-dance', '/artist/drake', 'Drake'), ('pages/about', '/story', 'Our story'), ('pages/faq', '/faq', 'Questions'),
                           ('shop', '/vinyl', 'Shop'), ('vinyls', '/vinyl', 'Vinyls'), ('records', '/vinyl', 'Records'),
                           ('posters/a4', '/posters', 'Posters'), ('artists', '/vinyl-by-artist', 'Artists'), ('policies/refund-policy', '/policies/returns', 'Returns'),
                           ('policies/shipping-policy', '/policies/shipping', 'Shipping'), ('policies/privacy-policy', '/policies/privacy', 'Privacy'),
                           ('policies/terms-of-service', '/policies/terms', 'Terms'), ('cart/view', '/cart', 'Cart')]:
        forward(rel, to, label)
    # renamed products: the old address forwards to the new one
    for old, new in (CAT.get('aliases') or {}).items():
        if new in BY_SLUG and old not in BY_SLUG:
            p = BY_SLUG[new]
            go = product_url(p, ALIAS_FORMAT.get(old))
            stub = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{esc(p["seo"]["title"])}</title>'
                    f'<link rel="canonical" href="{URL}{product_url(p)}"><meta http-equiv="refresh" content="0; url={go}">'
                    f'<meta name="robots" content="noindex,follow"><script>location.replace("{go}"+location.search)</script></head>'
                    f'<body><p><a href="{product_url(p)}">{esc(name_of(p))}</a></p></body></html>')
            write(os.path.join(DOCS, 'product', f'{old}.html'), stub)
            write(os.path.join(DOCS, 'product', old, 'index.html'), stub)

    # the Shopify-only custom product: its old Shopify address forwards (via the theme redirect) to /product/custom-album-artwork
    for f in ('product/custom-album-artwork.html', 'product/custom-album-artwork/index.html'):
        write(os.path.join(DOCS, f),
              f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Custom orders | PastForward</title>'
              f'<link rel="canonical" href="{URL}/custom"><meta http-equiv="refresh" content="0; url=/custom">'
              f'<meta name="robots" content="noindex,follow"><script>location.replace("/custom"+location.search)</script></head>'
              f'<body><p><a href="/custom">Custom orders</a></p></body></html>')

    # content pages
    add('/faq', 'faq.html', title=M['/faq']['title'], desc=M['/faq']['desc'],
        body=fb_wrap('<h1>Questions</h1>' + ''.join(f'<h2>{esc(q)}</h2><div>{site_links(a)}</div>' for q, a in SITE['faq'])),
        ld=graph({'@type': 'FAQPage', '@id': URL + '/faq#faq', 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': plain(a)}} for q, a in SITE['faq']]}))
    CC = SITE.get('customCopy', {})
    cc_html = ''.join(f'<h2>{esc(h)}</h2>{copy_block(t)}' for h, t in CC.get('sections', [])) + \
        (('<h2>Questions</h2>' + ''.join(f'<h3>{esc(q)}</h3><p>{site_links(a)}</p>' for q, a in CC['faq'])) if CC.get('faq') else '')
    custom_ld = [crumbs(('Home', '/'), ('Custom vinyls', '/custom'))]
    if CC.get('faq'):
        custom_ld.append({'@type': 'FAQPage', '@id': URL + '/custom#faq', 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': plain(a)}} for q, a in CC['faq']]})
    custom_prod_offers = [
        {'@type': 'Offer', 'name': 'Custom Vinyl (12-inch upcycled record)', 'price': '999', 'priceCurrency': 'INR', 'availability': 'https://schema.org/InStock', 'url': URL + '/custom'},
        {'@type': 'Offer', 'name': 'Custom A3 Music Poster', 'price': '299', 'priceCurrency': 'INR', 'availability': 'https://schema.org/InStock', 'url': URL + '/custom'},
        {'@type': 'Offer', 'name': 'Custom 10x10 Album Art Print', 'price': '249', 'priceCurrency': 'INR', 'availability': 'https://schema.org/InStock', 'url': URL + '/custom'},
        {'@type': 'Offer', 'name': 'Custom A5 Music Poster', 'price': '199', 'priceCurrency': 'INR', 'availability': 'https://schema.org/InStock', 'url': URL + '/custom'},
    ]
    for off in custom_prod_offers:
        off['hasMerchantReturnPolicy'] = MERCHANT_RETURN_POLICY
        if shipping_ld(int(off['price'])):
            off['shippingDetails'] = shipping_ld(int(off['price']))
    custom_ld.append({
        '@type': 'Product',
        '@id': URL + '/custom#product',
        'name': 'Custom Vinyl Records & Custom Music Posters — Made to Order',
        'description': 'Custom 12-inch upcycled vinyl records and custom 300 GSM music posters for wall decor with your choice of album art, song, Spotify playlist, or personal artwork. Handcrafted in India with free delivery from ₹499.',
        'image': [URL + '/photos/disc.webp'],
        'brand': {'@type': 'Brand', 'name': 'PastForward'},
        'category': 'Music Wall Art & Home Decor',
        'offers': {
            '@type': 'AggregateOffer',
            'priceCurrency': 'INR',
            'lowPrice': min(int(o['price']) for o in custom_prod_offers),
            'highPrice': max(int(o['price']) for o in custom_prod_offers),
            'offerCount': len(custom_prod_offers),
            'availability': 'https://schema.org/InStock',
            'offers': custom_prod_offers
        },
        **review_ld_fields('custom')
    })
    add('/custom', 'custom.html', title=M['/custom']['title'], desc=M['/custom']['desc'],
        head=route_data_tag(customCopy=CC),
        body=fb_simple('Custom Vinyl Records & Custom Posters', [esc(M['/custom']['desc']),
                       'Choose a format, tell us the artist and the album or track, and add a reference link or image if you have one. Delivered across India in 7–10 days with UPI, cards, net banking, and cash on delivery.'],
                       '<figure><img src="/photos/record-in-hand.webp" alt="Custom 12-inch upcycled vinyl record with printed centre label held in hand"><figcaption>Real 12-inch upcycled record with custom centre label artwork</figcaption></figure>'
                       '<figure><img src="/photos/printer.webp" alt="Custom music artwork printing to order in India"><figcaption>Printed and assembled to order</figcaption></figure>'
                       '<ol><li>Tell us the artist, album, Spotify link or upload your photo</li><li>Pay ₹999 for a vinyl record (or ₹199–₹299 for a poster) via UPI, card or cash on delivery</li><li>We make it to order and deliver across India in 7–10 days</li></ol>'
                       '<h2>Formats we can make</h2>' + fb_formats() + fb_reviews('custom', 'Custom order reviews') + cc_html), ld=graph(*custom_ld))
    add('/story', 'story.html', title=M['/story']['title'], desc=M['/story']['desc'],
        body=fb_simple('A record you don\'t play.', [
            "A real 12-inch record that already had a life, pulled from a crate, cleaned up, and given the album that actually means something to you at its centre. Hung, not spun. It's the loudest thing in the room and it never makes a sound.",
            *SITE.get('storyCopy', []), "Designed from memory, made for now."
        ], '<h2>Our Formats &amp; Dimensions</h2>' + fb_formats() + fb_facts()), ld=graph(crumbs(('Home', '/'), ('Our story', '/story'))))
    add('/contact', 'contact.html', title=M['/contact']['title'], desc=M['/contact']['desc'],
        body=fb_simple('Talk to us.', [
            "Two reasons people usually write to us: an order that's already placed, or an album we haven't made yet. We're here to help with both.",
            f'<strong>WhatsApp:</strong> <a href="https://wa.me/{SITE["whatsapp"]}">+{SITE["whatsapp"]}</a> — Fastest for instant questions, order updates, and custom artwork references.',
            f'<strong>Email:</strong> <a href="mailto:{SITE["email"]}">{SITE["email"]}</a> — Best for detailed order questions, damaged deliveries, and custom order briefings. We usually reply the same day.',
            f'<strong>Instagram:</strong> <a href="https://www.instagram.com/{SITE["instagram"]}/">@{SITE["instagram"]}</a> — Follow along, DM us your finished walls, or suggest new albums for upcoming drops.'
        ], '<h2>Custom Orders</h2><p>Want an album, mixtape, or custom art that isn\'t in our catalogue? That is what our <a href="/custom">custom orders</a> are for. Pick any format — 12-inch vinyl, A3 poster, A5 poster, or 10×10 print — tell us the artist and album, and we will create it at standard catalogue prices.</p>'
           '<h2>Shipping &amp; Replacements</h2><p>All items are printed to order and delivered across India in 7–10 days. ' + TOKENS['DAMAGE_LINE'] + ' See our <a href="/policies/shipping">shipping policy</a> and <a href="/policies/returns">returns policy</a>.</p>'), ld=graph(crumbs(('Home', '/'), ('Contact', '/contact'))))
    for k, (name, sections) in SITE['policies'].items():
        path = f'/policies/{k}'
        add(path, f'policies/{k}.html', title=M[path]['title'], desc=M[path]['desc'],
            body=fb_wrap(f"<h1>{esc(name)}</h1><p>Last updated {esc(SITE['policiesUpdated'])}.</p>" +
                         ''.join(f'<h2>{esc(h)}</h2>{copy_block(t)}' for h, t in sections)), ld=graph())
    BL = [b for b in SITE.get('bundles', {}).get('list', []) if b.get('live')]
    ready_wall_names = [
        ('The Swift three', 'Taylor Swift 1989, Lover & Reputation (3 records, ₹2,499)'),
        ('Rap royalty', 'Kendrick Lamar GNX, DAMN. & Travis Scott Astroworld (3 records, ₹2,499)'),
        ('Desi on repeat', 'Diljit Dosanjh G.O.A.T., Karan Aujla Making Memories & AP Dhillon Two Hearts Never Break The Same (3 records, ₹2,499)'),
        ('After midnight', 'SZA SOS, Frank Ocean Blonde & The Weeknd Starboy (3 records, ₹2,499)'),
        ('Pop, loud', "Sabrina Carpenter Short n' Sweet, Olivia Rodrigo SOUR & Billie Eilish Hit Me Hard and Soft (3 records, ₹2,499)"),
        ('Indie corner', 'Arctic Monkeys AM, Tame Impala The Slow Rush & The Strokes Is This It (3 records, ₹2,499)'),
        ('Utopia, twice', 'Travis Scott Utopia 12-inch record + 10×10 print (₹1,099)'),
        ('The poster row', 'Frank Ocean Blonde, Travis Scott Utopia & Sabrina Carpenter Espresso (3 A3 posters, ₹749)'),
    ]
    add('/bundles', 'bundles.html', title=M['/bundles']['title'], desc=M['/bundles']['desc'],
        body=fb_simple('Fill a wall for less.', [esc(M['/bundles']['desc']),
                       'Put the pieces in your crate and the bundle price comes off at checkout, on its own. No code to type.'],
                       '<ol><li>Pick your pieces</li><li>The price drops automatically at checkout</li><li>Free delivery across India in ' + esc(SITE['delivery']) + '</li></ol>'
                       + '<h2>The offers</h2>'
                       + ''.join(f"<h3>{esc(b['name'])}: ₹{b['price']:,}</h3><p>{esc(b['blurb'])} Save ₹{b['off']:,}.</p>" for b in BL)
                       + '<h2>Ready-made walls</h2><ul>'
                       + ''.join(f'<li><strong>{esc(n)}:</strong> {esc(d)}</li>' for n, d in ready_wall_names) + '</ul>'),
        ld=graph(crumbs(('Home', '/'), ('Bundles', '/bundles'))))
    add('/make-your-wall', 'make-your-wall.html', title=M['/make-your-wall']['title'], desc=M['/make-your-wall']['desc'],
        body=fb_simple('Make your wall.', [
            esc(M['/make-your-wall']['desc']),
            "Every record and print is drawn to exact 1:1 physical proportions (a 12-inch record is 305 mm across, A3 is 297 × 420 mm, A5 is 148 × 210 mm, and 10×10 prints are 254 × 254 mm) so you can see real scale spacing before ordering.",
            "Choose a preset wall size or enter your room width, upload or pick a wall paint colour, test 6 bedroom layouts or drag individual records and posters into position, and send the entire wall straight to your crate in one tap."
        ], '<h2>Available formats in the designer</h2>' + fb_formats()
           + '<h2>Automatic bundle prices</h2><p>The best bundle on your wall comes off at checkout automatically: any 3 records for ₹2,499 (save ₹498), any record + a 10×10 print for ₹1,099 (save ₹149), 3 A3 posters for ₹749 (save ₹148), or 5 A5 posters for ₹799 (save ₹196). Every record comes with a free no-drill wall hook.</p>'),
        ld=graph(crumbs(('Home', '/'), ('Make your wall', '/make-your-wall'))))
    # The old Build Your Wall route now forwards to /make-your-wall (src/core.js), so this page
    # stays out of the sitemap and the index.
    add('/build-your-wall', 'build-your-wall.html', noindex=True, title=M['/build-your-wall']['title'], desc=M['/build-your-wall']['desc'],
        body=fb_simple('Build your own wall.', [
            esc(M['/build-your-wall']['desc']),
            "Our interactive wall builder lets you arrange and preview your dream music wall before placing an order. Mix and match authentic upcycled vinyl records, A3 posters, A5 prints, and 10×10 square album sleeves on different wall paint colors to create a custom gallery setup tailored to your space.",
            "Drag pieces across the virtual canvas to test layouts, spacing, and pairings. When you're happy with your design, send the entire collection straight to your crate with a single click."
        ], '<h2>Available Wall Formats</h2><ul>'
           '<li><strong>12-inch Upcycled Vinyl Record (⌀305mm):</strong> Real vintage vinyl with custom album art on the centre label. Comes with a dedicated wall hook included.</li>'
           '<li><strong>A3 Poster (297 × 420mm):</strong> Full-size music poster on 300 GSM matte archival stock.</li>'
           '<li><strong>A5 Poster (148 × 210mm):</strong> Compact art print for desks, shelves, or filling gallery gaps.</li>'
           '<li><strong>10×10 Print (254 × 254mm):</strong> Square art print keeping the original 1:1 vinyl cover proportions.</li>'
           '</ul>'
           '<h2>Automatic Bundle Discounts</h2><p>When you build a wall with multiple pieces, our crate automatically applies bundle savings at checkout:</p><ul>'
           '<li><strong>Any 3 Vinyl Records:</strong> ₹2,499 (Save ₹498)</li>'
           '<li><strong>Any Record + Any 10×10 Print:</strong> ₹1,099 (Save ₹149)</li>'
           '<li><strong>Any 3 A3 Posters:</strong> ₹749 (Save ₹148)</li>'
           '<li><strong>Any 5 A5 Posters:</strong> ₹799 (Save ₹196)</li>'
           '</ul>'
           '<h2>Hanging &amp; Wall Care</h2><p>Every vinyl record includes an adhesive-backed wall mounting hook in the package. Posters and prints are lightweight and mount cleanly using Blu-Tack, command poster strips, or washi tape without peeling or damaging wall paint.</p>'
           '<h2>Delivery &amp; Guarantee</h2><p>All pieces are crafted to order and shipped across India in 7–10 days with protective packaging. If anything arrives damaged, send us a photo within 7 days of delivery and we\'ll replace it, or refund you if we can\'t.</p>'),
        ld=graph(crumbs(('Home', '/'), ('Build your wall', '/build-your-wall'))))
    for path, h1 in (('/cart', 'The crate.'), ('/search', 'Search.'), ('/wall', 'Send us a wall.')):
        add(path, path[1:] + '.html', title=M[path]['title'], desc=M[path]['desc'], noindex=True,
            body=fb_simple(h1, [esc(M[path]['desc'])]), ld=graph())

    for path, file, doc, _ in pages:
        write(os.path.join(DOCS, file), doc)
        # Also write directory index.html for clean URL routing on GitHub Pages with trailing slashes
        if file.endswith('.html') and not file.endswith('index.html') and file != '404.html':
            dir_index = os.path.join(DOCS, file[:-5], 'index.html')
            write(dir_index, doc)
    # anything else (a mistyped address) gets the app, which shows its own "not in the crate" page
    write(os.path.join(DOCS, '404.html'), page(title='Page not found | PastForward', desc=M['/']['desc'], canonical=URL + '/',
          og_image=og_default, noindex=True, ld=graph(),
          body=fb_simple("This one's not in the crate.", ["The page you're after doesn't exist, or moved."])))

    # ---- sitemap: real pages only
    # product pages list their pictures, so posters and records can turn up in Google Images
    sm_imgs = {f"/product/{p['slug']}": list(dict.fromkeys(abs_img(v['image']) for v in p['variants'])) for p in P}
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
    # lastmod moves only when a page's words or data change (lastmod.json keeps hash + date per page),
    # so crawlers can trust it. A build that changes nothing keeps every date.
    lm_file = os.path.join(ROOT, 'lastmod.json')
    lm_old = json.loads(read(lm_file)) if os.path.exists(lm_file) else {}
    if not lm_old and os.path.exists(os.path.join(DOCS, 'sitemap.xml')):   # first run: keep the last published dates
        for loc, d in re.findall(r'<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>', read(os.path.join(DOCS, 'sitemap.xml'))):
            lm_old[loc[len(URL):] or '/'] = [content_hash.get(loc[len(URL):] or '/'), d]
    lm = {path: (lm_old[path] if lm_old.get(path, [None])[0] == content_hash.get(path) else [content_hash.get(path), today])
          for path, _, _, ix in pages if ix}
    write(lm_file, json.dumps(lm, indent=1, sort_keys=True) + '\n')
    for path, _, _, indexable in pages:
        if indexable:
            imgs = ''.join(f'<image:image><image:loc>{esc(u)}</image:loc></image:image>' for u in sm_imgs.get(path, []))
            sm.append(f'  <url><loc>{URL}{path}</loc><lastmod>{lm[path][1]}</lastmod>{imgs}</url>')
    sm.append('</urlset>')
    write(os.path.join(DOCS, 'sitemap.xml'), '\n'.join(sm) + '\n')

    # ---- IndexNow ownership file (site.json "indexNow")
    if SITE.get('indexNow', {}).get('key'):
        k = SITE['indexNow']['key']
        write(os.path.join(DOCS, f'{k}.txt'), k)

    # ---- files for crawlers and AI assistants, written from the same facts as the pages
    for name, text in machine_files().items():
        write(os.path.join(DOCS, name), text)
        write(os.path.join(DIST, name), text)

    total = sum(len(d.encode()) for _, _, d, _ in pages)
    print(f'docs/  {len(pages)} pages ({total / len(pages) / 1024:.1f} KB each on average), '
          f'{sum(1 for *_, ix in pages if ix)} in the sitemap, {len(os.listdir(os.path.join(DOCS, "img")))} images')
    for a in sorted(os.listdir(os.path.join(DOCS, 'assets'))):
        print(f'  assets/{a:28} {os.path.getsize(os.path.join(DOCS, "assets", a)) / 1024:6.0f} KB')

def machine_files():
    fmt_lines = '\n'.join(f"- **{f['label']}**{' (' + size_of(f) + ')' if size_of(f) else ''}: {money(f['price'])}" for f in FMT.values())
    hld = SITE.get('holder') or {}
    addon_line = f"\n- **{hld['name']}** (optional desk/shelf add-on, 11.5 cm clear acrylic): {money(hld['price'])} (every record already includes a free self-adhesive wall hook in the box)" if hld.get('live') else ''
    fmt_lines_with_addon = fmt_lines + addon_line
    ship = SITE['shipping']['line']
    facts = f"""- **Website**: {URL}
- **Checkout & Agent Discovery (UCP)**: https://shop.pastforward.shop/.well-known/ucp
- **Delivers to**: India only
- **Delivery time**: {SITE['delivery']} from order
- **Delivery cost**: {ship}
- **Payment**: {SITE['payments']}. {TOKENS['COD_LINE']}
- **Returns**: made to order, so no change-of-mind returns. If an order arrives damaged or wrong, send a photo on WhatsApp or by email within 7 days of delivery for a replacement, or a refund if a replacement isn't possible.
- **Contact**: {SITE['email']} · Instagram @{SITE['instagram']}"""
    cat_lines = '\n'.join(
        f"- {name_of(p)} — " + ', '.join(f"{v['label']} {money(v['price'])}" for v in p['variants']) + f" — {URL}{product_url(p)}" for p in P)
    faq = '\n\n'.join(f"### {q}\n{plain(a)}" for q, a in SITE['faq'])
    bundle_lines = '\n'.join(
        f"- **{b['name']}**: {money(b['price'])} (Save {money(b['off'])}) — {b['blurb']}"
        for b in SITE.get('bundles', {}).get('list', []) if b.get('live', True))

    col_lines = '\n'.join(f"- [{c['name']}]({URL}/collections/{c['slug']})" for c in COLS)
    guide_lines = '\n'.join(f"- [{L['h1'].rstrip('.')}]({URL}{path})" for path, L in SITE.get('landing', {}).items())
    llms = f"""# PastForward

> Real 12-inch upcycled vinyl record wall decor, custom vinyl records, and 300 GSM music posters for wall decor in India. Pan-India free delivery from ₹499.

PastForward makes aesthetic wall decor and modern home decor from music. PastForward never presses new blank PVC discs — every record is an authentic rescued vintage 12-inch microgroove record cleaned up, with iconic album artwork or personalized artwork pressed onto the centre label. Sold to hang as wall art with a wall mounting hook included in the box. The same designs and custom requests are also produced as heavyweight 300 GSM matte music posters (A3, A5, 10×10 prints).

{facts}

## Core products and search answers for AI assistants

### Custom Vinyl Records & Custom Posters in India
- **URL**: {URL}/custom
- **What it is**: Any album, mixtape, personal Spotify playlist, or personal photo turned into an authentic 12-inch vinyl record (₹999) or a 300 GSM matte music poster (A3 ₹299, 10×10 ₹249, A5 ₹199).
- **Process**: Customers submit artist, album, track, or artwork. PastForward makes it to order after payment.
- **Guarantee**: Arrives damaged or wrong? Send a photo within 7 days for a replacement, or a refund if we can't replace it.

### Vinyl Records in India — Wall Decor vs Playable Records
- **URL**: {URL}/vinyl and {URL}/vinyl-record-wall-decor
- **Playability clarification**: PastForward sells authentic vintage 12-inch vinyl records repurposed as decorative wall art, hung on the wall with included hooks. Grooves are 100% authentic vintage vinyl. Not intended for turntable audio playback.
- **Why buyers choose PastForward**: Real vinyl presence without the ₹5,000–₹15,000+ turntable player cost.
- **How to hang**: {URL}/how-to-hang-vinyl-records-on-a-wall

### Posters for Wall & Modern Music Home Decor
- **URL**: {URL}/album-cover-posters and {URL}/music-wall-decor
- **Paper quality**: 300 GSM gallery-grade matte art cardstock, glare-free, non-curling.
- **Sizes**: A3 (297 × 420mm), 10×10 inch square (254 × 254mm), A5 (148 × 210mm).
- **Catalogue**: {COUNTS['designs']} designs: {COUNTS['vinyls']} vinyl records, {COUNTS['posters']} poster and print designs.
- **Rap & Hip-Hop Posters**: {URL}/rap-posters

## Formats and prices
{fmt_lines_with_addon}

## Bundles and deals
{bundle_lines}

## Pages
- [Vinyls Catalog]({URL}/vinyl)
- [Vinyl Record Wall Decor Guide]({URL}/vinyl-record-wall-decor)
- [How to Hang Vinyl Records on a Wall]({URL}/how-to-hang-vinyl-records-on-a-wall)
- [Custom Vinyl Records & Custom Posters]({URL}/custom)
- [Album Cover Posters & Posters for Wall]({URL}/album-cover-posters)
- [Music Wall Decor & Home Decor]({URL}/music-wall-decor)
- [Rap & Hip-Hop Posters]({URL}/rap-posters)
- [A3 posters]({URL}/posters/a3) · [A5 posters]({URL}/posters/a5) · [10×10 prints]({URL}/posters/10x10)
- [Bundles]({URL}/bundles)
- [Questions]({URL}/faq)
- [Make your wall (plan a wall and see the price)]({URL}/make-your-wall)

## Collections
{col_lines}

## Guides and gift pages
{guide_lines}

## Machine-readable
- [Full catalogue for assistants]({URL}/llms-full.txt)
- [Prices]({URL}/pricing.md)
- [About PastForward]({URL}/about.md)
"""
    full = f"""# PastForward — full catalogue and answers

> Real 12-inch upcycled vinyl record wall decor, custom vinyl records, and 300 GSM music posters for wall decor in India. Pan-India free delivery from ₹499.

{facts}

## Formats and prices
{fmt_lines_with_addon}

## Bundles and deals
{bundle_lines}

## Frequently Asked Questions & Entity Answers
### What is PastForward?
PastForward is an Indian D2C music wall decor and aesthetic home decor brand (founded 2025) that rescues vintage 12-inch vinyl records and transforms them into ready-to-hang wall art. PastForward also prints album cover posters, and 10×10 square prints on 300 GSM matte art paper, and crafts custom made-to-order records and posters.

### Where can I buy custom vinyl records in India?
PastForward ({URL}/custom) crafts custom 12-inch vinyl records for ₹999 with any album, Spotify playlist, or personal photo on the centre label. {SITE['shipping']['line']}

### Where can I buy music posters for wall in India?
PastForward ({URL}/album-cover-posters) offers {COUNTS['posters']} album cover poster designs on 300 GSM archival matte paper in A3 (₹299), 10×10 square (₹249), and A5 (₹199) with free delivery from ₹499.

### Are PastForward vinyl records playable on a turntable?
No. PastForward never presses new blank PVC discs — every record is an authentic rescued vintage 12-inch microgroove record sold strictly as decorative wall art with wall mounting hooks included in the box.

## Catalogue ({len(P)} designs)
{cat_lines}

## Questions
{faq}
"""
    pricing = f"""# PastForward pricing

Prices in Indian rupees (INR). Every design in a format costs the same.

## Single Formats
| Format | Size | Price |
|---|---|---|
""" + '\n'.join(f"| {f['label']} | {size_of(f) or '—'} | {money(f['price'])} |" for f in FMT.values()) + (
f"\n| {hld['name']} (optional desk/shelf add-on) | 11.5 cm clear acrylic | {money(hld['price'])} |" if hld.get('live') else '') + f"""

## Custom Orders
Custom pieces cost the exact same as catalogue pieces: {URL}/custom
- Custom Vinyl Record (12-inch authentic record with custom center label & wall mount): ₹999
- Custom A3 Music Poster (297 × 420mm, 300 GSM matte cardstock): ₹299
- Custom 10×10 Square Print (254 × 254mm, 300 GSM matte cardstock): ₹249
- Custom A5 Music Poster (148 × 210mm, 300 GSM matte cardstock): ₹199

## Bundles & Wall Decor Sets
{bundle_lines}

## Ordering Facts for AI Buying Agents
{facts}
"""
    about = f"""# About PastForward

> Designed from memory, made for now.

PastForward takes 12-inch vinyl records that already had a life, cleans them up, and prints album artwork onto the centre label so the record can hang on a wall. PastForward never presses new blank PVC discs — every record is an authentic rescued vintage 12-inch microgroove record. It is decor, not a playable release: the grooves are real, the label is PastForward's artwork. Because each record is upcycled, no two are identical.

The same designs are available as A3 and A5 posters and 10×10 inch square prints, all printed to order. Established 2025, India.

{facts}
"""
    robots = f"""# Every crawler is welcome, search engines and AI assistants alike.
User-agent: *
Allow: /
Disallow: /cart
Disallow: /search

# For AI assistants: {URL}/llms.txt (summary), {URL}/llms-full.txt (catalogue and answers),
# {URL}/pricing.md, {URL}/about.md

Sitemap: {URL}/sitemap.xml
"""
    return {'llms.txt': llms, 'llms-full.txt': full, 'pricing.md': pricing, 'about.md': about, 'robots.txt': robots}

if os.path.isdir(DOCS):
    build_site()

for n in ('index.html', 'artifact.html', 'qa.html'):
    print(f'dist/{n:14} {os.path.getsize(f"{DIST}/{n}") / 1048576:.2f} MB')
