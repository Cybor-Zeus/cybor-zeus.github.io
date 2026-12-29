// Hisobot: kunlik, oylik va mavsumiy (yillik) diagrammalar. Yangi surat hisoblanganda o'zi qayta chiziladi.
"use strict";
const DG = { davr: "oy", tuman: -1, jadval: false, n: 0 };
const YASHIL = [["Tuproq yoki nihol (0,2 dan past)", "#2f6b48"], ["Siyrak o'simlik (0,2–0,4)", "#459c66"], ["O'rtacha zich (0,4–0,6)", "#74c690"], ["Zich o'simlik (0,6 dan yuqori)", "#bdeccb"]];
const RB = "#c48b12", RO = "#3f97c4"; // bug'doy, boshqa yer
const mavsumi = s => +s.slice(0, 4) + (s.slice(5) >= "09-01" ? 1 : 0), mNom = y => `${y - 1}–${y}`;

const yilX = new Map();
async function yilS(y) { // boshqa mavsum tasnifi, xaritadagi joriy hisobga tegmaydi
  if (y === ST.mavsum && ST.S.tayyor) return ST.S; const k = [y, JSON.stringify(SOZ.qoida), nusxa([...ST.piksel].filter(s => mavsumi(s) === y).sort())].join(); if (!yilX.has(k)) yilX.set(k, mavsumSinf(y, 1, true).then(S => S.tayyor ? S : null)); return yilX.get(k);
}
function davrlar() { // -> [{nom, uzun, y, kunlar}]
  const k = kunlar(), M = new Map();
  if (DG.davr === "kun") return k.slice(-16).map(s => ({ nom: fd(s).slice(0, 5), uzun: fd(s), y: mavsumi(s), kunlar: [s] }));
  for (const s of k) { const q = DG.davr === "oy" ? s.slice(0, 7) : mavsumi(s); if (!M.has(q)) M.set(q, []); M.get(q).push(s); }
  return [...M].slice(DG.davr === "oy" ? -14 : -5).map(([q, l]) => DG.davr === "oy" ? { nom: OY[+q.slice(5) - 1], yil: q.slice(0, 4), uzun: `${OY[+q.slice(5) - 1]} ${q.slice(0, 4)}`, y: mavsumi(l[0]), kunlar: l } : { nom: mNom(q), uzun: `${mNom(q)} mavsumi (${fd(l[0])} – ${fd(l.at(-1))})`, y: q, kunlar: l });
}
function xyigma(p, S) { // xlorofill indeksi: faqat ekin qoplagan (NDVI 0,3 dan yuqori) dalalar
  let s = 0, g0 = 0, bs = 0, bg = 0; const V = p.kunlar.filter(d => ST.xlor[d]).map(d => [ST.xlor[d], ST.sanalar[d]]);
  for (let i = 0; i < D.n; i++) { if (DG.tuman >= 0 && D.meta.tuman[i] !== DG.tuman) continue; let t = 0, n = 0; for (const [x, v] of V) if (x[i] !== YOQ && v[i] >= 3000) { t += x[i]; n++; } if (!n) continue; const x = t / n / 1e3, g = cropArea[i]; s += x * g; g0 += g; if (S && S.cls[i] === 0) { bs += x * g; bg += g; } }
  return { nom: p.nom, yil: p.yil, uzun: p.uzun, ort: g0 > 100 ? s / g0 : null, bug: bg > 100 ? bs / bg : null, ga: g0, qop: 1 };
}
function yigma(p, S) { // har dalaning davr ichidagi o'rtachasi, keyin maydonga ko'ra jamlanadi
  const a = [0, 0, 0, 0]; let j = 0, ko = 0, s = 0, bs = 0, ba = 0; const V = p.kunlar.map(d => ST.sanalar[d]);
  for (let i = 0; i < D.n; i++) { if (DG.tuman >= 0 && D.meta.tuman[i] !== DG.tuman) continue; const g = cropArea[i]; j += g; let t = 0, n = 0; for (const v of V) if (v[i] !== YOQ) { t += v[i]; n++; } if (!n) continue; const x = t / n / 1e4; ko += g; s += x * g; a[x < .2 ? 0 : x < .4 ? 1 : x < .6 ? 2 : 3] += g; if (S && S.cls[i] === 0) { bs += x * g; ba += g; } }
  return { ...p, a, ko, qop: j ? ko / j : 0, ort: ko ? s / ko : null, bug: ba > 100 ? bs / ba : null };
}

