// O'lchash asboblari: maydon, masofa, nuqta va ularni faylga chiqarish. O'lchov chizilgan nuqtalardan hisoblanadi. Hammasi shu qurilmaning o'zida saqlanadi, hech qayerga yuborilmaydi.
"use strict";
const CH = { on: false, tur: "maydon", s: [], h: null, b: null, k: null, r: null, l: null, karta: -1, f: null, t: 0 }; // s: tugagan bo'laklar (har biri [x, y] nuqtalar), h: hozir chizilayotgani, b: barmoq qo'yilgan joy, k: surilayotgan nuqta, r: natija, l: saqlanganlar, f: qo'l belgisi turgan nuqta
const CHT = { maydon: "Maydon", masofa: "Masofa", nuqta: "Nuqta" };
const chizOl = () => { if (!CH.l) try { CH.l = (JSON.parse(localStorage.getItem("agro-chizma")) || []).map(z => ({ tur: "maydon", nom: "", ...z })); } catch { CH.l = []; } return CH.l; };
const chizYoz = l => { try { localStorage.setItem("agro-chizma", JSON.stringify(l)); CH.l = l; return true; } catch { return false; } };
const chizGa = g => nf(g, 2) + " ga", chizM = m => m < 1000 ? nf(m, m < 100 ? 1 : 0) + " m" : nf(m / 1000, 2) + " km";
const chizQiymat = z => z.tur === "maydon" ? chizGa(z.ga) : z.tur === "masofa" ? chizM(z.m) : "";
const chizNom = z => z.nom || `${CHT[z.tur]} ${chizOl().filter(x => x.tur === z.tur).findIndex(x => x.id === z.id) + 1}`;

