"use strict";
const $ = s => document.querySelector(s), E = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nf = (n, k = 0) => n == null || Number.isNaN(n) ? "–" : n.toLocaleString("ru-RU", { minimumFractionDigits: k, maximumFractionDigits: k });
const fd = s => s.split("-").reverse().join(".");
const OY = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
const LOT = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "s", ч: "ch", ш: "sh", щ: "sh", ъ: "'", ы: "i", ь: "", э: "e", ю: "yu", я: "ya", ў: "o'", қ: "q", ғ: "g'", ҳ: "h" };
const lotin = s => String(s ?? "").replace(/Жалакудук/g, "Жалақудуқ").replace(/[\u0400-\u04ff]/g, (c, i, t) => { const l = c.toLowerCase(); let r = LOT[l] ?? c; if (l === "е" && (!i || /[\s\-ъьаеёиоуэюяў]/i.test(t[i - 1]))) r = "ye"; return c === l ? r : r.charAt(0).toUpperCase() + r.slice(1); });
const sodda = s => lotin(s).toLowerCase().replace(/[ʼ’‘`']/g, "").replace(/h/g, "x");

const SOZ = { sh: 45, blur: true, tebran: true, avto: true, fon: "esri", op: { fon: 1, rang: 0, ndvi: 0, dala: .75, chegara: .9, viloyat: 1, tuman: 1, massiv: 0, mfy: 0, yozuv: 1 }, ...JSON.parse(localStorage.agro || "{}") }; SOZ.op.boshqa ??= .8; delete SOZ.op.piksel;
const QOIDA = { erta: .35, bahor: .55, yoz: .34, farq: .25 }; if (SOZ.v !== 2) { SOZ.v = 2; SOZ.qoida = null; SOZ.op.rang = 1; } SOZ.qoida = { ...QOIDA, ...SOZ.qoida };
const saqla = () => localStorage.agro = JSON.stringify(SOZ);
const ST = { sanalar: {}, meta: {}, izohlar: {}, list: null, rejim: "sinf", sana: "", tuman: -1, massiv: -1, mfy: -1, mavsum: 0, ish: null };
let D, map, pool, cropArea;
const FON = new URLSearchParams(location.search).has("fon"); // oynasiz yangilagich: xarita chizilmaydi, xotira tejaladi
const MASOFA = !["127.0.0.1", "localhost"].includes(location.hostname) || new URLSearchParams(location.search).has("masofa"); // telefon: tayyor hisob olinadi, suratlarni kompyuter hisoblaydi
const HAMMASI = !FON && !MASOFA && location.port === "47812" && !new URLSearchParams(location.search).has("v"); // dastur barcha viloyatlar birga turgan ko'rinishda ochiladi (hammasi.js)
if (MASOFA) document.documentElement.classList.add("masofa"); if (window.Ilova) document.documentElement.classList.add("ilova"); if (window.Ilova ? !JSON.parse(Ilova.holat()).juft : window.OCHIQ) document.documentElement.classList.add("yakka"); // fermerlar va daftar bu nusxada yo'q
const SINF = [["Bug'doy", "#f5b81f"], ["Bug'doy bo'lishi mumkin", "#ee7f3b"], ["Boshqa ekin yoki bo'sh yer", "#4b9a63"], ["Ma'lumot yetarli emas", "#8d99a3"], ["Dalaning bir qismi bug'doy", "#c9d14a"]];
const KUZ = [["Bug'doy bor", "#f5b81f"], ["Bug'doy bo'lishi mumkin", "#ee7f3b"], ["Bo'sh haydalma, ekin ko'rinmaydi", "#9a6f4b"], ["Ma'lumot yetarli emas", "#8d99a3"], ["Boshqa ekin yoki o't (yashil)", "#4b9a63"], ["Dalaning bir qismi bug'doy", "#c9d14a"]];
// xarita ko'rsatkichlari: [kalit, ilmiy nomi, xaritadagi qisqa izoh, bosh sahifadagi izoh]
const KORSATKICH = [
  ["kuz", "Bug'doy maydonlari", "Hozir dalada turgan, kuzda ekilgan bug'doy.", "Hozir qaysi dalada bug'doy borligi. Siz joyida tasdiqlagan dalalar ham shu yerda hisobga olinadi. Sentabr–dekabr suratlaridan hisoblanadi. Kech ekilgan dala hali ko'karmagan bo'ladi va suratda ochiq tuproqdek ko'rinadi, bu unda bug'doy yo'q degani emas. Aniq javob bahorda chiqadi."],
  ["sinf", "Tugagan mavsum bug'doyi", "O'rib olingan mavsum, hozirgi ekin emas. Bahorda zich o'sib, iyunda qurigan ekin bug'doy deb olinadi.", "Tugagan mavsumda qaysi dalada bug'doy bo'lgani. Bug'doy bahorda zich o'sadi, iyunda qurib o'riladi. Boshqa ekinlardan shu belgi bilan ajratiladi va maydoni gektarda hisoblanadi."],
  ["ndvi", "Vegetatsiya indeksi (NDVI)", "Kuz va qishda yangi ungan bug'doy ham 0,2 atrofida, tuproqqa yaqin ko'rinadi.", "O'simlik qanchalik zich va faol o'sayotganining xalqaro ko'rsatkichi. Barg xlorofilli qizil nurni yutib, infraqizil nurni qaytaradi, indeks shu farqdan chiqadi. 0,2 dan past bo'lsa ochiq tuproq, 0,6 dan yuqori bo'lsa zich ekin."],
  ["xlor", "Xlorofill indeksi (CIre)", "Barg xlorofilliga bog'liq. Faqat ekin qoplagan dalada ishonchli.", "Bargdagi xlorofill, ya'ni ekin oziqlanishi bilan bog'liq ko'rsatkich. Sentinel-2'ning qizil chekka nurlaridan hisoblanadi (B07 / B05 − 1). Dala xuddi shunday ekinli qo'shnilaridan ancha past bo'lsa, azot yoki suv yetishmasligi, kasallik bo'lishi mumkin. Aniq sababni dalada yoki laboratoriyada tekshirish kerak."],
  ["nam", "Suv holati (NDMI)", "Ekin bargi va tuproq yuzasidagi namlik. Bu sarflangan suv miqdori emas.", "Dala qanchalik nam yoki quruqligi. Suv infraqizil nurni yutadi, Sentinel-2 shuni sezadi: NDMI = (B8A − B11) / (B8A + B11). Qizil dala quruq, ko'k dala nam. Ekin o'sib turgan paytda qizarish sug'orish kechikayotganini bildirishi mumkin. Qishda va ochiq dalada bu tuproq yuzasining namligi, yomg'irdan keyin hamma joy ko'karadi. Necha kub suv ketgani bundan chiqmaydi."],
  ["farq", "Vegetatsiya dinamikasi", "NDVI oldingi suratga nisbatan qancha o'zgargani.", "Ikki surat orasida indeks oshgani yoki kamaygani. Oshsa, ekin o'smoqda. Keskin kamaysa, ekin o'rilgan, qurigan yoki zararlangan bo'lishi mumkin."],
];
const FARQ = [["0,15 dan ko'p pasaygan", "#d7362f"], ["0,05–0,15 pasaygan", "#f2935c"], ["Deyarli o'zgarmagan", "#d9d5c0"], ["0,05–0,15 oshgan", "#93c97a"], ["0,15 dan ko'p oshgan", "#25813b"]];
const RAMP = [[-.1, 120, 132, 150], [.1, 176, 146, 110], [.2, 214, 186, 128], [.35, 232, 214, 120], [.5, 160, 200, 84], [.65, 74, 164, 62], [.85, 10, 98, 48]];
const rampAt = v => { let k = 1; while (k < RAMP.length - 1 && v > RAMP[k][0]) k++; const p = RAMP[k - 1], q = RAMP[k], t = Math.max(0, Math.min(1, (v - p[0]) / (q[0] - p[0]))); return `rgb(${[1, 2, 3].map(j => Math.round(p[j] + (q[j] - p[j]) * t))})`; };
// suv holati sinflari: [nomi, rangi, NDMI yuqori chegarasi]
const NAM = [["Juda quruq", "#b3141c", -.2], ["Quruq", "#e4512f", -.12], ["Quruqroq", "#f6a35c", -.05], ["O'rtacha", "#f7e6b5", .03], ["Namroq", "#9fcbe6", .12], ["Nam", "#3f8fcd", .25], ["Juda nam", "#114a9c", 9]], NAMP = [...NAM.map(x => x[1]), "#6b747c"];
const namSinf = v => v === undefined || v === YOQ ? 7 : NAM.findIndex(x => v / 1e3 < x[2]);
const tunFon = on => { if (!!map.tun === on) return; map.tun = on ? SOZ.fonSuv || "tun" : ""; map.setOp("rang", on ? 0 : SOZ.op.rang); map.setOp("fon", on && SOZ.op.fon ? 1 : SOZ.op.fon); map.later("fon"); if (D.meta) manba(); };
const XMAX = 6, BINS = 16, NPAL = Array.from({ length: BINS }, (_, i) => rampAt(-.1 + (i + .5) * .95 / BINS)); NPAL.push("#8d99a3");

let toastT; const toast = m => { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 5000); };
const qayta = async fn => { for (let k = 0; ; k++) try { return await fn(); } catch (e) { if (k === 2) throw e; await new Promise(r => setTimeout(r, 700 * (k + 1))); } }; // tasodifiy uzilish butun sahifani to'xtatmasin
const api = async (p, body) => { let r; try { r = await qayta(() => fetch(p, { method: body === undefined ? "GET" : "POST", headers: { "X-Agro": "sayt" }, body })); } catch { throw new Error(window.Ilova ? "Ma'lumot o'qilmadi. Ilovani qayta oching." : "Dastur serveri bilan aloqa uzildi. Boshlash.bat ni qayta oching."); } if (!r.ok) throw new Error(await r.text() || `Xato ${r.status}`); return r; };
const get = async p => { const r = await qayta(() => fetch(p)); if (!r.ok) throw new Error(`${p} ochilmadi`); return r; };
const olish = (blob, nom) => { if (window.Ilova) { const r = new FileReader(); r.onload = () => toast(Ilova.saqla(nom, blob.type || "application/octet-stream", r.result.split(",")[1])); r.readAsDataURL(blob); return; } const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); };

// ---------- hisob ----------
const kunlar = () => Object.keys(ST.sanalar).filter(s => ST.meta[s].ok > D.n / 100).sort(); // bulut butunlay yopgan kunlar ko'rsatilmaydi
const joriyMavsum = () => { const d = new Date(); return d.getFullYear() + (d.getMonth() >= 8 ? 1 : 0); };
// avval dala o'rtachasi, keyin (piksel fayllari bo'lsa) har 20 m li katak bo'yicha aniq hisob
const metr = l => l.length && l.every(s => ST.piksel10.has(s)) ? 2 : 1; // 2 = hamma sana 10 m da tayyor
const nusxa = l => l.map(s => ST.meta[s]?.hisoblangan || "").join();
let sinfN = 0;
async function mavsumSinf(y, w = 0, alohida = false) {
  const S = sinfla(ST.sanalar, y, D.n, SOZ.qoida), n = D.n, ds = [...ST.piksel].filter(s => s >= `${y}-02-10` && s <= `${y}-07-20`).sort();
  S.ga = new Float64Array(n); S.gaE = new Float64Array(n); S.piksel = ds.some(s => s >= `${y}-03-10` && s <= `${y}-05-20`) && ds.some(s => s >= `${y}-06-03`);
  S.metr = metr(ds); if (S.piksel) {
    let son; try { son = await new Promise((ok, no) => pool.post(pool.ws[w], { msg: { op: "bugdoy", tayyor: MASOFA, y, dates: ds, q: SOZ.qoida, alohida, nusxa: nusxa(ds), z: metr(ds) }, ok, no })); } catch (e) { toast(e.message); S.piksel = false; }
    if (son) for (let i = 0; i < n; i++) {
      const [b, e, o, x] = son.subarray(4 * i, 4 * i + 4), k = b + e + o; if (k < Math.max(2, .6 * (k + x))) { if (S.cls[i] === 0) S.ga[i] = cropArea[i]; else if (S.cls[i] === 1) S.gaE[i] = cropArea[i]; continue; }
      const u = b / k, w = e / k; S.ga[i] = cropArea[i] * u; S.gaE[i] = cropArea[i] * w; S.cls[i] = u >= .5 ? 0 : u + w >= .5 ? 1 : u >= .12 ? 4 : 2;
    }
  }
  if (!S.piksel) for (let i = 0; i < n; i++) if (S.cls[i] === 0) S.ga[i] = cropArea[i]; else if (S.cls[i] === 1) S.gaE[i] = cropArea[i];
  return S;
}
// kuzgi bug'doy: har 20 m li katak alohida baholanadi, dalaning faqat bug'doy qismi hisobga olinadi
const kuzT = Uint8Array.from(atob(KUZ_MODEL.T), c => c.charCodeAt(0));
const belgi = h => { const s = `${joriyMavsum() - 1}-09-10`, o = []; for (let i = 0; i < D.n; i++) { const z = ST.izohlar[D.meta.kod[i]]; if (z?.holat === h && z.sana >= s) o.push(i); } return o; }; // shu mavsumda joyida tekshirilgan dalalar
async function kuzHisob(y) {
  const n = D.n, ds = [...ST.piksel].filter(s => s >= `${y - 1}-09-10` && s <= `${y}-02-10`).sort(), noy = ds.filter(s => s >= `${y - 1}-11-01`), K = { y, cls: new Uint8Array(n).fill(3), p: new Float32Array(n).fill(NaN), ga: new Float64Array(n), q: new Float64Array(5 * n), sana: noy.filter(s => ST.meta[s]?.ok > n / 100).at(-1) || "", tayyor: noy.length > 0, sinov: KUZ_MODEL.sinov, metr: metr(ds) }; if (!K.tayyor) return K;
  const son = await new Promise((ok, no) => pool.post(pool.ws[0], { msg: { op: "kuz", tayyor: MASOFA, y, dates: ds, T: kuzT, yuqori: KUZ_MODEL.yuqori, orta: KUZ_MODEL.orta, nusxa: nusxa(ds), z: K.metr, tasdiq: belgi("Bug'doy tasdiqlandi"), toliq: belgi("Bug'doy tasdiqlandi").filter(i => ST.izohlar[D.meta.kod[i]].toliq), rad: belgi("Bug'doy emas") }, ok, no }));
  for (let i = 0; i < n; i++) {
    const [a, b, c, x, d] = son.subarray(5 * i, 5 * i + 5), k = a + b + c + d; if (k < Math.max(2, .4 * (k + x))) { K.q[5 * i + 3] = cropArea[i]; continue; }
    [a, b, c, 0, d].forEach((v, j) => K.q[5 * i + j] = v / k * cropArea[i]); K.ga[i] = K.q[5 * i]; const u = K.p[i] = a / k; K.cls[i] = u >= .6 ? 0 : u >= .12 ? 5 : u + b / k >= .5 ? 1 : c >= d ? 2 : 4;
  }
  return K;
}
let kuzN = 0; async function kuzYangi() { if (FON) return; const t = ++kuzN, K = await kuzHisob(joriyMavsum()); if (t !== kuzN) return; ST.K = K; umumiyYoz(K, ST.S); map.katYangi(); if (ST.rejim === "kuz") bo(); const p = document.body.dataset.page; if (p === "bosh") bosh(); if (p === "kuzatuv") kuzatuv(); if (p === "diagramma") diagramma(); }
async function sinfHisob() { if (FON) { ST.S = sinfla(ST.sanalar, ST.mavsum, D.n, SOZ.qoida); ST.S.ga = ST.S.gaE = new Float64Array(D.n); return true; } const t = ++sinfN, S = await mavsumSinf(ST.mavsum); if (t !== sinfN) return false; ST.S = S; return true; }
const sinfYangi = () => sinfHisob().then(ok => { if (!ok) return; bo(); const p = document.body.dataset.page; if (p === "bosh") bosh(); if (p === "hisobot") hisobot(); if (p === "kuzatuv") diqqatChiz(); if (p === "diagramma") diagramma(); });
function songgi() { ST.songgi = engYangi(ST.sanalar); ST.xsonggi = engYangi(ST.xlor); ST.nsonggi = engYangi(ST.nam, true); const J = ST.namJ, soni = v => v ? v.reduce((s, x) => s + (x !== YOQ), 0) : 0; if (J && soni(J.v) > soni(ST.nsonggi?.v)) ST.nsonggi = { v: J.v, kun: J.kun.map(k => J.kunlar[k] || ""), z: J.sana }; } // namlik.py hisoblagani to'liqroq bo'lsa, shu ko'rsatiladi
function engYangi(M, aniq) { // har dalaning oxirgi 45 kundagi eng yangi ochiq ko'rinishi
  const k = kunlar().filter(s => M[s]), z = k.at(-1); if (!z) return null; const v = new Int16Array(D.n).fill(YOQ), kun1 = new Array(D.n).fill(""), chek = surish(z, -45); let ok = 0, a = z;
  for (const s of k.filter(s => s >= chek).reverse()) { const q = M[s]; for (let i = 0; i < D.n; i++) if (v[i] === YOQ && q[i] !== YOQ) { v[i] = q[i]; kun1[i] = s; if (D.yer[i]) { ok++; a = s; } } }
  // qishda ekin o'zi pasaymaydi: keyingi qiymat birdan tushsa, bu odatda namlik, qirov yoki xira havo. Oxirgi ikki ko'rinishning yuqorisi olinadi
  if (!aniq && (z.slice(5) >= "11-01" || z.slice(5) <= "02-28")) { const n = new Uint8Array(D.n); for (const s of k.filter(s => s >= chek).reverse()) { const q = M[s]; for (let i = 0; i < D.n; i++) if (q[i] !== YOQ && n[i]++ === 1 && q[i] > v[i]) { v[i] = q[i]; kun1[i] = s; } } }
  return { v, kun: kun1, a, z, ok };
}
const qiymat = () => ST.sana === "songgi" ? ST.songgi?.v : ST.sanalar[ST.sana];
const xqiymat = () => ST.sana === "songgi" ? ST.xsonggi?.v : ST.xlor[ST.sana];
const nqiymat = () => ST.sana === "songgi" ? ST.nsonggi?.v : ST.nam[ST.sana];
const barcha = i => D.yer[i] === 1, korinadi = i => D.yer[i] === 1 && (ST.tuman < 0 || D.meta.tuman[i] === ST.tuman) && (ST.massiv < 0 || D.meta.massiv[i] === ST.massiv) && (ST.mfy < 0 || D.meta.mfy[i] === ST.mfy);
const xarKor = i => korinadi(i) && (!ST.ega || ST.ega.has(i)); // xaritada: tanlangan fermer bo'lsa, faqat uning dalalari
const oldingi = s => { const k = kunlar(), i = k.indexOf(s); return i > 0 ? k[i - 1] : null; };
function bo() { if (FON) return; map.boshF = [ST.tuman, ST.massiv, !!ST.ega || ST.mfy >= 0]; // dalalarni rejimga qarab bo'yash
  const n = D.n, c = map.cls = new Uint8Array(n), v = ST.rejim === "xlor" ? xqiymat() : ST.rejim === "nam" ? nqiymat() : qiymat(), o = ST.sanalar[oldingi(ST.sana)], R = ST.rejim; tunFon(R === "nam");
  map.pal = R === "sinf" ? SINF.map(x => x[1]) : R === "kuz" ? KUZ.map(x => x[1]) : R === "ndvi" || R === "xlor" ? NPAL : R === "nam" ? NAMP : [...FARQ.map(x => x[1]), "#8d99a3"];
  for (let i = 0; i < n; i++) {
    if (!xarKor(i)) { c[i] = 255; continue; }
    if (R === "sinf") c[i] = ST.S.cls[i]; else if (R === "kuz") c[i] = ST.K.cls[i];
    else if (R === "ndvi") c[i] = !v || v[i] === YOQ ? BINS : Math.max(0, Math.min(BINS - 1, Math.floor((v[i] / 1e4 + .1) / .95 * BINS)));
    else if (R === "nam") c[i] = namSinf(v?.[i]);
    else if (R === "xlor") c[i] = !v || v[i] === YOQ ? BINS : Math.min(BINS - 1, Math.floor(v[i] / 1e3 / XMAX * BINS));
    else { const d = v && o && v[i] !== YOQ && o[i] !== YOQ ? (v[i] - o[i]) / 1e4 : null; c[i] = d === null ? 5 : d < -.15 ? 0 : d < -.05 ? 1 : d <= .05 ? 2 : d <= .15 ? 3 : 4; }
  }
  const T = map.kuz ? ST.K : ST.S; map.katR = (map.kuz ? KUZ : SINF).map(x => x[1]); map.katM = R === "kuz" && T.tayyor || R === "sinf" && T.piksel ? [{ a: 0, n, zona: HUDUD.zona, z: T.metr || 1, sora: msg => new Promise((ok, no) => pool.post(pool.ws[0], { msg, ok, no })) }] : null; map.katYangi(); map.later("dala"); map.later("chiziq"); map.later("ust"); legenda();
}
const yig = f => { const a = new Float64Array(8), k = new Uint32Array(8); for (let i = 0; i < D.n; i++) { const c = map.cls[i]; if (c === 255) continue; a[c] += cropArea[i]; k[c]++; } return f(a, k); };
function legenda() {
  const R = ST.rejim, row = (l, a, k) => l.map(([t, c], i) => `<span title="${nf(k[i])} ta dala"><i style="background:${c}"></i>${t}<b>${nf(a[i])} ga</b></span>`).join("");
  $("#sanaL").hidden = R === "sinf" || R === "kuz"; let h = "";
  if (R === "sinf") h = ST.S.tayyor ? `<p class="jami">${ST.mavsum - 1}–${ST.mavsum}: <b>${nf(jamiBug())} ga</b> bug'doy</p><div class="leg">${yig((a, k) => [0, 4, 1, 2, 3].map(j => row([SINF[j]], [a[j]], [k[j]])).join(""))}</div>` : `<p>${ST.mavsum - 1}–${ST.mavsum} mavsumi hali hisoblanmagan. Bahor va iyun suratlari kerak. <a style="color:var(--gold)" href="#yoldosh">Hisoblashni ochish</a></p>`;
  else if (R === "kuz") h = ST.K.tayyor ? `<p class="jami">${ST.K.y - 1}–${ST.K.y}: <b>${nf(jamiBug(ST.K.ga))} ga</b> bug'doy</p><p style="margin:0 0 6px">Dastlabki hisob, ${fd(ST.K.sana)} gacha</p><div class="row" style="margin:0 0 10px"><button class="btn pri" type="button" data-fayl="xlsx">Excelga yuklash</button><button class="btn" type="button" data-fayl="kml">Google Earth</button></div><div class="leg">${[0, 1, 2, 4, 3].map(j => { let s = 0, m = 0; for (let i = 0; i < D.n; i++) if (xarKor(i)) { s += ST.K.q[5 * i + j]; if (ST.K.cls[i] === j) m++; } return row([KUZ[j]], [s], [m]); }).join("")}</div><p style="margin:6px 0 0">Har dala ichi ${ST.K.metr === 2 ? "10×10" : "20×20"} m katak bo'yicha bo'yalgan, gektar ham shundan. Kech ekilgan, hali unmagan bug'doy bo'sh haydalma bo'lib ko'rinadi.</p>` : `<p>Kuzgi suratlar hali hisoblanmagan. <a style="color:var(--gold)" href="#yoldosh">Hisoblashni ochish</a></p>`;
  else if (!kunlar().length) h = `<p>Hali hisoblangan surat yo'q. <a style="color:var(--gold)" href="#yoldosh">Suratlarni ochish</a></p>`;
  else if (R === "ndvi") h = `<div class="ramp" style="background:linear-gradient(90deg,${RAMP.map(r => `rgb(${r.slice(1)}) ${(r[0] + .1) / .95 * 100}%`).join(",")})"></div><div class="ends"><span>tuproq yoki nihol</span><span>siyrak</span><span>zich o'simlik</span></div><div class="leg" style="margin-top:6px"><span><i style="background:#8d99a3"></i>Bulut yoki surat yo'q</span></div>`;
  else if (R === "nam") h = nqiymat() ? `${ST.sana === "songgi" ? `<p style="margin:0 0 6px">${fd(ST.nsonggi.z)} gacha bo'lgan eng yangi suratlar</p>` : ""}<div class="ramp" style="background:linear-gradient(90deg,${NAMP.slice(0, 7).join(",")})"></div><div class="ends"><span>quruq</span><span>o'rtacha</span><span>nam</span></div><div class="leg" style="margin-top:6px">${yig((a, k) => row([...NAM, ["Bulut yoki surat yo'q", NAMP[7]]], a, k))}</div>` : `<p>Bu sana uchun namlik hali hisoblanmagan. Dastur ochiq tursa, o'zi hisoblaydi.</p>`;
  else if (R === "xlor") h = xqiymat() ? `<div class="ramp" style="background:linear-gradient(90deg,${NPAL.slice(0, BINS).join(",")})"></div><div class="ends"><span>0</span><span>${XMAX / 2}</span><span>${XMAX} va yuqori</span></div><div class="leg" style="margin-top:6px"><span><i style="background:#8d99a3"></i>Bulut yoki surat yo'q</span></div>` : `<p>Bu sana uchun xlorofill indeksi hali hisoblanmagan. Dastur ochiq tursa, o'zi hisoblaydi.</p>`;
  else h = oldingi(ST.sana) ? `<p style="margin:0 0 6px">${fd(oldingi(ST.sana))} bilan solishtirildi</p><div class="leg">${yig((a, k) => row([...FARQ, ["Solishtirib bo'lmadi", "#8d99a3"]], a, k))}</div>` : `<p>Solishtirish uchun ro'yxatdan aniq sanani tanlang. Undan oldingi sana ham hisoblangan bo'lishi kerak.</p>`;
  if (R === "nam") $("#suvLs").textContent = nqiymat() ? (ST.sana === "songgi" ? `Suratlar: ${fd(ST.nsonggi.z)} gacha` : `Surat: ${fd(ST.sana)}`) : "";
  { const z = R === "kuz" ? ST.K.sana : R === "sinf" ? "" : R === "xlor" ? ST.xsonggi?.z : ST.songgi?.z; $("#xarS").textContent = R === "sinf" ? "" : R !== "kuz" && ST.sana !== "songgi" ? `Surat: ${fd(ST.sana)}` : z ? `Suratlar: ${fd(z)} gacha` : ""; } // telefonda xarita ustida ko'rinadi
  $("#izohR").innerHTML = `<p class="qisqa">${KORSATKICH.find(x => x[0] === R)[2]}</p>` + h;
}
const jamiBug = (a = ST.S.ga) => { let s = 0; for (let i = 0; i < D.n; i++) if (xarKor(i)) s += a[i]; return s; };
function songgiKadrlar() { // har kadr joyi uchun eng yangi ochiq surat, eskisi tagida qoladi
  const o = new Map(); for (const s of kunlar().reverse()) for (const k of ST.meta[s].kadrlar || []) { const l = o.get(k.tile) || []; if (k.bulut >= 20 || (k.qor || 0) >= 30 || (k.tum || 0) >= 40 || l.at(-1)?.bosh < 5) continue; l.push({ ...k, sana: s }); o.set(k.tile, l); }
  return [...o.values()].flat().sort((a, b) => a.sana.localeCompare(b.sana));
}
function fonlar() { if (HM.v.length) return;
  $("#bEsri").setAttribute("aria-pressed", !!SOZ.op.fon); $("#bRgb").setAttribute("aria-pressed", !!SOZ.op.rang); $("#bEsri").lastChild.textContent = map.base === "osm" ? "Ko'chalar xaritasi" : "Esri xaritasi"; for (const r of document.querySelectorAll("#fonlar [data-f]")) { r.value = (SOZ.op[r.dataset.f] || SOZ.eski?.[r.dataset.f] || 1) * 100; r.parentNode.classList.toggle("off", !SOZ.op[r.dataset.f]); } const e = $("#rgbS"), k = kunlar().reverse(), t = ST.surat?.sana;
  e.innerHTML = `<option value="">Eng yangisi</option>` + (t && !k.includes(t) ? `<option value="${t}">${fd(t)}</option>` : "") + k.map(s => `<option value="${s}">${fd(s)}</option>`).join(""); e.value = t || (ST.sana === "songgi" ? "" : ST.sana);
}
function qatlamYoq(k, v) { const o = SOZ.eski ??= {}; if (SOZ.op[k]) o[k] = SOZ.op[k]; SOZ.op[k] = v ? o[k] || 1 : 0; saqla(); qatlamlar(); map.setOp(k, SOZ.op[k]); fonlar(); manba(); }
async function sahnaniTanla() { if (FON) return; // tanlangan sananing kadrlarini xaritaga beramiz
  const m = ST.meta[ST.sana === "songgi" ? ST.songgi.z : ST.sana], s = ST.surat || m; const q = !ST.surat && ST.sana === "songgi" ? songgiKadrlar() : s?.kadrlar; map.scene = q?.length ? { kadrlar: q.map(k => ({ ...k })) } : null; map.later("rang"); map.later("ndvi"); manba(); fonlar();
}
function manba() { if (HM.v.length) return $("#manba").textContent = map.op.fon ? BASES[map.tun || map.base].by : ""; const q = songgiKadrlar(), s = ST.surat?.sana || (ST.sana === "songgi" ? q.at(-1)?.sana : ST.sana), eski = !ST.surat && ST.sana === "songgi" && q[0]?.sana !== s ? `${fd(q[0].sana)}–` : ""; $("#manba").textContent = [map.op.fon ? BASES[map.tun || map.base].by : "", (map.op.rang || map.op.ndvi) && s ? `Surat: Copernicus Sentinel-2, ${eski}${fd(s)}` : ""].filter(Boolean).join(" · "); }

// ---------- sahifalar ----------
const PAGES = ["bosh", "xarita", "yoldosh", "hisobot", "fermer", "kuzatuv", "xojalik", "diagramma", "ekin3d"];
const suvmi = () => location.hash === "#suv", bolimi = () => { const h = location.hash.slice(1); return h === "suv" ? "xarita" : PAGES.includes(h) ? h : "bosh"; }; // "Suv monitoringi" ham shu xaritaning o'zi, faqat rangi boshqa
const navBelgi = p => document.querySelectorAll("#nav a").forEach(a => a.getAttribute("href") === "#" + (p === "xarita" && suvmi() ? "suv" : p) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")) || MASOFA && ($("#nav").scrollLeft = Math.max(0, ($("#nav a[aria-current]:not(.logo)")?.offsetLeft || 0) - 170)); // telefonda tanlangan bo'lim ko'rinib tursin
function sahifa() {
  const p = bolimi(), suv = suvmi(); document.body.dataset.page = p; document.body.classList.toggle("suv", suv); suvBolim(suv); sozJoyla(p);
  if (suv && ST.rejim !== "nam") { ST.eskiR = ST.rejim; ST.rejim = "nam"; rejim(); bo(); } else if (p === "xarita" && !suv && ST.rejim === "nam") { ST.rejim = ST.eskiR || (ST.K.tayyor ? "kuz" : "sinf"); rejim(); bo(); }
  for (const k of PAGES) $("#p-" + k).hidden = k !== p; navBelgi(p);
  if (p === "bosh") bosh(); fonHarakat(); if (p === "kuzatuv") kuzatuv(); if (p === "diagramma") diagramma();
  if (p === "yoldosh") suratJadval(); if (p === "hisobot") hisobot(); if (p === "fermer") fermerlar(); p === "ekin3d" ? ekin3d() : E3.toxta();
  if (p === "xojalik" && !$("#p-xojalik iframe")) { $("#p-xojalik").innerHTML = `<iframe src="/xojalik/" title="Xo'jalik daftari"></iframe>`; $("#p-xojalik iframe").onload = korinish; }
  $("#tip").hidden = true;
}
function haqida() { // bosh sahifadagi doimiy matnlar
  $("#atama").innerHTML = KORSATKICH.map(([k, n, , t]) => `<div><dt>${n}</dt><dd>${t}</dd><button class="btn" type="button" data-korsat="${k}">Xaritada ko'rish</button></div>`).join("");
}
function sozJoyla(p) { $(p === "bosh" ? "#sozJoy" : "#sozOyna").append($("#sozlama")); $("#sozOyna").hidden = true; $("#korinish").setAttribute("aria-expanded", false); }
function sozOch() { if (document.body.dataset.page === "bosh") return $("#sozJoy").scrollIntoView({ behavior: "smooth", block: "center" }); const s = $("#sozOyna"); s.hidden = !s.hidden; $("#korinish").setAttribute("aria-expanded", !s.hidden); }
if (FON) document.documentElement.style.display = "none"; // ko'rinmaydigan sahifa chizilmasin: protsessor hisobga qolsin
let fonT = 0, fonY = null; const fonFoiz = () => { let q = 0; fonT = setInterval(() => { const v = $("#jarayon progress").value; if (v !== q) { q = v; fonY = api("/api/fon", JSON.stringify({ kutilmoqda: true, q })).catch(() => {}); } }, 15000); }, fonTugat = async o => { clearInterval(fonT); await fonY; await api("/api/fon", JSON.stringify(o)); }; // yangila.py hisob siljiyotganini shundan biladi: sekin internetda chala ishni uzmaydi
function fonHarakat() { if (FON) return; shamol(document.body.dataset.page === "bosh" && SOZ.tebran && !document.hidden); }
function bosh() {
  const k = kunlar(), o = k.at(-1), S = ST.S; const bug = S.ga.reduce((a, b) => a + b, 0), eh = S.gaE.reduce((a, b) => a + b, 0), K = ST.K; let kz = 0; if (K.tayyor) for (let i = 0; i < D.n; i++) kz += K.ga[i];
  $("#boshMatn").textContent = `${nf(D.k)} ta haydalma yer konturi Sentinel-2 yo'ldoshi suratlari bilan kuzatiladi.`;
  $("#raqam").innerHTML = [["Kuzatuvdagi yer", `${nf(cropArea.reduce((a, b) => a + b, 0))} ga`, "faqat haydalma yer"], [`Bug'doy, ${ST.mavsum - 1}–${ST.mavsum}`, S.tayyor ? `${nf(bug)} ga` : "–", S.tayyor ? `yo'ldosh bahosi, yana ${nf(eh)} ga ehtimoliy` : "mavsum hali hisoblanmagan"], ["Eng yangi ochiq surat", o ? fd(o) : "–", o ? `yo'ldosh surati olingan kun${ST.katX || ""}` : "hali yo'q"], [`Kuzgi bug'doy, ${K.y - 1}–${K.y}`, K.tayyor ? `${nf(kz)} ga` : "–", K.tayyor ? "ehtimoli yuqori yerlar, dastlabki" : "kuzgi suratlar hisoblanmagan"]].map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b}</dd><small>${c}</small></div>`).join(""); if (o) katalogXol(o);
}
async function katalogXol(o) { // hisobdagi suratdan keyin yo'ldosh yana o'tganmi va nega olinmagani
  if (Date.now() - (ST.katT || 0) < 6e5 && ST.katO === o) return; ST.katT = Date.now(); ST.katO = o;
  try { const b = kun(new Date()), l = (await suratlar(surish(o, 1), b)).filter(s => s.qoplam > .3 && !ST.meta[s.sana]); ST.katX = `. ${l.length ? `${fd(l[0].sana)} dagi surat ${l[0].ball > .05 ? "hisoblanmoqda" : `${nf(l[0].bulut)}% bulut, yaramadi`}` : "Bundan yangisi hali chiqmagan"}. Yo'ldosh 2–3 kunda bir o'tadi, yangisi har soatda tekshiriladi`; } catch { return; } if (document.body.dataset.page === "bosh") bosh();
}

// ---------- yo'ldosh ----------
async function suratOl(jim) {
  const y = ST.mavsum, bugun = kun(new Date()), a = `${y - 1}-09-10`, z = `${y}-07-31` < bugun ? `${y}-07-31` : bugun;
  if (ST.listY === y && ST.list) return ST.list; if (a > bugun) return [];
  try { const l = await suratlar(a, z); if (ST.mavsum === y) { ST.list = l; ST.listY = y; } return l; } catch (e) { if (!jim) throw e; return null; }
}
async function suratJadval() {
  const el = $("#suratlar"), y = ST.mavsum; if (ST.listY !== y) el.innerHTML = "<p>Suratlar ro'yxati olinmoqda…</p>";
  let l; try { l = await suratOl(); } catch (e) { el.innerHTML = `<p class="warn">${E(e.message)}</p>`; return; } if (y !== ST.mavsum) return;
  const reja = new Set(mavsumReja(l, y).map(s => s.sana)); $("#mavsumH").disabled = !!ST.ish || !reja.size;
  el.innerHTML = l.length ? `<div class="tw"><table><thead><tr><th>Sana</th><th class="r">Bulut</th><th class="r">Hudud qoplami</th><th>Holati</th><th></th></tr></thead><tbody>${l.map(s => { const m = ST.meta[s.sana]; return `<tr><td>${fd(s.sana)}${reja.has(s.sana) ? ` <small style="color:var(--gold)">mavsum uchun</small>` : ""}</td><td class="r">${nf(s.bulut)}%</td><td class="r">${nf(s.qoplam * 100)}%</td><td>${m ? `Hisoblangan: ${nf(m.ok)} dala yangilandi` : s.ball < .3 ? "Bulutli yoki to'liq emas" : "Yangi surat"}</td><td class="r"><button class="btn" data-kor="${s.sana}">Xaritada</button> ${m ? "" : `<button class="btn" data-his="${s.sana}" ${ST.ish ? "disabled" : ""}>Hisoblash</button>`}${m && s.kadrlar.length > (m.kadrlar?.length || 0) ? `<button class="btn pri" data-his="${s.sana}" ${ST.ish ? "disabled" : ""}>To'ldirish</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>` : "<p>Bu mavsum uchun hali surat yo'q.</p>";
}
// bir vaqtda faqat bitta oyna (yoki fondagi yangilagich) hisoblaydi
const qulf = f => navigator.locks.request("agro-hisob", { ifAvailable: true }, async k => {
  if (!k) return f(null); const id = Math.random().toString(36).slice(2), ol = async b => (await (await api("/api/qulf", JSON.stringify({ id, ...b }))).json()).ok; let bor = await ol(); for (let i = 0; FON && !bor && i < 14; i++) { await new Promise(r => setTimeout(r, 15000)); bor = await ol(); } /* yopilib qolgan oynaning qulfi 3 daqiqada bo'shaydi */ if (!bor) return f(null);
  const t = setInterval(() => ol().catch(() => {}), 3e4); try { return await f(k); } finally { clearInterval(t); await ol({ bosh: true }).catch(() => {}); }
});
const bajar = (list, jim, ommaviy) => qulf(k => k ? bajar1(list, jim, ommaviy) : jim ? null : toast("Boshqa oynada hisob ketyapti. Tugashini kuting."));
async function bajar1(list, jim, ommaviy) {
  if (ST.ish) return; const ish = ST.ish = { stop: false }, J = $("#jarayon"), t0 = performance.now(); J.hidden = false; suratJadval(); let k = 0, xato = null;
  const qadam = p => { const q = (k + p) / list.length; J.querySelector("progress").value = q; J.querySelector("b").textContent = `${fd(list[k].sana)} hisoblanmoqda (${k + 1}/${list.length})`; const s = (performance.now() - t0) / 1000 * (1 - q) / q; J.querySelector("span").textContent = q > .03 ? `Taxminan ${s > 90 ? nf(s / 60) + " daqiqa" : nf(Math.max(5, s)) + " soniya"} qoldi. Boshqa bo'limlarda ishlayvering.` : "Suratlar yuklanmoqda…"; };
  for (; k < list.length && !ish.stop; k++) {
    const s = list[k]; qadam(0);
    try {
      const { v, ok, px } = await hisobla(pool, s, D.n, ST.np, qadam, () => ish.stop), m = { bulut: s.bulut, qoplam: s.qoplam, ok, usul: HISOB, kadrlar: s.kadrlar.map(({ h, ...x }) => x), hisoblangan: new Date().toISOString() };
      const mb = new TextEncoder().encode(JSON.stringify(m)), b = new Uint8Array(4 + mb.length + v.byteLength); new DataView(b.buffer).setUint32(0, mb.length, true); b.set(mb, 4); b.set(new Uint8Array(v.buffer), 4 + mb.length);
      await api("/api/piksel/" + s.sana, await new Response(new Blob([px]).stream().pipeThrough(new CompressionStream("gzip"))).blob()); await api("/api/ndvi/" + s.sana, b); ST.piksel.add(s.sana); ST.sanalar[s.sana] = v; ST.meta[s.sana] = m; delete ST.xlor[s.sana]; delete ST.nam[s.sana]; ST.piksel10.delete(s.sana); if (!ommaviy) try { await namBir(s.sana, null, () => ish.stop); await xlorBir(s.sana, null, () => ish.stop); } catch (e) { console.warn("indekslar:", e.message); } yangilandi(s.sana, jim, ommaviy && k < list.length - 1);
    } catch (e) { if (e.message !== "bekor") xato = e; if (e.message !== "bekor") break; }
  }
  pool.drop(m => m.op === "stat"); ST.ish = null; J.hidden = true; if (document.body.dataset.page === "yoldosh") suratJadval();
  toast(xato ? `Hisoblash to'xtadi: ${xato.message}` : ish.stop ? "Hisoblash to'xtatildi. Tugagan sanalar saqlandi." : ommaviy ? `${list.length} ta surat bulutdan qayta tozalandi. Xarita va hisobot yangilandi.` : jim ? `Yangi surat qo'shildi: ${fd(list.at(-1).sana)}. Xarita va hisobot yangilandi.` : list.length > 1 ? "Mavsum hisoblandi. Natija xarita va hisobotda." : `${fd(list[0].sana)} hisoblandi.`);
}
async function xlorBir(s, qadam, stop) { const v = await xlorHisobla(pool, ST.meta[s].kadrlar, ST.sanalar[s], qadam, stop); await api("/api/xlorofill/" + s, v); ST.xlor[s] = v; }
async function namBir(s, qadam, stop) { const v = await xlorHisobla(pool, ST.meta[s].kadrlar, ST.sanalar[s], qadam, stop, true); await api("/api/namlik/" + s, v); ST.nam[s] = v; }
async function namOl(l) { l ??= (await (await api("/api/holat")).json()).namlik; const y = (l || []).filter(s => ST.sanalar[s] && !ST.nam[s]); await Promise.all(y.map(async s => ST.nam[s] = new Int16Array(await (await api("/api/namlik/" + s)).arrayBuffer()))); if (y.length) songgi(); }
const namToldir = yaqin => qulf(async l => { // namlik: avval oxirgi 45 kun (xarita shuni ko'rsatadi), qolgani hamma asosiy hisobdan keyin. Faqat hozirgi va o'tgan mavsum
  if (!l || ST.ish) return; await namOl(); const k = kunlar(), chek = k.length ? surish(k.at(-1), -45) : "", L = k.reverse().filter(s => !ST.nam[s] && ST.meta[s].kadrlar?.length && (yaqin ? s >= chek : mavsumi(s) >= joriyMavsum() - 1)); if (!L.length) return; const ish = ST.ish = { stop: false }, J = $("#jarayon"); J.hidden = false; avtoHolat();
  try { for (let k = 0, ket = 0; k < L.length && !ish.stop && ket < 3; k++) { /* ketma-ket 3 ta surat mos kelmasa, qolgani ham shunday: ularni namlik.py hisoblaydi */ const qadam = p => { J.querySelector("progress").value = (k + p) / L.length; J.querySelector("b").textContent = `Suv holati: ${fd(L[k])} (${k + 1}/${L.length})`; J.querySelector("span").textContent = "Boshqa bo'limlarda ishlayvering."; }; qadam(.001); try { await namBir(L[k], qadam, () => ish.stop); ket = 0; } catch (e) { if (!/surat o'lchami/.test(e.message)) throw e; ket++; console.warn("namlik:", L[k], e.message); continue; } /* bitta nostandart surat qolganlarini to'xtatmasin */ songgi(); if (ST.rejim === "nam") bo(); } } catch (e) { if (e.message !== "bekor") { toast(`Namlik hisobi to'xtadi: ${e.message}`); if (FON) avtoX = `suv holati hisobi: ${e.message}`; } }
  ST.ish = null; J.hidden = true;
});
async function xlorOl(l) { l ??= (await (await api("/api/holat")).json()).xlorofill; const y = l.filter(s => ST.sanalar[s] && !ST.xlor[s]); await Promise.all(y.map(async s => ST.xlor[s] = new Int16Array(await (await api("/api/xlorofill/" + s)).arrayBuffer()))); if (y.length) songgi(); }
async function ndviSaqla(s, m, v) { const mb = new TextEncoder().encode(JSON.stringify(m)), b = new Uint8Array(4 + mb.length + v.byteLength); new DataView(b.buffer).setUint32(0, mb.length, true); b.set(mb, 4); b.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), 4 + mb.length); await api("/api/ndvi/" + s, b); ST.sanalar[s] = v; ST.meta[s] = m; }
const navbat = s => { const J = joriyMavsum(), y = mavsumi(s), m = s.slice(5); return y === J ? 0 : y === J - 1 ? (m >= "02-01" && m <= "07-31" ? 1 : 2) : 3; };
const onMetr = () => qulf(async l => { // tozalangan suratlarni 10 m aniqlikda qayta hisoblaydi, eng yangi mavsum birinchi
  const L = [...ST.piksel].filter(s => ST.meta[s]?.usul === HISOB && !ST.piksel10.has(s)).sort((a, c) => navbat(a) - navbat(c) || c.localeCompare(a)); if (!l || ST.ish || !L.length) return;
  const ish = ST.ish = { stop: false }, J = $("#jarayon"), t0 = performance.now(), np = await pool.run({ op: "np10" }); J.hidden = false; avtoHolat();
  try {
    for (let k = 0; k < L.length && !ish.stop; k++) {
      const s = L[k], qadam = p => { const q = (k + p) / L.length, m = (performance.now() - t0) / 6e4 * (1 - q) / q; J.querySelector("progress").value = q; J.querySelector("b").textContent = `10 metr aniqlik: ${fd(s)} (${k + 1}/${L.length})`; J.querySelector("span").textContent = q > .005 ? `Taxminan ${m > 90 ? nf(m / 60, 1) + " soat" : nf(Math.max(1, m)) + " daqiqa"} qoldi. Boshqa bo'limlarda ishlayvering.` : ""; };
      qadam(.001); const px = await hisobla10(pool, ST.meta[s].kadrlar, np, qadam, () => ish.stop);
      await api("/api/piksel10/" + s, await new Response(new Blob([px]).stream().pipeThrough(new CompressionStream("gzip"))).blob());
      const v = await pool.run({ op: "ortacha10", d: s }, true); let ok = 0; for (const x of v) if (x !== YOQ) ok++; await ndviSaqla(s, { ...ST.meta[s], ok, metr: 10 }, v); ST.piksel10.add(s);
      yangilandi(null, true, k < L.length - 1 && navbat(L[k + 1]) === navbat(s));
    }
  } catch (e) { if (e.message !== "bekor") toast(`10 metrli hisob to'xtadi: ${e.message}`); }
  ST.ish = null; J.hidden = true; if (document.body.dataset.page === "yoldosh") suratJadval();
});
// Keyin qo'shilgan konturlar (ro'yxat oxirida): eski suratlarda faqat o'shalar hisoblanadi, eskilariga tegilmaydi. Uzilsa, qolgan sanadan davom etadi
const chalaKontur = () => Object.keys(ST.meta).filter(s => ST.meta[s].kontur < D.n && ST.piksel10.has(s)).sort((a, c) => navbat(a) - navbat(c) || c.localeCompare(a));
const yangiKontur = () => qulf(async l => {
  const L = chalaKontur(); if (!l || ST.ish || !L.length) return; const ish = ST.ish = { stop: false }, np = await pool.run({ op: "np10" });
  try {
    for (const s of L) {
      const m = ST.meta[s], dan = m.kontur, p0 = (await pool.all({ op: "dan", dan }))[0];
      const px = await hisobla10(pool, m.kadrlar, np, null, () => ish.stop), a = new Uint8Array(await new Response((await api("/api/piksel10/" + s)).body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
      if (a.length !== np) throw new Error("piksel fayli hajmi mos emas"); a.set(px.subarray(p0), p0); await api("/api/piksel10/" + s, await new Response(new Blob([a]).stream().pipeThrough(new CompressionStream("gzip"))).blob());
      const v = await pool.run({ op: "ortacha10", d: s }, true), e = ST.sanalar[s]; v.set(e.subarray(0, dan)); let ok = 0; for (const x of v) if (x !== YOQ) ok++;
      if (ST.xlor[s]) { const x = await xlorHisobla(pool, m.kadrlar, v, null, () => ish.stop); x.set(ST.xlor[s].subarray(0, dan)); await api("/api/xlorofill/" + s, x); ST.xlor[s] = x; }
      if (ST.nam[s]) { const x = await xlorHisobla(pool, m.kadrlar, v, null, () => ish.stop, true); x.set(ST.nam[s].subarray(0, dan)); await api("/api/namlik/" + s, x); ST.nam[s] = x; }
      await ndviSaqla(s, { ...m, ok, kontur: D.n }, v);
    }
  } catch (e) { console.warn("yangi konturlar:", e.message); avtoX = `yangi konturlar: ${e.message}`; } finally { await pool.all({ op: "dan", dan: 0 }); ST.ish = null; }
});
async function sinxron() { // boshqa oyna yoki fondagi yangilagich qo'shgan natijalarni oladi
  if (ST.ish) return; const h = await (await api("/api/holat")).json(), y = Object.keys(h.sanalar).filter(s => { const a = ST.meta[s], b = h.sanalar[s]; return !a || a.hisoblangan !== b.hisoblangan || a.metr !== b.metr; });
  await Promise.all(y.map(async s => { ST.sanalar[s] = new Int16Array(await (await api("/api/ndvi/" + s)).arrayBuffer()); ST.meta[s] = h.sanalar[s]; })); ST.piksel = new Set(h.piksel); ST.piksel10 = new Set(h.piksel10); for (const s of y) delete ST.nam[s]; await xlorOl(h.xlorofill); await namOl(h.namlik); if (y.length) yangilandi(null, true);
}
async function qaytaHisob() { // eski usulda hisoblangan va mavsum uchun yetishmayotgan suratlar, eng keraklisi birinchi
  const J = joriyMavsum(), b = kun(new Date()), og = s => { const y = mavsumi(s), m = s.slice(5); return y === J ? 0 : y === J - 1 ? (m >= "02-01" && m <= "07-31" ? 1 : 2) : 3; };
  const L = new Map(Object.keys(ST.meta).filter(s => ST.meta[s].usul !== HISOB && ST.meta[s].kadrlar?.length).map(s => [s, { sana: s, ...ST.meta[s] }]));
  for (const y of [J, J - 1, J - 2]) for (const s of mavsumReja(await suratlar(`${y - 1}-09-10`, `${y}-07-31` < b ? `${y}-07-31` : b), y)) if (!ST.meta[s.sana]) L.set(s.sana, s);
  const l = [...L.values()].sort((a, c) => og(a.sana) - og(c.sana) || c.sana.localeCompare(a.sana)); if (l.length) await bajar(l, true, true);
}
const xlorToldir = () => qulf(async l => { // avval hisoblangan suratlarga xlorofill indeksini qo'shadi, yangisidan boshlab
  if (!l || ST.ish) return; await xlorOl(); const L = kunlar().reverse().filter(s => !ST.xlor[s]); if (!L.length) return; const ish = ST.ish = { stop: false }, J = $("#jarayon"), t0 = performance.now(); J.hidden = false; avtoHolat();
  try {
    for (let k = 0; k < L.length && !ish.stop; k++) {
      const qadam = p => { const q = (k + p) / L.length, m = (performance.now() - t0) / 6e4 * (1 - q) / q; J.querySelector("progress").value = q; J.querySelector("b").textContent = `Xlorofill indeksi: ${fd(L[k])} (${k + 1}/${L.length})`; J.querySelector("span").textContent = q > .01 ? `Taxminan ${nf(Math.max(1, m))} daqiqa qoldi. Boshqa bo'limlarda ishlayvering.` : ""; };
      qadam(.001); try { await xlorBir(L[k], qadam, () => ish.stop); } catch (e) { if (!/surat o'lchami/.test(e.message)) throw e; console.warn("xlorofill:", L[k], e.message); continue; } songgi(); if (ST.rejim === "xlor") bo();
    }
  } catch (e) { if (e.message !== "bekor") { toast(`Xlorofill hisobi to'xtadi: ${e.message}`); if (FON) avtoX = `xlorofill hisobi: ${e.message}`; } }
  ST.ish = null; J.hidden = true; const p = document.body.dataset.page; if (p === "yoldosh") suratJadval(); if (p === "diagramma") diagramma();
});
function yangilandi(s, jim, yengil) { sanaTanlov(); if (s && !jim) { ST.sana = $("#fS").value = s; ST.surat = null; } bo(); if (yengil) return; kuzYangi(); sahnaniTanla(); sinfYangi(); const p = document.body.dataset.page; if (p === "yoldosh") suratJadval(); if (p === "kuzatuv") kuzatuv(); }
function sanaTanlov() { songgi(); const k = kunlar().reverse(), G = ST.songgi; $("#fS").innerHTML = (G ? `<option value="songgi">Eng yangi holat, ${fd(G.z)} gacha</option>` : "") + k.map(s => `<option value="${s}">${fd(s)}, ${nf(ST.meta[s].ok / D.n * 100)}% dala</option>`).join("") || "<option>Hisoblangan surat yo'q</option>"; if (!ST.sanalar[ST.sana]) ST.sana = G ? "songgi" : ""; $("#fS").value = ST.sana; }

// ---------- hisobot ----------
function guruh() {
  const key = ST.tuman < 0 || !massivli() ? "tuman" : "massiv", M = new Map();
  for (let i = 0; i < D.n; i++) { if (!korinadi(i)) continue; const k = D.meta[key][i]; let r = M.get(k); if (!r) M.set(k, r = [k, 0, 0, 0, 0, 0, 0]); r[1]++; r[2] += cropArea[i]; const a = cropArea[i], b = ST.S.ga[i], e = ST.S.gaE[i]; r[3] += b; r[4] += e; r[ST.S.cls[i] === 3 ? 6 : 5] += a - b - e; }
  return [...M.values()].sort((a, b) => b[3] - a[3]);
}
function hisobot() {
  const S = ST.S, T = ST.tuman, y = `${ST.mavsum - 1}–${ST.mavsum}`, J = $("#hisobotJ"); for (const b of ["#csv", "#shp"]) $(b).disabled = !S.tayyor;
  $("#hisobotM").textContent = `${y} mavsumi, ${T < 0 ? "butun viloyat" : D.nomT[T] + " tumani"}. Bahor uchun ${S.bahorSoni} ta, yoz uchun ${S.yozSoni} ta surat hisoblangan. ${S.piksel ? `Maydon har ${S.metr === 2 ? "10×10" : "20×20"} m katak bo'yicha hisoblandi.` : "Maydon butun dala bo'yicha hisoblandi, aniqroq natija uchun mavsumni qayta hisoblang."}`;
  if (!S.tayyor) { J.innerHTML = `<p class="warn">Hisobot uchun mart–may va iyun–iyul suratlari kerak. "Suratlar" bo'limida mavsumni hisoblang.</p>`; return; }
  const g = guruh(), mx = Math.max(...g.map(r => r[3]), 1), s = k => g.reduce((a, r) => a + r[k], 0), tb = T < 0 || !massivli(), lug = tb ? D.nomT : D.nomM;
  J.innerHTML = `<p class="warn">Bu yo'ldosh bo'yicha taxminiy baho. Rasmiy hisobotdan oldin bir nechta dalani joyida tekshiring.</p>${T < 0 ? "" : `<button class="btn" id="orqaga" type="button">Barcha tumanlar</button>`}<div class="tw"><table><thead><tr><th>${tb ? "Tuman" : "Massiv"}</th><th class="r">Dala</th><th class="r">Kuzatuvdagi yer, ga</th><th class="r">Bug'doy, ga</th><th style="width:22%"></th><th class="r">Ehtimoliy, ga</th><th class="r">Boshqa yer, ga</th><th class="r">Noma'lum, ga</th></tr></thead><tbody>${g.map(r => `<tr><td>${T < 0 ? `<button class="lk" data-tum="${r[0]}">${E(lug[r[0]])}</button>` : E(lug[r[0]])}</td><td class="r">${nf(r[1])}</td><td class="r">${nf(r[2])}</td><td class="r"><b>${nf(r[3])}</b></td><td><i class="bar" style="width:${r[3] / mx * 100}%"></i></td><td class="r">${nf(r[4])}</td><td class="r">${nf(r[5])}</td><td class="r">${nf(r[6])}</td></tr>`).join("")}</tbody><tfoot><tr><td>Jami</td><td class="r">${nf(s(1))}</td><td class="r">${nf(s(2))}</td><td class="r">${nf(s(3))}</td><td></td><td class="r">${nf(s(4))}</td><td class="r">${nf(s(5))}</td><td class="r">${nf(s(6))}</td></tr></tfoot></table></div>`;
}
const q3 = x => Number.isNaN(x) ? null : Math.round(x * 1000) / 1000;
const oxirgi = i => { const k = kunlar().filter(s => s <= `${ST.mavsum}-08-01`); for (let j = k.length - 1; j >= 0; j--) { const v = ST.sanalar[k[j]][i]; if (v !== YOQ) return [v / 1e4, k[j]]; } return [null, ""]; };
function eksport(tur) {
  const M = D.meta, ids = []; for (let i = 0; i < D.n; i++) if (korinadi(i) && [0, 1, 4].includes(ST.S.cls[i])) ids.push(i); if (!ids.length) return toast("Tanlangan hududda bug'doy dalasi topilmadi.");
  const nom = `bugdoy_${ST.mavsum}${ST.tuman < 0 ? "" : "_" + sodda(D.nomT[ST.tuman]).replace(/\W+/g, "_")}`, L = M.lugat;
  const rows = ids.map(i => { const [v, s] = oxirgi(i); return [M.id[i], M.kod[i], M.raqam[i], L.tuman[M.tuman[i]], L.massiv[M.massiv[i]], L.mfy[M.mfy[i]], M.maydon[i], M.haydalma[i], q3(ST.S.ga[i]), SINF[ST.S.cls[i]][0], q3(ST.S.bahor[i]), q3(ST.S.yoz[i]), v, s, ST.izohlar[M.kod[i]]?.matn || ""]; });
  if (tur === "csv") { const c = x => typeof x === "number" ? String(x).replace(".", ",") : `"${String(x ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`; olish(new Blob(["\ufeff" + [["Kod", "Kontur", "Tuman", "Massiv", "MFY", "Maydon, ga", "Haydalma, ga", "Bug'doy, ga", "Sinf", "NDVI bahor", "NDVI yoz", "NDVI oxirgi", "Oxirgi sana", "Izoh"], ...rows.map(r => r.slice(1))].map(r => r.map(c).join(";")).join("\r\n")], { type: "text/csv" }), nom + ".csv"); return; }
  toast("SHP tayyorlanmoqda…"); api("/api/shp", JSON.stringify({ nom, qatorlar: rows })).then(r => r.blob()).then(b => { olish(b, nom + ".zip"); toast(`${nf(ids.length)} ta dala SHP faylga yozildi.`); }, e => toast(e.message));
}

// ---------- dala kartasi ----------
function qismlar(q) { // dalaning qaysi qismi nima: gektar yig'indisi haydalma maydoniga teng
  const s = q.reduce((a, b) => a + b, 0); if (!s) return ""; const l = [0, 1, 4, 2, 3].filter(j => q[j] >= .005); return `<div class="qism"><div class="bar">${l.map(j => `<i style="background:${KUZ[j][1]};flex:${q[j]}"></i>`).join("")}</div>${l.map(j => `<span><i style="background:${KUZ[j][1]}"></i>${KUZ[j][0]}<b>${nf(q[j], 2)} ga</b></span>`).join("")}</div>`;
}
function karta(i) {
  const el = $("#ong"); map.select(i); el.hidden = i < 0; if (i < 0) return; const M = D.meta, L = M.lugat, S = ST.S, c = S.cls[i], iz = ST.izohlar[M.kod[i]] || {};
  const y = ST.rejim === "kuz" ? ST.K.y : ST.mavsum, pts = kunlar().filter(s => s >= `${y - 1}-09-10` && s <= `${y}-07-31`).map(s => [s, ST.sanalar[s][i]]).filter(p => p[1] !== YOQ).map(([s, v]) => [s, v / 1e4]);
  let g = ""; if (pts.length) {
    const t0 = Date.parse(`${y - 1}-09-10`), t1 = Date.parse(`${y}-07-31`), X = s => 26 + (Date.parse(s) - t0) / (t1 - t0) * 266, Y = v => 104 - Math.max(0, Math.min(.95, v)) / .95 * 94;
    g = `<h2>Vegetatsiya indeksi (NDVI), mavsum davomida</h2><svg viewBox="0 0 298 124" role="img" aria-label="NDVI grafigi">${[0, .3, .6, .9].map(v => `<line x1="26" x2="292" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.15)"/><text x="20" y="${Y(v) + 4}" text-anchor="end">${nf(v, 1)}</text>`).join("")}${[11, 1, 3, 5, 7].map(m => `<text x="${X(`${m > 9 ? y - 1 : y}-${String(m).padStart(2, "0")}-01`)}" y="120" text-anchor="middle">${OY[m - 1]}</text>`).join("")}<polyline points="${pts.map(p => X(p[0]) + "," + Y(p[1])).join(" ")}" fill="none" stroke="#7fd6c2" stroke-width="2"/>${pts.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.6" fill="${rampAt(p[1])}" stroke="#fff"><title>${fd(p[0])}: ${nf(p[1], 2)}</title></circle>`).join("")}</svg>`;
  }
  const X = ST.rejim === "xlor" && xqiymat() ? { v: xqiymat(), s: ST.sana === "songgi" ? ST.xsonggi.kun[i] : ST.sana } : { v: ST.xsonggi?.v, s: ST.xsonggi?.kun[i] }; let xl = "";
  if (X.v && X.v[i] !== YOQ) { // faqat shu massivdagi, NDVI bo'yicha o'xshash zichlikdagi dalalar bilan solishtiramiz
    const nd = ST.sanalar[X.s], q = []; for (let k = 0; k < D.n; k++) if (k !== i && M.massiv[k] === M.massiv[i] && (massivli() || M.tuman[k] === M.tuman[i]) && ST.xlor[X.s][k] !== YOQ && Math.abs(nd[k] - nd[i]) < 1e3) q.push(ST.xlor[X.s][k]); q.sort((a, b) => a - b);
    xl = `<dt>Xlorofill indeksi, ${fd(X.s)}</dt><dd><b>${nf(X.v[i] / 1e3, 2)}</b>${nd[i] < 2500 ? "<small>dala deyarli ochiq, baholab bo'lmaydi</small>" : q.length >= 5 ? `<small>${massivli() ? "massivdagi" : "tumandagi"} o'xshash dalalarda ${nf(q[q.length >> 1] / 1e3, 2)}</small>` : ""}</dd>`;
  }
  const nv = nqiymat()?.[i] ?? YOQ, ns = nv === YOQ ? 7 : namSinf(nv); if (ns < 7) xl += `<dt>Suv holati (NDMI), ${fd(ST.sana === "songgi" ? ST.nsonggi.kun[i] : ST.sana)}</dt><dd><b>${NAM[ns][0]}</b> (${nf(nv / 1e3, 2)})</dd>`;
  const gis = M.gis_ga[i], fq = Math.abs(gis - M.maydon[i]) > Math.max(.1, .05 * M.maydon[i]);
  el.innerHTML = `<header><div><h1>${M.raqam[i] ? `${M.raqam[i]}-kontur` : "Raqamsiz kontur"}</h1><p>${E(joy(M.tuman[i], M.massiv[i]))}</p></div><button type="button" id="yop" aria-label="Yopish">✕</button></header>
  ${ST.K.tayyor && ST.K.cls[i] !== 3 ? `<div class="sinf"><i style="background:${KUZ[ST.K.cls[i]][1]}"></i><span>${ST.K.ga[i] >= .12 * cropArea[i] ? `Bug'doy bor: <b>${nf(ST.K.ga[i], 1)} ga</b>, dalaning ${nf(ST.K.p[i] * 100)}%` : KUZ[ST.K.cls[i]][0]} (${ST.K.y - 1}–${ST.K.y})</span></div>` : ""}${S.tayyor && ST.rejim === "sinf" ? `<div class="sinf"><i style="background:${SINF[c][1]}"></i>${SINF[c][0]} (${ST.mavsum - 1}–${ST.mavsum})</div>` : ""}
  ${ST.K.tayyor ? qismlar([0, 1, 2, 3, 4].map(j => ST.K.q[5 * i + j])) : ""}${egaKarta(i)}${chizKarta(M.kod[i])}<dl><dt>Kod</dt><dd>${E(M.kod[i])}</dd><dt>MFY</dt><dd>${E(lotin(L.mfy[M.mfy[i]])) || "–"}</dd><dt>Koordinata</dt><dd>${(([lo, la]) => `${la.toFixed(5)}, ${lo.toFixed(5)}<small><a target="_blank" rel="noopener" href="${yolHavola(la, lo)}">Google xaritada yo'l ko'rsatish</a></small>`)(GEO.lonlat(...map.center(D, i)))}</dd><dt>Umumiy maydon</dt><dd>${nf(M.maydon[i], 2)} ga</dd><dt>Haydalma</dt><dd>${M.haydalma[i] ? nf(M.haydalma[i], 2) + " ga" : "yozilmagan"}</dd>${fq ? `<dt>Xaritadagi maydon</dt><dd>${nf(gis, 2)} ga</dd>` : ""}${S.tayyor && ST.rejim === "sinf" && c !== 3 ? `<dt>Bug'doy, ${ST.mavsum - 1}–${ST.mavsum}</dt><dd><b>${nf(S.ga[i], 2)} ga</b> (${nf(cropArea[i] ? S.ga[i] / cropArea[i] * 100 : 0)}%)</dd>` : ""}${xl}<dt>Ball-bonitet</dt><dd>${M.ball[i] ? `<b>${nf(M.ball[i], 1)}</b>` : "–"}</dd></dl>${g}
  <form id="izoh"><label>Joyidagi holat<select id="izH">${["Tekshirilmagan", "Bug'doy tasdiqlandi", "Bug'doy emas", "E'tibor kerak"].map(x => `<option${x === iz.holat ? " selected" : ""}>${x}</option>`).join("")}</select></label><label>Izoh<textarea id="izM" maxlength="180">${E(iz.matn)}</textarea></label><div class="row"><button class="btn pri">Saqlash</button>${iz.sana ? `<small style="color:var(--ink2)">${fd(iz.sana)} da yozilgan</small>` : ""}</div></form>`;
  $("#yop").onclick = () => karta(-1);
  $("#izoh").onsubmit = async e => { e.preventDefault(); const holat = $("#izH").value, matn = $("#izM").value.trim(), rec = holat === "Tekshirilmagan" && !matn ? null : { holat, matn, sana: kun(new Date()) }; try { await api("/api/izoh", JSON.stringify({ kod: M.kod[i], rec })); if (rec) ST.izohlar[M.kod[i]] = rec; else delete ST.izohlar[M.kod[i]]; toast("Saqlandi."); await kuzYangi(); karta(i); } catch (x) { toast(x.message); } };
}

function boshqaKarta(j) { // haydalma bo'lmagan kontur: faqat ma'lumot, hisob yo'q
  const B = map.L.boshqa, M = B.meta, el = $("#ong"), [lo, la] = GEO.lonlat(...map.center(B, j)); el.hidden = false; map.selB = j;
  el.innerHTML = `<header><div><h1>${M.raqam[j] ? `${M.raqam[j]}-kontur` : "Raqamsiz kontur"}</h1><p>${E(joy(M.tuman[j], M.massiv[j]))}</p></div><button type="button" id="yop" aria-label="Yopish">✕</button></header><div class="sinf"><i style="background:#b9c4cf"></i>${E(M.turlar[M.tur[j]])}</div><dl><dt>Maydon</dt><dd>${nf(M.ga[j], 2)} ga</dd><dt>Koordinata</dt><dd>${la.toFixed(5)}, ${lo.toFixed(5)}<small><a target="_blank" rel="noopener" href="${yolHavola(la, lo)}">Google xaritada yo'l ko'rsatish</a></small></dd></dl><p style="color:var(--ink2);margin:8px 0 0">${M.tur[j] === 0 ? "Juda kichik yoki qo'shni kontur bilan ustma-ust, shuning uchun bug'doy hisobiga kirmaydi." : "Bug'doy hisobiga kirmaydi: hisob faqat haydalma yer bo'yicha."}</p>`; $("#yop").onclick = () => karta(-1);
}

// ---------- boshqaruv ----------
const QATLAM = [["ndvi", "NDVI surati"], ["dala", "Dalalar rangi"], ["chegara", "Dala chegarasi"], ["boshqa", "Boshqa yerlar (bog', bo'z yer)"], ["viloyat", "Viloyat"], ["tuman", "Tumanlar"], ["massiv", "Massivlar"], ["mfy", "MFYlar"], ["yozuv", "Yozuvlar"]];
function qatlamlar() {
  const son = { ...SOZ.op }; for (const k in son) if (!son[k]) son[k] = { rang: 1, ndvi: .8, massiv: .9, mfy: .8 }[k] || .8;
  $("#qatlam").innerHTML = QATLAM.map(([k, t]) => `<div class="ql${SOZ.op[k] ? "" : " off"}"><input type="checkbox" id="q-${k}" data-k="${k}"${SOZ.op[k] ? " checked" : ""}><label for="q-${k}">${t}</label><input type="range" min="5" max="100" step="5" value="${son[k] * 100}" data-r="${k}" aria-label="${t} ko'rinishi"></div>`).join("");
  $("#qatlam").oninput = e => { const k = e.target.dataset.k || e.target.dataset.r, box = $("#q-" + k), r = $(`[data-r=${k}]`); if (e.target === r) box.checked = true; SOZ.op[k] = box.checked ? r.value / 100 : 0; box.parentNode.classList.toggle("off", !box.checked); map.setOp(k, SOZ.op[k]); saqla(); manba(); fonlar(); if (k === "ndvi" && box.checked && !map.scene) toast("Avval \"Suratlar\" bo'limidan surat tanlang."); };
}
const joy = (t, m) => D.nomM[m] ? `${D.nomT[t]}, ${D.nomM[m]} massivi` : `${D.nomT[t]}${/ (sh\.|shahar|shahri)$/.test(D.nomT[t]) ? "" : " tumani"}`; // boshqa viloyatlarda massiv chegarasi hali yo'q
const massivli = () => D.nomM.some(n => n);
function hududYoz() { KUZ_MODEL.sinov = `<b>${E(HUDUD.nom)}da natija hali joyida tekshirilmagan</b>: qoida Andijon dalalarida tuzilgan. Bir nechta dalani borib ko'rib, dasturda belgilang. Andijondagi sinov: ` + KUZ_MODEL.sinov; document.documentElement.classList.add("yakka", "boshqaV"); $("#p-bosh h1").innerHTML = `${E(HUDUD.nom)} dalalari<br>kuzatuvda`; $("#maqsad .katta").textContent = `${HUDUD.nom} viloyatidagi ekin maydonlarini yo'ldosh suratlari orqali muntazam kuzatish.`; $("#map").setAttribute("aria-label", HUDUD.nom + " viloyati xaritasi"); $("#q").placeholder = "Kontur raqami yoki kodi"; QATLAM.find(q => q[0] === "tuman")[1] = "Tumanlar (taxminiy chegara)"; for (const k of ["massiv", "mfy"]) QATLAM.splice(QATLAM.findIndex(q => q[0] === k), 1); }
async function hududTanlov() { // tepadagi tanlov: barchasi birga yoki bitta viloyat. Tanlanganda shu bo'limda qolinadi
  let l; try { l = await (await api("/api/hududlar")).json(); } catch { return []; } if (l.length < 2) return l;
  const v = [{ kalit: "", nom: "Hammasi", port: l[0].port }, ...l], d = document.createElement("label"); d.id = "vil"; d.innerHTML = `Viloyat<select>${v.map((h, i) => `<option value="${i}"${(HAMMASI ? !i : i && h.port === +location.port) ? " selected" : ""}>${E(h.nom)}</option>`).join("")}</select>`; $("#nav .logo").after(d);
  d.firstElementChild.onchange = e => HM.v.length ? hmVil(e.target.value - 1) : viloyatOch(v[e.target.value]); return l;
}
function tanlanganJoy() { // birga ko'rinishda bosilgan tuman yoki dala
  const q = new URLSearchParams(location.search), t = q.get("tuman"), i = q.has("dala") ? D.meta.kod.indexOf(q.get("dala")) : -1; if (t === null && !q.has("dala")) return; const n = k => q.has(k) ? +q.get(k) : -1, ms = n("massiv"), mf = n("mfy"); for (const k of ["tuman", "massiv", "mfy", "dala"]) q.delete(k); history.replaceState(null, "", `/?${q}${location.hash}`);
  if (t !== null && D.nomT[t]) { filtr(+t, ms, mf); if (document.body.dataset.page === "hisobot") hisobot(); } if (i >= 0) { karta(i); map.select(i, true); }
}
async function umumiyYoz(K, S) { // birga ko'rinish uchun shu viloyatning tayyor natijasi
  if (MASOFA || !K?.tayyor || !S) return; const ga = [], ek = Array.from({ length: 6 }, () => []), u = x => Math.round(x * 1e3); let kuz = "", sinf = "", nam = ""; const nq = ST.nsonggi?.v; // ga, ek: gektarning mingdan biri
  for (let i = 0; i < D.n; i++) { const y = D.yer[i]; kuz += y ? K.cls[i] : 9; sinf += y ? S.tayyor ? S.cls[i] : 3 : 9; nam += y ? namSinf(nq?.[i]) : 9; ga.push(y ? u(K.q[5 * i]) : 0); for (let j = 1; j < 5; j++) ek[j - 1].push(y ? u(K.q[5 * i + j]) : 0); ek[4].push(y && S.tayyor ? u(S.ga[i]) : 0); ek[5].push(y && S.tayyor ? u(S.gaE[i]) : 0); }
  await api("/api/umumiy", JSON.stringify({ vaqt: Object.values(ST.meta).map(m => m.hisoblangan || "").sort().at(-1) + "/" + Math.round(ga.reduce((a, b) => a + b, 0)) + "/" + (ST.nsonggi?.z || ""), nam: nq ? nam : "", namS: ST.nsonggi?.z || "", y: K.y, sy: ST.mavsum, sana: K.sana, kuz, sinf, ga, ek })).catch(e => console.warn(e.message));
}
function massivTanlov() { $("#fM").parentNode.hidden = D.nomM.every(n => !n); const s = new Map(); for (let i = 0; i < D.n; i++) if (D.yer[i] && (ST.tuman < 0 || D.meta.tuman[i] === ST.tuman)) s.set(D.meta.massiv[i], D.nomM[D.meta.massiv[i]]); $("#fM").innerHTML = `<option value="-1">Hammasi</option>` + [...s].sort((a, b) => a[1].localeCompare(b[1])).map(([k, n]) => `<option value="${k}">${E(n)}</option>`).join(""); $("#fM").value = ST.massiv;
  const F = $("#fF"), L = D.meta.lugat.mfy, f = new Map(); F.parentNode.hidden = !L.some(n => n); F.disabled = ST.tuman < 0; if (ST.tuman >= 0) for (let i = 0; i < D.n; i++) { const k = D.meta.mfy[i]; if (D.yer[i] && D.meta.tuman[i] === ST.tuman && (ST.massiv < 0 || D.meta.massiv[i] === ST.massiv) && L[k]) f.set(k, lotin(L[k])); }
  F.innerHTML = `<option value="-1">${ST.tuman < 0 ? "Avval tumanni tanlang" : "Hammasi"}</option>` + [...f].sort((a, b) => a[1].localeCompare(b[1])).map(([k, n]) => `<option value="${k}">${E(n)}</option>`).join(""); F.value = ST.mfy; }
const korinarli = i => HM.v.length ? map.cls[i] !== 255 : xarKor(i);
function chegaraga() { map.inset = innerWidth > 700 ? 304 : 0; const b = [1, 1, 0, 0]; for (let i = 0; i < D.n; i++) if (korinarli(i)) { b[0] = Math.min(b[0], D.bb[4 * i]); b[1] = Math.min(b[1], D.bb[4 * i + 1]); b[2] = Math.max(b[2], D.bb[4 * i + 2]); b[3] = Math.max(b[3], D.bb[4 * i + 3]); } map.fit(b); return b; }
function filtr(t, m = -1, f = -1) { ST.ega = null; egaBelgi(); ST.tuman = t; ST.massiv = m; ST.mfy = f; $("#fT").value = t; massivTanlov(); bo(); const b = chegaraga(), l = []; if (m >= 0 || f >= 0) for (let i = 0; i < D.n; i++) if (korinadi(i)) l.push(i); if (f >= 0) map.yondir(map.L.mfy, lotin(D.meta.lugat.mfy[f]), b, l); else if (m >= 0) map.yondir(map.L.massiv, D.nomM[m], b, l); else if (t >= 0) map.yondir(map.L.tuman, D.nomT[t]); }
function qidir() {
  const q = sodda($("#q").value.trim()), el = $("#topildi"); el.hidden = !q; if (!q) return; const M = D.meta, out = [];
  if (!/^\d+$/.test(q) && !q.includes(":")) for (let k = 0; k < D.nomM.length && out.length < 8; k++) if (sodda(D.nomM[k]).includes(q)) { const i = M.massiv.findIndex((m, j) => m === k && D.yer[j]); if (i >= 0) out.push(`<button type="button" data-m="${k}" data-t="${M.tuman[i]}">${E(D.nomM[k])}<small>massiv, ${E(D.nomT[M.tuman[i]])}</small></button>`); }
  if (/\d/.test(q)) for (let i = 0; i < D.n && out.length < 30; i++) if (korinadi(i) && (String(M.raqam[i]) === q || M.kod[i].endsWith(q) && q.length > 3)) out.push(`<button type="button" data-i="${i}">${M.raqam[i] ?? "Raqamsiz"}-kontur, ${nf(M.maydon[i], 1)} ga<small>${E(joy(M.tuman[i], M.massiv[i]))} · ${E(M.kod[i])}</small></button>`);
  const B = map.L.boshqa; if (B && /^\d+$/.test(q)) for (let j = 0; j < B.n && out.length < 40; j++) if (String(B.meta.raqam[j]) === q && map.boshKor(j)) out.push(`<button type="button" data-b="${j}">${q}-kontur, ${nf(B.meta.ga[j], 1)} ga<small>${E(D.nomT[B.meta.tuman[j]])}, ${E(D.nomM[B.meta.massiv[j]])} · ${E(B.meta.turlar[B.meta.tur[j]])}</small></button>`);
  for (const e of egaQidir(q, 12)) out.push(`<button type="button" data-ega="${e}">${E(ST.F.ega[e][0])}<small>${EGA_TUR[ST.F.ega[e][2]]}, ${E(D.nomT[ST.F.tum[e][0]] || "")} · ${ST.F.yer[e].size} ta kontur</small></button>`);
  el.innerHTML = out.join("") || "<p>Topilmadi</p>";
}
function korinish() { document.documentElement.style.setProperty("--a", (1 - SOZ.sh / 100).toFixed(2)); document.documentElement.style.setProperty("--blur", SOZ.blur ? "14px" : "0px"); $("#sh").value = SOZ.sh; $("#shO").textContent = SOZ.sh + "%"; $("#blur").checked = SOZ.blur; $("#harakat").checked = SOZ.tebran; const f = $("#p-xojalik iframe"); f?.contentDocument?.documentElement.style.setProperty("--a", (1 - SOZ.sh / 100).toFixed(2)); }
function qoidaS() { $("#qoidaS").innerHTML = [["erta", "Martda NDVI kamida", .2, .6], ["bahor", "Bahorda NDVI kamida", .3, .7], ["yoz", "Iyunda NDVI ko'pi bilan", .2, .5], ["farq", "Orasidagi farq kamida", .1, .5]].map(([k, t, a, b]) => `<label><span>${t} <b>${nf(SOZ.qoida[k], 2)}</b></span><input type="range" min="${a}" max="${b}" step=".01" value="${SOZ.qoida[k]}" data-q="${k}"></label>`).join(""); }
function masshtab() { const m = map.mpp(), t = m * 110, p = 10 ** Math.floor(Math.log10(t)), v = [5, 2, 1].map(x => x * p).find(x => x <= t); $("#masshtab i").style.width = v / m + "px"; $("#masshtab b").textContent = v >= 1000 ? v / 1000 + " km" : v + " m"; }

// ---------- telefon ----------
function masofaYur() {
  if (window.Ilova) { const h = JSON.parse(Ilova.holat()), n = JSON.parse(Ilova.navbat()).length, d = document.createElement("div"), v = new Date(h.vaqt).toLocaleString("ru-RU").slice(0, 17); d.id = "ilovaH"; d.innerHTML = `<h2>Ma'lumot</h2><p>${h.juft ? `${h.ulangan ? "Kompyuterga ulangan." : "Kompyuter yaqinda emas, telefondagi ma'lumot ochildi."} Oxirgi yangilanish: ${v}.` : `Oxirgi yangilanish: ${v}.${h.sayt ? " Yangi natija chiqsa, internet orqali o'zi yangilanadi." : ""} Kompyuterga ulasangiz, yangi natijalar o'zi keladi, fermerlar ro'yxati va xo'jalik daftari ham ochiladi. Bu shart emas.`}${n ? ` ${n} ta izoh telefonda saqlangan, ulanganda yuboriladi.` : ""}</p>${h.xato ? `<p>Oxirgi urinish bo'lmadi: ${E(h.xato)}.</p>` : ""}${h.versiya ? `<p>Ilova versiyasi: ${h.versiya}</p>` : ""}<button class="btn pri" type="button" data-yangi>Hozir yangilash</button> <button class="btn" type="button">${h.juft ? "Qayta ulash" : "Kompyuterga ulanish"}</button>`; d.querySelector("[data-yangi]").onclick = () => { toast("Yangilanish tekshirilmoqda…"); Ilova.yangila(); }; d.querySelector("button:not([data-yangi])").onclick = () => Ilova.ochUlanish(); $("#sozlama").append(d); }
  if (window.OCHIQ && !window.Ilova) { const d = document.createElement("div"); d.id = "ilovaH"; d.innerHTML = `<h2>Telefon ilovasi</h2><p>Android uchun. Internetsiz ham ochiladi, yangi natijalar o'zi keladi.</p><a class="btn" href="AgroMonitoring.apk" download>Ilovani yuklab olish</a>`; $("#sozlama").append(d); }
  let imzo = null; const tek = async () => { if (document.hidden) return; let yangi = false; if (sahifaEski()) { toast("Yangilanish keldi, sahifa yangilanmoqda…"); setTimeout(() => location.reload(), 1500); return true; } try { const h = await (await api("/api/holat")).json(), s = JSON.stringify([Object.entries(h.sanalar).map(([k, v]) => [k, v.hisoblangan]), h.piksel10.length]); if (imzo && imzo !== s) { yangi = true; toast("Yangi surat hisoblandi, yangilanmoqda…"); setTimeout(() => location.reload(), 1500); } imzo = s; } catch { } return yangi; };
  window.tekYangi = tek; tek(); setInterval(tek, 6e5); document.addEventListener("visibilitychange", tek);
}
let ulT = 0, nT = 0;
async function nashrChiz(yangi) { // Sozlamalar: ochiq saytni foydalanuvchining o'zi yoqadi
  const el = $("#nashr"); let u; try { u = yangi || await (await api("/api/nashr")).json(); } catch { return; }
  const shakl = t => `<ol><li><a href="https://github.com/signup" target="_blank" rel="noopener">GitHub'da hisob oching</a> (bo'lsa, kiring). Sayt manzili shu hisob nomidan bo'ladi.</li><li><a href="https://github.com/settings/tokens/new?scopes=repo&description=AgroMonitoring" target="_blank" rel="noopener">Kalit yarating</a>: Expiration ga "No expiration" ni tanlang, eng pastda "Generate token" ni bosing.</li><li>Chiqqan kalitni (ghp_…) nusxalab, shu yerga qo'ying.</li></ol><form><label>GitHub kaliti<input type="password" id="nK" autocomplete="off" required></label><button class="btn pri">${t}</button></form>`;
  el.innerHTML = `<h2>Ochiq sayt</h2>${u.yoqilgan ? `<p>Hammaga ochiq: <a href="${E(u.manzil)}" target="_blank" rel="noopener">${E(u.manzil.slice(8))}</a>. Yangi natija chiqsa, sayt va telefonlardagi ilova o'zi yangilanadi${u.tur === "netlify" ? " (3 kunda bir marta)" : ""}.${u.vaqt ? ` Oxirgi chiqarilgani: ${new Date(u.vaqt).toLocaleString("ru-RU").slice(0, 17)}.` : ""}</p>${u.ish ? `<p><b>${E(u.ish)}…</b></p>` : ""}` : `<p>Xarita, bug'doy hisobi va hisobotni internetda hammaga ochadi. Fermerlar ro'yxati, xo'jalik daftari va izoh matnlari chiqarilmaydi.</p>${shakl("Saytni ochish")}`}${u.xato ? `<p class="warn">${E(u.xato)}</p>` : ""}${u.yoqilgan ? `<div class="row"><button class="btn" type="button" id="nY"${u.ish ? " disabled" : ""}>Hozir yangilash</button><button class="btn" type="button" id="nO">Yangilashni to'xtatish</button></div>${u.tur === "netlify" && !u.ish ? `<h2>GitHub'ga ko'chirish</h2><p>GitHub'da har chiqarish uchun limit yechilmaydi. Manzil o'zgaradi, telefonga ilovani bir marta qayta o'rnatasiz.</p>${shakl("GitHub'ga ko'chirish")}` : ""}` : ""}`;
  const yubor = async b => { try { const t = el.querySelector("form button"); if (t) { t.disabled = true; t.textContent = "Tekshirilmoqda…"; } nashrChiz(await (await api("/api/nashr", JSON.stringify(b))).json()); } catch (e) { toast(e.message); nashrChiz(); } }, f = el.querySelector("form"); if (f) f.onsubmit = e => { e.preventDefault(); e.stopPropagation(); yubor({ yoqilgan: true, kalit: $("#nK").value }); };
  if (u.yoqilgan) { $("#nY").onclick = () => yubor({ yubor: true, hozir: true }); $("#nO").onclick = () => yubor({ yoqilgan: false }); } clearTimeout(nT); if (u.ish || yangi?.yoqilgan) nT = setTimeout(() => nashrChiz(), 2000);
}
async function ulanishChiz(yangi) { // Sozlamalar: telefon uchun kirishni foydalanuvchining o'zi yoqadi
  const el = $("#ulanish"); let u; try { u = yangi || await (await api("/api/ulanish")).json(); } catch { return; }
  el.innerHTML = `<h2>Telefon ilovasi</h2>${u.yoqilgan ? `<p>Yoqilgan. Telefon shu Wi-Fi da bo'lsin, ilovada "Kompyuterga ulanish" ni bosing. Shu yerda ruxsat so'raladi.${u.telefon ? ` Ulangan telefon: ${u.telefon} ta.` : ""}</p>` : `<p>Ilova kompyutersiz ham ochiladi. Yoqsangiz, telefon yangi natija, fermerlar va xo'jalik daftarini ham shu Wi-Fi orqali oladi. Har bir yangi telefonga o'zingiz ruxsat berasiz.</p>`}${u.xato ? `<p class="warn">${E(u.xato)}</p>` : ""}<div class="row">${u.yoqilgan ? `<button class="btn" type="button" id="ulO">O'chirish</button>${u.telefon ? `<button class="btn" type="button" id="ulU">Hamma telefonni uzish</button>` : ""}` : `<button class="btn pri" type="button" id="ulY">Yoqish</button>`}</div>${u.yoqilgan ? `<details><summary>Ilovasiz, telefon brauzeridan kirish</summary><p class="man">${u.manzil.map(x => `<b>https://${E(x)}:${u.port}</b>`).join(" yoki ") || "tarmoq topilmadi"}</p><form><label>${u.parol ? "Yangi parol" : "Parol o'ylab toping, kamida 8 belgi"}<input type="password" id="ulP" minlength="8" maxlength="200" autocomplete="new-password" required></label><button class="btn">Parolni saqlash</button></form></details>` : ""}`;
  const yubor = async b => { try { ulanishChiz(await (await api("/api/ulanish", JSON.stringify(b))).json()); toast("Saqlandi."); } catch (e) { toast(e.message); } }, bos = (id, b) => { const x = $(id); if (x) x.onclick = () => yubor(b); };
  bos("#ulY", { yoqilgan: true }); bos("#ulO", { yoqilgan: false }); bos("#ulU", { uz: true }); const f = el.querySelector("form"); if (f) f.onsubmit = e => { e.preventDefault(); e.stopPropagation(); yubor({ yoqilgan: true, parol: $("#ulP").value }); };
  clearInterval(ulT); if (u.yoqilgan) ulT = setInterval(juftKut, 3000); juftChiz(u.yoqilgan ? u.sorov : []);
}
async function juftKut() { if (document.hidden) return; try { juftChiz((await (await fetch("/api/ulanish", { headers: { "X-Agro": "sayt" } })).json()).sorov); } catch { } }
function juftChiz(l) { // telefon ulanmoqchi bo'lsa, har qaysi bo'limda ham ko'rinadigan so'rov
  let d = $("#juft"); const p = l[0]; if (!p) return d?.remove(); if (d?.dataset.kod === p.kod) return; d?.remove(); d = document.createElement("div"); d.id = "juft"; d.className = "glass"; d.dataset.kod = p.kod; d.setAttribute("role", "alertdialog");
  d.innerHTML = `<h2>Telefon ulanmoqchi</h2><p>${E(p.nom)}</p><p class="kod">${E(p.kod)}</p><p>Telefonda ham shu kod turgan bo'lsa, ruxsat bering. Bu telefon fermerlar ro'yxati va xo'jalik daftarini ko'radi.</p><div class="row"><button class="btn pri" type="button" data-h="1">Ruxsat berish</button><button class="btn" type="button">Rad etish</button></div>`;
  d.onclick = async e => { const b = e.target.closest("button"); if (!b) return; try { ulanishChiz(await (await api("/api/ulanish", JSON.stringify({ ruxsat: p.kod, ha: !!b.dataset.h }))).json()); toast(b.dataset.h ? "Telefon ulandi." : "Rad etildi."); } catch (x) { toast(x.message); d.remove(); } }; document.body.append(d);
}
let qT;
function umumBogla() {
  $("#zp").onclick = () => map.zoomAt(map.w / 2, map.h / 2, 2); $("#zm").onclick = () => map.zoomAt(map.w / 2, map.h / 2, .5); $("#zf").onclick = () => chegaraga();
  $("#korinish").onclick = sozOch; $("#chapT").onclick = e => { const o = $("#p-xarita").classList.toggle("chapO"); e.target.setAttribute("aria-expanded", o); e.target.textContent = o ? "Yopish" : "Qidirish va qatlamlar"; };
  $("#sozQ").onclick = () => { Object.assign(SOZ, { sh: 45, blur: true, tebran: true, avto: true }); saqla(); korinish(); fonHarakat(); if (!HAMMASI) avtoHolat(); };
  addEventListener("keydown", e => { if (e.key === "Escape") { $("#sozOyna").hidden = $("#topildi").hidden = true; $("#korinish").setAttribute("aria-expanded", false); } });
  $("#sozlama").oninput = () => { SOZ.sh = +$("#sh").value; SOZ.blur = $("#blur").checked; SOZ.tebran = $("#harakat").checked; saqla(); korinish(); fonHarakat(); };
  document.addEventListener("visibilitychange", () => { fonHarakat(); if (document.hidden) E3.toxta(); else if (document.body.dataset.page === "ekin3d") E3.yur(); });
}
function bogla() { umumBogla();
  addEventListener("hashchange", sahifa); map.onpick = karta; map.onboshqa = boshqaKarta; map.onmove = masshtab; let er = 0; map.onerr = e => { if (Date.now() - er > 8000) { er = Date.now(); toast(`Surat yuklanmadi: ${e.message}`); } };
  map.onhover = (i, p) => { const t = $("#tip"); if (p) { const [lo, la] = GEO.lonlat(...map.toWorld(...p)); $("#koord").textContent = `${la.toFixed(5)}, ${lo.toFixed(5)}`; } if (i < 0) { t.hidden = true; return; } const M = D.meta, nr = ST.rejim === "nam", xr = nr || ST.rejim === "xlor", v = (nr ? nqiymat() : xr ? xqiymat() : qiymat())?.[i]; t.innerHTML = `<b>${M.raqam[i] ?? "Raqamsiz"}-kontur</b>, ${nf(M.maydon[i], 1)} ga<small>${E(D.nomM[M.massiv[i]] || D.nomT[M.tuman[i]])}${v != null && v !== YOQ ? ` · ${nr ? "NDMI" : xr ? "CIre" : "NDVI"} ${nf(v / (xr ? 1e3 : 1e4), 2)}${ST.sana === "songgi" ? ` (${fd((nr ? ST.nsonggi : xr ? ST.xsonggi : ST.songgi).kun[i])})` : ""}` : ""}</small>`; t.hidden = false; t.style.left = Math.min(innerWidth - 230, p[0] + 16) + "px"; t.style.top = Math.min(innerHeight - 70, p[1] + 16) + "px"; };
  $("#fT").onchange = e => filtr(+e.target.value); $("#fM").onchange = e => filtr(ST.tuman, +e.target.value); $("#fF").onchange = e => filtr(ST.tuman, ST.massiv, +e.target.value); $("#fS").onchange = e => { ST.sana = e.target.value; ST.surat = null; bo(); sahnaniTanla(); };
  $("#rejim").onclick = e => { const b = e.target.closest("button"); if (!b) return; ST.rejim = b.dataset.r; rejim(); bo(); }; $("#fon").onchange = e => { map.tun = ""; map.base = SOZ.fon = e.target.value; saqla(); map.later("fon"); manba(); fonlar(); };
  for (const x of document.querySelectorAll(".avtoC")) x.onchange = e => { SOZ.avto = e.target.checked; saqla(); avtoHolat(); avto(); }; $("#dgD").onclick = e => { if (e.target.dataset.d) { DG.davr = e.target.dataset.d; diagramma(); } }; $("#dgT").onchange = e => { DG.tuman = +e.target.value; diagramma(); }; $("#dgJ").onclick = () => { DG.jadval = !DG.jadval; diagramma(); };
  $("#fonlar").oninput = e => { const k = e.target.dataset.f; if (!k) return; SOZ.op[k] = e.target.value / 100; saqla(); map.setOp(k, SOZ.op[k]); fonlar(); manba(); };
  $("#bEsri").onclick = () => qatlamYoq("fon", !SOZ.op.fon); $("#bRgb").onclick = () => { qatlamYoq("rang", !SOZ.op.rang); if (SOZ.op.rang && !map.scene) toast("Avval \"Suratlar\" bo'limida surat hisoblang."); };
  $("#rgbS").onchange = e => { const v = e.target.value; ST.surat = null; if (v && ST.sanalar[v]) ST.sana = $("#fS").value = v; else if (!v) ST.sana = $("#fS").value = "songgi"; else ST.surat = ST.list?.find(s => s.sana === v) || null; bo(); sahnaniTanla(); };
  $("#ijro").onclick = () => ijro(!ijroT); $("#havoT").onchange = havoChiz; $("#kuzX").onclick = () => { ST.rejim = "kuz"; rejim(); bo(); location.hash = "xarita"; };
  $("#diqqat").onclick = e => { const i = e.target.dataset.dala; if (i) { karta(+i); location.hash = "xarita"; setTimeout(() => map.select(+i, true), 60); } };
  fermerBogla(); $("#izohR").onclick = e => { const k = e.target.dataset.fayl; if (k === "xlsx") kuzExcel(); if (k === "kml") kuzKml(); }; $("#kuzE").onclick = () => kuzExcel(barcha); $("#kuzG").onclick = () => kuzKml(barcha); $("#q").oninput = qidir; $("#qidir").onsubmit = e => { e.preventDefault(); $("#topildi button")?.click(); };
  $("#topildi").onclick = e => { const b = e.target.closest("button"); if (!b) return; $("#topildi").hidden = true; if (b.dataset.ega) egaTanla(+b.dataset.ega); else if (b.dataset.b) { const j = +b.dataset.b, q = map.L.boshqa.bb.subarray(4 * j, 4 * j + 4), m = Math.max(q[2] - q[0], q[3] - q[1]) * 1.6, X = (q[0] + q[2]) / 2, Y = (q[1] + q[3]) / 2; karta(-1); if (!SOZ.op.boshqa) { SOZ.op.boshqa = .8; map.setOp("boshqa", .8); qatlamlar(); saqla(); } map.fit([X - m, Y - m, X + m, Y + m]); boshqaKarta(j); } else if (b.dataset.i) { karta(+b.dataset.i); map.select(+b.dataset.i, true); } else filtr(+b.dataset.t, +b.dataset.m); };
  $("#p-bosh").onclick = e => { const b = e.target.closest("[data-ga],[data-korsat]"); if (!b) return; if (b.dataset.ga) return $(b.dataset.ga).scrollIntoView({ behavior: "smooth", block: "start" }); if (b.dataset.korsat === "nam") return location.hash = "suv"; ST.rejim = b.dataset.korsat; rejim(); bo(); location.hash = "xarita"; };
  $("#mavsum").onchange = e => { ST.mavsum = +e.target.value; ST.list = null; sinfYangi(); suratJadval(); };
  $("#mavsumH").onclick = async () => { try { const r = mavsumReja(await suratOl(), ST.mavsum).filter(s => !ST.piksel.has(s.sana)); r.length ? bajar(r) : toast("Mavsum uchun kerakli suratlar allaqachon hisoblangan."); } catch (e) { toast(e.message); } };
  $("#jarayon button").onclick = () => { if (ST.ish) { ST.ish.stop = true; pool.drop(m => m.op === "stat" || m.op === "stat10" || m.op === "xlor"); } };
  $("#suratlar").onclick = e => { const b = e.target.closest("button"); if (!b) return; const s = ST.list.find(x => x.sana === (b.dataset.kor || b.dataset.his)); if (b.dataset.his) return bajar([s]); ST.surat = s; if (ST.sanalar[s.sana]) { ST.sana = $("#fS").value = s.sana; } if (!SOZ.op.rang) { SOZ.op.rang = 1; qatlamlar(); map.setOp("rang", 1); } bo(); sahnaniTanla(); location.hash = "xarita"; };
  $("#hisobotJ").onclick = e => { if (e.target.id === "orqaga") { filtr(-1); hisobot(); } else if (e.target.dataset.tum) { filtr(+e.target.dataset.tum); hisobot(); } }; $("#csv").onclick = () => eksport("csv"); $("#shp").onclick = () => eksport("shp"); $("#chop").onclick = () => print();
  $("#qoidaS").oninput = e => { SOZ.qoida[e.target.dataset.q] = +e.target.value; e.target.parentNode.querySelector("b").textContent = nf(+e.target.value, 2); saqla(); clearTimeout(qT); qT = setTimeout(sinfYangi, 160); }; $("#qoidaQ").onclick = () => { SOZ.qoida = { ...QOIDA }; saqla(); qoidaS(); sinfYangi(); };
}
const rejim = () => { map.kuz = ST.rejim === "kuz"; map.katYangi(); return $("#rejim").innerHTML = KORSATKICH.filter(([k]) => k !== "nam").map(([k, t]) => `<button type="button" data-r="${k}" aria-pressed="${k === ST.rejim}">${t}</button>`).join(""); };

// Telefonda ochilish xatosi yo'qolib ketmasin: sababi ekranda turadi, skrinshot olsa bo'ladi
function ilovaXato(m) { let d = $("#ilovaX"); if (!d) { d = document.createElement("div"); d.id = "ilovaX"; d.style.cssText = "position:fixed;left:12px;right:12px;bottom:16px;z-index:99;padding:14px;border-radius:12px;background:#3b1512;color:#fff;font-size:15px"; document.body.append(d); } d.textContent = `${m} (Android: ${/Android ([\d.]+)/.exec(navigator.userAgent)?.[1] || "?"}, WebView ${/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] || "?"})`; }
// 3D bo'limi hisob ma'lumotini kutmaydi: yuklanish cho'zilsa yoki uzilsa ham ochiladi
let yuklandi = false; const erta3d = () => { if (yuklandi || FON) return; const p = bolimi(); document.body.dataset.page = p; document.body.classList.toggle("suv", suvmi()); document.body.classList.add("yuk"); navBelgi(p); for (const k of PAGES) $("#p-" + k).hidden = k !== p; p === "ekin3d" ? ekin3d() : E3.toxta(); }; // yuklanguncha ham tanlangan bo'lim turadi, bosh sahifaga o'tmaydi
const yuklanib = () => { yuklandi = true; document.body.classList.remove("yuk"); $("#ilovaX")?.remove(); };
async function vilQolgan(holat, ndvi, boshqa) { // viloyat ochilgandan keyin: o'tgan suratlar, xlorofill, boshqa yerlar
  document.body.classList.add("chala"); try {
    await boshqa(); map.setOp("boshqa", SOZ.op.boshqa); await ndvi(); await Promise.all([xlorOl(holat.xlorofill), namOl(holat.namlik)]); yilX.clear(); const J = joriyMavsum(); if (ST.mavsum === J - 1 && sinfla(ST.sanalar, J, D.n, SOZ.qoida).tayyor) $("#mavsum").value = ST.mavsum = J;
    document.body.classList.remove("chala"); sanaTanlov(); await sinfYangi(); if (document.body.dataset.page === "kuzatuv") kuzatuv(); if (document.body.dataset.page === "yoldosh") suratJadval(); VIL.tekshir();
  } catch (e) { console.warn("qolgan ma'lumot:", e.message); VIL.tekshir(); await new Promise(r => { setTimeout(r, 6e4); addEventListener("online", r, { once: true }); }); return vilQolgan(holat, ndvi, boshqa); } // internet yo'q: borlari bilan ishlayveradi
}
addEventListener("hashchange", erta3d);
(async () => {
  korinish(); erta3d(); const vil = FON || MASOFA ? null : hududTanlov(); if (HAMMASI) { const l = await vil; if (l.length > 1) return hammasi(l); } if (!FON && !MASOFA && location.port === "47812" && [null, "andijon"].includes(new URLSearchParams(location.search).get("v"))) { nashrChiz(); if (new URLSearchParams(location.search).has("sozla")) return; } // sayt sozlamasi og'ir hisobni kutmaydi; ?sozla bilan xarita umuman yuklanmaydi (xotira kam bo'lsa)
  if (window.VIL) await VIL.tayyor; if (window.Ilova || window.VIL) { setTimeout(() => { if (window.Ilova && !yuklandi && !$("#ilovaX")) ilovaXato("Ma'lumot hali yuklanmadi. Yana biroz kuting."); }, 40000); await ishchiTayyor(); }
  const yuk = async n => { const [b, m] = await Promise.all([get(`data/${n}.bin`).then(r => r.arrayBuffer()), get(`data/${n}.json`).then(r => r.json())]); return [GEO.layer(b, m), b, m]; };
  const [[d, buf, meta], ...ch] = await Promise.all(["dalalar", "viloyat", "tuman", "massiv", "mfy"].map(yuk)), holat = await (await api("/api/holat")).json();
  if (window.Ilova && !window.VIL) for (const { kod, rec } of JSON.parse(Ilova.navbat())) if (rec) holat.izohlar[kod] = rec; else delete holat.izohlar[kod]; else if (window.OCHIQ || window.VIL) for (const [kod, rec] of Object.entries(JSON.parse(localStorage.getItem("agro-izoh") || "{}"))) if (rec) holat.izohlar[kod] = rec; else delete holat.izohlar[kod]; // dalada yozilgan, hali yuborilmagan izohlar
  Object.assign(HUDUD, meta.hudud); GEO.zona(HUDUD.zona); if (meta.hudud) hududYoz();
  D = d; D.nom = meta.raqam.map(r => r ? String(r) : ""); D.nomT = meta.lugat.tuman.map(lotin); D.nomM = meta.lugat.massiv.map(lotin); cropArea = Float64Array.from(meta.haydalma, (h, i) => h > 0 ? h : holat.izohlar[meta.kod[i]]?.holat === "Bug'doy tasdiqlandi" ? meta.turi_yozilmagan_ga[i] : 0); D.yer = Uint8Array.from(cropArea, a => a > 0); D.k = D.yer.reduce((a, b) => a + b, 0); // faqat haydalma yer hisobga olinadi. Toifasi yozilmagan dala faqat foydalanuvchi joyida bug'doy deb tasdiqlagan bo'lsa qoladi
  pool = new Pool(FON ? 1 : MASOFA ? 2 : 2); window.tayyor = pool.all({ op: "geo", buf, meta: { n: meta.n, rings: meta.rings, verts: meta.verts, zona: HUDUD.zona } });
  map = new MapView($("#map"), pool); map.L.dala = D; ["viloyat", "tuman", "massiv", "mfy"].forEach((k, i) => { map.L[k] = ch[i][0]; map.L[k].nom = ch[i][2].name.map(lotin); }); const boshqaOl = async () => { try { const b = (await yuk("boshqa"))[0]; b.nom = b.meta.raqam.map(r => r ? String(r) : ""); map.L.boshqa = b; } catch (e) { console.warn(e.message); } }; if (!FON && !window.VIL) await boshqaOl(); map.base = SOZ.fon; for (const k in SOZ.op) map.setOp(k, SOZ.op[k]);
  ST.np = (await tayyor)[0].np; ST.piksel = new Set(holat.piksel); ST.piksel10 = new Set(holat.piksel10); ST.meta = holat.sanalar; ST.izohlar = holat.izohlar; const ndviOl = async l => Object.assign(ST.sanalar, Object.fromEntries(await Promise.all(l.map(async s => [s, new Int16Array(await (await api("/api/ndvi/" + s)).arrayBuffer())])))), kunH = Object.keys(ST.meta); await ndviOl(window.VIL ? kunH.filter(VIL.yaqin) : kunH); // telefonda boshqa viloyat oxirgi suratlar bilan darrov ochiladi, o'tgan yillar keyin qo'shiladi
  ST.xlor = {}; ST.nam = {}; ST.namJ = await get("data/nam.json").then(r => r.json()).catch(() => null); if (ST.namJ && (ST.namJ.v.length !== D.n || !ST.namJ.kun)) ST.namJ = null; if (!window.VIL) await Promise.all([xlorOl(holat.xlorofill), namOl(holat.namlik)]); if (!FON) await fermerOl();
  const J = joriyMavsum(); ST.K = await (FON ? { y: J, cls: new Uint8Array(D.n).fill(3), q: new Float64Array(5 * D.n), ga: new Float64Array(D.n), tayyor: false } : kuzHisob(J)); ST.mavsum = sinfla(ST.sanalar, J, D.n, SOZ.qoida).tayyor ? J : J - 1; await sinfHisob(); ST.rejim = ST.K.tayyor ? "kuz" : "sinf"; // xarita hozirgi ekin bilan ochiladi
  $("#mavsum").innerHTML = [0, 1, 2, 3].map(k => `<option value="${J - k}">${J - k - 1}–${J - k}</option>`).join(""); $("#mavsum").value = ST.mavsum;
  $("#fT").innerHTML = `<option value="-1">Hammasi</option>` + D.nomT.map((n, i) => [n, i]).sort((a, b) => a[0].localeCompare(b[0])).map(([n, i]) => `<option value="${i}">${E(n)}</option>`).join(""); $("#havoT").innerHTML = D.nomT.map((n, i) => [n, i]).sort((a, b) => a[0].localeCompare(b[0])).map(([n, i]) => `<option value="${i}">${E(n)}</option>`).join(""); if (!BASES[map.base]?.url) { map.base = SOZ.fon = "esri"; SOZ.op.fon = 0; map.setOp("fon", 0); } $("#fon").innerHTML = Object.entries(BASES).filter(([, b]) => b.url).map(([k, b]) => `<option value="${k}">${b.nom}</option>`).join(""); $("#fon").value = map.base;
  massivTanlov(); sanaTanlov(); haqida(); rejim(); qatlamlar(); qoidaS(); bogla(); bo(); chegaraga(); sahnaniTanla(); masshtab(); if (!meta.hudud && document.documentElement.classList.contains("yakka")) $("#q").placeholder = "Kontur yoki massiv"; /* ochiq nusxada fermerlar yo'q */ yuklanib(); sahifa(); tanlanganJoy(); if (window.VIL) vilQolgan(holat, () => ndviOl(kunH.filter(s => !ST.sanalar[s])), boshqaOl);
  if (FON) { fonFoiz(); await avto(); await yangiKontur(); ST.K = await kuzHisob(joriyMavsum()); const S1 = await mavsumSinf(ST.mavsum, 0, true).catch(e => console.warn(e.message)); /* telefon uchun ham saqlanadi */ if (!(await fetch(`/api/tayyor/${ST.mavsum - 1}`, { headers: { "X-Agro": "sayt" } })).ok) await mavsumSinf(ST.mavsum - 1, 0, true).catch(e => console.warn(e.message)); /* hisobotdagi o'tgan yil */ await umumiyYoz(ST.K, S1); await fonTugat({ xato: avtoX, surat: ST.songgi?.z, bugdoy: Math.round(ST.K.ga?.reduce((a, b) => a + b, 0) || 0) }); return; } // oynasiz yangilagich
  if (MASOFA) return masofaYur(); umumiyYoz(ST.K, ST.S); if (!meta.hudud) { ulanishChiz(); if (!$("#nK")) nashrChiz(); } setTimeout(avto, 4000); setInterval(avto, 18e5); addEventListener("online", avto); avtoHolat();
})().catch(e => { console.error(e); if (FON) fonTugat({ xato: `sahifa ochilmadi: ${e.message}` }).catch(() => {}); toast(`Dastur ochilmadi: ${e.message}`); $("#yukX").textContent = `Dastur ochilmadi: ${e.message}`; if (window.Ilova) ilovaXato(`Ilova ochilmadi: ${e.message}`); });
