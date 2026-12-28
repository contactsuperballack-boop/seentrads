// Generates the crawlable pages (/p/<id>/, /collections/<slug>/) and sitemap.xml from the catalogue in api/_knowledge.js.
// Run:  node tools/build-pages.js     (output is committed; re-run after changing products or copy)
const fs = require('fs');
const path = require('path');
const { PRODUCTS } = require('../api/_knowledge.js');

const ROOT = path.join(__dirname, '..');
const SITE = process.env.SITE_URL || 'https://www.seentrads.com';
const WA = '2347044014405';
const V = '?v=4'; // bump when product photos are replaced (images are cached for 30 days)
const TODAY = new Date().toISOString().slice(0, 10);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const COLLECTIONS = {
  'hulla-caps': {
    name: 'Hulla Caps', noun: 'Hulla cap', title: 'Hulla Caps in Abuja and Kaduna',
    h1: 'Hulla caps', metaDesc: 'Shop embroidered, patterned and felt Hulla caps in sizes 22.5, 23 and 23.5 from Seentrads Clothing, Abuja. Order on WhatsApp, delivery to Abuja and Kaduna.',
    intro: 'Hulla caps are the traditional Hausa cap worn across northern Nigeria. Seentrads stocks patterned and embroidered Hulla caps and plain felt caps, each labelled with a product tag so you can order the exact one you see.',
    faq: [
      ['What sizes do Seentrads Hulla caps come in?', 'Hulla caps are available in sizes 22.5, 23 and 23.5.'],
      ['How do I choose a Hulla cap size?', 'Measure around your head just above the eyebrows and ears and choose the closest labelled size. If you are between sizes, message the team and they will advise.'],
      ['Where can I buy Hulla caps in Abuja?', 'Visit Seentrads Clothing at Bentell, Gaduwa District, Abuja, open 24 hours a day, 7 days a week, or order on WhatsApp on +234 704 401 4405.'],
      ['Do you deliver Hulla caps to Kaduna?', 'Yes. Seentrads serves customers in Kaduna by WhatsApp and online orders. The team confirms delivery details when you order.'],
    ],
  },
  apparels: {
    name: 'Jalabiya', noun: 'jalabiya', title: 'Jalabiya (Apparels) in Abuja and Kaduna',
    h1: 'Jalabiya', metaDesc: 'Shop jalabiya in white with gold trim, sage, blue-grey and more from Seentrads Clothing, Abuja. Order on WhatsApp, serving Abuja and Kaduna.',
    intro: 'Our apparels collection is built around the jalabiya: sage, white with gold trim, blue-grey and taupe styles. Every piece has a product tag, so you can ask for it by name.',
    faq: [
      ['Where can I buy jalabiya in Abuja?', 'Visit Seentrads Clothing at Bentell, Gaduwa District, Abuja, open 24 hours a day, 7 days a week, or order on WhatsApp on +234 704 401 4405.'],
      ['How do I order a jalabiya?', 'Pick a product tag from this page, then message it to us on WhatsApp, or tell the Seentrads assistant the tag, your name and your city. A team member confirms availability, price and payment.'],
      ['Do you serve Kaduna?', 'Yes. Seentrads serves customers in Kaduna by WhatsApp and online orders.'],
    ],
  },
  fabrics: {
    name: 'Fabrics', noun: 'fabric', title: 'Fabrics and Suiting in Abuja and Kaduna',
    h1: 'Fabrics', metaDesc: 'Shop embroidered and jacquard fabrics in blush, cream, beige, plum and blue by the yard from Seentrads Clothing, Abuja. Order on WhatsApp, serving Abuja and Kaduna.',
    intro: 'Embroidered and jacquard fabrics in blush, cream, beige, plum, blue and grey, sold by the yard. Tell the team the tag and how many yards you need.',
    faq: [
      ['How do I buy fabric from Seentrads?', 'Choose a product tag, then message us on WhatsApp on +234 704 401 4405 with the tag and the number of yards you need. The team confirms availability and price.'],
      ['Can I see the fabric in person?', 'Yes. Visit Bentell, Gaduwa District, Abuja. The showroom is open 24 hours a day, 7 days a week.'],
    ],
  },
  textiles: {
    name: 'Textiles', noun: 'textile', title: 'Textiles in Abuja and Kaduna',
    h1: 'Textiles', metaDesc: 'Shop textiles in rust, tan, purple, maroon, blue, navy and grey, sold by the yard, from Seentrads Clothing, Abuja. Order on WhatsApp, serving Abuja and Kaduna.',
    intro: 'Textile swatches, rolls and folded cotton in rust, tan, purple, maroon, blue, navy and grey, sold by the yard. Tell the team the tag and the yards you need and they will confirm what is available.',
    faq: [
      ['How do I order textiles?', 'Choose a product tag, then message us on WhatsApp on +234 704 401 4405. The team confirms availability, price and delivery.'],
      ['Where is Seentrads?', 'Bentell, Gaduwa District, Abuja, open 24 hours a day, 7 days a week. We serve Abuja and Kaduna.'],
    ],
  },
};