MapView.prototype.p_chiz = function (c, s) { chizChiz(this, c, s); };
function chizQatlam() { if (map.c.chiz) return; const c = document.createElement("canvas"), u = map.c.ust.canvas; c.width = u.width; c.height = u.height; map.wrap.insertBefore(c, map.c.gps?.canvas || null); map.c.chiz = c.getContext("2d"); } // yozuvlardan ustda, GPS nuqtasidan pastda
function chizChiz(m, c, s) {
  const X = p => (p[0] - m.ox) * s, Y = p => (p[1] - m.oy) * s, z0 = m.zoomOf(s), yol = P => { c.beginPath(); P.forEach((p, k) => c[k ? "lineTo" : "moveTo"](X(p), Y(p))); };
  const chiziq = (rang, w) => { c.strokeStyle = "rgba(0,0,0,.6)"; c.lineWidth = w + 2.2; c.stroke(); c.strokeStyle = rang; c.lineWidth = w; c.stroke(); };
  const yozuv = (t, x, y) => { c.font = "600 13px 'Segoe UI', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.strokeStyle = "rgba(6,18,14,.85)"; c.lineWidth = 3.5; c.strokeText(t, x, y); c.fillStyle = "#ffe25c"; c.fillText(t, x, y); };
  const nuqta = (p, r, rang) => { c.beginPath(); c.arc(X(p), Y(p), r, 0, 7); c.fillStyle = rang; c.fill(); c.strokeStyle = "rgba(0,0,0,.65)"; c.lineWidth = 1.5; c.stroke(); };
  c.save(); c.globalAlpha = 1; c.setLineDash([]); c.lineJoin = c.lineCap = "round";
  if (z0 >= 11) for (const z of chizOl()) { // saqlanganlari
    const P = chizNuqta(z), t = [z.nom, chizQiymat(z)].filter(Boolean).join(", ");
    if (z.tur === "nuqta") { nuqta(P[0], 6, "#ffe25c"); if (z0 >= 14) yozuv(chizNom(z), X(P[0]), Y(P[0]) - 16); continue; }
    yol(P); if (z.tur === "maydon") { c.closePath(); c.fillStyle = "rgba(255,226,92,.16)"; c.fill(); } chiziq("#ffe25c", 2);
    if (z0 >= 14) { const o = z.tur === "maydon" ? [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length] : P[P.length >> 1]; yozuv(t, X(o), Y(o) + 16); }
  }
  const P = CH.on ? chizHamma() : []; if (P.length) {
    if (CH.tur === "maydon" && P.length > 2) { yol(P); c.closePath(); c.fillStyle = "rgba(255,255,255,.2)"; c.fill(); c.setLineDash([6, 6]); yol([P.at(-1), P[0]]); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); c.setLineDash([]); } // uzuq chiziq: oxiri boshiga o'zi ulanadi
    if (P.length > 1) { yol(P); chiziq("#fff", 2.6); } for (const q of CH.s) if (q.length === 1) nuqta(q[0], CH.tur === "nuqta" ? 8 : 6, q === CH.f ? "#ffe25c" : "#fff");
    if (CH.f && CH.s.includes(CH.f)) { c.save(); c.translate(X(CH.f[0]) - 8 * QOL, Y(CH.f[0]) + 8 - 2 * QOL); c.scale(QOL, QOL); c.fillStyle = "#fff"; c.fill(QOLY); c.strokeStyle = "#10271d"; c.lineWidth = 1.3; c.stroke(QOLY); c.restore(); }
  }
  c.restore(); chizLupa(m, s);
}
const QOL = 1.9, QOLY = new Path2D("M7 15V4a2 2 0 0 1 4 0v5.500a1.900 1.900 0 0 1 3.700 .3 1.900 1.900 0 0 1 3.600 1 1.900 1.900 0 0 1 3.700 .7V14a8 8 0 0 1-8 8h-2c-2.800 0-4.500-.9-6-2.300l-3.600-3.600a2 2 0 0 1 2.800-2.900z"); // ko'rsatkich barmog'i nuqtaning tagida: qo'l ushlab surilsa, nuqta ochiq qoladi
const chizBarmoq = () => matchMedia("(pointer:coarse)").matches;
function chizLupa(m, s) { // barmoq tagidagi joy tepada ikki baravar katta ko'rinadi
  let e = $("#chizLu"); const j = CH.on && CH.b && (CH.h ? CH.h.at(-1) : CH.k?.yurdi ? CH.s[CH.k.j][0] : null); if (!j || !chizBarmoq()) { if (e) e.hidden = true; return; }
  const R = 128, d = m.dpr; if (!e) { e = document.createElement("canvas"); e.id = "chizLu"; e.width = e.height = R * d; m.el.append(e); } e.hidden = false;
  const c = e.getContext("2d"), q = R * d, n = q / 2, X = (j[0] - m.ox) * s * d - n / 2, Y = (j[1] - m.oy) * s * d - n / 2; c.fillStyle = "#1c2b24"; c.globalAlpha = 1; c.fillRect(0, 0, q, q);
  for (const v of m.wrap.children) { const t = v.style; if (t.display === "none" || t.visibility === "hidden") continue; c.globalAlpha = t.opacity === "" ? 1 : +t.opacity; c.drawImage(v, X, Y, n, n, 0, 0, q, q); } c.globalAlpha = 1;
  c.beginPath(); c.moveTo(n, n - 13 * d); c.lineTo(n, n + 13 * d); c.moveTo(n - 13 * d, n); c.lineTo(n + 13 * d, n); c.strokeStyle = "#000"; c.lineWidth = 3.4 * d; c.stroke(); c.strokeStyle = "#ffe25c"; c.lineWidth = 1.6 * d; c.stroke();
  const x = (j[0] - m.v.x) * m.v.s + m.w / 2, y = (j[1] - m.v.y) * m.v.s + m.h / 2, tepa = y - R - 34, joy = tepa > 170; e.style.left = Math.max(8, Math.min(m.w - R - 8, joy ? x - R / 2 : x > m.w / 2 ? x - R - 46 : x + 46)) + "px"; e.style.top = (joy ? tepa : Math.max(172, y - R / 2)) + "px";
}
const chizNuqta = z => { const P = []; for (let k = 0; k < z.xy.length; k += 2) P.push([z.xy[k], z.xy[k + 1]]); return P; };
const chizHamma = () => [...CH.s, ...CH.h ? [CH.h] : []].flat();

