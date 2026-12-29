// Hozirgi bug'doyni Excel (.xlsx) va Google Earth (.kml) fayliga chiqarish.
"use strict";
const yaxlit = (x, k = 2) => Number.isFinite(x) ? Math.round(x * 10 ** k) / 10 ** k : null;
const yolHavola = (la, lo) => `https://www.google.com/maps/dir/?api=1&destination=${la.toFixed(6)},${lo.toFixed(6)}`;
const kuzJoy = () => new Promise((ok, no) => pool.post(pool.ws[0], { msg: { op: "kuzJoy" }, ok, no }));
const tasdiqmi = i => { const z = ST.izohlar[D.meta.kod[i]]; return z?.holat === "Bug'doy tasdiqlandi" && z.sana >= `${ST.K.y - 1}-09-10`; };
const bugdoyli = f => { const o = []; for (let i = 0; i < D.n; i++) if (f(i) && [0, 5].includes(ST.K.cls[i])) o.push(i); return o; };
const hududNomi = f => f !== xarKor ? "viloyat" : ST.ega ? ST.F.ega[ST.egaN][0] : ST.mfy >= 0 ? mfyN(lotin(D.meta.lugat.mfy[ST.mfy])) : ST.massiv >= 0 ? D.nomM[ST.massiv] : ST.tuman >= 0 ? D.nomT[ST.tuman] : "viloyat";
const faylNomi = f => `bugdoy_${ST.K.y - 1}-${ST.K.y}_${sodda(hududNomi(f)).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")}_${ST.K.sana}`;