const CSS = `*{box-sizing:border-box}body{margin:0;background:#F6F3EC;color:#0D0C0A;font:16px/1.65 Inter,system-ui,sans-serif}a{color:inherit}img{max-width:100%;display:block}
.w{max-width:1120px;margin:0 auto;padding:0 24px}header{border-bottom:1px solid #0D0C0A}header .w{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:72px;flex-wrap:wrap}
header img{height:30px;width:auto}nav a{margin-left:22px;font-size:11px;letter-spacing:.22em;text-transform:uppercase;text-decoration:none;display:inline-block;padding:12px 0}
h1,h2,h3{font-family:"Bodoni Moda",Georgia,serif;font-weight:400;line-height:1.1;margin:0}h1{font-size:clamp(36px,6vw,72px);margin:40px 0 16px}h2{font-size:clamp(26px,3.4vw,40px);margin:56px 0 18px}
.crumb{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#58554D;padding-top:24px}.crumb a{text-decoration:none}.lead{max-width:62ch;color:#2a2822;font-size:18px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:24px;margin:28px 0}.card{text-decoration:none;display:block}.card img{width:100%;aspect-ratio:4/5;object-fit:cover;background:#EFE9DD}.card b{display:block;margin-top:10px;font-size:11px;letter-spacing:.22em}.card span{display:block;font-size:14px;color:#58554D}
.pd{display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:start;margin:24px 0 8px}.pd img{width:100%;aspect-ratio:4/5;object-fit:cover;background:#EFE9DD}
.btn{display:inline-flex;align-items:center;min-height:48px;padding:0 26px;background:#0D0C0A;color:#F6F3EC;text-decoration:none;font-size:11px;letter-spacing:.22em;text-transform:uppercase;margin:8px 12px 8px 0}.btn.o{background:none;color:#0D0C0A;border:1px solid #0D0C0A}
dl{margin:0}dt{font-weight:500;margin-top:22px}dd{margin:4px 0 0;max-width:68ch;color:#2a2822}.meta{border-top:1px solid #0D0C0A;margin-top:24px;padding-top:8px}.meta p{margin:10px 0}
.links a{display:inline-block;margin:0 18px 10px 0}footer{margin-top:80px;background:#0D0C0A;color:#F6F3EC;padding:40px 0;font-size:14px}footer a{color:#CDAA6C}
@media(max-width:760px){.pd{grid-template-columns:1fr;gap:24px}nav a{margin:0 16px 0 0}}`;

const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital@0;1&family=Inter:wght@400;500&display=swap" media="print" onload="this.media=\'all\'">';

const colLink = (slug) => `<a href="/collections/${slug}/">${COLLECTIONS[slug].name}</a>`;

