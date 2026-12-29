// Ishchi oqim: Sentinel-2 fayllarini (COG) bo'lak-bo'lak o'qiydi, rasm chizadi va dalalar NDVI'sini hisoblaydi.
"use strict";
importScripts("geo.js");

const heads = new Map();
const sleep = ms => new Promise(r => setTimeout(r, ms));

// brauzer bitta manzilga 6 ta ulanish ochadi; o'sha omborning uchta rasmiy manzili navbatlashsa, yuklash tezlashadi. Bo'lak doim bir manzildan olinadi, kesh saqlanadi
const OMBOR = /^https:\/\/([\w-]+)\.s3\.us-west-2\.amazonaws\.com\//, MANZIL = ["https://$1.s3.us-west-2.amazonaws.com/", "https://s3.us-west-2.amazonaws.com/$1/", "https://s3.dualstack.us-west-2.amazonaws.com/$1/"];
async function range(url, from, len) {
  for (let t = 0; ; t++) {
    const uz = new AbortController(); let soat; const kut = () => { clearTimeout(soat); soat = setTimeout(() => uz.abort(new Error("internet javob bermayapti")), 45000); }; // jami vaqt emas, jimlik o'lchanadi: sekin internetda kelayotgan bo'lak uzilmaydi
    try {
      kut(); const r = await fetch(url.replace(OMBOR, MANZIL[(Math.floor(from / 1009) + url.charCodeAt(url.length - 5) + t) % 3]), { headers: { Range: `bytes=${from}-${from + len - 1}` }, signal: uz.signal });
      if (r.status !== 206) { const e = new Error(`Surat serveri javobi: ${r.status}`); e.fatal = r.status < 500 && r.status !== 429; throw e; }
      const q = [], o = r.body.getReader(); let n = 0; for (;;) { kut(); const { done, value } = await o.read(); if (done) break; q.push(value); n += value.length; } const b = new Uint8Array(n); let k = 0; for (const x of q) { b.set(x, k); k += x.length; } return b.buffer;
    } catch (e) { if (e.fatal || t === 3) throw e; clearTimeout(soat); await sleep(600 * 2 ** t); } finally { clearTimeout(soat); }
  }
}

async function readHead(url) {
  const b = await range(url, 0, 65536), d = new DataView(b), le = d.getUint16(0) === 0x4949;
  const u16 = o => d.getUint16(o, le), u32 = o => d.getUint32(o, le);
  if (u16(2) !== 42) throw new Error("Kutilmagan surat formati");
  const levels = []; let geo = null;
  for (let o = u32(4); o && o < b.byteLength - 6;) {
    const T = {}, c = u16(o);
    for (let i = 0; i < c; i++) {
      const p = o + 2 + 12 * i, ty = u16(p + 2), n = u32(p + 4), sz = { 3: 2, 4: 4, 12: 8 }[ty];
      if (!sz) continue;
      const q = sz * n <= 4 ? p + 8 : u32(p + 8);
      if (q + sz * n > b.byteLength) continue;
      T[u16(p)] = Array.from({ length: n }, (_, k) => ty === 3 ? u16(q + 2 * k) : ty === 4 ? u32(q + 4 * k) : d.getFloat64(q + 8 * k, le));
    }
    if (T[33922]) geo = { ox: T[33922][3], oy: T[33922][4], res: T[33550][0] };
    if (T[324] && T[325] && T[322]) {
      if (T[259][0] !== 8) throw new Error("Kutilmagan siqish turi");
      levels.push({ w: T[256][0], h: T[257][0], t: T[322][0], pred: T[317]?.[0] ?? 1, spp: T[277]?.[0] ?? 1, bits: T[258][0], off: T[324], cnt: T[325] });
    }
    o = u32(o + 2 + 12 * c);
  }
  if (!geo || !levels.length) throw new Error("Surat sarlavhasi o'qilmadi");
  for (const L of levels) { L.res = geo.res * levels[0].w / L.w; L.nx = Math.ceil(L.w / L.t); }
  return { ...geo, levels, le };
}
function head(url) {
  if (!heads.has(url)) { const p = readHead(url); heads.set(url, p); p.catch(() => heads.delete(url)); if (heads.size > 90) heads.delete(heads.keys().next().value); }
  return heads.get(url);
}

async function tile(url, L, i) { // -> Uint8Array | Uint16Array | null (bo'sh bo'lak)
  if (!L.cnt[i]) return null;
  const z = new Blob([await range(url, L.off[i], L.cnt[i])]).stream().pipeThrough(new DecompressionStream("deflate"));
  const buf = await new Response(z).arrayBuffer(), px = L.bits === 16 ? new Uint16Array(buf) : new Uint8Array(buf);
  if (L.pred === 2) { const row = L.t * L.spp, s = L.spp; for (let o = 0; o < px.length; o += row) for (let k = o + s, e = o + row; k < e; k++) px[k] += px[k - s]; }
  return px;
}