// ---------- hisob ----------
const chizK = E => .9996 * (1 + ((E - 5e5) / 6.37e6) ** 2 / 2); // UTM tekisligidagi uzunlik yerdagidan necha marta katta
const chizHalqa = L => i => { const q = 2 ** 32, o = []; for (let r = L.fr[i]; r < L.fr[i + 1]; r++) { const P = []; for (let k = L.rs[r]; k < L.rs[r + 1]; k++) P.push(GEO.utm(L.xy[2 * k] / q, L.xy[2 * k + 1] / q)); o.push(P); } return o; };
function chizKes(H, y) { const o = []; for (const P of H) for (let k = 0, j = P.length - 1; k < P.length; j = k++) { const a = P[j], b = P[k]; if ((a[1] > y) !== (b[1] > y)) o.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); } return o.sort((a, b) => a - b); }
function chizMaydon(A, B, n = 1500) { // A shaklning (B berilsa, ikkalasining umumiy qismining) gektari: ko'ndalang chiziqlar bilan kesib qo'shiladi
  let y0 = Infinity, y1 = -Infinity, s = 0; for (const P of A) for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } const h = (y1 - y0) / n; if (!(h > 0)) return 0;
  for (let t = 0; t < n; t++) {
    const y = y0 + (t + .5) * h, a = chizKes(A, y); if (!B) { for (let k = 0; k + 1 < a.length; k += 2) s += a[k + 1] - a[k]; continue; }
    const b = a.length ? chizKes(B, y) : []; for (let i = 0, j = 0; i + 1 < a.length && j + 1 < b.length;) { s += Math.max(0, Math.min(a[i + 1], b[j + 1]) - Math.max(a[i], b[j])); a[i + 1] < b[j + 1] ? i += 2 : j += 2; }
  }
  return s * h / 1e4 / chizK(A[0][0][0]) ** 2;
}
function chizUzun(P) { let s = 0, o = 0; for (let k = 1; k < P.length; k++) { const a = GEO.utm(...P[k - 1]), b = GEO.utm(...P[k]); o = Math.hypot(a[0] - b[0], a[1] - b[1]) / chizK((a[0] + b[0]) / 2); s += o; } return { m: s, oxir: o }; }
function chizHisob(P) {
  if (CH.tur === "nuqta") { if (!P.length) return null; const k = gpsKontur(...P[0]); return { i: k?.L === D ? k.i : -1 }; }
  if (CH.tur === "masofa") return P.length > 1 ? { i: -1, ...chizUzun(P) } : null;
  if (P.length < 3) return null; const A = [P.map(p => GEO.utm(...p))], jami = chizMaydon(A); if (jami < .0005) return null; // 5 kv. metrdan kichigi tasodifiy bosish
  const b = [1, 1, 0, 0], H = chizHalqa(D); for (const [x, y] of P) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  let i = -1, eng = 0; for (let k = 0; k < D.n; k++) if (D.yer[k] && D.bb[4 * k] < b[2] && D.bb[4 * k + 2] > b[0] && D.bb[4 * k + 1] < b[3] && D.bb[4 * k + 3] > b[1]) { const g = chizMaydon(A, H(k), 200); if (g > eng) { eng = g; i = k; } } // chizma qaysi konturga ko'proq tushsa, o'sha
  if (i < 0) return { jami, i }; const K = H(i); return { jami, i, ga: chizMaydon(A, K), kontur: chizMaydon(K) };
}

