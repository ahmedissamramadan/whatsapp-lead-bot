import fs from 'node:fs';

const HEADER = 'التاريخ,الرقم,الاسم,أول رسالة,النية\n';

// بيمنع حقن الصيغ في Excel/Sheets (= + - @) ويقفل الفواصل والأسطر
export function csvCell(v) {
  let s = String(v ?? '').replace(/\r?\n/g, ' ').trim();
  if (/^[=+\-@\t]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

export function createLeadStore(file) {
  const seen = new Set();
  if (fs.existsSync(file)) {
    const lines = fs.readFileSync(file, 'utf8').split('\n').slice(1);
    for (const l of lines) {
      const m = l.match(/^"[^"]*","([^"]*)"/);
      if (m) seen.add(m[1]);
    }
  } else {
    fs.writeFileSync(file, '\uFEFF' + HEADER);
  }
  return {
    has: (phone) => seen.has(phone),
    // بيسجل أول رسالة لكل رقم بس
    add({ phone, name, text, intent }) {
      if (seen.has(phone)) return false;
      seen.add(phone);
      const row = [new Date().toISOString(), phone, name, text, intent].map(csvCell).join(',') + '\n';
      fs.appendFileSync(file, row);
      return true;
    },
  };
}
