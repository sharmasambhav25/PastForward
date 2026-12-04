/**
 * PastForward: Shopify orders -> "Orders" tab, automatically.
 *
 * Paste this into the sheet: Extensions -> Apps Script -> replace Code.gs -> Save.
 * Then: Project Settings (gear) -> Script properties -> add
 *   SHOPIFY_CLIENT_ID      (from the Dev Dashboard app)
 *   SHOPIFY_CLIENT_SECRET  (from the Dev Dashboard app)
 * Then run `setup` once from the toolbar and approve the Google permissions.
 *
 * Every 10 minutes it checks the last 14 days of Shopify orders and adds any order
 * number that isn't in column B yet. It only writes columns A-J, Q and R-X, so the
 * auto formulas in K and P and your cost columns L-O are left alone.
 * If an order is cancelled or refunded in Shopify while the sheet still says
 * "... to ship", it updates the status. It never touches rows you've moved on
 * (Shipped, Delivered, RTO, etc.).
 */

const SHOP = '6gzxdq-ae.myshopify.com';
const API_VERSION = '2026-10';
const SHEET_NAME = 'Orders';
const LOOKBACK_DAYS = 14;

function setup() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'syncOrders')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncOrders').timeBased().everyMinutes(10).create();
  syncOrders();
}

function syncOrders() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
    const orders = fetchRecentOrders_();

    // Existing order numbers and where they sit. Column B is the source of truth;
    // getLastRow() is useless here because the ARRAYFORMULAs fill K and P to the bottom.
    const colB = sheet.getRange(2, 2, sheet.getMaxRows() - 1, 1).getValues();
    const rowOf = {};
    let lastUsed = 1;
    colB.forEach((r, i) => {
      const v = String(r[0]).trim();
      if (v) { rowOf[v] = i + 2; lastUsed = i + 2; }
    });

    let next = lastUsed + 1;
    orders
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .forEach(o => {
        if (rowOf[o.name]) { updateStatus_(sheet, rowOf[o.name], o); return; }
        writeOrder_(sheet, next, o);
        rowOf[o.name] = next;
        next++;
      });
  } finally {
    lock.releaseLock();
  }
}

function writeOrder_(sheet, row, o) {
  const items = o.lineItems.nodes;
  const titles = [...new Set(items.map(li => li.title))].join(', ');
  const formats = [...new Set(items.map(li => li.variantTitle || '—'))].join(' + ');
  const qty = items.reduce((s, li) => s + li.quantity, 0);
  const total = Number(o.currentTotalPriceSet.shopMoney.amount);
  const discount = Number(o.currentTotalDiscountsSet.shopMoney.amount);
  const cod = o.paymentGatewayNames.some(g => /cash on delivery|\bcod\b/i.test(g));
  const date = Utilities.formatDate(new Date(o.createdAt), 'Asia/Kolkata', 'd MMM yyyy');

  sheet.getRange(row, 1, 1, 10).setValues([[
    date, o.name, 'Website', titles, formats, qty, total, discount,
    cod ? 'COD' : 'Prepaid', statusFor_(o, cod),
  ]]);
  sheet.getRange(row, 17).setValue('Added automatically from Shopify');

  const a = o.shippingAddress || o.billingAddress || {};
  const phone = a.phone || o.phone || '';
  sheet.getRange(row, 19, 1, 1).setNumberFormat('@');   // phone as text
  sheet.getRange(row, 24, 1, 1).setNumberFormat('@');   // pincode as text
  sheet.getRange(row, 18, 1, 7).setValues([[
    a.name || (o.customer && o.customer.displayName) || '',
    phone,
    o.email || '',
    [a.address1, a.address2].filter(Boolean).join(', '),
    a.city || '',
    a.province || '',
    a.zip || '',
  ]]);
}

function statusFor_(o, cod) {
  if (o.displayFinancialStatus === 'REFUNDED') return 'Refunded';
  if (o.cancelledAt) return 'Cancelled';
  return cod ? 'COD · to ship' : 'Paid · to ship';
}

function updateStatus_(sheet, row, o) {
  const cell = sheet.getRange(row, 10);
  const current = String(cell.getValue());
  if (!/to ship/.test(current)) return;
  const s = statusFor_(o, /COD/.test(current));
  if (s === 'Refunded' || s === 'Cancelled') cell.setValue(s);
}

function fetchRecentOrders_() {
  const since = new Date(Date.now() - LOOKBACK_DAYS * 864e5).toISOString();
  const query = `query($q: String!, $after: String) {
    orders(first: 50, after: $after, sortKey: CREATED_AT, reverse: true, query: $q) {
      pageInfo { hasNextPage endCursor }
      nodes {
        name createdAt cancelledAt displayFinancialStatus paymentGatewayNames email phone
        currentTotalPriceSet { shopMoney { amount } }
        currentTotalDiscountsSet { shopMoney { amount } }
        lineItems(first: 50) { nodes { title variantTitle quantity } }
        customer { displayName }
        shippingAddress { name phone address1 address2 city province zip }
        billingAddress { name phone address1 address2 city province zip }
      }
    }
  }`;
  const out = [];
  let after = null;
  do {
    const data = shopifyGraphql_(query, { q: `created_at:>='${since}'`, after });
    out.push(...data.orders.nodes);
    after = data.orders.pageInfo.hasNextPage ? data.orders.pageInfo.endCursor : null;
  } while (after);
  return out;
}

function shopifyGraphql_(query, variables) {
  const res = UrlFetchApp.fetch(`https://${SHOP}/admin/api/${API_VERSION}/graphql.json`, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'X-Shopify-Access-Token': accessToken_() },
    payload: JSON.stringify({ query, variables }),
    muteHttpExceptions: true,
  });
  const body = JSON.parse(res.getContentText());
  if (res.getResponseCode() !== 200 || body.errors) {
    throw new Error('Shopify error ' + res.getResponseCode() + ': ' + JSON.stringify(body.errors || body));
  }
  return body.data;
}

// Client credentials grant: tokens last 24h. Apps Script's cache holds at most 6h,
// so we fetch a fresh token roughly every 6 hours.
function accessToken_() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get('shopify_token');
  if (cached) return cached;
  const props = PropertiesService.getScriptProperties();
  const res = UrlFetchApp.fetch(`https://${SHOP}/admin/oauth/access_token`, {
    method: 'post',
    payload: {
      grant_type: 'client_credentials',
      client_id: props.getProperty('SHOPIFY_CLIENT_ID'),
      client_secret: props.getProperty('SHOPIFY_CLIENT_SECRET'),
    },
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    throw new Error('Could not get a Shopify token: ' + res.getContentText());
  }
  const token = JSON.parse(res.getContentText()).access_token;
  cache.put('shopify_token', token, 21600);
  return token;
}
