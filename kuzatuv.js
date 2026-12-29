// Kuzatuv oynasi: ob-havo, kuzgi bug'doy bashorati, diqqat ro'yxati va xaritadagi mavsum animatsiyasi.
"use strict";

// ---------- ob-havo (Open-Meteo, kalitsiz; faqat tuman markazining koordinatasi yuboriladi) ----------
const HAVO = { 0: "Ochiq", 1: "Asosan ochiq", 2: "Yarim bulutli", 3: "Bulutli", 45: "Tuman", 48: "Qirovli tuman", 51: "Mayda yomg'ir", 53: "Mayda yomg'ir", 55: "Mayda yomg'ir", 56: "Muzli yomg'ir", 57: "Muzli yomg'ir", 61: "Yomg'ir", 63: "Yomg'ir", 65: "Kuchli yomg'ir", 66: "Muzli yomg'ir", 67: "Muzli yomg'ir", 71: "Qor", 73: "Qor", 75: "Kuchli qor", 77: "Qor", 80: "Jala", 81: "Jala", 82: "Kuchli jala", 85: "Qor", 86: "Kuchli qor", 95: "Momaqaldiroq", 96: "Do'l", 99: "Do'l" };
const HAFTA = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];
const havoXotira = new Map();
async function havoOl(t) {
  const b = havoXotira.get(t); if (b && Date.now() - b.vaqt < 18e5) return b.j;
  let k = map.L.tuman.nom.indexOf(D.nomT[t]); if (k < 0) k = map.L.tuman.nom.findIndex(n => sodda(n) === sodda(D.nomT[t]));
  let x = 0, y = 0, n = 0; if (k >= 0) [x, y] = map.center(map.L.tuman, k); else { for (let i = 0; i < D.n; i++) if (D.meta.tuman[i] === t) { x += D.bb[4 * i]; y += D.bb[4 * i + 1]; n++; } x /= n; y /= n; }
  const [lo, la] = GEO.lonlat(x, y);
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la.toFixed(2)}&longitude=${lo.toFixed(2)}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max&wind_speed_unit=ms&forecast_days=7&timezone=Asia%2FTashkent`);
  if (!r.ok) throw new Error(`xizmat javobi ${r.status}`); const j = await r.json(); havoXotira.set(t, { vaqt: Date.now(), j }); return j;
}
function havoOgoh(d) { // faqat ob-havo raqamlaridan kelib chiqadigan ogohlantirishlar
  const o = [], kunlar7 = f => d.time.filter((_, i) => f(i)).map(s => fd(s).slice(0, 5)).join(", "), oy = +d.time[0].slice(5, 7);
  const sovuq = kunlar7(i => d.temperature_2m_min[i] <= -12), qirov = oy >= 3 && oy <= 5 ? kunlar7(i => d.temperature_2m_min[i] <= 0) : "", shamol = kunlar7(i => d.wind_speed_10m_max[i] >= 10), yogin = kunlar7(i => d.precipitation_sum[i] >= 8);
  if (sovuq) o.push(`Kuchli sovuq (−12° va past): ${sovuq}. Qor qoplami yo'q maysalarni tekshiring.`); if (qirov) o.push(`Qirov xavfi: ${qirov}.`); if (shamol) o.push(`Kuchli shamol (10 m/s dan ortiq): ${shamol}. Purkash ishlari uchun noqulay.`); if (yogin) o.push(`Sezilarli yog'in (8 mm dan ko'p): ${yogin}. Dala ishlarini rejalashda hisobga oling.`);
  return o;
}
async function havoChiz() {
  const el = $("#havo"), t = +$("#havoT").value; el.innerHTML = "<p>Ob-havo olinmoqda…</p>";
  try {
    const j = await havoOl(t), c = j.current, d = j.daily, o = havoOgoh(d); if (t !== +$("#havoT").value) return;
    el.innerHTML = `<div class="hozir"><b>${nf(c.temperature_2m)}°</b><span>${HAVO[c.weather_code] || ""}<br><small>namlik ${nf(c.relative_humidity_2m)}%, shamol ${nf(c.wind_speed_10m, 1)} m/s</small></span></div>
    <div class="kunlar7">${d.time.map((s, i) => `<div><b>${i ? HAFTA[new Date(s + "T00:00Z").getUTCDay()] : "Bugun"}</b><small>${fd(s).slice(0, 5)}</small><span>${nf(d.temperature_2m_max[i])}°</span><i>${nf(d.temperature_2m_min[i])}°</i><small>${HAVO[d.weather_code[i]] || ""}</small><small>${d.precipitation_sum[i] ? nf(d.precipitation_sum[i], 1) + " mm" : "yog'insiz"}</small></div>`).join("")}</div>
    ${o.map(x => `<p class="warn">${x}</p>`).join("")}<p><small>Ob-havo ma'lumoti: Open-Meteo.com (CC BY 4.0)</small></p>`;
  } catch (e) { el.innerHTML = `<p class="warn">Ob-havo olinmadi. Internetni tekshiring. (${E(e.message)})</p>`; }
}

