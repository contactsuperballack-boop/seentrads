// Website chat endpoint: same brain as WhatsApp. The browser keeps the conversation and sends the last turns.
const { respond } = require('./_brain.js');

const hits = new Map();
function limited(key, max) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < 3600e3);
  arr.push(now); hits.set(key, arr);
  if (hits.size > 5000) for (const k of [...hits.keys()].slice(0, 2500)) hits.delete(k);
  return arr.length > max;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }
  const b = typeof req.body === 'string' ? safeJson(req.body) : req.body || {};
  const message = String(b.message || '').trim().slice(0, 600);
  if (!message) { res.status(400).json({ error: 'message required' }); return; }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (limited('ip:' + ip, 40)) { res.status(429).json({ reply: 'You have sent a lot of messages. Please try again in a little while or message us on WhatsApp +234 704 401 4405.' }); return; }
  const history = (Array.isArray(b.history) ? b.history : []).slice(-10)
    .filter((t) => t && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string')
    .map((t) => ({ role: t.role, content: t.content.slice(0, 1200) }));
  try {
    const r = await respond({ channel: 'web', userId: ip, userText: message, history });
    res.status(200).json({ reply: r.text, handoff: r.handoff, orderId: r.orderId || null, photos: (r.photos || []).map((x) => ({ url: x.url, tag: x.tag })) });
  } catch (e) {
    console.error('chat failed', e.message);
    res.status(200).json({ reply: 'Sorry, I could not answer just now. Please message us on WhatsApp +234 704 401 4405 and a team member will reply.', handoff: true });
  }
};
function safeJson(s) { try { return JSON.parse(s); } catch (e) { return {}; } }
