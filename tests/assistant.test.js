const test = require('node:test');
const assert = require('node:assert');

process.env.ANTHROPIC_API_KEY = 'sk-test';
process.env.ORDERS_WEBHOOK_URL = 'https://script.example/exec';
process.env.ORDERS_KEY = 'orders-key';
process.env.PRODUCTS_CSV_URL = 'https://sheet.example/products.csv';

const catalog = require('../api/_catalog.js');
const brain = require('../api/_brain.js');
const chat = require('../api/chat.js');
const products = require('../api/products.js');
const order = require('../api/order.js');

const CSV = 'Tag,Type,Description,Sizes,Price (NGN),Status\r\nST-CAP-001,Hulla Cap,"Navy, tan cap",22.5 23,"12,500",\r\nST-JAL-006,Jalabiya,,,"45,000",Sold out\r\nST-JAL-001,Jalabiya,,,"30,000",\r\n';
function res() { const r = { code: 0, body: null, headers: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.send = (b) => { r.body = b; return r; }; r.setHeader = (k, v) => { r.headers[k] = v; }; return r; }

// fake network: sheet csv, Apps Script, Claude (scripted)
function net(claudeSteps) {
  const log = []; let step = 0;
  global.fetch = async (url, opts = {}) => {
    const u = String(url); log.push({ u, opts });
    if (u.includes('sheet.example')) return { ok: true, text: async () => CSV };
    if (u.includes('script.example')) {
      if (opts.method === 'POST') return { ok: true, json: async () => ({ ok: true, order_id: 'ST-ORD-251221-AB12' }) };
      if (u.includes('action=order')) return { ok: true, json: async () => ({ ok: true, order: { id: 'ST-ORD-251221-AB12', time: '2026-12-21T09:00:00Z', name: '<b>Aisha</b> Bello', city: 'Kaduna', items: 'ST-CAP-001 x2 (size 23)', status: 'New' } }) };
      return { ok: true, json: async () => ({ ok: true, orders: [{ id: 'ST-ORD-251221-AB12', status: 'Confirmed', items: 'ST-CAP-001 x2', time: 'x' }] }) };
    }
    if (u.includes('anthropic.com')) { const body = JSON.parse(opts.body); log[log.length - 1].body = body; return { ok: true, json: async () => claudeSteps[Math.min(step++, claudeSteps.length - 1)] }; }
    throw new Error('unexpected ' + u);
  };
  return log;
}
const text = (t) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: t }] });
const tool = (name, input) => ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'tu_1', name, input }] });

test('sheet prices and sold-out status merge into the catalogue (quoted commas ok)', async () => {
  catalog._reset(); net([]);
  const list = await catalog.loadCatalog();
  const cap = list.find((p) => p.tag === 'ST-CAP-001'), jal = list.find((p) => p.tag === 'ST-JAL-006');
  assert.equal(cap.price, '12,500'); assert.equal(cap.soldOut, false);
  assert.equal(jal.price, '45,000'); assert.equal(jal.soldOut, true);
  assert.equal(list.length, 23);
});

test('catalogue falls back to the built-in list when the sheet is down', async () => {
  catalog._reset();
  global.fetch = async () => { throw new Error('offline'); };
  const list = await catalog.loadCatalog();
  assert.equal(list.length, 23); assert.equal(list[0].price, '');
});

test('/api/products returns prices and sold-out flags by product id', async () => {
  catalog._reset(); net([]);
  const r = res(); await products({}, r);
  assert.deepEqual(r.body.find((p) => p.id === 'st-jal-006'), { id: 'st-jal-006', price: '45,000', soldOut: true });
});

test('web chat: customer confirms, model calls save_order, order is written to the sheet', async () => {
  catalog._reset();
  const log = net([tool('save_order', { name: 'Aisha Bello', phone: '+2347012345678', city: 'Kaduna', items: [{ tag: 'st-cap-001', qty: 2, size: '23' }] }), text('Done. Your order ID is ST-ORD-251221-AB12. https://seentrads.vercel.app/order/ST-ORD-251221-AB12')]);
  const r = res();
  await chat({ method: 'POST', headers: {}, body: { message: 'Yes, send it', history: [{ role: 'user', content: 'I want 2 ST-CAP-001' }, { role: 'assistant', content: 'Shall I send it?' }] } }, r);
  assert.equal(r.code, 200); assert.equal(r.body.orderId, 'ST-ORD-251221-AB12');
  const post = log.find((l) => l.u.includes('script.example') && l.opts.method === 'POST');
  const saved = JSON.parse(post.opts.body);
  assert.equal(saved.secret, 'orders-key'); assert.equal(saved.items, 'ST-CAP-001 x2 (size 23)'); assert.equal(saved.source, 'web'); assert.equal(saved.phone, '+2347012345678');
  assert.ok(log.filter((l) => l.u.includes('anthropic.com')).length === 2, 'tool result was sent back to Claude');
});

test('a sold-out or unknown product cannot be ordered', async () => {
  catalog._reset();
  const log = net([tool('save_order', { name: 'A', phone: '2347000000000', city: 'Abuja', items: [{ tag: 'ST-JAL-006', qty: 1 }] }), text('That one is sold out.')]);
  const r = res(); await chat({ method: 'POST', headers: {}, body: { message: 'order jal 6' } }, r);
  assert.equal(log.filter((l) => l.u.includes('script.example')).length, 0);
  const back = log.filter((l) => l.u.includes('anthropic.com'))[1].body.messages.pop();
  assert.ok(back.content[0].content.includes('sold out'));
});