async function kuzExcel(f = xarKor) {
  const K = ST.K; if (!K?.tayyor) return toast("Hozirgi bug'doy hali hisoblanmagan."); toast("Excel tayyorlanmoqda…");
  try {
    const J = await kuzJoy(); if (!J) throw new Error("hisob hali tugamagan, bir daqiqadan keyin urinib ko'ring");
    const M = D.meta, L = M.lugat, sg = ST.songgi, egalar = i => { const s = [...new Set((ST.F?.dala[i] || []).map(x => x[0]))].map(e => ST.F.ega[e]); return [s.map(e => e[0]).join("; "), s.map(e => e[1]).join("; ")]; };
    const satr = (i, n) => { const [fn, st] = egalar(i), lo = J[2 * i], la = J[2 * i + 1], v = sg?.v[i]; return [n, D.nomT[M.tuman[i]], D.nomM[M.massiv[i]], lotin(L.mfy[M.mfy[i]] || ""), M.raqam[i] || "raqamsiz", M.kod[i], fn, st, yaxlit(cropArea[i]), yaxlit(K.q[5 * i]), yaxlit(K.q[5 * i] / cropArea[i], 3), yaxlit(K.q[5 * i + 1]), tasdiqmi(i) ? ST.izohlar[M.kod[i]].toliq ? "Jadval bo'yicha galla" : "Joyida tasdiqlangan" : "Yo'ldosh bahosi", v != null && v !== YOQ ? yaxlit(v / 1e4) : null, v != null && v !== YOQ ? fd(sg.kun[i]) : "", yaxlit(la, 6), yaxlit(lo, 6), Number.isFinite(la) ? { u: yolHavola(la, lo), t: "Yo'l ko'rsatish" } : "", ST.izohlar[M.kod[i]]?.matn || ""]; };
    const U = [["№", 6, "0"], ["Tuman", 14, ""], ["Massiv", 18, ""], ["MFY", 20, ""], ["Kontur", 10, ""], ["Kontur kodi", 14, ""], ["Fermer yoki korxona", 38, ""], ["STIR", 13, ""], ["Haydalma, ga", 11, "2"], ["Bug'doy bor, ga", 11, "2"], ["Dalaning ulushi", 10, "%"], ["Bug'doy bo'lishi mumkin, ga", 14, "2"], ["Holati", 20, ""], ["Oxirgi NDVI", 9, "2"], ["Surat sanasi", 12, ""], ["Kenglik", 11, "6"], ["Uzunlik", 11, "6"], ["Dalaga yo'l", 16, ""], ["Izoh", 30, ""]];
    const tart = (a, b) => D.nomT[M.tuman[a]].localeCompare(D.nomT[M.tuman[b]]) || D.nomM[M.massiv[a]].localeCompare(D.nomM[M.massiv[b]]) || (M.raqam[a] || 1e9) - (M.raqam[b] || 1e9);
    const bor = bugdoyli(f).sort(tart), S = (l, j) => yaxlit(l.reduce((a, i) => a + K.q[5 * i + j], 0));
    if (!bor.length) return toast("Tanlangan hududda bug'doy dalasi topilmadi.");
    // avval borib ko'rishga arziydiganlari: ehtimoliy yoki turi aniq bo'lmagan yashil yer eng ko'p dalalar
    const shub = i => K.q[5 * i + 1] + K.q[5 * i + 4], tek = []; for (let i = 0; i < D.n; i++) if (f(i) && !ST.izohlar[M.kod[i]] && shub(i) >= 1 && shub(i) >= .3 * cropArea[i]) tek.push(i); tek.sort((a, b) => shub(b) - shub(a)); tek.length = Math.min(tek.length, 1000);
    const T = new Map(); for (let i = 0; i < D.n; i++) if (f(i)) { const t = M.tuman[i]; let r = T.get(t); if (!r) T.set(t, r = [D.nomT[t], 0, 0, 0, 0, 0, 0, 0]); r[1] += [0, 5].includes(K.cls[i]); r[2] += cropArea[i]; for (let j = 0; j < 5; j++) r[3 + j] += K.q[5 * i + j]; }
    const tum = [...T.values()].sort((a, b) => b[3] - a[3]), hammasi = tum.reduce((a, r) => a + r[3], 0);
    const v = [
      { nom: "Bug'doy bor", ustun: U, qator: bor.map((i, k) => satr(i, k + 1)), jami: ["", "Jami", "", "", "", "", "", "", yaxlit(bor.reduce((a, i) => a + cropArea[i], 0)), S(bor, 0), "", S(bor, 1)] },
      { nom: "Borib tekshirish kerak", ustun: U, qator: tek.map((i, k) => satr(i, k + 1)) },
      { nom: "Tumanlar", ustun: [["Tuman", 16, ""], ["Bug'doy bor dalalar", 12, "0"], ["Haydalma, ga", 13, "2"], ["Bug'doy bor, ga", 13, "2"], ["Bo'lishi mumkin, ga", 13, "2"], ["Bo'sh haydalma, ga", 13, "2"], ["Ma'lumot yetarli emas, ga", 13, "2"], ["Boshqa ekin yoki o't, ga", 13, "2"]], qator: tum.map(r => r.map((x, k) => k > 1 ? yaxlit(x) : x)), jami: ["Jami", ...[1, 2, 3, 4, 5, 6, 7].map(k => yaxlit(tum.reduce((a, r) => a + r[k], 0)))] },
      { nom: "Izoh", ustun: [["Nima", 26, ""], ["Tushuntirish", 110, ""]], qator: [["Hudud", hududNomi(f)], ["Mavsum", `${K.y - 1}–${K.y}`], ["Oxirgi surat", fd(K.sana)], ["Hisob", `Sentinel-2, har ${K.metr === 2 ? "10×10" : "20×20"} m katak bo'yicha, dastlabki baho`], ["Bug'doy bor", `Dalaning kamida 12 foizi bug'doy deb topilgan ${nf(bor.length)} ta dala. Shundan kam bug'doyli dalalarda yana ${nf(hammasi - S(bor, 0))} ga bor, ular faqat "Tumanlar" varag'ida hisobga olingan.`], ["Aniqligi", K.sinov.replace(/<[^>]+>/g, "")], ["Holati", "\"Joyida tasdiqlangan\" dalani siz dasturda belgilagansiz. Qolganlari yo'ldosh bahosi, rasmiy hisobotdan oldin joyida tekshiring."], ["Kenglik, uzunlik", "Daladagi bug'doy turgan qismning o'rtasi (WGS84). \"Yo'l ko'rsatish\" Google xaritani ochadi."], ["Borib tekshirish kerak", "Bug'doy bo'lishi mumkin yoki yashil, lekin turi aniq bo'lmagan yeri ko'p dalalar, kattasi birinchi (ko'pi bilan 1000 ta)."], ["Fermer", "Kadastr ro'yxatidan, uchastka va kontur ustma-ust tushishi bo'yicha."]] },
    ];
    olish(await (await api("/api/xlsx", JSON.stringify(v))).blob(), faylNomi(f) + ".xlsx"); toast(`${nf(bor.length)} ta bug'doy dalasi Excelga yozildi.`); return v;
  } catch (e) { toast(`Excel tayyorlanmadi: ${e.message}`); }
}

