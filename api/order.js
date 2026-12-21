// Shareable order summary page: /order/ST-ORD-251221-AB12
const { SITE } = require('./_knowledge.js');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function page(title, body, status) {
  return { status, html: `<!doctype html><html lang="en-NG"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(title)} | Seentrads</title><link rel="icon" href="/favicon.ico?v=2"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png?v=2">
<style>body{margin:0;background:#F6F3EC;color:#0D0C0A;font:16px/1.7 Inter,system-ui,sans-serif}main{max-width:560px;margin:0 auto;padding:64px 24px}
.k{font-size:10.5px;letter-spacing:.32em;text-transform:uppercase;color:#58554D}h1{font:400 clamp(34px,8vw,52px)/1.05 "Bodoni Moda",Georgia,serif;letter-spacing:-.03em;margin:14px 0 28px}
.row{display:flex;justify-content:space-between;gap:16px;padding:16px 0;border-top:1px solid #DFD9CC}.row b{font-weight:500}.st{display:inline-block;padding:6px 14px;border:1px solid #A8854E;color:#A8854E;font-size:11px;letter-spacing:.22em;text-transform:uppercase}
a.btn{display:block;text-align:center;margin-top:32px;padding:18px;background:#0D0C0A;color:#F6F3EC;text-decoration:none;font-size:11px;letter-spacing:.28em;text-transform:uppercase}p{color:#58554D}</style></head>
<body><main><div class="k">Seentrads Clothing</div>${body}</main></body></html>` };
}

module.exports = async function handler(req, res) {
  const id = String((req.query && req.query.id) || '').toUpperCase();
  let out;
  if (!/^ST-ORD-\d{6}-[A-Z0-9]{4}$/.test(id) || !process.env.ORDERS_WEBHOOK_URL || !process.env.ORDERS_KEY) {
    out = page('Order not found', '<h1>Order not found</h1><p>Check the link, or message us on WhatsApp +234 704 401 4405.</p>', 404);
  } else {
    let o = null;
    try {
      const r = await fetch(process.env.ORDERS_WEBHOOK_URL + '?' + new URLSearchParams({ action: 'order', id, key: process.env.ORDERS_KEY }), { redirect: 'follow' });
      const j = await r.json(); o = j.ok ? j.order : null;
    } catch (e) { /* falls through */ }
    if (!o) out = page('Order not found', '<h1>Order not found</h1><p>Check the link, or message us on WhatsApp +234 704 401 4405.</p>', 404);
    else {
      const first = String(o.name || '').split(' ')[0];
      const msg = encodeURIComponent(`Hello Seentrads, I am checking on order ${o.id}.`);
      const when = new Date(o.time); const ts = isNaN(when) ? '' : when.toLocaleString('en-GB', { timeZone: 'Africa/Lagos', dateStyle: 'medium', timeStyle: 'short' });
      out = page('Order ' + o.id, `<h1>Order ${esc(o.id)}</h1>
<div class="row"><span>Status</span><span class="st">${esc(o.status)}</span></div>
<div class="row"><span>For</span><b>${esc(first)}${o.city ? ', ' + esc(o.city) : ''}</b></div>
<div class="row"><span>Items</span><b style="text-align:right">${esc(o.items)}</b></div>
${ts ? `<div class="row"><span>Placed</span><b>${esc(ts)}</b></div>` : ''}
<p style="margin-top:28px">A team member will confirm availability, price and payment with you on WhatsApp. Nothing is charged by this page.</p>
<a class="btn" href="https://wa.me/2347044014405?text=${msg}">Message us on WhatsApp</a>`, 200);
    }
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(out.status).send(out.html);
};