test('WhatsApp order_status always uses the sender number, never one the model supplies', async () => {
  catalog._reset();
  const log = net([tool('order_status', { phone: '2349999999999' }), text('Your order is confirmed.')]);
  const out = await brain.respond({ channel: 'whatsapp', userId: '2347011111111', userText: 'where is my order', history: [] });
  assert.equal(out.text, 'Your order is confirmed.');
  const get = log.find((l) => l.u.includes('script.example'));
  assert.ok(get.u.includes('phone=2347011111111') && !get.u.includes('9999999999'));
});

test('web chat status lookup needs an order id', async () => {
  catalog._reset();
  const log = net([tool('order_status', { phone: '2347012345678' }), text('Please give me the order ID.')]);
  await chat({ method: 'POST', headers: {}, body: { message: 'status?' } }, res());
  assert.equal(log.filter((l) => l.u.includes('script.example')).length, 0);
});

test('system prompt contains the written skills and live prices', async () => {
  catalog._reset(); net([]);
  const sys = brain.systemPrompt('web', await catalog.loadCatalog());
  for (const s of ['find-product', 'size-help', 'take-order', 'order-status', 'handoff']) assert.ok(sys.includes('## ' + s), s);
  assert.ok(sys.includes('ST-CAP-001') && sys.includes('N12,500') && sys.includes('SOLD OUT'));
});

test('chat rejects empty messages and non-POST', async () => {
  let r = res(); await chat({ method: 'GET', headers: {} }, r); assert.equal(r.code, 405);
  r = res(); await chat({ method: 'POST', headers: {}, body: { message: '   ' } }, r); assert.equal(r.code, 400);
});

test('order page escapes customer text, shows first name only, hides phone', async () => {
  net([]);
  const r = res(); await order({ query: { id: 'st-ord-251221-ab12' } }, r);
  assert.equal(r.code, 200);
  assert.ok(r.body.includes('&lt;b&gt;Aisha&lt;/b&gt;') && !r.body.includes('Bello') && !r.body.includes('<b>Aisha'));
  assert.ok(r.body.includes('ST-CAP-001 x2 (size 23)') && r.body.includes('noindex'));
});

test('order page 404s on malformed ids without calling the sheet', async () => {
  const log = net([]); const r = res(); await order({ query: { id: '../etc' } }, r);
  assert.equal(r.code, 404); assert.equal(log.length, 0);
});

test('search_products filters by type, size and budget and skips sold-out items', async () => {
  catalog._reset();
  const log = net([tool('search_products', { type: 'jalabiya', max_price: 50000 }), text('Here are two.')]);
  await chat({ method: 'POST', headers: {}, body: { message: 'jalabiya under 50k' } }, res());
  const back = log.filter((l) => l.u.includes('anthropic.com'))[1].body.messages.pop();
  const r = JSON.parse(back.content[0].content);
  assert.equal(r.ok, true); assert.equal(r.count, 1); assert.ok(/^ST-JAL-/.test(r.products[0].tag));
  assert.ok(!JSON.stringify(r).includes('SOLD'));
});

test('show_photos attaches real catalogue photos to the chat reply and skips sold-out tags', async () => {
  catalog._reset();
  net([tool('show_photos', { tags: ['ST-CAP-001', 'ST-JAL-006', 'ST-NOPE-9'] }), text('Here are the photos.')]);
  const r = res(); await chat({ method: 'POST', headers: {}, body: { message: 'show me' } }, r);
  assert.deepEqual(r.body.photos.map((p) => p.tag), ['ST-CAP-001']);
  assert.ok(r.body.photos[0].url.includes('/assets/img/st-cap-001.webp'));
});

test('book_visit writes a visit row through the sheet', async () => {
  catalog._reset();
  const log = net([tool('book_visit', { name: 'Musa', phone: '2348030000000', when: 'Saturday 4pm', tags: ['st-cap-002', 'bad'] }), text('The team will confirm.')]);
  await chat({ method: 'POST', headers: {}, body: { message: 'yes' } }, res());
  const post = log.find((l) => l.u.includes('script.example') && l.opts.method === 'POST');
  const b = JSON.parse(post.opts.body);
  assert.equal(b.action, 'book_visit'); assert.equal(b.items, 'ST-CAP-002'); assert.equal(b.when, 'Saturday 4pm');
});

test('generated pages exist for every product and collection with canonical and schema', () => {
  const fs = require('fs'); const { PRODUCTS } = require('../api/_knowledge.js');
  for (const p of PRODUCTS) {
    const h = fs.readFileSync(`${__dirname}/../p/${p.id}/index.html`, 'utf8');
    assert.ok(h.includes(`rel="canonical" href="https://www.seentrads.com/p/${p.id}/"`) && h.includes('"@type":"Product"') && h.includes('<h1>'));
  }
  for (const c of ['hulla-caps', 'apparels', 'fabrics', 'textiles']) assert.ok(fs.existsSync(`${__dirname}/../collections/${c}/index.html`));
  assert.ok(fs.readFileSync(`${__dirname}/../sitemap.xml`, 'utf8').includes('/p/st-cap-001/'));
});

test('every Hulla cap has a front image and studio assets', () => {
  const fs = require('fs'); const root = `${__dirname}/..`;
  for (let n = 1; n <= 9; n++) {
    const t = `st-cap-00${n}`;
    for (const f of [`assets/img/${t}.webp`, `assets/img/${t}-front.webp`, `images/${t}.webp`]) assert.ok(fs.existsSync(`${root}/${f}`), f);
    if (n < 9) for (const f of [`assets/video/${t}.mp4`, `assets/video/${t}.webp`]) assert.ok(fs.existsSync(`${root}/${f}`), f);
  }
});
