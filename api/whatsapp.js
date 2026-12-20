// WhatsApp AI assistant for Seentrads.
// Webhook for the WhatsApp Cloud API: receives customer messages, asks Claude for a reply
// grounded in api/_knowledge.js, and sends it back. Setup: docs/whatsapp-assistant-setup.md
//
// Environment variables (set in Vercel):
//   WHATSAPP_VERIFY_TOKEN     any secret string; the same value goes in Meta's webhook settings
//   WHATSAPP_TOKEN            permanent access token (System User) for the Cloud API
//   WHATSAPP_PHONE_NUMBER_ID  the phone number ID from Meta (not the phone number itself)
//   META_APP_SECRET           app secret, used to check that requests really come from Meta
//   ANTHROPIC_API_KEY         Claude API key
// Optional:
//   ANTHROPIC_MODEL           default claude-haiku-5-5
//   OWNER_WHATSAPP            number (digits, with country code) to ping when a human is needed
//   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN   keeps conversation memory between messages
//   SITE_URL                  default https://seentrads.vercel.app

const crypto = require('crypto');
const { buildSystemPrompt } = require('./_knowledge.js');

const GRAPH = 'https://graph.facebook.com/v21.0';
const HISTORY_TURNS = 12;
const HISTORY_TTL = 60 * 60 * 24;
const MAX_PER_HOUR = 40;

const FALLBACK = 'Thanks for messaging Seentrads. A team member will reply to you shortly.';
const LIMIT_MSG = 'You have sent a lot of messages in a short time. A team member will follow up with you shortly.';

// ---- small storage layer: Upstash Redis when configured, else per-instance memory (best effort)
const mem = { hist: new Map(), seen: new Map(), rate: new Map() };
const upstash = () => process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(cmd) {
  const r = await fetch(process.env.UPSTASH_REDIS_REST_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.UPSTASH_REDIS_REST_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  return j.result;
}

async function loadHistory(user) {
  try {
    if (upstash()) {
      const v = await redis(['GET', 'wa:hist:' + user]);
      return v ? JSON.parse(v) : [];
    }
  } catch (e) { console.error('history load failed', e.message); }
  const m = mem.hist.get(user);
  return m && m.exp > Date.now() ? m.turns : [];
}

async function saveHistory(user, turns) {
  const trimmed = turns.slice(-HISTORY_TURNS);
  try {
    if (upstash()) { await redis(['SET', 'wa:hist:' + user, JSON.stringify(trimmed), 'EX', HISTORY_TTL]); return; }
  } catch (e) { console.error('history save failed', e.message); }
  mem.hist.set(user, { turns: trimmed, exp: Date.now() + HISTORY_TTL * 1000 });
}

// true if this message id was already handled (Meta retries webhooks)
async function alreadySeen(id) {
  try {
    if (upstash()) return (await redis(['SET', 'wa:seen:' + id, '1', 'EX', 3600, 'NX'])) === null;
  } catch (e) { console.error('dedupe failed', e.message); }
  if (mem.seen.has(id)) return true;
  mem.seen.set(id, Date.now());
  if (mem.seen.size > 2000) for (const k of [...mem.seen.keys()].slice(0, 1000)) mem.seen.delete(k);
  return false;
}

function overLimit(user) {
  const now = Date.now();
  const hits = (mem.rate.get(user) || []).filter((t) => now - t < 3600e3);
  hits.push(now);
  mem.rate.set(user, hits);
  return hits.length > MAX_PER_HOUR;
}

// ---- request helpers
async function rawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body);
  if (req.body === undefined && typeof req.on === 'function') {
    const chunks = [];
    for await (const c of req) chunks.push(Buffer.from(c));
    return Buffer.concat(chunks);
  }
  return null; // already parsed into an object
}

// Meta signs the payload with non-ASCII characters escaped as lowercase \uXXXX
const metaEscape = (obj) => JSON.stringify(obj).replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

function validSignature(header, candidates, secret) {
  if (!header || !header.startsWith('sha256=')) return false;
  const got = Buffer.from(header.slice(7), 'hex');
  return candidates.some((body) => {
    const want = crypto.createHmac('sha256', secret).update(body).digest();
    return got.length === want.length && crypto.timingSafeEqual(got, want);
  });
}

function messageText(m) {
  switch (m.type) {
    case 'text': return m.text && m.text.body;
    case 'button': return m.button && m.button.text;
    case 'interactive': {
      const i = m.interactive || {};
      return (i.button_reply && i.button_reply.title) || (i.list_reply && i.list_reply.title) || null;
    }
    case 'image': return '[The customer sent a photo' + (m.image && m.image.caption ? ' with the caption: ' + m.image.caption : '') + '. You cannot see it; ask them to tell you the product tag or describe what they want.]';
    case 'audio': return '[The customer sent a voice note. You cannot listen to it; ask them to type their message.]';
    case 'video': case 'document': case 'sticker': return '[The customer sent a ' + m.type + ' you cannot open. Ask them to type their message.]';
    case 'location': return '[The customer shared a location pin.]';
    default: return null;
  }
}

