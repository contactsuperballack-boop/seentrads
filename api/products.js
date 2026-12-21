// Prices and availability for the website, read from the Google Sheet (cached 5 minutes at the edge).
const { loadCatalog } = require('./_catalog.js');
module.exports = async function handler(req, res) {
  const list = await loadCatalog();
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.status(200).json(list.map((p) => ({ id: p.id, price: p.price || '', soldOut: !!p.soldOut })));
};
