// Product list = built-in catalogue (api/_knowledge.js) + prices/status from the Google Sheet "Products" tab.
// The sheet is published as CSV (File > Share > Publish to web > Products > CSV) and its URL is PRODUCTS_CSV_URL.
const { PRODUCTS, PRICE, SITE } = require('./_knowledge.js');

let cache = { at: 0, list: null };
const TTL = 5 * 60 * 1000;

function parseCsv(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

function merge(base, csv) {
  const rows = parseCsv(csv);
  const head = rows.shift().map((h) => h.trim().toLowerCase());
  const col = (name) => head.findIndex((h) => h.startsWith(name));
  const [iTag, iDesc, iPrice, iStatus] = [col('tag'), col('description'), col('price'), col('status')];
  const byTag = {};
  rows.forEach((r) => { if (r[iTag]) byTag[r[iTag].trim().toUpperCase()] = r; });
  return base.map((p) => {
    const r = byTag[p.tag] || [];
    const price = ((r[iPrice] || '') + '').replace(/[^\d,.]/g, '').trim();
    const status = ((r[iStatus] || '') + '').trim().toLowerCase();
    return {
      ...p,
      description: (r[iDesc] || '').trim() || p.description,
      price: price || PRICE[p.tag] || '',
      soldOut: /sold|out of stock|unavailable/.test(status),
    };
  });
}

async function loadCatalog() {
  if (cache.list && Date.now() - cache.at < TTL) return cache.list;
  const fallback = () => PRODUCTS.map((p) => ({ ...p, price: PRICE[p.tag] || '', soldOut: false }));
  const url = process.env.PRODUCTS_CSV_URL;
  if (!url) return (cache = { at: Date.now(), list: fallback() }).list;
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch(url, { signal: ctl.signal }); clearTimeout(t);
    if (!r.ok) throw new Error('sheet ' + r.status);
    cache = { at: Date.now(), list: merge(PRODUCTS, await r.text()) };
  } catch (e) {
    console.error('catalogue sheet unavailable, using last good copy', e.message);
    cache = { at: cache.list ? Date.now() - TTL + 60000 : Date.now() - TTL + 30000, list: cache.list || fallback() };
  }
  return cache.list;
}

function catalogLines(list) {
  return list.map((p) => {
    const price = p.price ? `N${p.price}` : 'price confirmed by the team';
    const sizes = p.sizes.length ? `; sizes ${p.sizes.join(', ')}` : '';
    return `- ${p.tag}: ${p.type}. ${p.description}${sizes}; ${p.soldOut ? 'SOLD OUT' : price}; ${SITE}/p/${p.id}/`;
  }).join('\n');
}

module.exports = { loadCatalog, catalogLines, parseCsv, merge, _reset: () => { cache = { at: 0, list: null }; } };