function page({ url, title, desc, image, jsonld, body }) {
  return `<!doctype html>
<html lang="en-NG"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${SITE}${url}">
<link rel="icon" href="/favicon.ico?v=2" sizes="48x48"><link rel="icon" type="image/png" sizes="32x32" href="/icons/icon-32.png?v=2"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png?v=2"><link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website"><meta property="og:site_name" content="Seentrads Clothing"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:image" content="${SITE}${image}"><meta property="og:locale" content="en_NG">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0D0C0A">
${FONTS}<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(jsonld)}</script></head><body>
<header><div class="w"><a href="/"><img src="/assets/logo-wordmark.png" alt="Seentrads Clothing"></a><nav aria-label="Main">${Object.keys(COLLECTIONS).map(colLink).join('')}<a href="/#showroom">Showroom</a></nav></div></header>
<main class="w">${body}</main>
<footer><div class="w"><p><strong>Seentrads Clothing</strong><br>Bentell, Gaduwa District, Abuja. Open 24 hours, 7 days a week. Serving Abuja and Kaduna.</p>
<p><a href="https://wa.me/${WA}">WhatsApp +234 704 401 4405</a> · <a href="mailto:seentradscothing@gmail.com">seentradscothing@gmail.com</a> · <a href="https://www.instagram.com/seentrad_clothing/">@Seentrad_clothing</a></p>
<p><a href="/">Home</a> · <a href="/abuja/">Abuja</a> · <a href="/kaduna/">Kaduna</a></p></div></footer></body></html>`;
}

const waLink = (text) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
const nameOf = (p) => `${p.type} ${p.tag}`;
const short = (p) => cap(p.description.replace(/ in a fabric shop| on a soft rug| on a display head/i, ''));

function card(p) {
  return `<a class="card" href="/p/${p.id}/"><img src="/assets/img/${p.id}.webp${V}" alt="${esc(p.description)}" loading="lazy"><b>${p.tag}</b><span>${esc(short(p))}</span></a>`;
}

const out = [];
function write(rel, html) { const f = path.join(ROOT, rel, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); out.push(rel); }