// NDVI rang shkalasi (interfeysdagi bilan bir xil)
const RAMP = [[-.1, 120, 132, 150], [.1, 176, 146, 110], [.2, 214, 186, 128], [.35, 232, 214, 120], [.5, 160, 200, 84], [.65, 74, 164, 62], [.85, 10, 98, 48]];
const LUT = new Uint32Array(1101);
for (let i = 0; i <= 1100; i++) {
  const v = i / 1000 - .1; let k = 1; while (k < RAMP.length - 1 && v > RAMP[k][0]) k++;
  const p = RAMP[k - 1], q = RAMP[k], t = Math.max(0, Math.min(1, (v - p[0]) / (q[0] - p[0]))), c = j => Math.round(p[j] + (q[j] - p[j]) * t);
  LUT[i] = 255 << 24 | c(3) << 16 | c(2) << 8 | c(1);
}

// ---------- dalalarni 20 m li to'rga tushirish ----------
let G = null, runs = null, runs10 = null; // 20 m li va 10 m li to'r
const R = 20, E0 = 100000, N0 = 4700000; // butun viloyat uchun umumiy to'r boshi (20 ga karrali)
const r10 = () => runs10 ??= rasterize(10);
function rasterize(R) {
  const F = [], Y = [], X0 = [], X1 = [], P = [], C = []; let np = 0; const start = new Uint32Array(G.n + 1), box = new Float64Array(4 * G.n);
  for (let i = 0; i < G.n; i++) {
    const segs = []; let y0 = 1e9, y1 = -1e9, e0 = 1e9, e1 = -1e9;
    for (let r = G.fr[i]; r < G.fr[i + 1]; r++) {
      let px, py;
      for (let k = G.rs[r]; k < G.rs[r + 1]; k++) {
        const [E, N] = GEO.utm(G.xy[2 * k] / 2 ** 32, G.xy[2 * k + 1] / 2 ** 32), x = (E - E0) / R, y = (N0 - N) / R;
        if (k > G.rs[r]) segs.push([px, py, x, y]);
        px = x; py = y; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < e0) e0 = x; if (x > e1) e1 = x;
      }
    }
    box.set([e0, y0, e1, y1], 4 * i);
    const rows = [];
    for (let y = Math.max(0, Math.ceil(y0 - .5)); y + .5 <= y1; y++) {
      const c = y + .5, xs = [];
      for (const s of segs) if ((s[1] > c) !== (s[3] > c)) xs.push(s[0] + (c - s[1]) * (s[2] - s[0]) / (s[3] - s[1]));
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) { const a = Math.ceil(xs[k] - .5), b = Math.floor(xs[k + 1] - .5); if (b >= a) rows.push([y, a, b]); }
    }
    // chetdagi aralash piksellarni tashlaymiz: qo'shni yo'l, ariq va dalalar qiymatni buzmasin
    for (const [y, a, b] of rows) { const cut = b - a >= 4 ? 1 : 0; F.push(i); Y.push(y); X0.push(a + cut); X1.push(b - cut); C.push(cut); P.push(np); np += b - a + 1 - 2 * cut; }
    start[i + 1] = F.length;
  }
  return { R, f: Uint32Array.from(F), y: Int32Array.from(Y), a: Int32Array.from(X0), b: Int32Array.from(X1), c: Uint8Array.from(C), p: Uint32Array.from(P), np, start, box };
}

const assigned = new Map(); let DAN = 0; // faqat shu raqamdan boshlab konturlar hisoblanadi (0 = hammasi)
function assign(exts, runs, z = 1) { // z = 2: 10 m li to'r, bo'lak raqamlari bir xil
  const R = 20 / z, T = 512 * z; // har dala bitta MGRS kadridan o'qiladi, qoplanish ikki marta hisoblanmaydi
  const key = z + ":" + DAN + JSON.stringify(exts);
  if (!assigned.has(key)) {
    const own = new Uint8Array(G.n).fill(255), b = runs.box, S = 5490 * z;
    for (let i = 0; i < G.n; i++) {
      let best = 0;
      exts.forEach(([ox, oy], j) => {
        const x = (ox - E0) / R, y = (N0 - oy) / R, [x0, y0, x1, y1] = b.subarray(4 * i, 4 * i + 4);
        const w = Math.min(x1, x + S) - Math.max(x0, x), h = Math.min(y1, y + S) - Math.max(y0, y), s = w > 0 && h > 0 ? w * h : 0;
        if (s > best * 1.0001) { best = s; own[i] = j; }
      });
    }
    const need = exts.map(() => new Map());
    for (let k = 0; k < runs.f.length; k++) {
      const j = own[runs.f[k]]; if (j === 255 || runs.f[k] < DAN) continue;
      const ty = Math.floor((runs.y[k] - (N0 - exts[j][1]) / R) / T), c = (exts[j][0] - E0) / R;
      if (ty < 0 || ty > 10) continue;
      for (let tx = Math.max(0, Math.floor((runs.a[k] - c) / T)); tx <= Math.min(10, Math.floor((runs.b[k] - c) / T)); tx++) {
        const t = ty * 11 + tx; let l = need[j].get(t); if (!l) need[j].set(t, l = []); l.push(k);
      }
    }
    if (assigned.size > 2) assigned.clear(); assigned.set(key, need);
  }
  return assigned.get(key);
}