// ---- outbound calls
async function sendWhatsApp(to, body) {
  const r = await fetch(`${GRAPH}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.WHATSAPP_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body, preview_url: true } }),
  });
  if (!r.ok) console.error('WhatsApp send failed', r.status, await r.text());
  return r.ok;
}

async function markRead(id) {
  try {
    await fetch(`${GRAPH}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.WHATSAPP_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', status: 'read', message_id: id, typing_indicator: { type: 'text' } }),
    });
  } catch (e) { /* cosmetic only */ }
}

function toClaudeMessages(turns, userText) {
  const out = [];
  for (const t of [...turns, { role: 'user', content: userText }]) {
    if (!t.content) continue;
    const last = out[out.length - 1];
    if (last && last.role === t.role) last.content += '\n' + t.content;
    else out.push({ role: t.role, content: t.content });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  return out;
}

async function askClaude(turns, userText) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: ctl.signal,
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
        max_tokens: 500,
        system: buildSystemPrompt(),
        messages: toClaudeMessages(turns, userText),
      }),
    });
    if (!r.ok) throw new Error('Anthropic ' + r.status + ' ' + (await r.text()));
    const j = await r.json();
    return (j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  } finally { clearTimeout(timer); }
}

async function handleMessage(m, profileName) {
  const from = m.from;
  if (await alreadySeen(m.id)) return;
  const text = messageText(m);
  if (!text) return;
  await markRead(m.id);

  if (overLimit(from)) { await sendWhatsApp(from, LIMIT_MSG); return; }

  const turns = await loadHistory(from);
  let reply, handoff = false;
  try {
    reply = await askClaude(turns, profileName ? `(Customer WhatsApp name: ${profileName})\n${text}` : text);
    if (!reply) throw new Error('empty reply');
  } catch (e) {
    console.error('assistant failed', e.message);
    reply = FALLBACK; handoff = true;
  }
  if (/\[HANDOFF\]/i.test(reply)) { handoff = true; reply = reply.replace(/\s*\[HANDOFF\]\s*/gi, ' ').trim(); }

  await sendWhatsApp(from, reply);
  await saveHistory(from, [...turns, { role: 'user', content: text }, { role: 'assistant', content: reply }]);

  if (handoff && process.env.OWNER_WHATSAPP && process.env.OWNER_WHATSAPP !== from) {
    // Free-form messages only reach the owner inside WhatsApp's 24 hour window; see setup guide.
    await sendWhatsApp(process.env.OWNER_WHATSAPP, `Seentrads assistant: +${from}${profileName ? ' (' + profileName + ')' : ''} needs a person.\nTheir message: ${text.slice(0, 300)}`);
  }
  if (handoff) console.log('HANDOFF', from, text.slice(0, 120));
}

// ---- entry point
module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    if (q['hub.mode'] === 'subscribe' && process.env.WHATSAPP_VERIFY_TOKEN && q['hub.verify_token'] === process.env.WHATSAPP_VERIFY_TOKEN) {
      res.status(200).send(String(q['hub.challenge']));
    } else res.status(403).send('Forbidden');
    return;
  }
  if (req.method !== 'POST') { res.status(405).send('Method Not Allowed'); return; }

  const raw = await rawBody(req);
  let body;
  try { body = raw ? JSON.parse(raw.toString('utf8')) : req.body; } catch (e) { res.status(400).send('Bad JSON'); return; }

  const secret = process.env.META_APP_SECRET;
  if (!secret) { console.error('META_APP_SECRET is not set; refusing requests'); res.status(500).send('Not configured'); return; }
  const header = req.headers['x-hub-signature-256'];
  const candidates = raw ? [raw] : [Buffer.from(JSON.stringify(body)), Buffer.from(metaEscape(body))];
  if (!validSignature(header, candidates, secret)) { res.status(401).send('Bad signature'); return; }

  try {
    for (const entry of (body && body.entry) || []) {
      for (const change of entry.changes || []) {
        const v = change.value || {};
        const names = {};
        (v.contacts || []).forEach((c) => { names[c.wa_id] = c.profile && c.profile.name; });
        for (const m of v.messages || []) await handleMessage(m, names[m.from]);
      }
    }
  } catch (e) { console.error('webhook error', e); }
  res.status(200).send('ok'); // always acknowledge so Meta does not retry
};

module.exports.config = { api: { bodyParser: false } };
module.exports._test = { mem, metaEscape, toClaudeMessages };