// ---------- product pages
for (const p of PRODUCTS) {
  const col = COLLECTIONS[p.category];
  const url = `/p/${p.id}/`, img = `/assets/img/${p.id}.webp${V}`;
  const siblings = PRODUCTS.filter((x) => x.category === p.category && x.id !== p.id);
  const related = siblings.slice(0, 4);
  const sizes = p.sizes.length ? `<p><strong>Sizes:</strong> ${p.sizes.join(', ')}</p>` : '';
  const sizeFaq = p.sizes.length ? [[`What sizes does ${p.tag} come in?`, `${p.tag} is available in sizes ${p.sizes.join(', ')}. Measure around your head just above the eyebrows and ears and pick the closest size.`]] : [];
  const faq = [...sizeFaq,
    [`How do I order ${p.tag}?`, `Message ${p.tag} to us on WhatsApp on +234 704 401 4405, or tell the Seentrads assistant on the website. A team member confirms availability, price and payment.`],
    [`Where can I see ${p.tag} in person?`, 'At Seentrads Clothing, Bentell, Gaduwa District, Abuja. The showroom is open 24 hours a day, 7 days a week.']];
  const title = `${nameOf(p)}, ${short(p).toLowerCase()} | Seentrads Abuja`.slice(0, 120);
  const desc = `${short(p)}. ${p.type} ${p.tag} from Seentrads Clothing, Abuja.${p.sizes.length ? ' Sizes ' + p.sizes.join(', ') + '.' : ''} Order on WhatsApp, serving Abuja and Kaduna.`;
  const jsonld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Product', '@id': `${SITE}${url}#product`, name: nameOf(p), sku: p.tag, description: `${short(p)}.`, image: `${SITE}${img}`, url: `${SITE}${url}`, category: col.name, brand: { '@type': 'Brand', name: 'Seentrads' }, seller: { '@id': `${SITE}/#org` } },
    { '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], [col.name, `/collections/${p.category}/`], [p.tag, url]].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: SITE + c[1] })) },
    { '@type': 'FAQPage', mainEntity: faq.map((q) => ({ '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } })) },
  ] };
  const body = `<p class="crumb"><a href="/">Home</a> / <a href="/collections/${p.category}/">${col.name}</a> / ${p.tag}</p>
<div class="pd"><img src="${img}" alt="${esc(p.description)}" fetchpriority="high"><div><h1>${esc(p.type)} <span style="white-space:nowrap">${p.tag}</span></h1><p class="lead">${esc(short(p))}.</p>${sizes}
<p>Price confirmed by the team when you order. Open 24 hours, 7 days a week in Abuja, serving Kaduna.</p>
<p><a class="btn" href="${waLink(`Hello Seentrads, I am interested in ${p.tag} (${nameOf(p)}).`)}">Order on WhatsApp</a><a class="btn o" href="/#p-${p.id}">See in the shop</a></p>
<div class="meta"><p><strong>Product tag:</strong> ${p.tag}</p><p><strong>Collection:</strong> ${colLink(p.category)}</p></div></div></div>
<h2>Questions about ${p.tag}</h2><dl>${faq.map((q) => `<dt>${esc(q[0])}</dt><dd>${esc(q[1])}</dd>`).join('')}</dl>
<h2>More ${col.name.toLowerCase()}</h2><div class="grid">${related.map(card).join('')}</div>
<p class="links">${Object.keys(COLLECTIONS).filter((k) => k !== p.category).map(colLink).join('')}</p>`;
  write(`p/${p.id}`, page({ url, title, desc, image: img, jsonld, body }));
}

// ---------- collection pages
for (const [slug, c] of Object.entries(COLLECTIONS)) {
  const list = PRODUCTS.filter((p) => p.category === slug);
  const url = `/collections/${slug}/`;
  const jsonld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', '@id': `${SITE}${url}#page`, name: c.title, description: c.metaDesc, url: SITE + url, isPartOf: { '@id': `${SITE}/#website` }, mainEntity: { '@type': 'ItemList', numberOfItems: list.length, itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/p/${p.id}/`, name: nameOf(p), image: `${SITE}/assets/img/${p.id}.webp${V}` })) } },
    { '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], [c.name, url]].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], item: SITE + x[1] })) },
    { '@type': 'FAQPage', mainEntity: c.faq.map((q) => ({ '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } })) },
  ] };
  const body = `<p class="crumb"><a href="/">Home</a> / ${c.name}</p><h1>${esc(c.h1)}</h1><p class="lead">${esc(c.intro)}</p>
<p><a class="btn" href="${waLink(`Hello Seentrads, I would like to see your ${c.noun} collection.`)}">Ask on WhatsApp</a></p>
<div class="grid">${list.map(card).join('')}</div>
<h2>Good to know</h2><dl>${c.faq.map((q) => `<dt>${esc(q[0])}</dt><dd>${esc(q[1])}</dd>`).join('')}</dl>
<h2>Also at Seentrads</h2><p class="links">${Object.keys(COLLECTIONS).filter((k) => k !== slug).map(colLink).join('')}<a href="/abuja/">Abuja</a><a href="/kaduna/">Kaduna</a></p>`;
  write(`collections/${slug}`, page({ url, title: `${c.title} | Seentrads`, desc: c.metaDesc, image: `/assets/img/${list[0].id}.webp`, jsonld, body }));
}

// ---------- sitemap
const urls = [
  { loc: '/', pri: '1.0' }, { loc: '/abuja/', pri: '0.8' }, { loc: '/kaduna/', pri: '0.8' },
  ...Object.keys(COLLECTIONS).map((s) => ({ loc: `/collections/${s}/`, pri: '0.9' })),
  ...PRODUCTS.map((p) => ({ loc: `/p/${p.id}/`, pri: '0.7', img: `/assets/img/${p.id}.webp${V}`, cap: p.description })),
];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map((u) => `  <url><loc>${SITE}${u.loc}</loc><lastmod>${TODAY}</lastmod><priority>${u.pri}</priority>${u.img ? `<image:image><image:loc>${SITE}${u.img}</image:loc><image:caption>${esc(u.cap)}</image:caption></image:image>` : ''}</url>`).join('\n')}
</urlset>
`);
console.log(`built ${out.length} pages and sitemap.xml (${urls.length} urls)`);
