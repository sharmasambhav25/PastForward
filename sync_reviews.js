// sync_reviews.js
// Syncs Shopify product IDs (from shop.pastforward.shop/products.json) into shopify_products.json
// and syncs published Judge.me reviews (via REST API or exported CSV) into src/reviews.json.
// Zero external dependencies (Node 18+).

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const CATALOGUE_PATH = path.join(ROOT, 'catalogue.json');
const VARIANTS_PATH = path.join(ROOT, 'shopify_variants.json');
const SITE_PATH = path.join(ROOT, 'src', 'site.json');
const PRODUCTS_OUT = path.join(ROOT, 'shopify_products.json');
const REVIEWS_OUT = path.join(ROOT, 'src', 'reviews.json');
const ENV_PATH = path.join(ROOT, '.env');

function loadEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

function parseArgs(argv) {
  const opts = { productsOnly: false, noShopify: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--products-only') opts.productsOnly = true;
    else if (a === '--no-shopify') opts.noShopify = true;
    else if (a.startsWith('--csv=')) opts.csv = a.slice(6);
    else if (a === '--csv' && argv[i + 1]) opts.csv = argv[++i];
    else if (a.startsWith('--api-json=')) opts.apiJson = a.slice(11);
    else if (a === '--api-json' && argv[i + 1]) opts.apiJson = argv[++i];
    else if (a.startsWith('--products-json=')) opts.productsJson = a.slice(16);
    else if (a === '--products-json' && argv[i + 1]) opts.productsJson = argv[++i];
    else if (a.startsWith('--token=')) opts.token = a.slice(8);
    else if (a === '--token' && argv[i + 1]) opts.token = argv[++i];
    else if (a.startsWith('--shop=')) opts.shop = a.slice(7);
    else if (a === '--shop' && argv[i + 1]) opts.shop = argv[++i];
    else if (!a.startsWith('-') && !opts.csv) opts.csv = a;
  }
  return opts;
}

function printHelp() {
  console.log(`
PastForward Judge.me & Shopify Product Sync
===========================================
Usage:
  node sync_reviews.js                        Sync Shopify product IDs + Judge.me API reviews (needs JUDGEME_API_TOKEN)
  node sync_reviews.js --products-only        Sync only Shopify product IDs into shopify_products.json
  node sync_reviews.js path/to/reviews.csv    Sync Shopify product IDs + parse a Judge.me exported CSV

Environment (.env or shell):
  JUDGEME_API_TOKEN     Private API token from Judge.me Admin -> Settings -> Integrations -> Developers
  JUDGEME_SHOP_DOMAIN   Optional override (defaults to site.json reviews.shopDomain, e.g. 6gzxdq-ae.myshopify.com)

Outputs:
  shopify_products.json  Maps catalogue slugs <-> Shopify product IDs & handles
  src/reviews.json       Sanitized public reviews & ratings used by build.py
`);
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  if (rows.length < 2) return [];
  const headers = rows[0].map(h => h.replace(/^\uFEFF/, '').trim());
  return rows.slice(1).map(cols => {
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = (cols[idx] || '').trim(); });
    return obj;
  });
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, { headers: { Accept: 'application/json', ...headers } });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} from ${url}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

async function fetchAllShopifyProducts(storeDomain) {
  const all = [];
  for (let page = 1; page <= 20; page++) {
    const url = `https://${storeDomain}/products.json?limit=250&page=${page}`;
    const data = await fetchJson(url, { 'User-Agent': 'PastForwardSync/1.0' });
    const batch = Array.isArray(data.products) ? data.products : [];
    if (!batch.length) break;
    all.push(...batch);
    if (batch.length < 250) break;
  }
  return all;
}

