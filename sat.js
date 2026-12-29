// Sentinel-2: suratlar ro'yxati, dalalar NDVI hisobi va bug'doyni aniqlash qoidasi.
"use strict";
const YOQ = -32768;
// viloyatni qoplaydigan kadrlar va ularning ulushi. Boshqa viloyatda data/dalalar.json dagi "hudud" shu qiymatlarni almashtiradi
const HUDUD = { nom: "Andijon", zona: 43, bbox: [71.49, 40.39, 73.15, 41.08], vazn: { "43TBF": .62, "43TCF": .12, "43TBE": .2, "43TCE": .06 } }; // dalalar asosan TBF kadrida, shuning uchun u og'irroq
const kun = d => d.toISOString().slice(0, 10);
const surish = (s, n) => kun(new Date(Date.parse(s) + n * 864e5));

async function suratlar(from, to) { // -> [{sana, bulut, qoplam, kadrlar}] yangisi birinchi
  const items = []; let body = { collections: ["sentinel-2-l2a"], bbox: HUDUD.bbox, datetime: `${from}T00:00:00Z/${to}T23:59:59Z`, limit: 200, query: { "grid:code": { in: Object.keys(HUDUD.vazn).map(t => "MGRS-" + t) } } };
  for (let k = 0; body && k < 20; k++) {
    let r; for (let t = 0; ; t++) { try { r = await fetch("https://earth-search.aws.element84.com/v1/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); if (r.ok || r.status < 500) break; } catch (e) { if (t === 2) throw new Error("Suratlar katalogiga ulanib bo'lmadi. Internetni tekshiring."); } if (t === 2) break; await new Promise(z => setTimeout(z, 800 * (t + 1))); }
    if (!r.ok) throw new Error(`Suratlar katalogi javob bermadi (${r.status}). Birozdan keyin qayta urining.`);
    const j = await r.json(); items.push(...j.features); const n = j.links?.find(l => l.rel === "next"); body = n && j.features.length ? { ...body, ...n.body } : null;
  }
  const days = new Map();
  for (const f of items) {
    const p = f.properties, tile = p["grid:code"].slice(5), sana = p.datetime.slice(0, 10), bosh = p["s2:nodata_pixel_percentage"] ?? 0;
    const k = { id: f.id, tile, vaqt: p.datetime, bosh, bulut: p["eo:cloud_cover"] ?? 100, red: f.assets.red.href, nir: f.assets.nir.href, scl: f.assets.scl.href, visual: f.assets.visual.href, offset: p["earthsearch:boa_offset_applied"] || parseFloat(p["s2:processing_baseline"] || "5") < 4 ? 0 : 1000 };
    if (!days.has(sana)) days.set(sana, new Map()); const o = days.get(sana).get(tile); if (!o || bosh < o.bosh) days.get(sana).set(tile, k);
  }
  const W = HUDUD.vazn;
  return [...days].map(([sana, m]) => { const kadrlar = [...m.values()], q = kadrlar.reduce((s, k) => s + W[k.tile] * (1 - k.bosh / 100), 0), b = kadrlar.reduce((s, k) => s + W[k.tile] * (1 - k.bosh / 100) * k.bulut, 0); return { sana, kadrlar, qoplam: q, bulut: q ? b / q : 100, ball: q * (1 - (q ? b / q : 100) / 100) }; }).sort((a, b) => b.sana.localeCompare(a.sana));
}

const HISOB = 2; // hisob usuli o'zgarsa oshiriladi, eski natijalar o'zi qayta hisoblanadi
// 10-sentabrdan 31-iyulgacha har o'n kunlikdan eng ochiq surat olinadi, bug'doy uchun muhim 20-oktabr – 20-mayda ikkitadan
function mavsumReja(list, y) {
  const best = new Map(), t0 = Date.parse(`${y - 1}-09-10`);
  for (const s of list) { if (s.sana < `${y - 1}-09-10` || s.sana > `${y}-07-31` || s.ball < .5) continue; const k = Math.floor((Date.parse(s.sana) - t0) / 864e6), b = best.get(k); if (!b) best.set(k, [s]); else b.push(s); }
  return [...best.values()].flatMap(l => { l.sort((a, b) => b.ball - a.ball); const m = l[0].sana.slice(5); return l.slice(0, m >= "10-20" || m <= "05-20" ? 2 : 1); }).sort((a, b) => a.sana.localeCompare(b.sana));
}

async function hisobla(pool, s, n, np, onstep, stop) { // bitta sana -> dala NDVI*10000 va har piksel NDVI'si
  const ks = s.kadrlar, hs = await Promise.all(ks.map(k => pool.run({ op: "head", url: k.red }))), exts = hs.map(h => [h.ox, h.oy]);
  const plan = await pool.run({ op: "plan", exts }), jobs = plan.flatMap((l, j) => l.map(t => [j, t]));
  const S = new Float64Array(n), C = new Uint32Array(n), A = new Uint32Array(n), px = new Uint8Array(np), Q = ks.map(() => [0, 0, 0]); let done = 0;
  await Promise.all(jobs.map(async ([j, t]) => {
    if (stop?.()) return; const k = ks[j];
    const r = await pool.run({ op: "stat", exts, j, t, red: k.red, nir: k.nir, scl: k.scl, blue: k.red.replace(/B04(\.\w+)$/, "B02$1"), offset: k.offset });
    if (stop?.()) return;
    for (let i = 0; i < r.f.length; i++) { S[r.f[i]] += r.s[i]; C[r.f[i]] += r.c[i]; A[r.f[i]] += r.a[i]; }
    for (let i = 0, w = 0; i < r.o.length; w += r.l[i++]) px.set(r.px.subarray(w, w + r.l[i]), r.o[i]);
    Q[j][0] += r.qor || 0; Q[j][1] += r.kor || 0; Q[j][2] += r.tum || 0;
    onstep?.(++done / jobs.length);
  }));
  if (stop?.()) throw new Error("bekor");
  const v = new Int16Array(n).fill(YOQ); let ok = 0;
  for (let i = 0; i < n; i++) if (C[i] >= Math.max(2, .6 * A[i])) { v[i] = Math.round(S[i] / C[i] * 1e4); ok++; }
  ks.forEach((k, j) => { k.qor = Q[j][1] ? Math.round(Q[j][0] / Q[j][1] * 100) : 0; k.tum = Q[j][1] ? Math.round(Q[j][2] / Q[j][1] * 100) : 0; }); return { v, ok, px };
}

async function hisobla10(pool, ks, np, onstep, stop) { // bitta sananing 10 m li NDVI kataklari
  const hs = await Promise.all(ks.map(k => pool.run({ op: "head", url: k.red }))), exts = hs.map(h => [h.ox, h.oy]), px = new Uint8Array(np);
  const jobs = (await pool.run({ op: "plan10", exts })).flatMap((l, j) => l.map(t => [j, t])); let done = 0;
  await Promise.all(jobs.map(async ([j, t]) => {
    if (stop?.()) return; const k = ks[j], r = await pool.run({ op: "stat10", exts, j, t, red: k.red, nir: k.nir, scl: k.scl, blue: k.red.replace(/B04(\.\w+)$/, "B02$1"), offset: k.offset });
    for (let i = 0, w = 0; i < r.o.length; w += r.l[i++]) px.set(r.px.subarray(w, w + r.l[i]), r.o[i]); onstep?.(++done / jobs.length);
  }));
  if (stop?.()) throw new Error("bekor"); return px;
}
async function xlorHisobla(pool, ks, ndvi, onstep, stop, nam) { // bitta sana -> dala CIre*1000 (nam: NDMI*1000); NDVI'da bulut yoki qor deb tashlangan dala bu yerda ham bo'sh
  const n = ndvi.length, bn = (k, b) => k.red.replace(/B04(\.\w+)$/, b + "$1"), hs = await Promise.all(ks.map(k => pool.run({ op: "head", url: k.red }))), exts = hs.map(h => [h.ox, h.oy]);
  const jobs = (await pool.run({ op: "plan", exts })).flatMap((l, j) => l.map(t => [j, t])), S = new Float64Array(n), C = new Uint32Array(n), A = new Uint32Array(n); let done = 0;
  await Promise.all(jobs.map(async ([j, t]) => {
    if (stop?.()) return; const k = ks[j], r = await pool.run({ op: "xlor", exts, j, t, b5: bn(k, nam ? "B11" : "B05"), b7: bn(k, nam ? "B8A" : "B07"), scl: k.scl, offset: k.offset, nam });
    for (let i = 0; i < r.f.length; i++) { S[r.f[i]] += r.s[i]; C[r.f[i]] += r.c[i]; A[r.f[i]] += r.a[i]; } onstep?.(++done / jobs.length);
  }));
  if (stop?.()) throw new Error("bekor");
  return Int16Array.from(ndvi, (v, i) => v !== YOQ && C[i] >= Math.max(2, .6 * A[i]) ? Math.round(S[i] / C[i] * 1e3) : YOQ);
}

// 0 bug'doy, 1 ehtimoliy, 2 bug'doy emas, 3 ma'lumot yetarli emas
function sinfla(sanalar, y, n, q) {
  const pick = (a, b) => Object.keys(sanalar).filter(d => d >= `${y}-${a}` && d <= `${y}-${b}`).map(d => sanalar[d]);
  const sp = pick("03-06", "05-12"), su = pick("06-08", "07-20"), cls = new Uint8Array(n).fill(3), bahor = new Float32Array(n).fill(NaN), yoz = new Float32Array(n).fill(NaN);
  for (let i = 0; i < n; i++) {
    let p = YOQ, m = 32767; for (const a of sp) if (a[i] !== YOQ && a[i] > p) p = a[i]; for (const a of su) if (a[i] !== YOQ && a[i] < m) m = a[i];
    if (p !== YOQ) bahor[i] = p / 1e4; if (m !== 32767) yoz[i] = m / 1e4; if (p === YOQ || m === 32767) continue;
    const P = p / 1e4, M = m / 1e4;
    cls[i] = P >= q.bahor && M <= q.yoz && P - M >= q.farq ? 0 : P >= q.bahor - .08 && M <= q.yoz + .06 && P - M >= q.farq - .1 ? 1 : 2;
  }
  return { cls, bahor, yoz, tayyor: sp.length > 0 && su.length > 0, bahorSoni: sp.length, yozSoni: su.length };
}