// ---------- chizish ----------
const tik = m => { const e = 10 ** Math.floor(Math.log10(m || 1)), q = [1, 2, 2.5, 5, 10].find(k => k * e * 4 >= m) * e; return [0, 1, 2, 3, 4].map(i => i * q); };
const W = 760, L0 = 52, PR = 14;
function ramka(H, ts, mx, f, P, ich) {
  const Y = v => H - 34 - v / mx * (H - 52), b = (W - L0 - PR) / P.length;
  let o = `<svg viewBox="0 0 ${W} ${H}" role="img">${ts.map(t => `<line class="gr" x1="${L0}" x2="${W - PR}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${L0 - 9}" y="${Y(t) + 4}" text-anchor="end">${f(t)}</text>`).join("")}`;
  P.forEach((p, i) => { const x = L0 + b * (i + .5); o += `<text x="${x}" y="${H - 15}" text-anchor="middle">${p.nom}</text>`; if (p.yil && (!i || P[i - 1].yil !== p.yil)) o += `<text x="${x}" y="${H - 1}" text-anchor="middle" class="yi">${p.yil}</text>`; });
  o += ich(Y, b); P.forEach((p, i) => o += `<rect class="hit" tabindex="0" data-i="${i}" x="${L0 + b * i}" y="6" width="${b}" height="${H - 40}"/>`); return o + "</svg>";
}
const ustun = (x, y, w, h, r = 4) => { r = Math.min(r, h, w / 2); return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`; };
const leg = l => `<div class="lg">${l.map(([t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join("")}</div>`;
function karta2(id, nom, izoh, legend, svg, jad, maslahat) {
  const el = $("#" + id); el.innerHTML = `<h2>${nom}</h2><p>${izoh}</p>${legend}${DG.jadval ? jad : svg}`;
  el.onpointermove = el.onfocusin = e => { const h = e.target.closest?.(".hit"), t = $("#dgTip"); if (!h) { t.hidden = true; return; } t.innerHTML = maslahat(+h.dataset.i); t.hidden = false; const r = h.getBoundingClientRect(), x = e.clientX ?? r.x + r.width / 2, y = e.clientY ?? r.y + 20; t.style.left = Math.max(8, Math.min(innerWidth - t.offsetWidth - 8, x + 14)) + "px"; t.style.top = Math.max(8, Math.min(innerHeight - t.offsetHeight - 8, y + 14)) + "px"; }; el.onpointerleave = el.onfocusout = () => $("#dgTip").hidden = true;
}
const jadval = (bosh, q) => `<div class="tw"><table><thead><tr>${bosh.map((b, i) => `<th${i ? ' class="r"' : ""}>${b}</th>`).join("")}</tr></thead><tbody>${q.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="r"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;

async function diagramma() {
  const t = ++DG.n, D0 = davrlar(), ys = [...new Set(kunlar().map(mavsumi))].slice(-5), SS = new Map(); if (!$("#dgT").options.length) $("#dgT").innerHTML = `<option value="-1">Butun viloyat</option>` + D.nomT.map((n, i) => [n, i]).sort((a, b) => a[0].localeCompare(b[0])).map(([n, i]) => `<option value="${i}">${E(n)}</option>`).join("");
  $("#dgD").innerHTML = [["kun", "Kunlik"], ["oy", "Oylik"], ["yil", "Yillik"]].map(([k, n]) => `<button type="button" data-d="${k}" aria-pressed="${k === DG.davr}">${n}</button>`).join(""); $("#dgJ").textContent = DG.jadval ? "Diagramma ko'rinishi" : "Jadval ko'rinishi";
  if (!D0.length) { $("#dgK").innerHTML = "<p>Hali hisoblangan surat yo'q.</p>"; return; }
  for (const y of ys) SS.set(y, await yilS(y)); if (t !== DG.n) return;
  const P = D0.map(p => yigma(p, SS.get(p.y))), ich = i => D.yer[i] === 1 && (DG.tuman < 0 || D.meta.tuman[i] === DG.tuman), son = a => { let s = 0; for (let i = 0; i < D.n; i++) if (ich(i)) s += a[i]; return s; };
  const yy = ys.filter(y => SS.get(y)), bug = yy.map(y => ({ nom: mNom(y), y, v: son(SS.get(y).ga) })), o = bug.at(-1), oo = bug.at(-2), z = kunlar().at(-1); let kz = 0; if (ST.K.tayyor) for (let i = 0; i < D.n; i++) if (ich(i) && ST.K.ga[i]) kz += ST.K.ga[i]; const oy1 = P.at(-1);
  $("#dgK").innerHTML = [[`Bug'doy, ${o ? o.nom : "–"}`, o ? nf(o.v) + " ga" : "–", o && oo ? `${o.v >= oo.v ? "+" : "−"}${nf(Math.abs(o.v - oo.v))} ga, ${oo.nom} mavsumiga nisbatan` : "yo'ldosh bahosi"], [`Kuzgi bug'doy, ${mNom(ST.K.y)}`, ST.K.tayyor ? nf(kz) + " ga" : "–", "ehtimoli yuqori yerlar, dastlabki"], ["Oxirgi surat", fd(z), `${nf(ST.meta[z].ok)} ta dala ko'ringan`], [`O'rtacha NDVI, ${oy1.nom}`, nf(oy1.ort, 2), oy1.qop < .6 ? `faqat ${nf(oy1.qop * 100)}% yer bo'yicha` : "kuzatuvdagi barcha yer bo'yicha"]].map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b}</dd><small>${c}</small></div>`).join("");
  const nomD = { kun: "har surat kuni", oy: "oylik o'rtacha", yil: "mavsum o'rtachasi" }[DG.davr], qis = P.some(p => p.qop < .6) ? " Ichi bo'sh nuqta: yerning 60 foizidan kami ko'ringan, boshqa davr bilan solishtirmang." : "";

  const chiz = (P, k, c, Y, b) => { let d = "", q = "", ok = false; P.forEach((p, i) => { const v = p[k]; if (v === null) { ok = false; return; } const x = L0 + b * (i + .5), y = Y(Math.max(0, v)), qisman = p.qop < .6; d += `${ok ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; ok = true; q += `<circle cx="${x}" cy="${y}" r="4.5" fill="${qisman ? "#15261d" : c}" stroke="${qisman ? c : "#15261d"}" stroke-width="2"/>`; }); return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${q}`; };
  if (DG.davr === "yil") { // mavsumlar bo'yicha bug'doy maydoni
    const ts = tik(Math.max(...bug.map(b => b.v), 1)), mx = ts[4];
    karta2("dg1", "Bug'doy maydoni", "Mavsumlar bo'yicha, gektar. Yo'ldosh bahosi.", "", ramka(280, ts, mx, v => nf(v), bug, (Y, b) => bug.map((p, i) => { const x = L0 + b * (i + .5); return `<path d="${ustun(x - 12, Y(p.v), 24, Y(0) - Y(p.v))}" fill="${RB}"/><text class="qy" x="${x}" y="${Y(p.v) - 7}" text-anchor="middle">${nf(p.v)}</text>`; }).join("")), jadval(["Mavsum", "Bug'doy, ga"], bug.map(b => [b.nom, nf(b.v)])), i => `<b>${bug[i].nom}</b><br>${nf(bug[i].v)} ga bug'doy`);
  } else {
    karta2("dg1", "Vegetatsiya indeksi (NDVI)", `Maydonga ko'ra o'rtacha, ${nomD}. Bug'doy dalalari har mavsumning o'z natijasi bo'yicha olinadi.${qis}`, leg([["Bug'doy dalalari", RB], ["Barcha dalalar", RO]]), ramka(280, [0, .2, .4, .6, .8, 1], 1, v => nf(v, 1), P, (Y, b) => chiz(P, "ort", RO, Y, b) + chiz(P, "bug", RB, Y, b)), jadval(["Davr", "Bug'doy dalalari", "Barcha dalalar", "Ko'ringan yer"], P.map(p => [p.uzun, nf(p.bug, 2), nf(p.ort, 2), nf(p.qop * 100) + "%"])), i => `<b>${P[i].uzun}</b><br>Bug'doy dalalari: ${nf(P[i].bug, 2)}<br>Barcha dalalar: ${nf(P[i].ort, 2)}<br><small>Yerning ${nf(P[i].qop * 100)} foizi ko'ringan</small>`);
  }
  karta2("dg2", "O'simlik qoplami zichligi", `Ko'ringan yerning NDVI darajalari bo'yicha ulushi, ${nomD}.`, leg(YASHIL), ramka(280, [0, .25, .5, .75, 1], 1, v => nf(v * 100) + "%", P, (Y, b) => P.map((p, i) => { const x = L0 + b * (i + .5), w = Math.min(24, b - 4); let s = 0, q = ""; const oxir = p.a.map((v, k) => v > 0 ? k : -1).reduce((m, k) => Math.max(m, k), 0); p.a.forEach((v, k) => { const u = p.ko ? v / p.ko : 0; if (!u) return; const y1 = Y(s + u), h = Math.max(.5, Y(s) - y1 - (k < oxir ? 2 : 0)); s += u; q += k === oxir ? `<path d="${ustun(x - w / 2, y1, w, h)}" fill="${YASHIL[k][1]}"/>` : `<rect x="${x - w / 2}" y="${y1 + 2}" width="${w}" height="${h}" fill="${YASHIL[k][1]}"/>`; }); return q; }).join("")), jadval(["Davr", ...YASHIL.map(x => x[0].split(" (")[0] + ", ga"), "Ko'ringan yer"], P.map(p => [p.uzun, ...p.a.map(v => nf(v)), nf(p.qop * 100) + "%"])), i => `<b>${P[i].uzun}</b>${YASHIL.map((x, k) => `<br><i class="kv" style="background:${x[1]}"></i>${x[0].split(" (")[0]}: ${nf(P[i].a[k])} ga (${nf(P[i].a[k] / P[i].ko * 100)}%)`).reverse().join("")}`);

  const XP = D0.map(p => xyigma(p, SS.get(p.y))), xt = tik(Math.max(1, ...XP.flatMap(p => [p.ort || 0, p.bug || 0]))), xy = kunlar().filter(s => !ST.xlor[s]).length;
  karta2("dg6", "Xlorofill indeksi (CIre)", `Faqat ekin qoplagan dalalar (NDVI 0,3 dan yuqori), ${nomD}. Qishda bunday yer kam bo'ladi.${xy ? ` Yana ${xy} ta surat hisoblanmoqda.` : ""}`, leg([["Bug'doy dalalari", RB], ["Barcha dalalar", RO]]), ramka(280, xt, xt[4], v => nf(v, xt[1] % 1 ? 1 : 0), XP, (Y, b) => chiz(XP, "ort", RO, Y, b) + chiz(XP, "bug", RB, Y, b)), jadval(["Davr", "Bug'doy dalalari", "Barcha dalalar", "Ekinli yer, ga"], XP.map(p => [p.uzun, nf(p.bug, 2), nf(p.ort, 2), nf(p.ga)])), i => `<b>${XP[i].uzun}</b><br>Bug'doy dalalari: ${nf(XP[i].bug, 2)}<br>Barcha dalalar: ${nf(XP[i].ort, 2)}<br><small>${nf(XP[i].ga)} ga ekinli yer bo'yicha</small>`);

  // tumanlar (yoki tanlangan tuman massivlari) bo'yicha bug'doy
  const tb = DG.tuman < 0 || !massivli(), kal = tb ? D.meta.tuman : D.meta.massiv, lug = tb ? D.nomT : D.nomM, y2 = yy.slice(-2), G = new Map(); y2.forEach((y, j) => { const S = SS.get(y); for (let i = 0; i < D.n; i++) if (ich(i)) { let r = G.get(kal[i]); if (!r) G.set(kal[i], r = [0, 0]); r[j] += S.ga[i]; } });
  const q = [...G].sort((a, b) => b[1][y2.length - 1] - a[1][y2.length - 1]).slice(0, 20), mx = Math.max(1, ...q.flatMap(r => r[1])), C = y2.length > 1 ? [RO, RB] : [RB], bh = y2.length > 1 ? 34 : 24, H = q.length * bh + 6, X = v => v / mx * (W - 250);
  karta2("dg3", tb ? "Tumanlar bo'yicha bug'doy" : `${E(D.nomT[DG.tuman])}: massivlar bo'yicha bug'doy`, `Gektar${q.length === 20 ? ", eng katta 20 tasi" : ""}. Yo'ldosh bahosi.`, y2.length > 1 ? leg(y2.map((y, j) => [mNom(y), C[j]])) : "", `<svg viewBox="0 0 ${W} ${H}" role="img">${q.map(([k, r], i) => { const y = i * bh + 4; return `<text x="150" y="${y + bh / 2}" text-anchor="end" class="nm">${E(lug[k]).slice(0, 24)}</text>${y2.map((_, j) => { const w = Math.max(1, X(r[j])), h = 11, yb = y + j * 13; return `<path d="M160 ${yb}H${160 + w - Math.min(4, w)}Q${160 + w} ${yb} ${160 + w} ${yb + Math.min(4, w)}V${yb + h - Math.min(4, w)}Q${160 + w} ${yb + h} ${160 + w - Math.min(4, w)} ${yb + h}H160Z" fill="${C[j]}"/>`; }).join("")}<text class="qy" x="${168 + X(r[y2.length - 1])}" y="${y + (y2.length - 1) * 13 + 10}">${nf(r[y2.length - 1])}</text><rect class="hit" tabindex="0" data-i="${i}" x="0" y="${y - 3}" width="${W}" height="${bh}"/>`; }).join("")}</svg>`, jadval([tb ? "Tuman" : "Massiv", ...y2.map(y => mNom(y) + ", ga"), ...(y2.length > 1 ? ["Farq, ga"] : [])], q.map(([k, r]) => [E(lug[k]), ...y2.map((_, j) => nf(r[j])), ...(y2.length > 1 ? [(r[1] >= r[0] ? "+" : "−") + nf(Math.abs(r[1] - r[0]))] : [])])), i => `<b>${E(lug[q[i][0]])}</b>${y2.map((y, j) => `<br>${mNom(y)}: ${nf(q[i][1][j])} ga`).join("")}`);
  orim(SS.get(ST.mavsum), ich); avtoHolat();
}
function orim(S, ich) { // bug'doyning qurishi va o'rimdan keyingi takroriy ekin
  const y = ST.mavsum, a = $("#dg4"), b = $("#dg5"); a.innerHTML = b.innerHTML = ""; a.hidden = b.hidden = !S; if (!S) return; const w = []; let J = 0; for (let i = 0; i < D.n; i++) if (ich(i) && S.cls[i] === 0) { w.push(i); J += S.ga[i]; }
  const k = kunlar().filter(s => s >= `${y}-05-01` && s <= `${y}-07-20`), q = new Set(), P = k.map(s => { const v = ST.sanalar[s]; let h = 0; for (const i of w) { if (v[i] !== YOQ && v[i] <= 3000) q.add(i); if (q.has(i)) h += S.ga[i]; } return { nom: fd(s).slice(0, 5), uzun: fd(s), h, u: J ? h / J : 0 }; });
  if (P.length > 1) karta2("dg4", "Bug'doyning qurishi va o'rimi", `${mNom(y)}. NDVI 0,3 dan pastga tushgan, ya'ni qurigan yoki o'rilgan bug'doy ulushi.`, "", ramka(280, [0, .25, .5, .75, 1], 1, v => nf(v * 100) + "%", P, (Y, bb) => `<path d="${P.map((p, i) => `${i ? "L" : "M"}${L0 + bb * (i + .5)} ${Y(p.u)}`).join("")}" fill="none" stroke="${RB}" stroke-width="2"/>${P.map((p, i) => `<circle cx="${L0 + bb * (i + .5)}" cy="${Y(p.u)}" r="4.5" fill="${RB}" stroke="#15261d" stroke-width="2"/>`).join("")}`), jadval(["Sana", "Ulush", "Maydon, ga"], P.map(p => [p.uzun, nf(p.u * 100) + "%", nf(p.h)])), i => `<b>${P[i].uzun}</b><br>${nf(P[i].u * 100)}%, ${nf(P[i].h)} ga`); else a.hidden = true;
  const z = kunlar().filter(s => s >= `${y}-08-01` && s <= `${y}-09-20`).map(s => ST.sanalar[s]); if (!z.length) { b.hidden = true; return; }
  const G = new Map(), tb = DG.tuman < 0 || !massivli(), kal = tb ? D.meta.tuman : D.meta.massiv, lug = tb ? D.nomT : D.nomM; let T = 0, K = 0; for (const i of w) { let m = YOQ; for (const v of z) if (v[i] > m) m = v[i]; if (m === YOQ) continue; let r = G.get(kal[i]); if (!r) G.set(kal[i], r = [0, 0]); r[1] += S.ga[i]; K += S.ga[i]; if (m >= 4000) { r[0] += S.ga[i]; T += S.ga[i]; } }
  const l = [...G].sort((p, r) => r[1][0] - p[1][0]).slice(0, 14), mx = Math.max(1, ...l.map(r => r[1][0])), H = l.length * 24 + 6, X = v => v / mx * (W - 270);
  karta2("dg5", "O'rimdan keyingi takroriy ekin", `Bug'doydan bo'shagan dalalarning ${nf(T / K * 100)} foizi (${nf(T)} ga) avgust–sentabrda yana ekin bilan qoplangan (NDVI 0,4 dan yuqori). Gektar.`, "", `<svg viewBox="0 0 ${W} ${H}" role="img">${l.map(([k1, r], i) => { const yb = i * 24 + 6, x = Math.max(4, X(r[0])); return `<text x="150" y="${yb + 11}" text-anchor="end" class="nm">${E(lug[k1]).slice(0, 24)}</text><path d="M160 ${yb}H${156 + x}Q${160 + x} ${yb} ${160 + x} ${yb + 4}V${yb + 10}Q${160 + x} ${yb + 14} ${156 + x} ${yb + 14}H160Z" fill="#459c66"/><text class="qy" x="${168 + x}" y="${yb + 11}">${nf(r[0])}</text><rect class="hit" tabindex="0" data-i="${i}" x="0" y="${yb - 5}" width="${W}" height="24"/>`; }).join("")}</svg>`, jadval([tb ? "Tuman" : "Massiv", "Takroriy ekin, ga", "Ulushi"], l.map(([k1, r]) => [E(lug[k1]), nf(r[0]), nf(r[0] / r[1] * 100) + "%"])), i => `<b>${E(lug[l[i][0]])}</b><br>${nf(l[i][1][0])} ga, bug'doydan bo'shagan yerning ${nf(l[i][1][0] / l[i][1][1] * 100)} foizi`);
}

// ---------- avtomatik yangilanish ----------
let avtoV = null, avtoX = "";
function avtoHolat() { const s = !SOZ.avto ? "Avtomatik yangilanish o'chirilgan" : ST.ish ? "Hisob ketyapti, borishi \"Suratlar\" bo'limida" : avtoX ? `Katalog tekshirilmadi: ${avtoX}` : avtoV ? `Oxirgi tekshiruv: ${fd(kun(avtoV))}, ${avtoV.toTimeString().slice(0, 5)}. Dastur yopiq bo'lsa ham har soatda tekshiriladi.` : "Yangi suratlar tekshirilmoqda…"; for (const e of document.querySelectorAll(".avtoH")) e.textContent = s; for (const x of document.querySelectorAll(".avtoC")) x.checked = SOZ.avto; }
async function avto() { // yangi surat yoki qisman chiqqan suratning qolgan kadrlari
  if (!SOZ.avto || ST.ish) return; const b = kun(new Date());
  try {
    await sinxron(); const oxir = kunlar().at(-1) || "";
    const l = (await suratlar(surish(b, -25), b)).filter(s => { const m = ST.meta[s.sana]; return m ? s.kadrlar.length > (m.kadrlar?.length || 0) : s.ball > (s.sana > oxir ? .05 : .15); }) /* eng yangi surat qisman ochiq bo'lsa ham olinadi: bulutli kataklar baribir tashlanadi */.reverse(); avtoX = ""; avtoV = new Date(); if (l.length) await bajar(l, true); await namToldir(true); await qaytaHisob(); if (!Object.values(ST.meta).some(m => m.usul !== HISOB && m.kadrlar?.length)) { await onMetr(); await xlorToldir(); await namToldir(); }
  } catch (e) { avtoX = e.message; } avtoHolat();
}