// ---------- diqqat ro'yxati: dala o'z massividagi o'xshash dalalar bilan solishtiriladi ----------
function diqqat() {
  const s = kunlar().at(-1), v = ST.songgi?.v, kn = ST.songgi?.kun; if (!v) return { s, l: [] };
  const y = +s.slice(0, 4) + (s.slice(5) >= "09-01" ? 1 : 0), kuzgi = !(ST.S.tayyor && ST.mavsum === y), cls = kuzgi ? ST.K?.cls : ST.S.cls; if (!cls) return { s, l: [] };
  const G = new Map(); for (let i = 0; i < D.n; i++) if (v[i] !== YOQ && cls[i] === 0 && korinadi(i)) { const k = (massivli() ? D.meta.massiv[i] : "t" + D.meta.tuman[i]) + kn[i]; let g = G.get(k); if (!g) G.set(k, g = []); g.push(i); }
  const l = []; for (const g of G.values()) { if (g.length < 6) continue; const q = g.map(i => v[i]).sort((a, b) => a - b), m = q[q.length >> 1] / 1e4; for (const i of g) { const f = m - v[i] / 1e4; if (f >= .12 && cropArea[i] >= 1) l.push([i, v[i] / 1e4, m, f]); } }
  return { s, l: l.sort((a, b) => b[3] * cropArea[b[0]] - a[3] * cropArea[a[0]]) };
}
function diqqatChiz() {
  const { s, l } = diqqat(), el = $("#diqqat"); if (!s) { el.innerHTML = "<p>Hali hisoblangan surat yo'q.</p>"; return; }
  el.innerHTML = `<p>Har dalaning eng so'nggi ochiq surati (${fd(s)} gacha) bo'yicha bug'doy deb baholangan, lekin o'z ${massivli() ? "massividagi" : "tumanidagi"} bug'doy dalalaridan sezilarli siyrak dalalar: <b>${nf(l.length)}</b> ta. Avval katta dalalar ko'rsatiladi.</p>${l.length ? `<div class="tw"><table><thead><tr><th>Dala</th><th class="r">Maydon, ga</th><th class="r">NDVI</th><th class="r">${massivli() ? "Massivda" : "Tumanda"} o'rtacha</th><th class="r">Farq</th><th></th></tr></thead><tbody>${l.slice(0, 40).map(([i, a, m, f]) => `<tr><td>${D.meta.raqam[i] ?? "Raqamsiz"}-kontur<small>${E(joy(D.meta.tuman[i], D.meta.massiv[i]))}</small></td><td class="r">${nf(cropArea[i], 1)}</td><td class="r">${nf(a, 2)}<small>${fd(ST.songgi.kun[i])}</small></td><td class="r">${nf(m, 2)}</td><td class="r"><b style="color:#ffb199">−${nf(f, 2)}</b></td><td class="r"><button class="btn" data-dala="${i}">Xaritada</button></td></tr>`).join("")}</tbody></table></div>` : ""}`;
}

