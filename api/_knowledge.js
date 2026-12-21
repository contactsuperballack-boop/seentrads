// Business facts and the built-in product list (fallback when the Google Sheet is unreachable).
// Day-to-day prices and availability come from the Products tab of the Google Sheet.
// Product list generated from the website catalogue (tags match index.html).
const SITE = process.env.SITE_URL || 'https://seentrads.vercel.app';

// Prices in naira, keyed by product tag, e.g. 'ST-CAP-001': '12,500'. Leave empty and the assistant
// will say the team confirms the price. Keep in step with PRICE in index.html.
const PRICE = {};

const PRODUCTS = [
 {
  "tag": "ST-CAP-001",
  "id": "st-cap-001",
  "type": "Hulla Cap",
  "category": "hulla-caps",
  "description": "Navy and tan patterned Hulla cap on a display head",
  "sizes": [
   "22.5",
   "23",
   "23.5"
  ]
 },
 {
  "tag": "ST-CAP-002",
  "id": "st-cap-002",
  "type": "Hulla Cap",
  "category": "hulla-caps",
  "description": "Black and white geometric Hulla cap",
  "sizes": [
   "22.5",
   "23",
   "23.5"
  ]
 },
 {
  "tag": "ST-CAP-003",
  "id": "st-cap-003",
  "type": "Hulla Cap",
  "category": "hulla-caps",
  "description": "Black and gold embroidered Hulla cap",
  "sizes": [
   "22.5",
   "23",
   "23.5"
  ]
 },
 {
  "tag": "ST-CAP-004",
  "id": "st-cap-004",
  "type": "Hulla Cap",
  "category": "hulla-caps",
  "description": "Hand holding a patterned Hulla cap in a fabric shop",
  "sizes": [
   "22.5",
   "23",
   "23.5"
  ]
 },
 {
  "tag": "ST-CAP-005",
  "id": "st-cap-005",
  "type": "Hulla Cap",
  "category": "hulla-caps",
  "description": "Three embroidered Hulla caps",
  "sizes": [
   "22.5",
   "23",
   "23.5"
  ]
 },
 {
  "tag": "ST-CAP-006",
  "id": "st-cap-006",
  "type": "Hulla Cap",
  "category": "hulla-caps",
  "description": "Six embroidered Hulla caps on a soft rug",
  "sizes": [
   "22.5",
   "23",
   "23.5"
  ]
 },
 {
  "tag": "ST-CAP-007",
  "id": "st-cap-007",
  "type": "Hulla Cap",
  "category": "hulla-caps",
  "description": "Brown felt cap",
  "sizes": [
   "22.5",
   "23",
   "23.5"
  ]
 },
 {
  "tag": "ST-CAP-008",
  "id": "st-cap-008",
  "type": "Hulla Cap",
  "category": "hulla-caps",
  "description": "Grey felt cap",
  "sizes": [
   "22.5",
   "23",
   "23.5"
  ]
 },
 {
  "tag": "ST-CAP-009",
  "id": "st-cap-009",
  "type": "Hulla Cap",
  "category": "hulla-caps",
  "description": "Burgundy felt Hulla cap",
  "sizes": [
   "22.5",
   "23",
   "23.5"
  ]
 },
 {
  "tag": "ST-FAB-001",
  "id": "st-fab-001",
  "type": "Fabric",
  "category": "fabrics",
  "description": "Folded stack of cotton fabrics in blue, navy, grey and black",
  "sizes": []
 },
 {
  "tag": "ST-FAB-002",
  "id": "st-fab-002",
  "type": "Fabric",
  "category": "fabrics",
  "description": "Fanned suiting fabric swatches in blue, grey and green",
  "sizes": []
 },
 {
  "tag": "ST-JAL-001",
  "id": "st-jal-001",
  "type": "Jalabiya",
  "category": "apparels",
  "description": "Blush jacquard jalabiya with olive and black embroidery",
  "sizes": []
 },
 {
  "tag": "ST-JAL-002",
  "id": "st-jal-002",
  "type": "Jalabiya",
  "category": "apparels",
  "description": "Cream jacquard jalabiya with black embroidery and pocket",
  "sizes": []
 },
 {
  "tag": "ST-JAL-003",
  "id": "st-jal-003",
  "type": "Jalabiya",
  "category": "apparels",
  "description": "Beige striped jalabiya with chevron embroidery",
  "sizes": []
 },
 {
  "tag": "ST-JAL-004",
  "id": "st-jal-004",
  "type": "Jalabiya",
  "category": "apparels",
  "description": "Folded plum embroidered jalabiya fabric",
  "sizes": []
 },
 {
  "tag": "ST-JAL-005",
  "id": "st-jal-005",
  "type": "Jalabiya",
  "category": "apparels",
  "description": "Folded blue and grey embroidered jalabiya fabric",
  "sizes": []
 },
 {
  "tag": "ST-JAL-006",
  "id": "st-jal-006",
  "type": "Jalabiya",
  "category": "apparels",
  "description": "Sage green jalabiya with a tassel and tonal stitching",
  "sizes": []
 },
 {
  "tag": "ST-JAL-007",
  "id": "st-jal-007",
  "type": "Jalabiya",
  "category": "apparels",
  "description": "White jalabiya with gold trim",
  "sizes": []
 },
 {
  "tag": "ST-JAL-008",
  "id": "st-jal-008",
  "type": "Jalabiya",
  "category": "apparels",
  "description": "White jalabiya with gold trim folded in a box with a tassel",
  "sizes": []
 },
 {
  "tag": "ST-JAL-009",
  "id": "st-jal-009",
  "type": "Jalabiya",
  "category": "apparels",
  "description": "Blue-grey jalabiya with a zip and chevron stitching",
  "sizes": []
 },
 {
  "tag": "ST-JAL-010",
  "id": "st-jal-010",
  "type": "Jalabiya",
  "category": "apparels",
  "description": "Close-up of a taupe jalabiya with a braided tassel",
  "sizes": []
 },
 {
  "tag": "ST-TEX-001",
  "id": "st-tex-001",
  "type": "Textile",
  "category": "textiles",
  "description": "Draped textile swatches in rust, tan and blue",
  "sizes": []
 },
 {
  "tag": "ST-TEX-002",
  "id": "st-tex-002",
  "type": "Textile",
  "category": "textiles",
  "description": "Rolls of fabric in purple, maroon, blue and black",
  "sizes": []
 }
];

const FACTS = `
Business: Seentrads Clothing. Sells textiles, fabrics, apparels (jalabiya) and Hulla caps.
Location: Bentell, Gaduwa District, Abuja, Nigeria. Serves customers in Abuja and Kaduna.
Hours: open 24 hours, 7 days a week.
Phone and WhatsApp: +234 704 401 4405. Email: seentradscothing@gmail.com. Instagram: @Seentrad_clothing.
Website: ${SITE} (shop, virtual showroom and cart).
Hulla cap sizes: 22.5, 23 and 23.5. To pick a size, measure around the head just above the eyebrows and ears and choose the closest labelled size; if between sizes, tell the team.
Ordering: customers can add items to the cart on the website and send the order on WhatsApp, or tell this chat the product tag, size and quantity.
`;

module.exports = { PRODUCTS, PRICE, FACTS, SITE };
