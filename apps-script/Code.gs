/**
 * Seentrads orders web app. Paste into Extensions > Apps Script in your Google Sheet,
 * change SECRET, then Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * The sheet needs three tabs: "Products", "Orders" and "Visits" (see data/*.csv for the headers).
 */
const SECRET = 'CHANGE-ME-TO-A-LONG-RANDOM-STRING';
const ORDERS = 'Orders';
const VISITS = 'Visits';

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
const digits_ = (s) => String(s || '').replace(/\D/g, '');
const clean_ = (s, n) => String(s || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, n);

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'bad json' }); }
  if (b.secret !== SECRET) return out_({ ok: false, error: 'auth' });
  if (b.action === 'book_visit') return bookVisit_(b);
  if (b.action !== 'save_order') return out_({ ok: false, error: 'unknown action' });
  const items = clean_(b.items, 500), phone = digits_(b.phone);
  if (!items || phone.length < 7) return out_({ ok: false, error: 'items and phone are required' });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(ORDERS);
    const day = Utilities.formatDate(new Date(), 'Africa/Lagos', 'yyMMdd');
    let id, taken = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues().flat();
    do { id = 'ST-ORD-' + day + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(); } while (taken.indexOf(id) >= 0);
    sh.appendRow([id, new Date(), clean_(b.source, 20), clean_(b.name, 80), "'" + phone, clean_(b.city, 80), items, clean_(b.notes, 300), 'New']);
    return out_({ ok: true, order_id: id });
  } finally { lock.releaseLock(); }
}

function bookVisit_(b) {
  const when = clean_(b.when, 120), phone = digits_(b.phone);
  if (!when || phone.length < 7) return out_({ ok: false, error: 'when and phone are required' });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(VISITS);
    const day = Utilities.formatDate(new Date(), 'Africa/Lagos', 'yyMMdd');
    const id = 'ST-VIS-' + day + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    sh.appendRow([id, new Date(), clean_(b.source, 20), clean_(b.name, 80), "'" + phone, when, clean_(b.items, 200), clean_(b.notes, 300), 'New']);
    return out_({ ok: true, visit_id: id });
  } finally { lock.releaseLock(); }
}

function doGet(e) {
  const p = e.parameter || {};
  if (p.key !== SECRET) return out_({ ok: false, error: 'auth' });
  const sh = SpreadsheetApp.getActive().getSheetByName(ORDERS);
  const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues() : [];
  const shape = (r) => ({ id: r[0], time: r[1] instanceof Date ? r[1].toISOString() : String(r[1]), source: r[2], name: r[3], city: r[5], items: r[6], status: r[8] || 'New' });
  if (p.action === 'order') {                       // one order by id (used by the order summary page)
    const r = rows.find((x) => x[0] === p.id);
    return out_(r ? { ok: true, order: shape(r) } : { ok: false, error: 'not found' });
  }
  if (p.action === 'status') {                      // orders for a phone, newest first; optional id must match too
    const ph = digits_(p.phone);
    if (ph.length < 7) return out_({ ok: false, error: 'phone required' });
    let mine = rows.filter((x) => digits_(x[4]) === ph && (!p.id || x[0] === p.id)).reverse().slice(0, 3);
    return out_({ ok: true, orders: mine.map(shape) });
  }
  return out_({ ok: false, error: 'unknown action' });
}
