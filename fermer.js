// Fermerlar: kadastr ro'yxati (fermer.py tayyorlaydi) -> dala kartasi, qidiruv va "Fermerlar" bo'limi.
"use strict";
const EGA_TUR = ["Fermer xo'jaligi", "Korxona yoki tashkilot"], FR = { tur: -1, tuman: -1, soni: 100 };

const kSana = s => /^\d{8}$/.test(s) ? fd(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}`) : ""; // kadastrda 20220911 ko'rinishida

async function fermerOl() {
  let F; try { F = await (await api("/api/fermerlar")).json(); } catch { return; } // ro'yxat hali yuklanmagan
  if (F.n !== D.n) return toast("Fermerlar ro'yxati eski konturlar uchun. fermer.py ni qayta ishga tushiring.");
  F.nom = F.ega.map(e => sodda(e[0])); F.yer = F.ega.map(() => new Map()); // egasi -> {kontur: ga}
  for (const i in F.dala) if (D.yer[i]) for (const [e, g] of F.dala[i]) F.yer[e].set(+i, (F.yer[e].get(+i) || 0) + g);
  F.tum = F.yer.map(m => { const t = new Map(); for (const [i, g] of m) t.set(D.meta.tuman[i], (t.get(D.meta.tuman[i]) || 0) + g); return [...t].sort((a, b) => b[1] - a[1]).map(x => x[0]); });
  ST.F = F;
}
// konturda bir necha ega bo'lsa, bug'doy ularning yeriga mutanosib bo'linadi
const egaBug = (e, ga, t = -1) => { let s = 0; for (const [i, g] of ST.F.yer[e]) if (t < 0 || D.meta.tuman[i] === t) s += Math.min(g, (ga[i] || 0) * Math.min(1, g / (D.meta.gis_ga[i] || g))); return s; };
const egaYer = (e, t = -1) => { let s = 0; for (const [i, g] of ST.F.yer[e]) if (t < 0 || D.meta.tuman[i] === t) s += g; return s; };
const egaSon = (e, t) => { let s = 0; for (const i of ST.F.yer[e].keys()) if (t < 0 || D.meta.tuman[i] === t) s++; return s; };

function egaKarta(i) { // dala kartasidagi "Yer egasi" qismi
  const F = ST.F; if (!F) return ""; const l = new Map(), j = F.jam[i];
  for (const [e, g, kad, no, sana, maq] of F.dala[i] || []) { const r = l.get(e); if (r) { r.g += g; r.n++; } else l.set(e, { g, n: 1, kad, no, sana, maq }); }
  const q = [...l].map(([e, r]) => `<div class="ega"><button type="button" class="lk" data-ega="${e}">${E(F.ega[e][0])}</button><b>${nf(r.g, 2)} ga</b><small>STIR ${E(F.ega[e][1])}${r.no && r.no !== "0" ? ` · shartnoma ${E(r.no)}${kSana(r.sana) ? `, ${kSana(r.sana)}` : ""}` : ""}<br>Kadastr ${E(r.kad)}${r.n > 1 ? ` va yana ${r.n - 1} ta` : ""}</small></div>`);
  if (j?.[0]) q.push(`<div class="ega"><span>Dehqon xo'jaliklari va fuqarolar, ${nf(j[0])} ta</span><b>${nf(j[1], 2)} ga</b></div>`);
  if (j?.[2]) q.push(`<div class="ega"><span>Tuman zaxirasi</span><b>${nf(j[3], 2)} ga</b></div>`);
  return `<h2>Yer egasi</h2>${q.join("") || `<p style="margin:4px 0;color:var(--ink2)">Kadastr ro'yxatida topilmadi</p>`}`;
}

function egaTanla(e) { // xaritada faqat shu egasining dalalari qoladi
  ST.ega = null; filtr(-1); ST.ega = new Set(ST.F.yer[e].keys()); ST.egaN = e; karta(-1); location.hash = "xarita"; egaBelgi(); bo(); chegaraga();
}
function egaBelgi() {
  const el = $("#egaB"); el.hidden = !ST.ega; if (!ST.ega) return; const e = ST.egaN;
  el.innerHTML = `<div><b>${E(ST.F.ega[e][0])}</b><small>${ST.ega.size} ta kontur, ${nf(egaYer(e), 1)} ga yer${ST.K.tayyor ? `, hozir ${nf(egaBug(e, ST.K.ga), 1)} ga bug'doy` : ""}</small></div><button type="button" aria-label="Fermer tanlovini bekor qilish">✕</button>`;
}
const egaQidir = (q, n) => { // nom yoki STIR bo'yicha
  const F = ST.F, o = []; if (!F || q.length < 3) return o; const r = /^\d+$/.test(q);
  for (let e = 0; e < F.ega.length && o.length < n; e++) if (F.yer[e].size && (r ? q.length > 5 && F.ega[e][1].startsWith(q) : F.nom[e].includes(q))) o.push(e); return o;
};