// ---------- kuzgi bug'doy ----------
function kuzChiz() {
  const K = ST.K, el = $("#kuz"); if (!K?.tayyor) { el.innerHTML = `<p class="warn">Kuzgi bashorat uchun oktabr–dekabr suratlari kerak. "Suratlar" bo'limida ${K ? K.y - 1 : ""}–${K ? K.y : ""} mavsumini hisoblang.</p>`; return; }
  const M = new Map(), jami = [0, 0, 0, 0, 0]; for (let i = 0; i < D.n; i++) { const t = D.meta.tuman[i]; let r = M.get(t); if (!r) M.set(t, r = [0, 0, 0, 0, 0]); for (let j = 0; j < 5; j++) { r[j] += K.q[5 * i + j]; jami[j] += K.q[5 * i + j]; } }
  const g = [...M].sort((a, b) => b[1][0] - a[1][0]), mx = Math.max(1, ...g.map(r => r[1][0]));
  el.innerHTML = `<p class="warn">Bu ${fd(K.sana)} gacha bo'lgan suratlar bo'yicha <b>dastlabki bashorat</b>. ${K.sinov}</p>
  <div class="tw"><table><thead><tr><th>Tuman</th><th class="r">Bug'doy bor, ga</th><th style="width:24%"></th><th class="r">Bo'lishi mumkin, ga</th><th class="r">Bo'sh haydalma, ga</th><th class="r">Boshqa ekin yoki o't, ga</th><th class="r">Noma'lum, ga</th></tr></thead><tbody>${g.map(([t, r]) => `<tr><td>${E(D.nomT[t])}</td><td class="r"><b>${nf(r[0])}</b></td><td><i class="bar mint" style="width:${r[0] / mx * 100}%"></i></td><td class="r">${nf(r[1])}</td><td class="r">${nf(r[2])}</td><td class="r">${nf(r[4])}</td><td class="r">${nf(r[3])}</td></tr>`).join("")}</tbody><tfoot><tr><td>Jami</td><td class="r">${nf(jami[0])}</td><td></td><td class="r">${nf(jami[1])}</td><td class="r">${nf(jami[2])}</td><td class="r">${nf(jami[4])}</td><td class="r">${nf(jami[3])}</td></tr></tfoot></table></div>`;
}
function kuzatuv() {
  const y = ST.K?.y; $("#kuzM").textContent = y ? `${y - 1}–${y} mavsumi, bug'doy unib chiqishi` : ""; kuzChiz(); diqqatChiz(); havoChiz();
}

// ---------- mavsum animatsiyasi ----------
let ijroT = 0;
function ijro(bosh) {
  clearInterval(ijroT); const b = $("#ijro"), tugat = () => { clearInterval(ijroT); ijroT = 0; b.textContent = "▶ Mavsumni ko'rsatish"; };
  if (!bosh) return tugat(); if (ST.rejim !== "ndvi" && ST.rejim !== "xlor" && ST.rejim !== "nam") { ST.rejim = "ndvi"; rejim(); }
  const k = kunlar().filter(s => mavsumi(s) === ST.mavsum); let i = 0; b.textContent = "■ To'xtatish";
  const qadam = () => { if (i >= k.length || document.body.dataset.page !== "xarita") return tugat(); ST.sana = $("#fS").value = k[i++]; ST.surat = null; bo(); const o = $("#sanaK"); o.textContent = fd(ST.sana); o.hidden = false; clearTimeout(o.t); o.t = setTimeout(() => o.hidden = true, 1800); };
  ijroT = setInterval(qadam, 1000); qadam();
}