// ---------- chizish ----------
const chizKn = i => D.meta.raqam[i] ? D.meta.raqam[i] + "-kontur" : "Raqamsiz kontur";
function chizYangi() { // natija oynasi
  const P = chizHamma(), n = P.length, r = CH.r = chizHisob(P), T = CH.tur; let a, b = "";
  if (T === "nuqta") { a = n ? "Nuqta qo'yildi" : "Kerakli joyni bosing"; b = n ? `${(([lo, la]) => `${la.toFixed(6)}, ${lo.toFixed(6)}`)(GEO.lonlat(...P[0]))}${r.i >= 0 ? `. ${chizKn(r.i)}` : ""}` : "Keyin qo'l belgisini ushlab surib, joyini to'g'rilaysiz"; }
  else if (!n) { a = T === "maydon" ? "Burchaklarini birma-bir bosing" : "Masofaning boshidan oxirigacha nuqta qo'ying"; b = "Qo'l belgisini ushlab sursangiz, nuqta suriladi. Barmoq bilan chizsa ham bo'ladi. Ikki barmoq xaritani suradi."; }
  else if (!r) { a = "Yana nuqta qo'ying"; b = T === "maydon" ? "Maydon uchun kamida uch nuqta kerak" : "Masofa uchun kamida ikki nuqta kerak"; }
  else if (T === "masofa") { a = chizM(r.m); if (n > 2 && CH.s.at(-1)?.length === 1) b = `Oxirgi bo'lak ${chizM(r.oxir)}`; }
  else { a = chizGa(r.jami); b = r.i < 0 ? "" : r.ga > r.jami * .995 ? `${chizKn(r.i)}, uning ${nf(r.ga / r.kontur * 100)} foizi` : `${chizKn(r.i)} ichida ${chizGa(r.ga)}, uning ${nf(r.ga / r.kontur * 100)} foizi`; }
  if (n && T !== "nuqta" && map.zoom() < 16) b += `${b ? ". " : ""}Yaqinlashtirib qo'ysangiz aniqroq chiqadi`;
  $("#chizP b").textContent = a; $("#chizP small").textContent = b; $("#chizO").disabled = !n; $("#chizS").disabled = !r; $("#chizN").hidden = !r; map.later("chiz");
}
function chizQalam(ish, p) { // xaritadan keladi: bitta barmoq chizadi, ikkinchisi tegsa chizilayotgani bekor bo'lib, xarita suriladi
  if (ish === "bekor") { if (CH.k) CH.f = CH.s[CH.k.j] = [CH.k.eski]; CH.h = CH.b = CH.k = null; return map.later("chiz"); }
  if (ish === "bosh") {
    if (map.zoom() < (CH.tur === "masofa" ? 11 : 14)) { CH.b = null; return toast("Avval xaritani yaqinlashtiring."); } if (GP.on && GP.erga) { GP.erga = false; gpsTugma(); }
    CH.b = p; const og = CH.f && CH.s.indexOf(CH.f); if (CH.f && og >= 0) { const x = (CH.f[0][0] - map.v.x) * map.v.s + map.w / 2, y = (CH.f[0][1] - map.v.y) * map.v.s + map.h / 2; if (Math.hypot(x + 9 - p[0], y + 30 - p[1]) < 27) { CH.k = { j: og, eski: CH.f[0], dx: x - p[0], dy: y - p[1], yurdi: false, qol: true }; return; } }
    let yaqin = 24; CH.s.forEach((q, j) => { if (q.length > 1) return; const x = (q[0][0] - map.v.x) * map.v.s + map.w / 2, y = (q[0][1] - map.v.y) * map.v.s + map.h / 2, d = Math.hypot(x - p[0], y - p[1]); if (d < yaqin) { yaqin = d; CH.k = { j, eski: q[0], dx: x - p[0], dy: y - p[1], yurdi: false }; } }); return;
  }
  if (!CH.b) return; const w = map.toWorld(...p), uzoq = Math.hypot(p[0] - CH.b[0], p[1] - CH.b[1]);
  if (CH.k && (CH.k.yurdi || ish === "yur" && uzoq > 6 || ish === "tugat" && uzoq < 7 && !CH.k.qol)) { // qo'yilgan nuqtani surish
    if (ish === "yur") { CH.k.yurdi = true; CH.f = CH.s[CH.k.j] = [map.toWorld(p[0] + CH.k.dx, p[1] + CH.k.dy)]; return chizTez(); } CH.f = CH.s[CH.k.j]; CH.k = CH.b = null; return chizYangi();
  }
  if (ish === "yur") { if (CH.tur === "nuqta") return; if (!CH.h) { if (uzoq < 8) return; CH.h = [map.toWorld(...CH.b)]; } const o = CH.h.at(-1); if (Math.hypot(w[0] - o[0], w[1] - o[1]) * map.v.s >= 3) { CH.h.push(w); chizTez(); } return; }
  let q = CH.h || [w]; CH.h = CH.b = CH.k = null; if (CH.tur === "nuqta") { CH.s = [CH.f = [w]]; return chizYangi(); }
  if (CH.s.length && q.length > 1) { const e = CH.s.at(-1).at(-1), d = a => Math.hypot(a[0] - e[0], a[1] - e[1]); if (d(q.at(-1)) < d(q[0])) q = q.reverse(); } // keyingi bo'lak teskari tomondan chizilsa ham to'g'ri ulanadi
  CH.s.push(q); CH.f = q.length === 1 ? q : null; chizYangi();
}
const chizTez = () => { map.later("chiz"); const t = performance.now(); clearTimeout(CH.kech); if (t - CH.t > 150) { CH.t = t; chizYangi(); } else CH.kech = setTimeout(() => CH.on && chizYangi(), 160); }; // surayotganda gektar va metr ham o'zgarib turadi
function chizShuyer() { // GPS turgan joyni burchak qilib qo'shadi. Xatosi 10 metrdan katta bo'lsa qo'shmaydi
  if (!GP.on) { gpsBos(); return GP.on && toast("GPS yoqildi. Ko'k nuqta chiqqach yana bosing."); } if (!GP.p || GP.p.xato > 10) return toast("GPS hali aniq emas, ochiq joyda biroz kuting.");
  const w = [GP.p.x, GP.p.y]; CH.f = [w]; CH.tur === "nuqta" ? CH.s = [CH.f] : CH.s.push(CH.f); chizYangi();
}
const chizRang = on => { for (const k of ["dala", "piksel"]) { const v = SOZ.op.dala * (on ? 1 : .5); map.c[k].canvas.style.opacity = v; } map.el.classList.toggle("qalamda", !on); }; // chizayotganda ranglar xiralashadi: ham ma'lumot, ham yo'ldosh surati ko'rinib turadi
function chizSig(b) { // shakl tepadagi oynalar bilan pastdagi natija oynasi orasiga sig'adi
  const tor = innerWidth <= 700, r = map.el.getBoundingClientRect(), past = [$("#chizP"), $("#chizM")].find(e => !e.hidden), y0 = $("#fonlar").getBoundingClientRect().bottom - r.top + 12, y1 = tor && past ? past.getBoundingClientRect().top - r.top - 12 : map.h - 60, x0 = tor ? 0 : 320, x1 = tor ? map.w - 56 : map.w - 350, w = Math.max(120, x1 - x0), h = Math.max(120, y1 - y0);
  map.v.s = Math.max(256 * 2 ** 14, Math.min(256 * 2 ** 18, Math.min(w / (b[2] - b[0]), h / (b[3] - b[1])) * .84)); map.v.x = (b[0] + b[2]) / 2 - ((x0 + x1) / 2 - map.w / 2) / map.v.s; map.v.y = (b[1] + b[3]) / 2 - ((y0 + y1) / 2 - map.h / 2) / map.v.s; map.move();
}
function chizOch(tur = "maydon", i = -1) {
  if (!yuklandi || CH.on) return; karta(-1); chizMenyu(false); chizQatlam(); Object.assign(CH, { on: true, tur, s: [], h: null, b: null, k: null, r: null, f: null, karta: i });
  $("#p-xarita").classList.remove("chapO"); $("#p-xarita").classList.add("chizR"); $("#chizP").hidden = false; $("#chizN").value = ""; $("#chizG").hidden = getComputedStyle($("#gpsI")).display === "none"; map.qalam = chizQalam; chizRang(false); chizYangi();
  if (i >= 0) { map.select(i); chizSig(D.bb.subarray(4 * i, 4 * i + 4)); } else if (map.zoom() < 15 && GP.p) gpsMarkaz();
}
function chizYop() { if (!CH.on) return; CH.on = false; CH.s = []; CH.h = CH.b = CH.k = CH.r = CH.f = null; map.qalam = null; chizRang(true); $("#chizP").hidden = true; $("#p-xarita").classList.remove("chizR"); karta(-1); map.later("chiz"); }
function chizSaqla() {
  const r = CH.r, i = r?.i ?? -1, T = CH.tur; if (!r) return; const z = { id: Date.now(), tur: T, nom: $("#chizN").value.trim(), sana: kun(new Date()), xy: chizHamma().flat().map(v => +v.toFixed(10)) };
  if (i >= 0) Object.assign(z, { kod: D.meta.kod[i], kontur: chizKn(i), joy: joy(D.meta.tuman[i], D.meta.massiv[i]) }); if (T === "maydon") { z.ga = +r.jami.toFixed(4); if (i >= 0) z.ich = +r.ga.toFixed(4); } if (T === "masofa") z.m = +r.m.toFixed(1);
  if (!chizYoz([...chizOl(), z])) return toast("Qurilmada joy yetmadi, saqlanmadi."); toast("Saqlandi."); if (T === "nuqta") { CH.s = []; $("#chizN").value = ""; return chizYangi(); } const k = CH.karta; chizYop(); if (k >= 0) karta(k); // nuqtalar ketma-ket qo'yiladi
}