function egaRoyxat() {
  const F = ST.F, q = sodda($("#frQ").value.trim()), r = /^\d+$/.test(q), o = [];
  for (let e = 0; e < F.ega.length; e++) {
    if (!F.yer[e].size || FR.tur >= 0 && F.ega[e][2] !== FR.tur || FR.tuman >= 0 && !F.tum[e].includes(FR.tuman) || q && !(r ? F.ega[e][1].startsWith(q) : F.nom[e].includes(q))) continue;
    o.push([e, egaYer(e, FR.tuman), ST.K.tayyor ? egaBug(e, ST.K.ga, FR.tuman) : 0, ST.S.tayyor ? egaBug(e, ST.S.ga, FR.tuman) : 0]);
  }
  return o.sort((a, b) => b[1] - a[1]);
}
function fermerlar() {
  const el = $("#frJ"), F = ST.F; if (!F) { $("#frM").textContent = ""; el.innerHTML = `<p class="warn">Fermerlar ro'yxati hali yuklanmagan.</p>`; return; }
  $("#frM").textContent = `Kadastr ro'yxati (${F.manba}), oxirgi hujjat ${kSana(F.sana)}. Uchastkalar konturlarga xaritada ustma-ust tushishi bo'yicha bog'langan.`;
  if (!$("#frT").options.length) $("#frT").innerHTML = `<option value="-1">Hammasi</option>` + D.nomT.map((n, i) => [n, i]).sort((a, b) => a[0].localeCompare(b[0])).map(([n, i]) => `<option value="${i}">${E(n)}</option>`).join("");
  const l = egaRoyxat(), s = k => l.reduce((a, r) => a + r[k], 0), ky = `${ST.K.y - 1}–${ST.K.y}`, sy = `${ST.mavsum - 1}–${ST.mavsum}`;
  el.innerHTML = l.length ? `<div class="tw"><table><thead><tr><th>Nomi</th><th>Tuman</th><th class="r">Kontur</th><th class="r">Yer, ga</th><th class="r">Bug'doy ${ky}, ga</th><th class="r">Bug'doy ${sy}, ga</th></tr></thead><tbody>${l.slice(0, FR.soni).map(([e, y, b, o]) => `<tr><td><button class="lk" type="button" data-ega="${e}">${E(F.ega[e][0])}</button><small>STIR ${E(F.ega[e][1])}</small></td><td>${F.tum[e].slice(0, 2).map(t => E(D.nomT[t])).join(", ")}${F.tum[e].length > 2 ? " va boshqalar" : ""}</td><td class="r">${nf(egaSon(e, FR.tuman))}</td><td class="r">${nf(y, 1)}</td><td class="r"><b>${nf(b, 1)}</b></td><td class="r">${nf(o, 1)}</td></tr>`).join("")}</tbody><tfoot><tr><td>Jami ${nf(l.length)} ta</td><td></td><td></td><td class="r">${nf(s(1))}</td><td class="r">${nf(s(2))}</td><td class="r">${nf(s(3))}</td></tr></tfoot></table></div>${l.length > FR.soni ? `<button class="btn" type="button" id="frY" style="margin-top:12px">Yana ${nf(Math.min(200, l.length - FR.soni))} tasini ko'rsatish</button>` : ""}` : `<p>Topilmadi. Nomning bir qismini yoki STIR raqamini yozing.</p>`;
}
function fermerCsv() {
  const F = ST.F; if (!F) return; const c = x => typeof x === "number" ? String(Math.round(x * 100) / 100).replace(".", ",") : `"${String(x ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const o = [["Nomi", "STIR", "Turi", "Tuman", "Massiv", "Kontur", "Kontur kodi", "Yer, ga", `Bug'doy ${ST.K.y - 1}-${ST.K.y}, ga`, `Bug'doy ${ST.mavsum - 1}-${ST.mavsum}, ga`]];
  const ul = (i, g, ga) => Math.min(g, (ga?.[i] || 0) * Math.min(1, g / (D.meta.gis_ga[i] || g)));
  for (const [e] of egaRoyxat()) for (const [i, g] of F.yer[e]) if (FR.tuman < 0 || D.meta.tuman[i] === FR.tuman) o.push([F.ega[e][0], F.ega[e][1], EGA_TUR[F.ega[e][2]], D.nomT[D.meta.tuman[i]], D.nomM[D.meta.massiv[i]], D.meta.raqam[i] || "", D.meta.kod[i], g, ul(i, g, ST.K.ga), ul(i, g, ST.S.ga)]);
  olish(new Blob(["\ufeff" + o.map(r => r.map(c).join(";")).join("\r\n")], { type: "text/csv" }), "fermerlar.csv");
}
function fermerBogla() {
  let t; $("#frQ").oninput = () => { clearTimeout(t); t = setTimeout(() => { FR.soni = 100; fermerlar(); }, 200); };
  $("#frT").onchange = e => { FR.tuman = +e.target.value; FR.soni = 100; fermerlar(); }; $("#frU").onchange = e => { FR.tur = +e.target.value; FR.soni = 100; fermerlar(); }; $("#frC").onclick = fermerCsv;
  $("#frJ").onclick = e => { if (e.target.id === "frY") { FR.soni += 200; return fermerlar(); } if (e.target.dataset.ega) egaTanla(+e.target.dataset.ega); };
  $("#ong").addEventListener("click", e => { if (e.target.dataset.ega) egaTanla(+e.target.dataset.ega); });
  $("#egaB").onclick = e => { if (e.target.closest("button")) filtr(-1); };
}
