// GPS: telefon turgan joy xaritada ko'k nuqta bo'lib turadi va qaysi konturda ekani aytiladi. Joylashuv telefondan chiqmaydi, hech qayerga yozilmaydi va yuborilmaydi.
"use strict";
const GP = { on: false, id: null, p: null, erga: true, birinchi: true, k: null, matn: "" }; // p: oxirgi o'rin {x, y, xato}, erga: xarita nuqta ortidan yuradi, k: turgan kontur
const GP_YAXSHI = 25, GP_YOMON = 100; // metr: shundan aniq bo'lsa kontur kartasi o'zi ochiladi; shundan yomon bo'lsa kontur aytilmaydi

MapView.prototype.p_gps = function (c, s) { gpsChiz(this, c, s); };
function gpsQatlam() { if (map.c.gps) return; const c = document.createElement("canvas"), u = map.c.ust.canvas; c.width = u.width; c.height = u.height; map.wrap.append(c); map.c.gps = c.getContext("2d"); } // eng ustki qatlam, faqat GPS birinchi yoqilganda ochiladi
function gpsChiz(m, c, s) {
  const p = GP.p; if (!GP.on || !p) return; const x = (p.x - m.ox) * s, y = (p.y - m.oy) * s, r = p.xato / gpsMpp(p.y, s);
  c.save(); c.globalAlpha = 1; c.setLineDash([]); if (r > 9 && r < 4000) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = "rgba(66,133,244,.2)"; c.fill(); c.strokeStyle = "rgba(150,195,255,.85)"; c.lineWidth = 1.2; c.stroke(); } // doira: haqiqiy joy shu doira ichida bo'lishi kutiladi
  c.beginPath(); c.arc(x, y, 9, 0, 7); c.fillStyle = "#fff"; c.fill(); c.beginPath(); c.arc(x, y, 6.5, 0, 7); c.fillStyle = "#2f7bf6"; c.fill(); c.restore();
}
const gpsMpp = (y, s) => 40075016.7 / Math.cosh((.5 - y) * 2 * Math.PI) / s; // shu kenglikda bitta piksel necha metr

function gpsKontur(x, y) { // tuman filtri yoqilgan bo'lsa ham hamma konturdan qidiriladi
  const c = map.cls, f = map.boshF, B = map.L.boshqa; map.cls = null; map.boshF = null;
  try { const i = map.hit(D, x, y); if (i >= 0 && D.yer[i]) return { L: D, i }; const j = B ? map.hit(B, x, y) : -1; return j >= 0 ? { L: B, i: j } : i >= 0 ? { L: D, i } : null; } finally { map.cls = c; map.boshF = f; }
}
function gpsChet({ L, i }, x, y) { // kontur chegarasigacha necha metr
  const q = 2 ** 32, m = gpsMpp(y, 1); let d = Infinity;
  for (let r = L.fr[i]; r < L.fr[i + 1]; r++) for (let k = L.rs[r]; k < L.rs[r + 1] - 1; k++) {
    const ax = (L.xy[2 * k] / q - x) * m, ay = (L.xy[2 * k + 1] / q - y) * m, bx = (L.xy[2 * k + 2] / q - x) * m, by = (L.xy[2 * k + 3] / q - y) * m, dx = bx - ax, dy = by - ay, u = dx * dx + dy * dy, t = u ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / u)) : 0;
    d = Math.min(d, Math.hypot(ax + t * dx, ay + t * dy));
  } return d;
}
const gpsNom = k => { const r = k.L.meta.raqam[k.i]; return r ? `${r}-kontur` : "Raqamsiz kontur"; };
function gpsYoz(bosh, izoh = "", ochiq = false) { const e = $("#gpsX"), t = `<b>${E(bosh)}</b>${izoh ? `<small>${E(izoh)}</small>` : ""}`; e.hidden = !GP.on; e.disabled = !ochiq; if (GP.matn !== t) { GP.matn = t; e.innerHTML = t; } }
function gpsMarkaz() { // kontur kartasi pastni yopib turgan bo'lsa, nuqta ochiq qolgan yuqori qismda turadi
  const p = GP.p, o = $("#ong"), past = innerWidth <= 700 && !o.hidden ? o.offsetHeight + 46 : 0; if (map.zoom() < 15) map.v.s = 256 * 2 ** 16.5; map.v.x = p.x; map.v.y = p.y + (past - (innerWidth <= 700 ? 90 : 0)) / 2 / map.v.s; map.move();
}
function gpsKarta() { const k = GP.k; if (!k) return; $("#topildi").hidden = true; k.L === D ? karta(k.i) : (karta(-1), boshqaKarta(k.i)); if (GP.erga) gpsMarkaz(); }