// ---------- ro'yxat, karta, eksport ----------
const chizOchir = (b, id) => { if (b.dataset.a !== "1") { b.dataset.a = "1"; b.textContent = "Aniqmi?"; return false; } chizYoz(chizOl().filter(z => String(z.id) !== id)); map.later("chiz"); return true; };
function chizKarta(kod) { // kontur kartasidagi ro'yxat va tugma
  const l = chizOl().filter(z => z.kod === kod); return `<div class="chizL">${l.map(z => `<p><i></i><span>${E(chizNom(z))}, ${fd(z.sana)}</span><b>${z.tur === "maydon" ? chizGa(z.ich ?? z.ga) : ""}</b><button type="button" class="btn" data-chiz="${z.id}">O'chirish</button></p>`).join("")}<button type="button" class="btn" data-chiz="yangi">Bir qismini chizib o'lchash</button></div>`;
}
const CHI = { maydon: '<path d="M4 17.5L7 5l12.5 3L17 19.5z"/><circle cx="4" cy="17.5" r="1.8" fill="currentColor"/><circle cx="7" cy="5" r="1.8" fill="currentColor"/><circle cx="19.5" cy="8" r="1.8" fill="currentColor"/><circle cx="17" cy="19.5" r="1.8" fill="currentColor"/>', masofa: '<path d="M4 20L20 4"/><circle cx="4" cy="20" r="2" fill="currentColor"/><circle cx="20" cy="4" r="2" fill="currentColor"/>', nuqta: '<path d="M12 21.5c4.500-5.200 6.700-8.700 6.700-11.500a6.700 6.700 0 1 0-13.400 0c0 2.800 2.200 6.300 6.700 11.500z"/><circle cx="12" cy="10" r="2.200" fill="currentColor"/>' };
function chizMenyu(on) {
  const el = $("#chizM"); el.hidden = !on; $("#p-xarita").classList.toggle("chizMO", !!on); $("#chizI").setAttribute("aria-expanded", !!on); if (!on) return; chizQatlam(); const l = chizOl();
  el.innerHTML = `<header><b>O'lchash</b><button type="button" data-m="yop" aria-label="Yopish">✕</button></header><div class="chizT">${Object.keys(CHT).map(t => `<button type="button" class="btn" data-m="${t}"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CHI[t]}</svg>${CHT[t]}<small>${{ maydon: "gektar", masofa: "metr", nuqta: "belgi" }[t]}</small></button>`).join("")}</div>
  ${l.length ? `<div class="chizL">${[...l].reverse().map(z => `<p><button type="button" class="lk" data-bor="${z.id}"><span>${E(chizNom(z))}</span><small>${E([z.kontur, fd(z.sana)].filter(Boolean).join(", "))}</small></button><b>${chizQiymat(z)}</b><button type="button" class="btn" data-och="${z.id}">O'chirish</button></p>`).join("")}</div><div class="chizE"><button type="button" class="btn pri" data-m="excel">Excelga yuklash</button><button type="button" class="btn" data-m="kml">Google Earth</button></div>` : "<small>Saqlangan o'lchovlar shu yerda turadi. Ularni Excel va Google Earth fayliga chiqarsa bo'ladi.</small>"}`;
}
const chizFayl = () => `olchovlar_${kun(new Date())}`, chizLL = z => chizNuqta(z).map(p => GEO.lonlat(...p));
const chizOrta = P => { if (P.length < 3) return P[P.length >> 1]; const c = [0, 0]; for (const p of P) { c[0] += p[0] / P.length; c[1] += p[1] / P.length; } return c; };
async function chizExcel() {
  try {
    const l = chizOl(), S = l.map((z, k) => { const P = chizLL(z), [lo, la] = z.tur === "maydon" ? chizOrta(P) : P[0]; return [k + 1, chizNom(z), CHT[z.tur], z.kontur || "", z.joy || "", z.tur === "maydon" ? yaxlit(z.ga, 2) : null, z.tur === "maydon" && z.kod ? yaxlit(z.ich ?? z.ga, 2) : null, z.tur === "masofa" ? yaxlit(z.m, 2) : null, yaxlit(la, 6), yaxlit(lo, 6), fd(z.sana), { u: `https://www.google.com/maps/search/?api=1&query=${la.toFixed(6)},${lo.toFixed(6)}`, t: "Xaritada ochish" }]; });
    const v = [{ nom: "O'lchovlar", ustun: [["№", 6, "0"], ["Nomi", 24, ""], ["Turi", 11, ""], ["Kontur", 16, ""], ["Joyi", 28, ""], ["Maydon, ga", 12, "2"], ["Shundan kontur ichida, ga", 15, "2"], ["Masofa, m", 12, "2"], ["Kenglik", 12, "6"], ["Uzunlik", 12, "6"], ["Sana", 12, ""], ["Xarita", 18, ""]], qator: S },
      { nom: "Burchak nuqtalari", ustun: [["№", 6, "0"], ["Nomi", 24, ""], ["Nuqta", 9, "0"], ["Kenglik", 12, "6"], ["Uzunlik", 12, "6"]], qator: l.flatMap((z, k) => chizLL(z).map(([lo, la], j) => [k + 1, chizNom(z), j + 1, yaxlit(la, 6), yaxlit(lo, 6)])) }];
    olish(await (await api("/api/xlsx", JSON.stringify(v))).blob(), chizFayl() + ".xlsx"); return v;
  } catch (e) { toast(`Excel tayyorlanmadi: ${e.message}`); }
}
function chizKml() {
  const k = P => P.map(p => p[0].toFixed(7) + "," + p[1].toFixed(7)).join(" "), x = `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>O'lchovlar, ${fd(kun(new Date()))}</name><Style id="c"><LineStyle><color>ff5ce2ff</color><width>2.5</width></LineStyle><PolyStyle><color>405ce2ff</color></PolyStyle></Style>${chizOl().map(z => { const P = chizLL(z); return `<Placemark><name>${E(chizNom(z))}</name><description>${E([chizQiymat(z), z.kontur, z.joy, fd(z.sana)].filter(Boolean).join(". "))}</description><styleUrl>#c</styleUrl>${z.tur === "maydon" ? `<Polygon><outerBoundaryIs><LinearRing><coordinates>${k([...P, P[0]])}</coordinates></LinearRing></outerBoundaryIs></Polygon>` : z.tur === "masofa" ? `<LineString><tessellate>1</tessellate><coordinates>${k(P)}</coordinates></LineString>` : `<Point><coordinates>${k(P)}</coordinates></Point>`}</Placemark>`; }).join("")}</Document></kml>`;
  olish(new Blob([x], { type: "application/vnd.google-earth.kml+xml" }), chizFayl() + ".kml"); return x;
}
function chizBor(id) { const z = chizOl().find(x => String(x.id) === id); if (!z) return; const P = chizNuqta(z), e = 60 / 3e7, xs = P.map(p => p[0]), ys = P.map(p => p[1]); chizSig([Math.min(...xs) - e, Math.min(...ys) - e, Math.max(...xs) + e, Math.max(...ys) + e]); }
$("#chizM").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const { m, bor, och } = b.dataset; if (bor) chizBor(bor); else if (och) { if (chizOchir(b, och)) chizMenyu(true); } else if (m === "yop") chizMenyu(false); else if (m === "excel") chizExcel(); else if (m === "kml") chizKml(); else chizOch(m); });
$("#ong").addEventListener("click", e => { const b = e.target.closest("[data-chiz]"); if (!b) return; const i = map.sel; if (b.dataset.chiz === "yangi") chizOch("maydon", i); else if (chizOchir(b, b.dataset.chiz)) karta(i); });
$("#chizI").onclick = () => { if (yuklandi) chizMenyu($("#chizM").hidden); }; $("#chizB").onclick = chizYop; $("#chizS").onclick = chizSaqla; $("#chizO").onclick = () => { CH.s.pop(); const q = CH.s.at(-1); CH.f = q?.length === 1 ? q : null; chizYangi(); }; $("#chizG").onclick = chizShuyer; $("#chizN").onkeydown = e => { if (e.key === "Enter") e.target.blur(); };
addEventListener("hashchange", () => { if (bolimi() !== "xarita") { chizYop(); chizMenyu(false); } });
{ const t = setInterval(() => { if (!yuklandi || typeof map === "undefined" || !map) return; clearInterval(t); if (chizOl().length) { chizQatlam(); map.later("chiz"); } }, 500); } // oldin saqlanganlar