function kuzKml(f = xarKor) { // Google Earth va telefon xaritalari uchun
  const K = ST.K; if (!K?.tayyor) return toast("Hozirgi bug'doy hali hisoblanmagan."); const l = bugdoyli(f), W = 2 ** 32, M = D.meta; if (!l.length) return toast("Tanlangan hududda bug'doy dalasi topilmadi.");
  const halqa = r => { const o = []; for (let k = D.rs[r]; k < D.rs[r + 1]; k++) { const p = GEO.lonlat(D.xy[2 * k] / W, D.xy[2 * k + 1] / W); o.push(p[0].toFixed(6) + "," + p[1].toFixed(6)); } if (o[0] !== o.at(-1)) o.push(o[0]); return `<LinearRing><coordinates>${o.join(" ")}</coordinates></LinearRing>`; };
  const ichida = (r, q) => { const X = D.xy[2 * D.rs[r]], Y = D.xy[2 * D.rs[r] + 1]; let o = false; for (let k = D.rs[q]; k < D.rs[q + 1] - 1; k++) { const a = D.xy[2 * k + 1], b = D.xy[2 * k + 3]; if ((a > Y) !== (b > Y) && X < D.xy[2 * k] + (Y - a) * (D.xy[2 * k + 2] - D.xy[2 * k]) / (b - a)) o = !o; } return o; };
  const shakl = i => { const P = []; for (let r = D.fr[i]; r < D.fr[i + 1]; r++) { const t = P.find(p => ichida(r, p[0])); t ? t.push(r) : P.push([r]); } return `<MultiGeometry>${P.map(p => `<Polygon><outerBoundaryIs>${halqa(p[0])}</outerBoundaryIs>${p.slice(1).map(r => `<innerBoundaryIs>${halqa(r)}</innerBoundaryIs>`).join("")}</Polygon>`).join("")}</MultiGeometry>`; };
  const G = new Map(); for (const i of l) { const t = M.tuman[i]; G.has(t) ? G.get(t).push(i) : G.set(t, [i]); }
  const uslub = (id, c) => `<Style id="${id}"><LineStyle><color>ffffffff</color><width>1.2</width></LineStyle><PolyStyle><color>${c}</color></PolyStyle></Style>`;
  const x = `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Bug'doy ${K.y - 1}–${K.y}, ${fd(K.sana)}</name>${uslub("b", "991fb8f5")}${uslub("q", "994ad1c9")}${[...G].map(([t, a]) => `<Folder><name>${E(D.nomT[t])}</name>${a.map(i => `<Placemark><name>${M.raqam[i] || "Raqamsiz"}</name><description>${E(`${joy(M.tuman[i], M.massiv[i])}. Bug'doy ${nf(K.q[5 * i], 1)} ga, dalaning ${nf(K.p[i] * 100)}%. ${[...new Set((ST.F?.dala[i] || []).map(r => ST.F.ega[r[0]][0]))].join("; ")}`)}</description><styleUrl>#${K.cls[i] ? "q" : "b"}</styleUrl>${shakl(i)}</Placemark>`).join("")}</Folder>`).join("")}</Document></kml>`;
  olish(new Blob([x], { type: "application/vnd.google-earth.kml+xml" }), faylNomi(f) + ".kml"); toast(`${nf(l.length)} ta dala Google Earth fayliga yozildi.`); return x;
}