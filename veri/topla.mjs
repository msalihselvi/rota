// Her çalıştığında rotaların o anki (canlı trafikli) süresini ölçer,
// veri/olcumler/YYYY-MM.csv dosyasına ekler ve son 1 yılın özetini veri/ozet.json'a yazar.
// GitHub Actions ile 15 dakikada bir çalışır (.github/workflows/topla.yml).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const TOKEN = process.env.MAPBOX_TOKEN;
if (!TOKEN) { console.error('MAPBOX_TOKEN yok'); process.exit(1); }
const rotalar = JSON.parse(fs.readFileSync(path.join(DIR, 'rotalar.json'), 'utf8'));

// Türkiye saati (UTC+3, yaz saati yok)
const trNow = new Date(Date.now() + 3 * 3600e3);
const ay = trNow.toISOString().slice(0, 7);
const zaman = trNow.toISOString().slice(0, 16); // 2026-12-07T17:15 (TR saati)

const olcDir = path.join(DIR, 'olcumler');
fs.mkdirSync(olcDir, { recursive: true });
const csv = path.join(olcDir, ay + '.csv');
if (!fs.existsSync(csv)) fs.writeFileSync(csv, 'zaman,rota,sure_sn,normal_sn,km\n');

for (const r of rotalar) {
  const url = `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${r.from.join(',')};${r.to.join(',')}?overview=false&alternatives=true&access_token=${TOKEN}`;
  try {
    const j = await (await fetch(url)).json();
    if (j.code !== 'Ok') throw new Error(j.message || j.code);
    const b = j.routes.reduce((a, c) => (a.duration <= c.duration ? a : c));
    fs.appendFileSync(csv, `${zaman},${r.id},${Math.round(b.duration)},${Math.round(b.duration_typical || b.duration)},${(b.distance / 1000).toFixed(1)}\n`);
    console.log(r.id, Math.round(b.duration / 60), 'dk');
  } catch (e) { console.error(r.id, e.message); }
}

// ---- Özet: son 365 gün, rota × haftanın günü × 15 dk dilim → ortanca süre ----
const sinir = new Date(trNow.getTime() - 365 * 864e5).toISOString().slice(0, 16);
const kova = {};
for (const f of fs.readdirSync(olcDir).filter(f => f.endsWith('.csv')).sort()) {
  for (const line of fs.readFileSync(path.join(olcDir, f), 'utf8').split('\n').slice(1)) {
    const [z, id, sn] = line.split(',');
    if (!sn || z < sinir) continue;
    const d = new Date(z + ':00Z'); // TR saati, UTC gibi okunur (sadece gün/saat için)
    const dilim = d.getUTCHours() * 4 + Math.floor(d.getUTCMinutes() / 15);
    ((kova[id] ??= {})[d.getUTCDay() + '-' + dilim] ??= []).push(+sn);
  }
}
const ozet = { guncel: zaman, gun: 365, rotalar: {} };
for (const r of rotalar) {
  const k = kova[r.id] || {}, o = {};
  for (const [key, arr] of Object.entries(k)) {
    arr.sort((a, b) => a - b);
    o[key] = [arr[Math.floor(arr.length / 2)], arr.length, arr[Math.floor(arr.length * 0.9)] ?? arr.at(-1)]; // ortanca, adet, %90
  }
  ozet.rotalar[r.id] = { ad: r.ad, from: r.from, to: r.to, d: o };
}
fs.writeFileSync(path.join(DIR, 'ozet.json'), JSON.stringify(ozet));
