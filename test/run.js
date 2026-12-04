import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-'));
const file = path.join(dir, 'leads.csv');
const env = { ...process.env, PORT: '3917', VERIFY_TOKEN: 'abc', APP_SECRET: 'shh', LEADS_FILE: file, WHATSAPP_TOKEN: '', PHONE_NUMBER_ID: '' };
const p = spawn('node', ['src/server.js'], { env, stdio: 'inherit' });
await new Promise((r) => setTimeout(r, 700));
const base = 'http://localhost:3917';
try {
  let r = await fetch(`${base}/webhook?hub.mode=subscribe&hub.verify_token=abc&hub.challenge=123`);
  assert.equal(await r.text(), '123');
  r = await fetch(`${base}/webhook?hub.mode=subscribe&hub.verify_token=bad&hub.challenge=123`);
  assert.equal(r.status, 403);

  const body = JSON.stringify({ entry: [{ changes: [{ value: { contacts: [{ wa_id: '201000000000', profile: { name: 'عميل تجريبي' } }], messages: [{ id: 'm1', from: '201000000000', type: 'text', text: { body: 'عايز شقة في المنصورة بكام؟' } }] } }] }] });
  r = await fetch(`${base}/webhook`, { method: 'POST', body });
  assert.equal(r.status, 401);
  const sig = 'sha256=' + crypto.createHmac('sha256', 'shh').update(body).digest('hex');
  for (let i = 0; i < 2; i++) {
    r = await fetch(`${base}/webhook`, { method: 'POST', body, headers: { 'x-hub-signature-256': sig } });
    assert.equal(r.status, 200);
  }
  await new Promise((r) => setTimeout(r, 300));
  const rows = fs.readFileSync(file, 'utf8').trim().split('\n');
  assert.equal(rows.length, 2, 'header + one lead');
  assert.match(rows[1], /عميل تجريبي/);
  console.log('كل الاختبارات عدّت');
} finally {
  p.kill();
}
