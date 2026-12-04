import http from 'node:http';
import crypto from 'node:crypto';
import { pickReply } from './replies.js';
import { createLeadStore } from './leads.js';

const env = process.env;
const PORT = Number(env.PORT || 3000);
const VERIFY_TOKEN = env.VERIFY_TOKEN || '';
const WHATSAPP_TOKEN = env.WHATSAPP_TOKEN || '';
const PHONE_NUMBER_ID = env.PHONE_NUMBER_ID || '';
const APP_SECRET = env.APP_SECRET || '';
const BUSINESS_NAME = env.BUSINESS_NAME || 'مكتب النيل للعقارات';
const HANDOFF_PHONE = env.HANDOFF_PHONE || '';
const LEADS_FILE = env.LEADS_FILE || 'leads.csv';

const store = createLeadStore(LEADS_FILE);
const processed = new Set(); // منع تكرار نفس الرسالة (ميتا ممكن تعيد الإرسال)

export function validSignature(raw, header, secret) {
  if (!secret) return true; // التحقق اختياري
  if (!header || !header.startsWith('sha256=')) return false;
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  const got = header.slice(7);
  return got.length === expected.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected));
}

async function sendText(to, body) {
  if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID) return { skipped: true };
  const res = await fetch(`https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body } }),
  });
  if (!res.ok) console.error('send failed', res.status, await res.text());
  return { ok: res.ok };
}

export async function handleEvent(payload) {
  const out = [];
  for (const entry of payload?.entry || []) {
    for (const change of entry.changes || []) {
      const v = change.value || {};
      const names = Object.fromEntries((v.contacts || []).map((c) => [c.wa_id, c.profile?.name || '']));
      for (const m of v.messages || []) {
        if (processed.has(m.id)) continue;
        processed.add(m.id);
        if (processed.size > 5000) processed.delete(processed.values().next().value);
        const text = m.type === 'text' ? m.text?.body || '' : `[${m.type}]`;
        const reply = pickReply(text, { business: BUSINESS_NAME, phone: HANDOFF_PHONE });
        const isNew = store.add({ phone: m.from, name: names[m.from] || '', text, intent: reply.intent });
        await sendText(m.from, reply.text);
        out.push({ from: m.from, intent: reply.intent, newLead: isNew });
      }
    }
  }
  return out;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'GET' && url.pathname === '/health') {
    res.writeHead(200).end('ok');
    return;
  }
  if (url.pathname !== '/webhook') {
    res.writeHead(404).end();
    return;
  }
  if (req.method === 'GET') {
    const ok = VERIFY_TOKEN && url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === VERIFY_TOKEN;
    if (ok) res.writeHead(200, { 'Content-Type': 'text/plain' }).end(url.searchParams.get('hub.challenge') || '');
    else res.writeHead(403).end();
    return;
  }
  if (req.method === 'POST') {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 1_000_000) req.destroy();
      else chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks);
      if (!validSignature(raw, req.headers['x-hub-signature-256'], APP_SECRET)) {
        res.writeHead(401).end();
        return;
      }
      res.writeHead(200).end(); // رد فوري، والمعالجة بعد كده
      try {
        handleEvent(JSON.parse(raw.toString('utf8'))).catch((e) => console.error(e));
      } catch (e) {
        console.error('bad payload');
      }
    });
    return;
  }
  res.writeHead(405).end();
});

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  if (!VERIFY_TOKEN) console.warn('تنبيه: VERIFY_TOKEN فاضي، التحقق من الـ webhook هيفشل.');
  server.listen(PORT, () => console.log(`bot on :${PORT}`));
}
export { server };