// ---------- har pikselda bug'doyni aniqlash ----------
let P = null; // {kalit, erta, bahor, may, y1, y2, ny, cls}: NDVI kodlari 1 + (NDVI + 0,25) * 200
const kod = v => 1 + (v + .25) * 200;
async function pikselOqi(d, z = 1) {
  const r = await fetch((z === 2 ? "/api/piksel10/" : "/api/piksel/") + d, { headers: { "X-Agro": "sayt" } }); if (!r.ok) throw new Error(`${d} piksellari ochilmadi`);
  const a = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); if (a.length !== (z === 2 ? r10() : runs).np) throw new Error(`${d} piksel fayli eskirgan, qayta hisoblang`); return a;
}
async function belgilar(y, dates, alohida, nusxa, z = 1) { // mavsum davomidagi eng yuqori va eng past qiymatlar
  const kalit = z + ":" + y + ":" + dates.join() + nusxa; if (P?.kalit === kalit) return P; const N = (z === 2 ? r10() : runs).np, u = () => new Uint8Array(N);
  const Q = { kalit, z, erta: u(), bahor: u(), y1: u().fill(255), y2: u().fill(255), ny: u(), may: u().fill(255), cls: u() };
  for (const d of dates) {
    const a = await pikselOqi(d, z), m = d.slice(5), er = m >= "02-10" && m <= "04-15", ba = m >= "03-10" && m <= "05-20", yo = m >= "06-03" && m <= "07-20", my = m >= "04-20" && m <= "05-10";
    for (let i = 0; i < N; i++) { const v = a[i]; if (!v) continue; if (er && v > Q.erta[i]) Q.erta[i] = v; if (ba && v > Q.bahor[i]) Q.bahor[i] = v; if (my && v < Q.may[i]) Q.may[i] = v; if (yo) { Q.ny[i]++; if (v < Q.y1[i]) { Q.y2[i] = Q.y1[i]; Q.y1[i] = v; } else if (v < Q.y2[i]) Q.y2[i] = v; } }
  }
  return alohida ? Q : P = Q;
}

// ---------- kuzgi bug'doy, har katakda ----------
// G'o'zapoya tagiga ekilgan bug'doy oktabrda ochiq tuproq bo'lib ko'rinmaydi, shuning uchun besh davr qiymati birga solishtiriladi. Surat yetishmagan davr "yo'q" deb olinadi.
let Z = null; // {kalit, w: [5 davrdagi eng yuqori qiymat], cls}
const DAVR = [["09-10", "09-30"], ["10-10", "10-31"], ["11-01", "11-13"], ["11-14", "11-25"], ["11-26", "12-31"]], CHET = [.1, .14, .18, .22, .26, .3, .36, .44, .55], QUTI = new Uint8Array(256);
for (let v = 1; v < 256; v++) { const x = (v - 1) / 200 - .25; let k = 0; while (k < CHET.length && x >= CHET[k]) k++; QUTI[v] = k; } QUTI[0] = 10; // 10 = surat yo'q
async function kuzOqi(y, dates, nusxa, z = 1) {
  const kalit = z + ":" + y + ":" + dates.join() + nusxa; if (Z?.kalit === kalit) return Z; Z = null; const N = (z === 2 ? r10() : runs).np, w = DAVR.map(() => new Uint8Array(N));
  for (const d of dates) { const m = d.slice(5), j = d.slice(0, 4) == y - 1 ? DAVR.findIndex(([a, b]) => m >= a && m <= b) : m <= "02-10" ? 4 : -1; if (j < 0) continue; const a = await pikselOqi(d, z), q = w[j]; for (let i = 0; i < N; i++) if (a[i] > q[i]) q[i] = a[i]; }
  return Z = { kalit, z, w, cls: new Uint8Array(N) };
}
const kuzKod = (w, i) => (((QUTI[w[0][i]] * 11 + QUTI[w[1][i]]) * 11 + QUTI[w[2][i]]) * 11 + QUTI[w[3][i]]) * 11 + QUTI[w[4][i]];

