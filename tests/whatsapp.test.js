const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');

process.env.META_APP_SECRET = 'shh';
process.env.WHATSAPP_VERIFY_TOKEN = 'verify-me';
process.env.WHATSAPP_TOKEN = 'wa-token';
process.env.WHATSAPP_PHONE_NUMBER_ID = '12345';
process.env.ANTHROPIC_API_KEY = 'sk-test';
process.env.OWNER_WHATSAPP = '2348000000000';
const handler = require('../api/whatsapp.js');

function mockRes() {
  const r = { code: 0, body: '' };
  r.status = (c) => { r.code = c; return r; };
  r.send = (b) => { r.body = b; return r; };
  return r;
}
const sign = (buf) => 'sha256=' + crypto.createHmac('sha256', 'shh').update(buf).digest('hex');
const payload = (id, text, from = '2347011111111') => ({
  entry: [{ changes: [{ value: { contacts: [{ wa_id: from, profile: { name: 'Aisha' } }], messages: [{ id, from, type: 'text', text: { body: text } }] } }] }],
});

function setupFetch(claudeText) {
  const calls = [];
  global.fetch = async (url, opts) => {
    calls.push({ url, body: opts && opts.body ? JSON.parse(opts.body) : null, headers: opts && opts.headers });
    if (String(url).includes('anthropic.com')) return { ok: true, json: async () => ({ content: [{ type: 'text', text: claudeText }] }) };
    return { ok: true, text: async () => '', json: async () => ({}) };
  };
  return calls;
}
const post = (body, { rawBuf, sig } = {}) => {
  const buf = rawBuf || Buffer.from(JSON.stringify(body));
  return { method: 'POST', headers: { 'x-hub-signature-256': sig === undefined ? sign(buf) : sig }, body: buf };
};

test('GET verification accepts the right token only', async () => {
  let res = mockRes();
  await handler({ method: 'GET', query: { 'hub.mode': 'subscribe', 'hub.verify_token': 'verify-me', 'hub.challenge': '777' } }, res);
  assert.equal(res.code, 200); assert.equal(res.body, '777');
  res = mockRes();
  await handler({ method: 'GET', query: { 'hub.mode': 'subscribe', 'hub.verify_token': 'nope', 'hub.challenge': '777' } }, res);
  assert.equal(res.code, 403);
});

test('bad signature is rejected and nothing is sent', async () => {
  const calls = setupFetch('hi');
  const res = mockRes();
  await handler(post(payload('m1', 'hello'), { sig: 'sha256=' + '00'.repeat(32) }), res);
  assert.equal(res.code, 401); assert.equal(calls.length, 0);
});

test('valid message gets a Claude reply sent back on WhatsApp', async () => {
  const calls = setupFetch('We are open 24 hours, every day.');
  const res = mockRes();
  await handler(post(payload('m2', 'Are you open now?')), res);
  assert.equal(res.code, 200);
  const claude = calls.find((c) => String(c.url).includes('anthropic.com'));
  assert.ok(claude.body.system[0].text.includes('ST-CAP-001'), 'catalogue is in the prompt');
  assert.equal(claude.body.messages[0].role, 'user');
  assert.ok(claude.body.messages[0].content.includes('Are you open now?'));
  const sent = calls.filter((c) => String(c.url).includes('/12345/messages') && c.body.type === 'text');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.to, '2347011111111');
  assert.equal(sent[0].body.text.body, 'We are open 24 hours, every day.');
});

test('retried webhook (same message id) is answered once', async () => {
  const calls = setupFetch('Hello!');
  await handler(post(payload('m3', 'hi')), mockRes());
  await handler(post(payload('m3', 'hi')), mockRes());
  assert.equal(calls.filter((c) => String(c.url).includes('anthropic.com')).length, 1);
});

test('conversation history is passed on the next message', async () => {
  const calls = setupFetch('Sure.');
  await handler(post(payload('m4', 'Do you have caps?', '2347022222222')), mockRes());
  await handler(post(payload('m5', 'What sizes?', '2347022222222')), mockRes());
  const second = calls.filter((c) => String(c.url).includes('anthropic.com'))[1].body.messages;
  assert.deepEqual(second.map((m) => m.role), ['user', 'assistant', 'user']);
});

test('[HANDOFF] is stripped from the customer reply and the owner is told', async () => {
  const calls = setupFetch('A team member will reply shortly. [HANDOFF]');
  await handler(post(payload('m6', 'I want a person', '2347033333333')), mockRes());
  const texts = calls.filter((c) => c.body && c.body.type === 'text');
  assert.equal(texts[0].body.to, '2347033333333');
  assert.ok(!texts[0].body.text.body.includes('HANDOFF'));
  assert.equal(texts[1].body.to, '2348000000000');
  assert.ok(texts[1].body.text.body.includes('needs a person'));
});

test('Claude outage sends a polite fallback instead of silence', async () => {
  const calls = [];
  global.fetch = async (url, opts) => {
    calls.push({ url, body: opts && opts.body ? JSON.parse(opts.body) : null });
    if (String(url).includes('anthropic.com')) return { ok: false, status: 529, text: async () => 'overloaded' };
    return { ok: true, text: async () => '' };
  };
  await handler(post(payload('m7', 'hello', '2347044444444')), mockRes());
  const sent = calls.find((c) => c.body && c.body.type === 'text');
  assert.ok(sent.body.text.body.includes('team member'));
});

test('signature check works when the platform already parsed the body (unicode escaped like Meta)', async () => {
  const calls = setupFetch('Sannu!');
  const body = payload('m8', 'Sannu, ina kwana 😊 ɗan', '2347055555555');
  const metaBytes = Buffer.from(handler._test.metaEscape(body));
  const res = mockRes();
  await handler({ method: 'POST', headers: { 'x-hub-signature-256': sign(metaBytes) }, body }, res);
  assert.equal(res.code, 200);
  assert.equal(calls.filter((c) => String(c.url).includes('anthropic.com')).length, 1);
});

test('voice notes and photos produce a prompt note, not a crash', async () => {
  const calls = setupFetch('Please type your message.');
  const b = { entry: [{ changes: [{ value: { messages: [{ id: 'm9', from: '2347066666666', type: 'audio', audio: { id: 'x' } }] } }] }] };
  const res = mockRes();
  await handler(post(b), res);
  assert.equal(res.code, 200);
  const claude = calls.find((c) => String(c.url).includes('anthropic.com'));
  assert.ok(claude.body.messages[0].content.includes('voice note'));
});