function gpsKeldi(o) {
  if (!GP.on) return; const { latitude: la, longitude: lo, accuracy: a } = o.coords, [x, y] = GEO.fromLonLat(lo, la); GP.p = { x, y, xato: a };
  const vil = map.L.viloyat, ich = !vil?.n || map.hit(vil, x, y) >= 0; GP.k = a <= GP_YOMON ? gpsKontur(x, y) : null;
  if (a > GP_YOMON) gpsYoz("GPS hali aniq emas", a > 1000 ? "Telefon sozlamasida ilovaga aniq joylashuvga ruxsat bering" : "Ochiq joyda biroz kuting");
  else if (GP.k) { const c = gpsChet(GP.k, x, y); gpsYoz(gpsNom(GP.k), c < a ? "Chegara yaqin, qo'shni kontur ham bo'lishi mumkin" : "", true); }
  else gpsYoz(ich ? "Bu yerda kontur yo'q" : "Siz bu viloyatdan tashqaridasiz", ich ? "" : "Tepadan o'z viloyatingizni tanlang");
  if (GP.birinchi && GP.k && a <= GP_YAXSHI) { GP.birinchi = false; if (GP.erga) gpsKarta(); } // faqat bir marta: yurganda kartalar o'zi ochilavermaydi
  if (GP.erga) gpsMarkaz(); map.later("gps");
}
function gpsXato(e) {
  if (!GP.on) return; if (e.code === 1) { gpsYop(); return toast("Joylashuvga ruxsat berilmagan. Telefon sozlamalaridan ruxsat bering, keyin GPS ni qayta bosing."); }
  if (!GP.p || e.code === 2) gpsYoz("GPS signali kelmayapti", "Telefonda joylashuv yoqilganini tekshiring, ochiq joyga chiqing");
}
const gpsKuzat = on => { if (GP.id !== null) navigator.geolocation.clearWatch(GP.id); GP.id = on ? navigator.geolocation.watchPosition(gpsKeldi, gpsXato, { enableHighAccuracy: true, maximumAge: 2000, timeout: 30000 }) : null; };
const gpsTugma = () => { const b = $("#gpsI"); b.setAttribute("aria-pressed", GP.on); b.classList.toggle("erga", GP.on && GP.erga); };
function gpsYop() { GP.on = false; GP.p = GP.k = null; gpsKuzat(false); $("#gpsX").hidden = true; gpsTugma(); map.later("gps"); }
function gpsBos() { // 1-bosish yoqadi, xarita surilgan bo'lsa nuqtaga qaytaradi, yana bosilsa o'chiradi
  if (!yuklandi) return; if (GP.on && GP.erga) return gpsYop(); if (GP.on) { GP.erga = true; if (GP.p) gpsMarkaz(); return gpsTugma(); }
  if (window.Ilova && !JSON.parse(Ilova.holat()).gps) return toast("GPS uchun ilovaning yangi versiyasi kerak: sayt orqali yuklab, eskisining ustiga o'rnating.");
  if (!navigator.geolocation || !isSecureContext) return toast("Bu brauzerda GPS ishlamaydi.");
  gpsQatlam(); Object.assign(GP, { on: true, erga: true, birinchi: true, p: null, k: null }); gpsYoz("GPS qidirilmoqda…", "Ochiq joyda tezroq topadi"); gpsKuzat(true); gpsTugma();
}
const gpsXaritami = () => ["xarita", "suv"].includes(bolimi()) && !document.hidden, gpsTejash = () => { if (GP.on && gpsXaritami() !== (GP.id !== null)) gpsKuzat(gpsXaritami()); }; // boshqa bo'limda yoki ekran o'chiqda GPS batareyani yemaydi
$("#gpsI").onclick = gpsBos; $("#gpsX").onclick = gpsKarta; document.addEventListener("visibilitychange", gpsTejash); addEventListener("hashchange", gpsTejash);
{ let b = null; const el = $("#map"); el.addEventListener("pointerdown", e => { b = [e.clientX, e.clientY]; }); el.addEventListener("pointermove", e => { if (b && GP.on && GP.erga && Math.hypot(e.clientX - b[0], e.clientY - b[1]) > 12) { GP.erga = false; gpsTugma(); } }); for (const n of ["pointerup", "pointercancel"]) el.addEventListener(n, () => { b = null; }); } // qo'l bilan surilsa, xarita nuqtaga qaytib ketavermaydi