// bulut va soyaning xira cheti ham NDVI'ni pasaytiradi, shuning uchun niqobni 3 katak (60 m) kengaytiramiz
function kengay(c) {
  const S = 512, K = 3, a = new Uint8Array(S * S), b = new Uint8Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = c[y * S + x]; if (v === 3 || v === 8 || v === 9 || v === 10) for (let k = Math.max(0, x - K); k <= Math.min(S - 1, x + K); k++) a[y * S + k] = 1; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (a[y * S + x]) for (let k = Math.max(0, y - K); k <= Math.min(S - 1, y + K); k++) b[k * S + x] = 1;
  return b;
}
// yupqa tuman yoki erib ulgurmagan qor: ko'k nur qizilga nisbatan ko'tariladi (toza tuproqda 0,55-0,7, tumanda 0,8 dan yuqori)
const tuman = (b, p) => b > 850 && b > .8 * p;

function katak(ids, cls, r, tx, ty, f, rang) { // 512x512 lik rasm bo'lagi, har katak o'z sinfi rangida. f: har nechanchi katak olinadi (uzoqdan)
  const T = 512, img = new ImageData(T, T), d = new Uint32Array(img.data.buffer), x0 = tx * T, y0 = ty * T, h = f >> 1, P = Uint32Array.from(rang, c => (255 << 24 | parseInt(c.slice(5), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0); let bor = false;
  const satr = (k, a, b, ust) => { const y = (r.y[k] - h) / f - y0; if (y < 0 || y >= T || y % 1) return; const p = r.p[k] - r.a[k]; for (let x = Math.max(Math.ceil((a - h) / f), x0), e = Math.min(Math.floor((b - h) / f), x0 + T - 1); x <= e; x++) { const o = y * T + x - x0; if (ust || !d[o]) { d[o] = P[cls[p + Math.max(r.a[k], Math.min(r.b[k], x * f + h))]]; bor = true; } } };
  for (const i of ids) for (let k = r.start[i]; k < r.start[i + 1]; k++) satr(k, r.a[k], r.b[k], true);
  for (const i of ids) for (let k = r.start[i]; k < r.start[i + 1]; k++) if (r.c[k]) satr(k, r.a[k] - 1, r.b[k] + 1, false); // hisobdan tashlangan chet katak qo'shnisining rangini oladi
  if (f === 1 && bor) { const s = d.slice(); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const o = y * T + x; if (!s[o]) d[o] = x && s[o - 1] || x < T - 1 && s[o + 1] || y && s[o - T] || y < T - 1 && s[o + T] || 0; } } // kontur chizig'igacha to'ladi, ortig'ini xarita kesadi
  return bor ? createImageBitmap(img) : null;
}
// Kompyuter hisoblagan kataklar saqlanadi, telefon yuzlab MB surat o'rniga shuni oladi. Fayl: 1 bayt z, keyin har katak sinfi
const KOMP = ["127.0.0.1", "localhost"].includes(self.location.hostname);
async function tayyorBayt(nom) { const r = await fetch("/api/tayyor/" + nom, { headers: { "X-Agro": "sayt" } }); if (!r.ok) throw new Error("Tayyor hisob hali yo'q. Kompyuterdagi dasturni bir marta oching."); return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); }
async function tayyorOl(nom, z) { const a = await tayyorBayt(nom); if (a[0] !== z || a.length - 1 !== (z === 2 ? r10() : runs).np) throw new Error("Tayyor hisob eskirgan. Kompyuterdagi dasturni oching."); return a.subarray(1); }
async function tayyorSaqla(nom, z, cls) { if (!KOMP) return; try { const b = await new Response(new Blob([new Uint8Array([z]), cls]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer(); for (let k = 0; ; k++) try { const r = await fetch("/api/tayyor/" + nom, { method: "POST", headers: { "X-Agro": "sayt" }, body: b }); if (!r.ok) throw new Error(await r.text()); return; } catch (e) { if (k === 2) throw e; await sleep(1500); } } catch (e) { console.warn("tayyor hisob saqlanmadi:", e.message); } }
const sana4 = (r, cls, n) => { const son = new Uint32Array(n * G.n); for (let k = 0; k < r.f.length; k++) { const f = n * r.f[k]; for (let i = r.p[k], e = i + r.b[k] - r.a[k] + 1; i < e; i++) son[f + cls[i]]++; } return son; };
const DO = {
  async bugdoy({ y, dates, q, alohida, nusxa, z, tayyor }) { // -> har dala uchun piksellar soni: bug'doy, ehtimoliy, boshqa, noma'lum
    if (tayyor) { const cls = await tayyorOl(y, z); if (!alohida) P = { z, cls }; return sana4(z === 2 ? r10() : runs, cls, 4); }
    const Q = await belgilar(y, dates, alohida, nusxa, z), runs1 = z === 2 ? r10() : runs, n = Q.cls.length, son = new Uint32Array(4 * G.n), K = kod;
    const b0 = K(q.bahor), z0 = K(q.yoz), f0 = q.farq * 200, e0 = K(q.erta), b1 = b0 - 20, z1 = z0 + 16, f1 = f0 - 10, e1 = e0 - 16;
    for (let i = 0; i < n; i++) {
      const b = Q.bahor[i], k = Q.ny[i]; if (!b || !k || !Q.erta[i]) { Q.cls[i] = 3; continue; }
      // yozda bitta past qiymat yetarli emas: beda o'rimi ham bir marta pasayadi
      const s = k >= 3 ? Q.y2[i] : Q.y1[i];
      // bug'doy aprel oxiri va may boshida eng yashil bo'ladi; shu payt qurigan bo'lsa, u o't yoki erta o'rilgan ekin
      const m = Q.may[i], t = m === 255 ? 1 : (m - 51) / (b - 51); if (t < .55) { Q.cls[i] = 2; continue; }
      Q.cls[i] = t >= .7 && b >= b0 && Q.erta[i] >= e0 && s <= z0 && b - s >= f0 ? 0 : b >= b1 && Q.erta[i] >= e1 && s <= z1 && b - s >= f1 ? 1 : 2;
    }
    for (let k = 0; k < runs1.f.length; k++) { const f = 4 * runs1.f[k]; for (let i = runs1.p[k], e = i + runs1.b[k] - runs1.a[k] + 1; i < e; i++) son[f + Q.cls[i]]++; }
    await tayyorSaqla(y, z, Q.cls); if (z === 2 && P === Q) P = { z, cls: Q.cls }; return son; // 10 m da davr qiymatlari 120 MB joy oladi, kerak bo'lsa qayta o'qiladi
  },
  async kuz({ y, dates, T, yuqori, orta, nusxa, z, tasdiq = [], toliq = [], rad = [], tayyor }) { // -> har dala uchun kataklar soni: yuqori, o'rtacha, ko'karmagan, noma'lum, yashil lekin turi aniq emas
    if (tayyor) { // telefonda belgilangan dala darrov ko'rinadi, aniq hisobni kompyuter keyingi soatda yangilaydi
      const cls = await tayyorOl("kuz", z), r = z === 2 ? r10() : runs, har = (f, fn) => { for (let k = r.start[f]; k < r.start[f + 1]; k++) for (let i = r.p[k], e = i + r.b[k] - r.a[k] + 1; i < e; i++) fn(i); };
      for (const f of tasdiq) { let bor = false; har(f, i => { if (cls[i] === 0) bor = true; }); if (!bor || toliq.includes(f)) har(f, i => { if (cls[i] !== 3) cls[i] = 0; }); } for (const f of rad) har(f, i => { if (cls[i] < 2) cls[i] = 4; });
      Z = { z, cls }; return sana4(r, cls, 5);
    }
    const q = await kuzOqi(y, dates, nusxa, z), runs1 = z === 2 ? r10() : runs, w = q.w, N = runs1.np, son = new Uint32Array(5 * G.n), och = kod(.28);
    for (let i = 0; i < N; i++) { const a = w[2][i], b = w[4][i] || w[3][i]; if (!a && !b) { q.cls[i] = 3; continue; } const p = T[kuzKod(w, i)] / 200; q.cls[i] = p >= yuqori ? 0 : p >= orta ? 1 : (b || a) < och ? 2 : 4; }
    // joyida tekshirilgan dalalar: tasdiqlanganida hozir yashil turgan kataklar bug'doy, "bug'doy emas" deyilganida hech biri emas
    const ber = (ids, fn) => { for (const f of ids) for (let k = runs1.start[f]; k < runs1.start[f + 1]; k++) for (let i = runs1.p[k], e = i + runs1.b[k] - runs1.a[k] + 1; i < e; i++) if (q.cls[i] !== 3) q.cls[i] = fn(w[4][i] || w[3][i] || w[2][i], q.cls[i]); };
    // maysa hali siyrak bo'lsa (yashil katak 25% dan kam, u ham ko'pincha chetdagi daraxt va ariq bo'yi), surat dalani bo'la olmaydi: joyida ko'rilgani uchun butun dala bug'doy
    for (const f of tasdiq) { let bor = 0, ya = 0; const h = w[4], b = kod(.2); for (let k = runs1.start[f]; k < runs1.start[f + 1]; k++) for (let i = runs1.p[k], e = i + runs1.b[k] - runs1.a[k] + 1; i < e; i++) if (q.cls[i] !== 3) { bor++; if ((h[i] || w[3][i] || w[2][i]) >= b) ya++; } const siyrak = ya < .25 * bor || toliq.includes(f); // to'liq: butun kontur bug'doy ekani hujjatdan ma'lum
      ber([f], v => siyrak || v >= b ? 0 : 2); }
    ber(rad, (v, c) => c === 2 ? 2 : 4);
    for (let k = 0; k < runs1.f.length; k++) { const f = 5 * runs1.f[k]; for (let i = runs1.p[k], e = i + runs1.b[k] - runs1.a[k] + 1; i < e; i++) son[f + q.cls[i]]++; }
    await tayyorSaqla("kuz", z, q.cls); Z = { z: q.z, cls: q.cls }; return son; // davr qiymatlari kerak emas, 100 MB xotira bo'shaydi
  },
  kataklar({ ids, kuz, z, tx, ty, f, rang }) { // xaritaning bitta bo'lagidagi kataklar
    const P1 = kuz ? Z : P; return P1?.cls && (P1.z === 2) === (z === 2) ? katak(ids, P1.cls, z === 2 ? r10() : runs, tx, ty, f, rang) : null; },
  async katOl({ vil, nom, kuz }) { // birga ko'rinish: viloyatning tayyor kataklari. -> z (2 = 10 m)
    const a = await tayyorBayt(vil + "/" + nom), z = a[0]; if (a.length - 1 !== (z === 2 ? r10() : runs).np) throw new Error("Tayyor hisob eskirgan, keyingi soatda yangilanadi."); Z = P = null; if (kuz) Z = { z, cls: a.subarray(1) }; else P = { z, cls: a.subarray(1) }; return z; },
  kuzJoy() { // har dalada bug'doy (bo'lmasa, ehtimoliy) kataklarining o'rtasiga eng yaqin katak: [uzunlik, kenglik]
    if (!Z?.cls) return null; const q = Z.z === 2 ? r10() : runs, n = G.n, o = new Float64Array(2 * n).fill(NaN);
    for (let i = 0; i < n; i++) for (const c of [0, 1]) {
      let X = 0, Y = 0, k = 0; const har = fn => { for (let r = q.start[i]; r < q.start[i + 1]; r++) { const p = q.p[r] - q.a[r]; for (let x = q.a[r]; x <= q.b[r]; x++) if (Z.cls[p + x] === c) fn(x, q.y[r]); } };
      har((x, y) => { X += x; Y += y; k++; }); if (!k) continue; X /= k; Y /= k; let d = 1 / 0, bx = 0, by = 0; har((x, y) => { const s = (x - X) ** 2 + (y - Y) ** 2; if (s < d) { d = s; bx = x; by = y; } });
      const l = GEO.lonlat(...GEO.merc(E0 + (bx + .5) * q.R, N0 - (by + .5) * q.R)); o[2 * i] = l[0]; o[2 * i + 1] = l[1]; break;
    }
    return o;
  },
  geo({ buf, meta }) { GEO.zona(meta.zona || 43); G = GEO.layer(buf, meta); runs = rasterize(20); runs10 = null; return { runs: runs.f.length, np: runs.np }; },
  async head({ url }) { const h = await head(url); return { ox: h.ox, oy: h.oy, levels: h.levels.map(l => ({ w: l.w, h: l.h, t: l.t, res: l.res, nx: l.nx })) }; },
  plan({ exts }) { return assign(exts, runs).map(m => [...m.keys()]); },
  async ortacha10({ d }) { // 10 m li kataklardan dala NDVI'si * 10000
    const a = await pikselOqi(d, 2), q = r10(), S = new Float64Array(G.n), C = new Uint32Array(G.n), A = new Uint32Array(G.n), v = new Int16Array(G.n).fill(-32768);
    for (let k = 0; k < q.f.length; k++) { const f = q.f[k]; for (let i = q.p[k], e = i + q.b[k] - q.a[k] + 1; i < e; i++) { A[f]++; if (a[i]) { S[f] += (a[i] - 1) / 200 - .25; C[f]++; } } }
    for (let i = 0; i < G.n; i++) if (C[i] >= Math.max(4, .6 * A[i])) v[i] = Math.round(S[i] / C[i] * 1e4); return v;
  },
  np10() { return r10().np; },
  dan({ dan }) { DAN = dan; const q = r10(), k = q.start[dan]; return k < q.p.length ? q.p[k] : q.np; }, // -> birinchi yangi katakning o'rni
  plan10({ exts }) { return assign(exts, r10(), 2).map(m => [...m.keys()]); },
  async stat10({ exts, j, t, red, nir, scl, blue, offset }) { // 10 m li NDVI kataklari; bulut va tuman niqobi 20 m li kanallardan
    const runs = r10(), list = assign(exts, runs, 2)[j].get(t), [hr, hn, hs, hb] = await Promise.all([head(red), head(nir), head(scl), head(blue)]);
    const lv = (h, w, s) => { const l = h.levels.find(q => q.w === w); if (!l || l.t !== s) throw new Error("Kutilmagan surat o'lchami"); return l; };
    const ox = (exts[j][0] - E0) / 10 + t % 11 * 1024, oy = (N0 - exts[j][1]) / 10 + Math.floor(t / 11) * 1024, po = new Uint32Array(list.length), pl = new Uint32Array(list.length); let pn = 0;
    list.forEach((k, i) => { const x = Math.max(0, runs.a[k] - ox), e = Math.min(1023, runs.b[k] - ox); po[i] = runs.p[k] + x + ox - runs.a[k]; pl[i] = Math.max(0, e - x + 1); pn += pl[i]; });
    const px = new Uint8Array(pn), cloud = await tile(scl, lv(hs, 5490, 512), t); if (!cloud) return { o: po, l: pl, px };
    const yopiq = kengay(cloud), ok = o => !yopiq[o] && (cloud[o] === 4 || cloud[o] === 5 || cloud[o] === 7); let any = false;
    scan: for (const k of list) { const o = (runs.y[k] - oy >> 1) * 512; for (let x = Math.max(0, runs.a[k] - ox), e = Math.min(1023, runs.b[k] - ox); x <= e; x++) if (ok(o + (x >> 1))) { any = true; break scan; } }
    if (!any) return { o: po, l: pl, px }; const [r, n, b] = await Promise.all([tile(red, lv(hr, 10980, 1024), t), tile(nir, lv(hn, 10980, 1024), t), tile(blue, lv(hb, 5490, 512), t)]); if (!r || !n || !b) return { o: po, l: pl, px };
    let w = 0; for (const k of list) {
      const y = runs.y[k] - oy, o = y * 1024, o2 = (y >> 1) * 512, q0 = (y & ~1) * 1024;
      for (let x = Math.max(0, runs.a[k] - ox), e = Math.min(1023, runs.b[k] - ox); x <= e; x++) {
        const at = w++, c = o2 + (x >> 1); if (!ok(c) || !r[o + x]) continue; const u = q0 + (x & ~1), p20 = (r[u] + r[u + 1] + r[u + 1024] + r[u + 1025]) / 4 - offset;
        const p = Math.max(1, r[o + x] - offset), q = Math.max(1, n[o + x] - offset), nd = (q - p) / (q + p); if (p > 4000 || p > 2600 && nd < .1 || tuman(b[c] - offset, p20)) continue;
        px[at] = 1 + Math.max(0, Math.min(250, Math.round((nd + .25) * 200)));
      }
    }
    return { o: po, l: pl, px };
  },
  async stat({ exts, j, t, red, nir, scl, blue, offset }) {
    const list = assign(exts, runs)[j].get(t), [hr, hn, hs, hb] = await Promise.all([head(red), head(nir), head(scl), head(blue)]);
    const lv = h => { const l = h.levels.find(q => q.w === 5490); if (!l || l.t !== 512) throw new Error("Kutilmagan surat o'lchami"); return l; };
    const cloud = await tile(scl, lv(hs), t); if (!cloud) return { f: new Uint32Array(0), o: new Uint32Array(0) };
    const yopiq = kengay(cloud); for (let i = 0; i < cloud.length; i++) if (yopiq[i]) cloud[i] = 0;
    // bulut ostidagi bo'lakni yuklab o'tirmaymiz
    const ok = c => c === 4 || c === 5 || c === 7, ox = (exts[j][0] - E0) / R + t % 11 * 512, oy = (N0 - exts[j][1]) / R + Math.floor(t / 11) * 512;
    let any = false; scan: for (const k of list) { const o = (runs.y[k] - oy) * 512; for (let x = Math.max(0, runs.a[k] - ox), e = Math.min(511, runs.b[k] - ox); x <= e; x++) if (ok(cloud[o + x])) { any = true; break scan; } }
    const [r, n, bl] = any ? await Promise.all([tile(red, lv(hr), t), tile(nir, lv(hn), t), tile(blue, lv(hb), t)]) : [null, null, null];
    const M = new Map(), po = new Uint32Array(list.length), pl = new Uint32Array(list.length); let pn = 0;
    list.forEach((k, i) => { const x = Math.max(0, runs.a[k] - ox), e = Math.min(511, runs.b[k] - ox); po[i] = runs.p[k] + x + ox - runs.a[k]; pl[i] = Math.max(0, e - x + 1); pn += pl[i]; });
    const px = new Uint8Array(pn); let w = 0, qor = 0, kor = 0, tum = 0; // har piksel: 0 = ko'rinmadi, aks holda 1 + (NDVI + 0,25) * 200
    for (const k of list) {
      const o = (runs.y[k] - oy) * 512; let m = M.get(runs.f[k]); if (!m) M.set(runs.f[k], m = [0, 0, 0]);
      for (let x = Math.max(0, runs.a[k] - ox), e = Math.min(511, runs.b[k] - ox); x <= e; x++) {
        m[2]++; const at = w++;
        if (!r || !n || !bl || !ok(cloud[o + x]) || !r[o + x]) continue;
        const p = Math.max(1, r[o + x] - offset), q = Math.max(1, n[o + x] - offset); const nd = (q - p) / (q + p); kor++;
        if (p > 4000 || p > 2600 && nd < .1) { qor++; continue; } // qor yoki yupqa bulut: yorqin va yashil emas
        if (tuman(bl[o + x] - offset, p)) { tum++; continue; }
        m[0] += nd; m[1]++; px[at] = 1 + Math.max(0, Math.min(250, Math.round((nd + .25) * 200)));
      }
    }
    const f = new Uint32Array(M.size), s = new Float64Array(M.size), c = new Uint32Array(M.size), a = new Uint32Array(M.size); let i = 0;
    for (const [id, m] of M) { f[i] = id; s[i] = m[0]; c[i] = m[1]; a[i++] = m[2]; }
    return { f, s, c, a, qor, kor, tum, o: po, l: pl, px };
  },
  async xlor({ exts, j, t, b5, b7, scl, offset, nam }) { // xlorofill indeksi CIre = B07 / B05 - 1 yoki nam bo'lsa namlik indeksi NDMI = (B8A - B11) / (B8A + B11), dala bo'yicha yig'indi
    const list = assign(exts, runs)[j].get(t), [h5, h7, hs] = await Promise.all([head(b5), head(b7), head(scl)]), bosh = { f: new Uint32Array(0), s: [], c: [], a: [] };
    const lv = h => { const l = h.levels.find(q => q.w === 5490); if (!l || l.t !== 512) throw new Error("Kutilmagan surat o'lchami"); return l; };
    const cloud = await tile(scl, lv(hs), t); if (!cloud) return bosh;
    const ok = c => c === 4 || c === 5, ox = (exts[j][0] - E0) / R + t % 11 * 512, oy = (N0 - exts[j][1]) / R + Math.floor(t / 11) * 512, M = new Map();
    let any = false; scan: for (const k of list) { const o = (runs.y[k] - oy) * 512; for (let x = Math.max(0, runs.a[k] - ox), e = Math.min(511, runs.b[k] - ox); x <= e; x++) if (ok(cloud[o + x])) { any = true; break scan; } }
    if (!any) return bosh; const [p5, p7] = await Promise.all([tile(b5, lv(h5), t), tile(b7, lv(h7), t)]); if (!p5 || !p7) return bosh;
    for (const k of list) {
      const o = (runs.y[k] - oy) * 512; let m = M.get(runs.f[k]); if (!m) M.set(runs.f[k], m = [0, 0, 0]);
      for (let x = Math.max(0, runs.a[k] - ox), e = Math.min(511, runs.b[k] - ox); x <= e; x++) {
        m[2]++; if (!ok(cloud[o + x]) || !p5[o + x]) continue; const p = p5[o + x] - offset, q = p7[o + x] - offset; if (nam) { if (p < 100 || q < 100) continue; m[0] += (q - p) / (q + p); m[1]++; continue; } if (p < 100 || p > 4000) continue; // juda qorong'i yoki qor
        m[0] += Math.max(0, Math.min(15, q / p - 1)); m[1]++;
      }
    }
    const v = [...M]; return { f: Uint32Array.from(v, x => x[0]), s: v.map(x => x[1][0]), c: v.map(x => x[1][1]), a: v.map(x => x[1][2]) };
  },
  async image({ kind, url, nir, lvl, i, offset }) {
    const h = await head(url), L = h.levels[lvl], a = await tile(url, L, i); if (!a) return null;
    const t = L.t, img = new ImageData(t, t), o = new Uint32Array(img.data.buffer);
    if (kind === "ndvi") {
      const n = await tile(nir, (await head(nir)).levels[lvl], i); if (!n) return null;
      for (let k = 0; k < o.length; k++) { if (!a[k]) continue; const p = Math.max(1, a[k] - offset), q = Math.max(1, n[k] - offset); o[k] = LUT[Math.max(0, Math.min(1100, Math.round(((q - p) / (q + p) + .1) * 1000)))]; }
    } else for (let k = 0, s = 0; k < o.length; k++, s += 3) if (a[s] | a[s + 1] | a[s + 2]) o[k] = 255 << 24 | a[s + 2] << 16 | a[s + 1] << 8 | a[s];
    return createImageBitmap(img);
  },
};
onmessage = async ({ data }) => {
  try { const r = await DO[data.op](data); postMessage({ id: data.id, r }, r instanceof ImageBitmap ? [r] : []); }
  catch (e) { postMessage({ id: data.id, err: e.message || String(e) }); }
};