function buildProductMap(shopifyProducts, catalogue, variantsMap) {
  const skuToProduct = new Map();
  const vidToProduct = new Map();
  const handleToProduct = new Map();

  for (const sp of shopifyProducts) {
    if (!sp || !sp.id) continue;
    const pid = String(sp.id);
    if (sp.handle) handleToProduct.set(sp.handle, pid);
    for (const v of sp.variants || []) {
      if (v.sku) skuToProduct.set(String(v.sku).trim(), pid);
      if (v.id) vidToProduct.set(String(v.id), pid);
    }
  }

  const bySlug = {};
  const byProductId = {};
  const byHandle = {};

  const attach = (slug, pid, handle) => {
    if (!pid) return;
    const pidStr = String(pid);
    bySlug[slug] = bySlug[slug] || [];
    if (!bySlug[slug].includes(pidStr)) bySlug[slug].push(pidStr);
    if (!byProductId[pidStr]) byProductId[pidStr] = slug;
    if (handle) byHandle[handle] = slug;
  };

  for (const cp of catalogue.products || []) {
    for (const v of cp.variants || []) {
      const sku = String(v.sku || '').trim();
      const vid = variantsMap[sku] ? String(variantsMap[sku]) : '';
      const pid = skuToProduct.get(sku) || (vid ? vidToProduct.get(vid) : null);
      if (pid) attach(cp.slug, pid);
    }
    if (!bySlug[cp.slug] && handleToProduct.has(cp.slug)) {
      attach(cp.slug, handleToProduct.get(cp.slug), cp.slug);
    }
    byHandle[cp.slug] = cp.slug;
    const spMatch = shopifyProducts.find(sp => bySlug[cp.slug] && bySlug[cp.slug].includes(String(sp.id)));
    if (spMatch && spMatch.handle) byHandle[spMatch.handle] = cp.slug;
  }

  // Handle legacy/merged Shopify handles explicitly (e.g. travis-utopia -> travis-scott-utopia)
  for (const [oldSlug, newSlug] of Object.entries(catalogue.aliases || {})) {
    byHandle[oldSlug] = newSlug;
    if (handleToProduct.has(oldSlug)) {
      attach(newSlug, handleToProduct.get(oldSlug), oldSlug);
    }
  }

  // Custom album artwork product in Shopify -> /custom route
  const customPid = handleToProduct.get('custom-album-artwork')
    || skuToProduct.get('PF-CUSTOM-VINYL')
    || skuToProduct.get('PF-CUSTOM-POSTER-A3')
    || skuToProduct.get('PF-CUSTOM-PRINT-10')
    || skuToProduct.get('PF-CUSTOM-POSTER-A5');
  if (customPid) attach('custom', customPid, 'custom-album-artwork');

  // Optional vinyl stand add-on
  const holderPid = skuToProduct.get('PF-VINYL-HOLDER') || handleToProduct.get('vinyl-holder');
  if (holderPid) attach('vinyl-holder', holderPid, 'vinyl-holder');

  // Ensure every matched Shopify product handle maps to its slug
  for (const sp of shopifyProducts) {
    const pidStr = String(sp.id);
    if (byProductId[pidStr] && sp.handle && !byHandle[sp.handle]) {
      byHandle[sp.handle] = byProductId[pidStr];
    }
  }

  return {
    syncedAt: new Date().toISOString(),
    bySlug,
    byProductId,
    byHandle
  };
}

function cleanHttpsUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('//')) return 'https:' + s;
  if (/^https:\/\//i.test(s)) return s;
  if (/^http:\/\//i.test(s)) return 'https://' + s.slice(7);
  return '';
}

function normalizeDate(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

function isPublishedApiReview(r) {
  if (!r || typeof r !== 'object') return false;
  if (r.hidden === true) return false;
  if (r.published === false) return false;
  const curated = String(r.curated || '').toLowerCase();
  if (curated && curated !== 'ok') return false;
  return true;
}

function isPublishedCsvRow(r) {
  const status = String(r.curated || r.status || r.state || 'ok').trim().toLowerCase();
  if (['hidden', 'spam', 'archived', 'rejected', 'not-yet', 'pending', 'unpublished'].includes(status)) return false;
  if (status && !['ok', 'published', 'approved', 'true', '1'].includes(status)) return false;
  return true;
}

function mapSlugForReview(rawPid, rawHandle, productMap, catalogueBySlug) {
  const pid = rawPid && String(rawPid).trim() && String(rawPid).trim() !== '0' ? String(rawPid).trim() : '';
  const handle = String(rawHandle || '').trim();
  if (pid && productMap.byProductId[pid]) return productMap.byProductId[pid];
  if (handle && productMap.byHandle[handle]) return productMap.byHandle[handle];
  if (handle && catalogueBySlug[handle]) return handle;
  return null;
}

function sanitizeReview(raw, productMap, catalogueBySlug, isCsv = false) {
  if (isCsv ? !isPublishedCsvRow(raw) : !isPublishedApiReview(raw)) return null;

  const ratingNum = Number(raw.rating);
  if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) return null;
  const rating = Math.round(ratingNum);

  const title = String(raw.title || '').replace(/\s+/g, ' ').trim();
  const body = String(raw.body || '').replace(/\r\n/g, '\n').trim();

  let photos = [];
  if (isCsv) {
    const rawPics = String(raw.picture_urls || raw.images || raw.pictures || '');
    photos = rawPics
      .split(/[\s,|]+/)
      .map(cleanHttpsUrl)
      .filter(Boolean)
      .map(u => ({ thumb: u, url: u }));
  } else if (Array.isArray(raw.pictures)) {
    photos = raw.pictures
      .filter(p => p && !p.hidden && p.urls)
      .map(p => {
        const thumb = cleanHttpsUrl(p.urls.compact || p.urls.small || p.urls.huge || p.urls.original);
        const url = cleanHttpsUrl(p.urls.huge || p.urls.original || p.urls.compact || p.urls.small);
        return thumb && url ? { thumb, url } : null;
      })
      .filter(Boolean);
  }

  if (!body && !title && !photos.length) return null;

  const slug = mapSlugForReview(
    isCsv ? (raw.product_id || raw.product_external_id) : raw.product_external_id,
    raw.product_handle,
    productMap,
    catalogueBySlug
  );

  const rawVerified = String(raw.verified || '').toLowerCase();
  const verified = ['buyer', 'verified-buyer', 'verified-purchase', 'confirmed-buyer', 'true', 'yes', '1'].includes(rawVerified);

  const reviewerObj = raw.reviewer && typeof raw.reviewer === 'object' ? raw.reviewer : {};
  const authorRaw = isCsv
    ? (raw.author || raw.reviewer_name || raw.name || '')
    : (reviewerObj.name || raw.author || '');
  const author = String(authorRaw).replace(/\s+/g, ' ').trim() || 'Verified buyer';

  const prodMeta = slug && catalogueBySlug[slug];
  const productTitle = slug === 'custom'
    ? 'Custom Vinyl & Poster'
    : prodMeta
      ? (prodMeta.album && prodMeta.album !== '[CONFIRM]' ? `${prodMeta.album} — ${prodMeta.artist}` : prodMeta.artist)
      : String(raw.product_title || '').trim();

  const out = {
    id: String(raw.id || `${slug || 'store'}-${normalizeDate(raw.created_at || raw.review_date) || '0'}-${author.slice(0, 12)}`),
    scope: slug ? 'product' : 'store',
    rating,
    author,
    verified,
    date: normalizeDate(raw.created_at || raw.review_date),
    title,
    body
  };
  if (slug) out.slug = slug;
  if (productTitle && slug) out.productTitle = productTitle;
  if (photos.length) out.photos = photos;
  return out;
}

function summarizeReviews(reviews, shopDomain) {
  const sorted = [...reviews].sort((a, b) => {
    const pDiff = (b.photos ? b.photos.length : 0) - (a.photos ? a.photos.length : 0);
    if (pDiff !== 0) return pDiff;
    return String(b.date || '').localeCompare(String(a.date || ''));
  });

  const avg = list => list.length
    ? Math.round((list.reduce((s, r) => s + r.rating, 0) / list.length) * 10) / 10
    : 0;

  const bySlug = {};
  for (const r of sorted) {
    if (!r.slug) continue;
    if (!bySlug[r.slug]) bySlug[r.slug] = { count: 0, rating: 0, reviews: [] };
    bySlug[r.slug].reviews.push(r);
  }
  for (const bucket of Object.values(bySlug)) {
    bucket.count = bucket.reviews.length;
    bucket.rating = avg(bucket.reviews);
  }

  return {
    syncedAt: new Date().toISOString(),
    shopDomain,
    store: {
      count: sorted.length,
      rating: avg(sorted)
    },
    bySlug,
    reviews: sorted
  };
}

async function fetchJudgeMeReviews(apiToken, shopDomain) {
  const all = [];
  for (let page = 1; page <= 50; page++) {
    const url = `https://api.judge.me/api/v1/reviews?shop_domain=${encodeURIComponent(shopDomain)}&per_page=100&page=${page}`;
    const data = await fetchJson(url, { 'X-Api-Token': apiToken });
    const batch = Array.isArray(data.reviews) ? data.reviews : [];
    if (!batch.length) break;
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const envFile = loadEnvFile(ENV_PATH);
  const env = { ...envFile, ...process.env };
  const site = JSON.parse(fs.readFileSync(SITE_PATH, 'utf8'));
  const catalogue = JSON.parse(fs.readFileSync(CATALOGUE_PATH, 'utf8'));
  const variantsMap = JSON.parse(fs.readFileSync(VARIANTS_PATH, 'utf8'));
  const catalogueBySlug = Object.fromEntries((catalogue.products || []).map(p => [p.slug, p]));

  const storeDomain = (site.tracking && site.tracking.shopifyDomain) || site.shopDomain || 'shop.pastforward.shop';
  const shopDomain = opts.shop || env.JUDGEME_SHOP_DOMAIN || (site.reviews && site.reviews.shopDomain) || (site.tracking && site.tracking.shopifyMyshopifyDomain) || '6gzxdq-ae.myshopify.com';
  const apiToken = opts.token || env.JUDGEME_API_TOKEN || '';

  // 1. Sync Shopify product IDs
  let productMap;
  if (opts.productsJson) {
    const rawProds = JSON.parse(fs.readFileSync(opts.productsJson, 'utf8'));
    const list = Array.isArray(rawProds) ? rawProds : (rawProds.products || []);
    productMap = buildProductMap(list, catalogue, variantsMap);
    fs.writeFileSync(PRODUCTS_OUT, JSON.stringify(productMap, null, 2) + '\n', 'utf8');
    console.log(`Synced ${Object.keys(productMap.byProductId).length} Shopify product IDs from ${opts.productsJson} -> shopify_products.json`);
  } else if (opts.noShopify && fs.existsSync(PRODUCTS_OUT)) {
    productMap = JSON.parse(fs.readFileSync(PRODUCTS_OUT, 'utf8'));
    console.log(`Using cached shopify_products.json (${Object.keys(productMap.byProductId || {}).length} product IDs)`);
  } else {
    try {
      const shopifyProducts = await fetchAllShopifyProducts(storeDomain);
      productMap = buildProductMap(shopifyProducts, catalogue, variantsMap);
      fs.writeFileSync(PRODUCTS_OUT, JSON.stringify(productMap, null, 2) + '\n', 'utf8');
      console.log(`Synced ${Object.keys(productMap.byProductId).length} Shopify product IDs across ${Object.keys(productMap.bySlug).length} slugs -> shopify_products.json`);
    } catch (err) {
      if (fs.existsSync(PRODUCTS_OUT)) {
        productMap = JSON.parse(fs.readFileSync(PRODUCTS_OUT, 'utf8'));
        console.warn(`Warning: could not fetch ${storeDomain}/products.json (${err.message}); using existing shopify_products.json`);
      } else {
        throw err;
      }
    }
  }

  if (opts.productsOnly) return;

  // 2. Sync reviews (CSV, API JSON file, or Judge.me REST API)
  const csvDefault = path.join(ROOT, 'judgeme_reviews.csv');
  const csvPath = opts.csv || (!apiToken && !opts.apiJson && fs.existsSync(csvDefault) ? csvDefault : '');

  if (opts.apiJson) {
    const raw = JSON.parse(fs.readFileSync(opts.apiJson, 'utf8'));
    const list = Array.isArray(raw) ? raw : (raw.reviews || []);
    const clean = list.map(r => sanitizeReview(r, productMap, catalogueBySlug, false)).filter(Boolean);
    const out = summarizeReviews(clean, shopDomain);
    fs.writeFileSync(REVIEWS_OUT, JSON.stringify(out, null, 2) + '\n', 'utf8');
    console.log(`Synced ${out.store.count} reviews (${Object.keys(out.bySlug).length} products) from ${opts.apiJson} -> src/reviews.json`);
    return;
  }

  if (csvPath) {
    const rows = parseCSV(fs.readFileSync(csvPath, 'utf8'));
    const clean = rows.map(r => sanitizeReview(r, productMap, catalogueBySlug, true)).filter(Boolean);
    const out = summarizeReviews(clean, shopDomain);
    fs.writeFileSync(REVIEWS_OUT, JSON.stringify(out, null, 2) + '\n', 'utf8');
    console.log(`Synced ${out.store.count} reviews (${Object.keys(out.bySlug).length} products) from ${csvPath} -> src/reviews.json`);
    return;
  }

  if (apiToken) {
    const rawReviews = await fetchJudgeMeReviews(apiToken, shopDomain);
    const clean = rawReviews.map(r => sanitizeReview(r, productMap, catalogueBySlug, false)).filter(Boolean);
    const out = summarizeReviews(clean, shopDomain);
    fs.writeFileSync(REVIEWS_OUT, JSON.stringify(out, null, 2) + '\n', 'utf8');
    console.log(`Synced ${out.store.count} Judge.me reviews (${Object.keys(out.bySlug).length} products, avg ${out.store.rating}/5) -> src/reviews.json`);
    return;
  }

  if (!fs.existsSync(REVIEWS_OUT)) {
    const empty = {
      syncedAt: null,
      shopDomain,
      store: { count: 0, rating: 0 },
      bySlug: {},
      reviews: []
    };
    fs.writeFileSync(REVIEWS_OUT, JSON.stringify(empty, null, 2) + '\n', 'utf8');
    console.log('No JUDGEME_API_TOKEN or CSV provided — initialized empty src/reviews.json (0 reviews).');
  } else {
    console.log('No JUDGEME_API_TOKEN or CSV provided — kept existing src/reviews.json untouched.');
  }
}

main().catch(err => {
  console.error('sync_reviews.js failed:', err.message);
  process.exit(1);
});
